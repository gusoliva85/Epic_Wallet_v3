"""Arma el SQL que UNE los datos de la versión anterior con los que ya están en Contabo · F20-T20.

    python scripts/unir_datos_anteriores.py
    python scripts/unir_datos_anteriores.py --todas-las-cuentas

Lee el JSON de una sola celda que baja `documentacion/Export Database/
consulta_unica.sql` y escribe `unir.sql`, listo para correr en el
servidor. **No se conecta a ninguna base**: lee un archivo y escribe otro.

EN QUÉ SE DIFERENCIA DE `importar_datos_anteriores.py`

Ese otro script asume una base vacía: mete las filas con su id original
y listo. Acá la base **ya tiene datos** —los de Gustavo, que la usa
todos los días, y los de Sergio, cargados directamente en Contabo— así
que una inserción a secas duplicaría todo o chocaría contra las claves.

Lo que hace este script es una **unión**: cada fila que entra se
reemplaza si ya está, se agrega si no está, y **nunca pisa la fila de
otra cuenta**.

CÓMO SE DECIDE EL DESTINO DE CADA FILA

Por cada fila que entra se mira, en este orden:

1. **¿Hay una fila con la misma clave natural?** El mes 2026-11 de
   Nélida es el mes 2026-11 de Nélida, tenga el id que tenga de cada
   lado. Si existe, se actualiza **esa** y el id nuevo se traduce al
   viejo. Esto es lo que evita el error que no se ve venir: las dos
   bases vienen repartiendo ids por su cuenta desde el 25/11, así que el
   mismo mes tiene números distintos acá y allá.
2. **¿El id está libre?** Entra con su id original.
3. **¿El id está ocupado por una fila de la misma cuenta?** Se
   actualiza. Es el «reemplazar lo que tenga el mismo id».
4. **¿El id está ocupado por una fila de OTRA cuenta?** Entra con un id
   nuevo y **todo lo que apuntaba a ella se reapunta**.

El caso 4 es el que justifica el script entero. La categoría 350 de
Sergio y la categoría 350 que Nélida creó en la versión anterior son dos
cosas distintas con el mismo número. Un `on conflict (id) do update`
pelado le escribiría los datos de Nélida encima a Sergio, con su
`user_id` incluido: Sergio perdería una categoría, Nélida ganaría una
que no es suya, y **nadie se enteraría** hasta que a alguien no le
cierren los números. Eso rompe el aislamiento entre cuentas, que es la
única exigencia de seguridad que no se negocia.

LO QUE NO ESTÁ EN EL EXPORT NO SE TOCA

Sergio no existe en la versión anterior, así que ninguna fila suya
aparece en el archivo y ninguna sentencia lo nombra. Lo mismo con lo que
Gustavo cargó en Contabo desde el 25/11: si no está en el export, se
queda como está. **No hay un solo `delete` en el SQL generado.**

LAS CUATRO COSAS QUE HACEN FALLAR UNA UNIÓN, Y CÓMO SE RESUELVEN

1. **El trigger de usuario.** `al_crear_usuario_public` crea un perfil y
   21 categorías cada vez que entra una fila en `auth.users`. El perfil
   ya viene en el export. Se apaga durante la carga.
2. **Los triggers de `updated_at`.** Pisan la fecha con `now()` en cada
   update, así que la fecha del origen se perdería y la verificación
   campo por campo daría diferencias falsas. Se apagan también.
3. **Las secuencias.** Antes de mapear se adelantan por encima de todo
   lo que existe **y** de todo lo que entra, así un id nuevo del caso 4
   no puede pisar un id que una fila posterior todavía quiere usar con su
   número original. Al final se dejan en el `max(id)` real.
4. **El orden.** Las claves foráneas exigen que el padre exista antes
   que el hijo, y además el mapa del padre tiene que estar armado antes
   de traducir al hijo: usuarios, perfiles, meses y categorías antes de
   movimientos, totales y cuotas.

TODO EN UNA SOLA TRANSACCIÓN

Abre con `\\set ON_ERROR_STOP on` y `begin`, cierra con `commit`. Si algo
falla en el medio no queda ni una fila a medias: se revierte todo y la
base queda como estaba. Además de las claves de Postgres, el SQL lleva
sus propias comprobaciones —cada una un `raise exception`— que cortan
antes de escribir si el export viene incompleto o si dos filas del
origen quieren terminar en la misma fila del destino.

Los valores no se pegan dentro de un `insert`: van por `copy … from
stdin` en formato CSV a una tabla temporal, y el que interpreta cada
valor es Postgres. Así no hay comilla, acento ni salto de línea que
pueda romper el SQL ni cambiar su significado.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import sys
from dataclasses import dataclass, field
from decimal import Decimal
from pathlib import Path
from typing import Any

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "documentacion" / "Export Database" / "todo.csv"
SALIDA = RAIZ / "documentacion" / "Export Database" / "unir.sql"

# Qué cuentas NO entran.
#
# El export trae cuentas de más: la batería de pruebas creaba y borraba
# cuentas contra producción —el accidente de noviembre que está anotado
# en CLAUDE.md— y quedaron las que no se alcanzaron a borrar. Todas usan
# `example.com`, que la RFC 2606 reserva justamente para esto. Entrarían
# como usuarios nuevos capaces de iniciar sesión en el servidor que se
# usa de verdad, así que por defecto quedan afuera; `--todas-las-cuentas`
# las trae.
DOMINIO_DESCARTABLE = "@example.com"

TRIGGER_USUARIO = "al_crear_usuario_public"

# Marca de nulo para el COPY. Un campo vacío queda como cadena vacía,
# que no es lo mismo que NULL: con una marca explícita los dos casos se
# distinguen sin ambigüedad.
NULO = "\\N"

# Las columnas `json`/`jsonb`, por tabla.
#
# HACEN FALTA, Y LO DEMOSTRÓ UN ERROR. `app_settings.value` es `jsonb` y
# guarda la cadena `"light"`. Al leer el export eso llega como el texto
# `light`, igual que el valor de cualquier columna de texto: mirando el
# valor **no hay forma de distinguirlos**. Escrito sin comillas, Postgres
# lo rechaza con «Token "light" is invalid», porque una cadena JSON las
# lleva. La diferencia la tiene el esquema, no el dato, así que está acá.
COLUMNAS_JSON: dict[str, set[str]] = {
    "app_settings": {"value"},
    "auth_users": {"raw_user_meta_data"},
}


@dataclass
class Tabla:
    """Una tabla del export y cómo se une con la del destino."""

    clave: str  # cómo se llama en el JSON del export
    tabla: str  # cómo se llama en Postgres
    dueno: str = "user_id"  # la columna que dice de quién es la fila
    # La clave natural: qué columnas identifican la fila más allá del id.
    # Sale de las restricciones UNIQUE que ya tiene la base.
    natural: list[str] = field(default_factory=list)
    # Las columnas que identifican la fila cuando NO hay clave natural
    # ninguna. `transactions` es el caso: dos movimientos del mismo día,
    # monto, categoría y texto son indistinguibles, así que la identidad
    # es el contenido entero y se emparejan uno a uno por orden.
    contenido: list[str] = field(default_factory=list)
    # `true` para las tablas donde una fila que ya está no se actualiza,
    # sólo se agregan las que faltan.
    solo_agregar: bool = False
    # Columnas que son clave foránea a otra tabla de esta misma lista: su
    # valor se traduce con el mapa de la otra.
    padres: dict[str, str] = field(default_factory=dict)
    # Las tablas de id `uuid` no tienen secuencia ni mapa: el id viene del
    # origen y es el mismo en las dos bases.
    serial: bool = True

    @property
    def corto(self) -> str:
        return self.clave

    @property
    def secuencia(self) -> str:
        return f"public.{self.tabla.split('.')[-1]}_id_seq"


# El orden es el de las claves foráneas y de los mapas, y no se puede
# alterar: el mapa de un padre tiene que estar armado antes de traducir a
# sus hijos.
TABLAS: list[Tabla] = [
    Tabla("auth_users", "auth.users", dueno="id", serial=False),
    Tabla("profiles", "public.profiles", dueno="id", serial=False),
    Tabla("months", "public.months", natural=["user_id", "year", "month"]),
    Tabla("categories", "public.categories", natural=["user_id", "type", "name"]),
    Tabla(
        "transactions",
        "public.transactions",
        contenido=["transaction_date", "transaction_type", "amount", "description"],
        padres={"month_id": "months", "category_id": "categories"},
        solo_agregar=True,
    ),
    Tabla(
        "monthly_category_totals",
        "public.monthly_category_totals",
        natural=["month_id", "category_id"],
        padres={"month_id": "months", "category_id": "categories"},
    ),
    # Ninguna de las dos tiene restricción UNIQUE en la base, pero sí una
    # identidad real: no se tiene dos veces la misma tenencia del mismo
    # símbolo, ni dos deudas con el mismo nombre.
    Tabla("investments", "public.investments", natural=["user_id", "symbol"]),
    Tabla("liabilities", "public.liabilities", natural=["user_id", "name"]),
    Tabla("app_settings", "public.app_settings", natural=["user_id", "key"]),
    Tabla(
        "category_dues",
        "public.category_dues",
        natural=["user_id", "category_id"],
        padres={"category_id": "categories"},
    ),
]

# Los triggers que pisan `updated_at` con `now()`. Se apagan durante la
# carga para que la fecha que entra sea la del origen.
TRIGGERS_FECHA = [
    ("public.profiles", "profiles_updated_at"),
    ("public.months", "months_updated_at"),
    ("public.categories", "categories_updated_at"),
    ("public.transactions", "transactions_updated_at"),
    ("public.monthly_category_totals", "monthly_category_totals_updated_at"),
    ("public.investments", "investments_updated_at"),
    ("public.liabilities", "liabilities_updated_at"),
    ("public.app_settings", "app_settings_updated_at"),
    ("public.category_dues", "category_dues_updated_at"),
]


def leer_export(ruta: Path) -> dict[str, list[dict[str, Any]]]:
    """El JSON de una sola celda que deja la consulta del export.

    `field_size_limit` sube el límite del lector de CSV: las diez tablas
    vienen en un solo campo y el valor por defecto (128 KB) no alcanza.

    `parse_float=Decimal` no es un detalle: los importes son
    `numeric(14,2)` y pasarlos por `float` los redondearía mal.
    """
    csv.field_size_limit(10_000_000)
    with ruta.open(encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    if len(filas) != 1:
        raise SystemExit(f"{ruta.name} tiene {len(filas)} filas y tendría que tener una")
    if "todo" not in filas[0]:
        raise SystemExit(f"{ruta.name} no tiene la columna 'todo': ¿es el archivo del export?")
    return json.loads(filas[0]["todo"], parse_float=Decimal)


def a_texto(valor: Any, *, es_json: bool = False) -> str:
    """Un valor del JSON como lo espera el COPY en formato CSV."""
    if valor is None:
        return NULO
    if es_json:
        return json.dumps(valor, ensure_ascii=False, separators=(",", ":"))
    if valor is True:
        return "true"
    if valor is False:
        return "false"
    if isinstance(valor, Decimal | int | float):
        return str(valor)
    if isinstance(valor, dict | list):
        return json.dumps(valor, ensure_ascii=False, separators=(",", ":"))
    return str(valor)


def cita(columnas: list[str]) -> str:
    return ", ".join(f'"{c}"' for c in columnas)


def bloque_staging(t: Tabla, filas: list[dict[str, Any]]) -> tuple[str, list[str]]:
    """La tabla temporal con las filas del export adentro.

    `create table … as select … with no data` saca los **tipos** de la
    tabla real sin arrastrar sus `not null` ni sus valores por defecto:
    una columna que el export no trae no tiene por qué existir acá. Y si
    el export trajera una columna que el destino no tiene, esta sentencia
    falla con «column … does not exist», que es exactamente lo que uno
    quiere leer cuando los dos esquemas se separaron.
    """
    columnas = list(filas[0].keys())
    de_json = COLUMNAS_JSON.get(t.clave, set())
    buffer = io.StringIO()
    escritor = csv.writer(buffer, lineterminator="\n")
    for fila in filas:
        escritor.writerow([a_texto(fila[c], es_json=c in de_json) for c in columnas])

    lista = cita(columnas)
    sql = (
        f"create temp table stg_{t.corto} as select {lista} from {t.tabla} with no data;\n"
        f"copy stg_{t.corto} ({lista}) from stdin with (format csv, null '{NULO}');\n"
        f"{buffer.getvalue()}\\.\n"
    )
    return sql, columnas


def bloque_padres_completos(t: Tabla) -> str:
    """Corta si una fila apunta a un padre que el export no trae.

    Sin esto, el `join` contra el mapa del padre la descartaría en
    silencio y la fila simplemente no llegaría: una pérdida de datos que
    sólo se descubre contando.
    """
    partes = []
    for columna, padre in t.padres.items():
        partes.append(
            f"""do $$
declare n bigint;
begin
  select count(*) into n
    from stg_{t.corto} s left join map_{padre} m on m.vieja = s."{columna}"
   where m.vieja is null;
  if n > 0 then
    raise exception '{t.tabla}: % filas apuntan a un {padre} ({columna}) que el export no trae', n;
  end if;
end $$;
"""
        )
    return "".join(partes)


def columnas_identidad(t: Tabla) -> list[str]:
    """Las columnas que, juntas, dicen si dos filas son la misma cosa."""
    return ["user_id", *t.padres, *t.contenido]


def bloque_mapa_por_contenido(t: Tabla) -> str:
    """El mapa de una tabla cuya identidad es el contenido entero.

    POR QUÉ EXISTE ESTO, Y QUÉ ROMPIÓ ANTES DE EXISTIR

    `transactions` no tiene ninguna restricción UNIQUE que sirva: dos
    movimientos del mismo día, monto, categoría y descripción son
    legítimamente indistinguibles. La primera versión de este script se
    apoyaba en el id para esos casos —«mismo id y misma cuenta, entonces
    es la misma fila, actualizo»— y **eso estuvo mal**.

    Las dos bases vinieron repartiendo ids por su cuenta desde el corte y
    llegaron al mismo número. Los movimientos 1732 a 1735 que Gustavo
    cargó en Contabo el 28/11 y los que había cargado del otro lado el
    25/11 tenían los mismos ids siendo cosas distintas, así que la unión
    le escribió unos encima de los otros. Se revirtió con el respaldo.

    El id dejó de ser una identidad el día que las dos bases empezaron a
    escribir en paralelo. Acá la identidad es el contenido, y las filas se
    emparejan **uno a uno por orden** dentro de cada grupo de contenido
    idéntico: si el origen tiene dos «Polleria 24000 del 10/11» y el
    destino ya tiene dos, no entra ninguna; si el destino tiene una, entra
    una sola. Es lo que hace que un movimiento repetido a propósito siga
    siendo posible sin que la unión lo invente ni lo borre.
    """
    cols = columnas_identidad(t)
    sangria = ",\n                      "

    # En el origen, una columna que es clave foránea se compara por su id
    # ya traducido; el resto, por su valor. `description` va por
    # `coalesce`: en SQL dos nulos no son iguales, y dos movimientos sin
    # descripción tienen que agruparse juntos.
    def como_origen(c: str) -> str:
        if c in t.padres:
            return f"pm_{c}.nueva"
        return f"coalesce(s.\"{c}\", '')" if c == "description" else f's."{c}"'

    def como_destino(c: str) -> str:
        return f"coalesce(d.\"{c}\", '')" if c == "description" else f'd."{c}"'

    seleccion = ",\n       ".join(f'{como_origen(c)} as "{c}"' for c in cols)
    particion_o = sangria.join(como_origen(c) for c in cols)
    seleccion_d = ", ".join(f'{como_destino(c)} as "{c}"' for c in cols)
    particion_d = sangria.join(como_destino(c) for c in cols)
    enganche = "\n   and ".join(f'x."{c}" = o."{c}"' for c in cols)

    return f"""-- Las filas que entran, con sus padres ya traducidos y numeradas dentro
-- de su grupo de contenido idéntico.
create temp table origen_{t.corto} as
select s.id,
       {seleccion},
       row_number() over (
         partition by {particion_o}
         order by s.id) as n
  from stg_{t.corto} s{joins_padres(t, obligatorio=True)};

-- Las que ya están en Contabo, numeradas con el mismo criterio.
create temp table destino_{t.corto} as
select d.id, {seleccion_d},
       row_number() over (
         partition by {particion_d}
         order by d.id) as n
  from {t.tabla} d
 where d.user_id in (select id from stg_auth_users);

select setval('{t.secuencia}', greatest(
         coalesce((select max(id) from {t.tabla}), 0),
         coalesce((select max(id) from stg_{t.corto}), 0)) + 1, false);

create temp table map_{t.corto} (
  vieja  bigint primary key,
  nueva  bigint not null,
  motivo text   not null
);

insert into map_{t.corto} (vieja, nueva, motivo)
select o.id,
       coalesce(x.id, nextval('{t.secuencia}')),
       case when x.id is not null then 'ya estaba' else 'se agrega' end
  from origen_{t.corto} o
  left join destino_{t.corto} x
    on {enganche}
   and x.n = o.n;

-- Dos filas del origen no pueden terminar en la misma fila del destino.
do $$
declare n bigint;
begin
  select count(*) into n
    from (select nueva from map_{t.corto} group by nueva having count(*) > 1) x;
  if n > 0 then
    raise exception '{t.tabla}: % ids del destino reclamados por más de una fila del origen', n;
  end if;
end $$;
"""


def condicion_natural(t: Tabla) -> str:
    """El `on` del join que busca la fila por su clave natural.

    Las columnas que son clave foránea se comparan contra el id ya
    traducido, no contra el del origen: el mes 2026-11 de Nélida puede
    tener un número distinto en cada base.
    """
    partes = []
    for columna in t.natural:
        if columna in t.padres:
            partes.append(f'nk."{columna}" = pm_{columna}.nueva')
        else:
            partes.append(f'nk."{columna}" = s."{columna}"')
    return "\n   and ".join(partes)


def joins_padres(t: Tabla, *, obligatorio: bool) -> str:
    tipo = "join" if obligatorio else "left join"
    return "".join(
        f'\n{tipo} map_{padre} pm_{columna} on pm_{columna}.vieja = s."{columna}"'
        for columna, padre in t.padres.items()
    )


def bloque_mapa(t: Tabla) -> str:
    """El mapa id del origen → id del destino, con el motivo de cada caso."""
    # Tres ramas, y ninguna más.
    #
    # NO HAY una rama «mismo id y misma cuenta, entonces es la misma fila».
    # La hubo, y fue el error: las dos bases vinieron numerando en paralelo
    # desde el corte, así que dos filas distintas de la misma cuenta pueden
    # tener el mismo número. Si la clave natural no la encontró, la fila es
    # nueva, y punto: entra con su id si está libre o con uno nuevo si no.
    # El id no identifica nada por sí solo.
    ramas = [
        "when nk.id is not null then nk.id",
        "when d.id is null then s.id",
        f"else nextval('{t.secuencia}')",
    ]
    motivos = [
        "when nk.id is not null then 'ya estaba'",
        "when d.id is null then 'se agrega con su id'",
        "else 'se agrega con id nuevo'",
    ]
    sangria = "\n            "
    union_nk = f"\nleft join {t.tabla} nk on {condicion_natural(t)}" if t.natural else ""

    return f"""-- La secuencia se adelanta por encima de todo lo que existe y de todo lo
-- que entra: así un id nuevo no puede pisar un id que una fila posterior
-- todavía quiere usar con su número original.
select setval('{t.secuencia}', greatest(
         coalesce((select max(id) from {t.tabla}), 0),
         coalesce((select max(id) from stg_{t.corto}), 0)) + 1, false);

create temp table map_{t.corto} (
  vieja  bigint primary key,
  nueva  bigint not null,
  motivo text   not null
);

insert into map_{t.corto} (vieja, nueva, motivo)
select s.id,
       case {sangria.join(ramas)} end,
       case {sangria.join(motivos)} end
  from stg_{t.corto} s{joins_padres(t, obligatorio=False)}
  left join {t.tabla} d on d.id = s.id{union_nk};

-- Dos filas del origen no pueden terminar en la misma fila del destino:
-- la segunda le escribiría encima a la primera y el conteo final daría
-- bien igual. Se corta antes de escribir.
do $$
declare n bigint;
begin
  select count(*) into n
    from (select nueva from map_{t.corto} group by nueva having count(*) > 1) x;
  if n > 0 then
    raise exception '{t.tabla}: % ids del destino reclamados por más de una fila del origen', n;
  end if;
end $$;
"""


def bloque_union(t: Tabla, columnas: list[str]) -> str:
    """El `insert` que agrega lo que falta y, donde corresponde, actualiza
    lo que ya está.

    `solo_agregar` cambia las dos cosas que importan. Con él, el `insert`
    se queda sólo con las filas que el mapa marcó `'se agrega'` y no lleva
    `on conflict`: lo que ya estaba **no se toca ni se mira**. Es lo que
    corresponde en `transactions`, donde una fila que ya está es un
    movimiento que alguien cargó desde la pantalla, con su id, su fecha de
    carga y su texto, y el export no tiene autoridad para corregirlo.
    """
    sin_id = [c for c in columnas if c != "id"]
    if t.serial:
        valores = ["m.nueva"] + [
            f"pm_{c}.nueva" if c in t.padres else f's."{c}"' for c in sin_id
        ]
        filtro = " and m.motivo = 'se agrega'" if t.solo_agregar else ""
        desde = (
            f"  from stg_{t.corto} s\n"
            f"  join map_{t.corto} m on m.vieja = s.id{filtro}"
            f"{joins_padres(t, obligatorio=True)}"
        )
    else:
        valores = [f's."{c}"' for c in columnas]
        desde = f"  from stg_{t.corto} s"

    if t.solo_agregar:
        cierre = ";"
    else:
        sets = ",\n      ".join(f'"{c}" = excluded."{c}"' for c in sin_id)
        cierre = f"\n    on conflict (id) do update set\n      {sets};"

    return f"""insert into {t.tabla} ({cita(columnas)})
select {", ".join(valores)}
{desde}{cierre}
"""


def bloque_choque_unico(tabla: str, corto: str, columna: str) -> str:
    """Corta si una columna única del destino ya está tomada por otra fila.

    `auth.users.email` y `profiles.username` son únicos y **no** son la
    clave primaria. Si la misma dirección existiera en Contabo con otro
    id, el update chocaría contra esa restricción a mitad de la carga.
    Mejor cortar antes, con el nombre del que choca en el mensaje.
    """
    return f"""do $$
declare r record;
begin
  for r in select s."{columna}" as valor, s.id as id_origen, d.id as id_destino
             from stg_{corto} s
             join {tabla} d on d."{columna}" = s."{columna}" and d.id <> s.id loop
    raise exception '{tabla}: "%" ya existe en Contabo con otro id (destino %, origen %)',
      r.valor, r.id_destino, r.id_origen;
  end loop;
end $$;
"""


def bloque_recalcular() -> str:
    """Vuelve a calcular los meses abiertos de las cuentas que entraron.

    LO ENCONTRÓ EL ENSAYO, Y NO SE VEÍA DE OTRA FORMA. El mes 2026-11 de
    Gustavo quedó con `expense_total` 3.025.582 y sus movimientos sumando
    3.668.692. No era un error de la unión: los totales guardados que trae
    el export son del día del export, y en Contabo hay movimientos
    cargados después. Al actualizar la fila del mes con el valor del
    origen, le escribí un total viejo encima a un mes cuyos movimientos
    son más nuevos.

    Un mes `open` saca sus totales de `transactions` —son una suma, no un
    dato— así que la respuesta no es elegir cuál de los dos valores gana,
    sino volver a sumar al final, con la misma fórmula que usa la
    aplicación (`services/transactions.py`, `recalcular_mes`).

    **Los meses `historical` no se tocan.** Ahí los totales sí son un dato
    propio, y sumar movimientos que no existen sería inventarlos.

    ES EL ÚNICO `delete` DEL ARCHIVO, y es el mismo que hace la aplicación
    cada vez que alguien guarda un movimiento
    (`repos/monthly_category_totals.reemplazar_automaticos`): las filas
    automáticas del mes se rehacen desde cero, porque es lo que hace que
    una categoría que se quedó sin movimientos desaparezca en vez de
    quedar con un total viejo. Las filas manuales —las de los meses
    consolidados— quedan intactas, y las dos consultas lo dicen
    explícitamente con `is_manual_summary`.
    """
    return """
-- ═══════════ recalcular los meses abiertos ═══════════
create temp table meses_abiertos as
select m.id, m.user_id
  from public.months m
 where m.status = 'open'
   and m.user_id in (select id from stg_auth_users);

update public.months m
   set income_total  = t.ingresos,
       expense_total = t.gastos,
       saving_total  = t.ingresos - t.gastos
  from (select a.id,
               coalesce(sum(case when x.transaction_type = 'income'  then x.amount end), 0) as ingresos,
               coalesce(sum(case when x.transaction_type = 'expense' then x.amount end), 0) as gastos
          from meses_abiertos a
          left join public.transactions x on x.month_id = a.id
         group by a.id) t
 where m.id = t.id;

delete from public.monthly_category_totals x
 where x.is_manual_summary = false
   and x.month_id in (select id from meses_abiertos);

insert into public.monthly_category_totals
       (user_id, month_id, category_id, total_amount, is_manual_summary)
select x.user_id, x.month_id, x.category_id, sum(x.amount), false
  from public.transactions x
 where x.month_id in (select id from meses_abiertos)
   and not exists (select 1
                     from public.monthly_category_totals y
                    where y.month_id = x.month_id
                      and y.category_id = x.category_id
                      and y.is_manual_summary)
 group by x.user_id, x.month_id, x.category_id;
"""


def bloque_verificacion_final() -> str:
    """Las dos invariantes, comprobadas antes del `commit`.

    Van acá adentro y no en un chequeo mío de después a propósito: si
    alguna falla, la excepción revierte la unión entera y la base queda
    como estaba. Descubrirlo mirando la pantalla después ya sería tarde.

    1. **Aislamiento entre cuentas.** Ninguna fila puede apuntar a un mes
       o a una categoría de otra cuenta. Es lo que rompería un
       `on conflict (id)` pelado, y es la única exigencia de seguridad que
       no se negocia.
    2. **Coherencia de los meses abiertos.** Los totales guardados tienen
       que dar lo mismo que la suma de sus movimientos. Si no dan, el
       recálculo no hizo lo que dice hacer.
    """
    return """
-- ═══════════ verificación, antes de confirmar ═══════════
do $$
declare n bigint;
begin
  select count(*) into n from (
    select 1 from public.transactions t
      join public.categories c on c.id = t.category_id where c.user_id <> t.user_id
    union all select 1 from public.transactions t
      join public.months m on m.id = t.month_id where m.user_id <> t.user_id
    union all select 1 from public.monthly_category_totals x
      join public.categories c on c.id = x.category_id where c.user_id <> x.user_id
    union all select 1 from public.monthly_category_totals x
      join public.months m on m.id = x.month_id where m.user_id <> x.user_id
    union all select 1 from public.category_dues d
      join public.categories c on c.id = d.category_id where c.user_id <> d.user_id
  ) cruzadas;
  if n > 0 then
    raise exception 'aislamiento roto: % filas apuntan a datos de otra cuenta', n;
  end if;
end $$;

do $$
declare r record;
begin
  for r in select m.id, m.year, m.month, m.income_total, m.expense_total,
                  coalesce(sum(case when x.transaction_type = 'income'  then x.amount end), 0) as ingresos,
                  coalesce(sum(case when x.transaction_type = 'expense' then x.amount end), 0) as gastos
             from public.months m
             left join public.transactions x on x.month_id = m.id
            where m.status = 'open'
            group by m.id, m.year, m.month, m.income_total, m.expense_total
           having m.income_total  <> coalesce(sum(case when x.transaction_type = 'income'  then x.amount end), 0)
               or m.expense_total <> coalesce(sum(case when x.transaction_type = 'expense' then x.amount end), 0) loop
    raise exception 'el mes abierto %-% (id %) no cierra: guardado ing % gas %, movimientos ing % gas %',
      r.year, r.month, r.id, r.income_total, r.expense_total, r.ingresos, r.gastos;
  end loop;
end $$;
"""


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Arma el SQL que une el export de la versión anterior con lo que hay en Contabo."
    )
    ap.add_argument("--entrada", type=Path, default=ENTRADA)
    ap.add_argument("--salida", type=Path, default=SALIDA)
    ap.add_argument(
        "--todas-las-cuentas",
        action="store_true",
        help=f"trae también las cuentas {DOMINIO_DESCARTABLE} del export; por defecto quedan afuera",
    )
    ap.add_argument(
        "--sin-cuenta",
        action="append",
        default=[],
        metavar="CORREO",
        help=(
            "deja esta cuenta afuera de la unión; se puede repetir. "
            "Para cuando la versión de Contabo ya es la buena y el export sólo "
            "la empeoraría: ni una fila suya se nombra en el SQL"
        ),
    )
    args = ap.parse_args()

    if not args.entrada.exists():
        raise SystemExit(f"no existe {args.entrada}")

    datos = leer_export(args.entrada)

    todos = datos.get("auth_users", [])
    if not todos:
        raise SystemExit("el export no trae la tabla de usuarios")
    if args.todas_las_cuentas:
        elegidos = todos
    else:
        elegidos = [u for u in todos if not u["email"].lower().endswith(DOMINIO_DESCARTABLE)]

    # Las que Gustavo pidió dejar afuera. Se comprueba que cada una exista
    # en el export: si se escribió mal el correo, la cuenta entraría igual
    # y el aviso llegaría tarde.
    excluidas = {c.strip().lower() for c in args.sin_cuenta if c.strip()}
    if excluidas:
        presentes = {u["email"].lower() for u in todos}
        faltan = excluidas - presentes
        if faltan:
            raise SystemExit(
                "estas cuentas no están en el export, revisá cómo se escriben: "
                + ", ".join(sorted(faltan))
            )
        elegidos = [u for u in elegidos if u["email"].lower() not in excluidas]

    if not elegidos:
        raise SystemExit("el export no trae ninguna cuenta para unir")

    uids = {u["id"] for u in elegidos}

    partes: list[str] = []
    resumen: list[tuple[str, int, int]] = []
    con_filas: set[str] = set()
    for t in TABLAS:
        filas = datos.get(t.clave, [])
        mias = (
            elegidos
            if t.clave == "auth_users"
            else [f for f in filas if f.get(t.dueno) in uids]
        )
        resumen.append((t.tabla, len(filas), len(mias)))
        if not mias:
            continue
        con_filas.add(t.clave)

        staging, columnas = bloque_staging(t, mias)
        bloque = [f"\n-- ═══════════ {t.tabla} · {len(mias)} filas ═══════════\n", staging]
        if t.clave == "auth_users":
            bloque.append(bloque_choque_unico("auth.users", "auth_users", "email"))
        if t.clave == "profiles":
            bloque.append(bloque_choque_unico("public.profiles", "profiles", "username"))
        if t.padres:
            bloque.append(bloque_padres_completos(t))
        if t.contenido:
            bloque.append(bloque_mapa_por_contenido(t))
        elif t.serial:
            bloque.append(bloque_mapa(t))
        bloque.append(bloque_union(t, columnas))
        partes.append("".join(bloque))

    seriales = [t for t in TABLAS if t.serial]

    # Estas listas salen de `TABLAS`, escrita arriba en este archivo: no
    # salen de la entrada ni de la línea de comando, así que no hay nada
    # que un dato pueda inyectar acá.
    setvals = "\n".join(
        f"select setval('{t.secuencia}', "
        f"coalesce((select max(id) from {t.tabla}), 1), "
        f"(select exists(select 1 from {t.tabla})));"
        for t in seriales
    )
    apagar = "\n".join(f"alter table {tb} disable trigger {tg};" for tb, tg in TRIGGERS_FECHA)
    prender = "\n".join(f"alter table {tb} enable trigger {tg};" for tb, tg in TRIGGERS_FECHA)

    informe = "\nunion all ".join(
        f"select '{t.tabla}' as tabla, m.motivo, count(*) as filas "
        f"from map_{t.corto} m group by 1, 2"
        for t in seriales
        if t.clave in con_filas
    )

    cuentas = "\n".join(f"--   {u['email']}" for u in sorted(elegidos, key=lambda x: x["email"]))

    sql = f"""-- Unión de los datos de la versión anterior con los de Contabo · F20-T20
-- Generado por scripts/unir_datos_anteriores.py · NO editar a mano.
--
-- Cuentas que entran: {len(elegidos)}
{cuentas}
--
-- Cada fila se reemplaza si ya está y se agrega si no está. Lo que no
-- viene en el export no se toca.
--
-- Hay UN SOLO `delete` en todo el archivo, al final: las filas
-- automáticas de `monthly_category_totals` de los meses abiertos, que se
-- rehacen desde cero igual que cuando alguien guarda un movimiento desde
-- la pantalla. Las manuales —los meses consolidados— no se tocan.
--
-- Una sola transacción: si algo falla, no queda ni una fila a medias.
\\set ON_ERROR_STOP on
begin;

-- El trigger crea un perfil y 21 categorías por cada usuario nuevo. Con
-- los datos reales eso choca: el perfil ya viene en el export.
alter table auth.users disable trigger {TRIGGER_USUARIO};

-- Y estos pisan `updated_at` con now() en cada update, así que la fecha
-- del origen se perdería y la verificación daría diferencias falsas.
{apagar}
{"".join(partes)}{bloque_recalcular()}
-- Las secuencias quedan en el max(id) real, ya sin el adelanto que hizo
-- falta durante la carga. Sin esto, el primer movimiento que alguien
-- cargue desde la pantalla pide un id que ya existe y falla.
{setvals}

{prender}
alter table auth.users enable trigger {TRIGGER_USUARIO};
{bloque_verificacion_final()}

-- Qué pasó con cada fila, antes de confirmar.
{informe}
order by 1, 2;

commit;
"""

    args.salida.write_bytes(sql.encode("utf-8"))

    print(f"{'tabla':34} {'en el export':>13} {'entran':>8}")
    print("-" * 58)
    for tabla, total, entran in resumen:
        print(f"{tabla:34} {total:>13} {entran:>8}")
    print()
    for u in sorted(elegidos, key=lambda x: x["email"]):
        print(f"  cuenta: {u['email']}")
    for correo in sorted(excluidas):
        print(f"  AFUERA por pedido: {correo}")
    de_prueba = sum(
        1 for u in todos if u["email"].lower().endswith(DOMINIO_DESCARTABLE)
    ) * (0 if args.todas_las_cuentas else 1)
    if de_prueba:
        print(
            f"\n  {de_prueba} cuentas {DOMINIO_DESCARTABLE} quedaron afuera"
            " (--todas-las-cuentas las trae)"
        )
    print(f"\nescrito: {args.salida}  ({len(sql):,} caracteres)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
