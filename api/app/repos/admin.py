"""Las consultas del administrador · F22-T02.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

ACÁ ESTÁ LA ÚNICA CONSULTA DEL PROYECTO QUE MIRA TODAS LAS CUENTAS, y
por eso este archivo existe separado de los demás repositorios en vez
de ser una función más en `profiles.py`.

Lo que la hace tolerable no es un permiso: es lo que devuelve.
**Cuenta filas y mira fechas. Nunca suma un importe, nunca lee una
descripción, nunca nombra una categoría.** Un `count(*)` sobre los
movimientos de alguien dice si la aplicación le sirve; `sum(amount)`
diría cuánto gana. La diferencia entre las dos cosas es toda la Fase
22, y está acá, en el SQL.

Si alguna vez hace falta agregar algo, la pregunta es: ¿esto se lo
contarías a la persona si te preguntara qué ve el administrador de su
cuenta? Si la respuesta no es un sí tranquilo, no va.
"""

from __future__ import annotations

import datetime as dt
from dataclasses import dataclass
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session


@dataclass(frozen=True)
class Cuenta:
    """Lo que el administrador sabe de una cuenta. Nada más que esto."""

    id: str
    email: str
    username: str
    display_name: str | None
    activa: bool
    es_admin: bool
    alta: dt.datetime
    ultimo_ingreso: dt.datetime | None
    ultimo_movimiento: dt.date | None
    movimientos: int
    meses: int
    categorias: int
    pide_clave: bool


# Una sola consulta y no siete: con seis cuentas da igual el plan, pero
# seis consultas por cuenta son treinta y seis viajes y un `n+1` que
# después nadie entiende de dónde salió.
_CUENTAS = text(
    """
    select
      p.id::text                                as id,
      u.email                                   as email,
      p.username                                as username,
      p.display_name                            as display_name,
      p.active                                  as activa,
      p.is_admin                                as es_admin,
      p.created_at                              as alta,
      -- CUÁNDO ENTRÓ POR ÚLTIMA VEZ, sacado de `refresh_tokens` y no
      -- de `profiles.last_login_at`, que nadie escribe nunca.
      --
      -- Se podría empezar a escribir esa columna en el login, pero eso
      -- sería agregarle una escritura al camino por el que entra todo
      -- el mundo, y el administrador no vale ese riesgo. Cada ingreso
      -- deja una fila acá: el token más nuevo ES la última vez que
      -- alguien entró con esa cuenta, y leerlo no toca nada.
      (select max(r.created_at) from refresh_tokens r where r.user_id = p.id)
                                                as ultimo_ingreso,
      (select max(t.transaction_date) from transactions t where t.user_id = p.id)
                                                as ultimo_movimiento,
      (select count(*) from transactions t where t.user_id = p.id)
                                                as movimientos,
      (select count(*) from months m where m.user_id = p.id)
                                                as meses,
      (select count(*) from categories c where c.user_id = p.id and c.active)
                                                as categorias,
      exists (select 1 from password_requests r
               where r.user_id = p.id and r.state = 'pendiente')
                                                as pide_clave
    from profiles p
    join auth.users u on u.id = p.id
    """
)


def _fila(f: Any) -> Cuenta:
    return Cuenta(
        id=f.id,
        email=f.email,
        username=f.username,
        display_name=f.display_name,
        activa=f.activa,
        es_admin=f.es_admin,
        alta=f.alta,
        ultimo_ingreso=f.ultimo_ingreso,
        ultimo_movimiento=f.ultimo_movimiento,
        movimientos=f.movimientos,
        meses=f.meses,
        categorias=f.categorias,
        pide_clave=f.pide_clave,
    )


def listar(sesion: Session) -> list[Cuenta]:
    """Todas las cuentas. Las que piden contraseña, primero.

    Después, las que más movimientos tienen: la lista se lee de arriba
    hacia abajo y lo primero tiene que ser lo que pide atención.
    """
    filas = sesion.execute(
        text(str(_CUENTAS) + " order by pide_clave desc, movimientos desc, alta asc")
    ).all()
    return [_fila(f) for f in filas]


def una(sesion: Session, user_id: str) -> Cuenta | None:
    """Una cuenta, o `None`."""
    fila = sesion.execute(
        text(str(_CUENTAS) + " where p.id = cast(:id as uuid)"), {"id": user_id}
    ).first()
    return _fila(fila) if fila else None


@dataclass(frozen=True)
class Resumen:
    """El estado del conjunto, sin nombrar a nadie."""

    cuentas: int
    activas: int
    con_datos: int
    movieron_7: int
    movieron_30: int
    movimientos: int
    pedidos: int
    altas: list[tuple[str, int]]


def resumen(sesion: Session, hoy: dt.date) -> Resumen:
    """Los números de arriba de la pantalla.

    `movieron_7` y `movieron_30` son la diferencia entre «se registró»
    y «la usa», que es la única pregunta que el administrador existe
    para contestar.
    """
    f = sesion.execute(
        text(
            """
            select
              (select count(*) from profiles)                      as cuentas,
              (select count(*) from profiles where active)         as activas,
              (select count(distinct user_id) from transactions)   as con_datos,
              (select count(distinct user_id) from transactions
                 where transaction_date >= :d7)                    as movieron_7,
              (select count(distinct user_id) from transactions
                 where transaction_date >= :d30)                   as movieron_30,
              (select count(*) from transactions)                  as movimientos,
              (select count(*) from password_requests
                 where state = 'pendiente')                        as pedidos
            """
        ),
        {"d7": hoy - dt.timedelta(days=7), "d30": hoy - dt.timedelta(days=30)},
    ).one()

    altas = sesion.execute(
        text(
            """
            select to_char(date_trunc('month', created_at), 'YYYY-MM') as mes,
                   count(*) as n
              from profiles
             where created_at >= date_trunc('month', cast(:desde as date))
             group by 1 order by 1
            """
        ),
        {"desde": hoy - dt.timedelta(days=185)},
    ).all()

    return Resumen(
        cuentas=f.cuentas,
        activas=f.activas,
        con_datos=f.con_datos,
        movieron_7=f.movieron_7,
        movieron_30=f.movieron_30,
        movimientos=f.movimientos,
        pedidos=f.pedidos,
        altas=[(a.mes, a.n) for a in altas],
    )


# ===================================================================
#  La cola de contraseñas
# ===================================================================


def anotar_pedido(sesion: Session, user_id: str) -> None:
    """Deja constancia de que esa cuenta pidió cambiar su contraseña.

    Si ya tenía uno pendiente no agrega otro: diez clics en el botón
    tienen que ser un aviso, no diez.
    """
    sesion.execute(
        text(
            """
            insert into password_requests (user_id)
            select cast(:id as uuid)
             where not exists (
               select 1 from password_requests
                where user_id = cast(:id as uuid) and state = 'pendiente')
            """
        ),
        {"id": user_id},
    )


def cerrar_pedidos(sesion: Session, user_id: str, estado: str) -> int:
    """Marca los pendientes de esa cuenta. Devuelve cuántos."""
    resultado = sesion.execute(
        text(
            """
            update password_requests
               set state = :estado, attended_at = now()
             where user_id = cast(:id as uuid) and state = 'pendiente'
            """
        ),
        {"id": user_id, "estado": estado},
    )
    return int(resultado.rowcount or 0)  # type: ignore[attr-defined]
