# Epic Wallet 3.1 — resumen de la versión que está funcionando

**Qué es esto.** El punto de partida de cualquier sesión nueva. Dice qué es la
aplicación, dónde está, cómo está hecha, qué datos tiene adentro, cómo se
publica un cambio y qué sigue abierto — para no tener que reconstruirlo leyendo
el historial de conversaciones ni el roadmap entero.

**Qué NO es.** No manda sobre nada. Los que mandan siguen siendo
`01_Documento_General.md` (qué hace), `02_Documento_Tecnico.md` (cómo),
`03_Roadmap.md` (qué sigue) y `.claude/skills/epic-wallet-ui/SKILL.md` (la
interfaz). **Si algo de acá los contradice, ganan ellos y esto está
desactualizado.** Cuando una tarea cambie algo que este resumen afirma, se
corrige acá en la misma tarea.

**Cómo se lee.** Primero esto. Después, sólo el documento que la tarea
necesite: la skill si toca pantalla, el Técnico si toca datos o API, el General
si toca una regla financiera.

Escrito el 2026-11-29, cerrando F20-T22.

---

## 1 · Qué es la 3.1

La misma aplicación de siempre —gestión financiera personal, reemplazo de un
Excel de varios años, web responsive + PWA, **prioridad celular**— corriendo
**en un servidor propio**, con los datos reales adentro, usándose todos los
días.

**3.1 es el nombre de este estado**, no una versión en el código: es el punto
donde el traslado terminó, los datos entraron y se verificaron, la interfaz se
rehízo entera y todo lo que venía arrastrándose quedó resuelto. Lo anterior a
esto fue camino; de acá en adelante son mejoras sobre algo que ya funciona.

**La versión anterior está migrada y queda fuera de este proyecto.** Nada en
esta carpeta se conecta a otra cosa que no sea Contabo, ni para leer. Si una
respuesta pareciera necesitar mirarla, la respuesta es que no.

**Escala real: pocos usuarios conocidos**, cada uno con sus datos. No es un
producto público. Toda decisión se toma a esa escala: **lo simple gana**.

---

## 2 · Dónde vive y cómo se publica

| | |
|---|---|
| URL | `https://13-140-36-93.sslip.io` (TLS de Let's Encrypt, lo renueva Caddy) |
| Servidor | VPS de Contabo, `13.140.36.93` · `ssh jarvis-vps` · 4 vCPU · 7,8 GB |
| Carpeta | `/opt/epic-wallet` |
| Proxy | Caddy en `/opt/edge/`, dueño único de 80 y 443, compartido con Jarvis |
| Convive con | **Jarvis**: base propia, red propia, volumen propio. No se tocan |
| Entornos | **Uno solo.** No hay previews por rama |

Tres servicios en el compose. **Ninguno publica puertos**: a la base la ve sólo
la API, por la red interna.

| Servicio | Qué hace |
|---|---|
| `db` | Postgres 17 en Docker, volumen propio, **un solo esquema (`public`)** |
| `api` | FastAPI con uvicorn |
| `web` | compila Tailwind, copia `web/` al volumen que sirve Caddy y **termina** |

### Publicar un cambio

```bash
ssh jarvis-vps
cd /opt/epic-wallet
git pull && docker compose up -d --build
curl -s https://13-140-36-93.sslip.io/api/health
```

**Si el cambio es sólo de frontend**, alcanza `docker compose up --build web`:
es un contenedor efímero que compila y sale. El `app.css` compilado **está
gitignorado**: se genera en el servidor, no se commitea.

---

## 3 · Las reglas que no se pueden romper

Las de siempre, juntas. Cada una está desarrollada en el General o el Técnico.

- **Las dos naturalezas de mes.** Un mes `open` saca sus totales de
  `transactions`; uno `historical`, de sus propios campos, y devuelve
  **`transactions: null`** — distinto de `[]`. Nunca se inventan movimientos
  para un mes consolidado.
- **Aislamiento entre cuentas.** `user_id` en toda consulta **y RLS activo y
  forzado** en cada tabla de datos, incluidas las nuevas. Es la única exigencia
  de seguridad que no se negocia.
- **Importes en `numeric(14,2)`** en la base y `Decimal` en Python. Nunca
  `float`. El frontend **sólo formatea, nunca calcula**.
- **Una sola llamada para el tablero** (`GET /api/dashboard`), por debajo de
  400 ms.
- **Tasa de ahorro con ingresos en cero devuelve `null`**, no un error ni una
  división.
- **Comprar una inversión no es un gasto** y no cambia el patrimonio neto:
  mueve su composición.
- **Ningún color escrito a mano.** Todo sale de `web/src/styles/tokens.css`.
- **Los datos reales no se tocan.** Ningún fix, migración ni script corre
  `DELETE`, `TRUNCATE` o `DROP` contra la base real sin explicar antes qué se
  borra y esperar confirmación explícita — nunca como efecto secundario de otra
  cosa. No aplica a lo que la aplicación ya permite desde la interfaz.
- **La máquina de desarrollo no puede alcanzar ninguna base real.** Acá
  `DATABASE_URL` va **vacía a propósito**: `migrations/env.py` aborta con un
  mensaje claro en vez de conectarse a algo que nadie decidió.
- **Las herramientas de la carpeta son las de la carpeta.** Si `pip -V` o
  `alembic` nombran otro proyecto, **se frena**.

---

## 4 · Qué datos hay adentro

Al 2026-11-29, cuatro cuentas reales. Las diez cuentas `@example.com` que eran
residuo de pruebas viejas **no entraron nunca** al servidor propio.

| Cuenta | Movimientos | Meses | Categorías | Inversiones |
|---|---|---|---|---|
| Gustavo | 116 | 5 | 31 | 13 |
| Nélida | 63 | 1 | 23 | — |
| Diego | — | 1 | 21 | — |
| Sergio | — | 1 | 21 | — |

Las 21 categorías de una cuenta nueva las crea el trigger
`al_crear_usuario_public` al insertarse la fila en `auth.users`, junto con su
perfil. **Cualquier carga masiva tiene que apagarlo** o inventa un perfil y 21
categorías por usuario importado.

Los datos entraron en F19 verificados **campo por campo** contra el origen
(cero diferencias reales en 405 filas) y se completaron en F20-T20 con lo que
se había seguido cargando del otro lado.

---

## 5 · Cómo está hecha

### Backend

Python 3.12 · FastAPI · SQLAlchemy 2.0 · Alembic. Capas estrictas:
**`routers` → `services` → `repos` → `core`**. Todo cálculo financiero es una
**función pura** en `services/calc.py`.

```
api/app/
  routers/   auth categories dashboard dues health investments me
             months patrimony respaldo settings transactions
  services/  calc dashboard months transactions categories dues
             investments patrimony respaldo sesiones settings
             vencimientos prices/
  repos/     uno por tabla
  core/      config db security claves errors respaldos
             categorias_iniciales
  models/    uno por tabla
  cli.py     `python -m app.cli recuperar <email>`
```

**Trece tablas**, con las **nueve de datos de usuario** bajo RLS activo y
forzado, cada una con su política:

```
auth.users
public.profiles  categories  months  transactions  monthly_category_totals
       investments  liabilities  app_settings  category_dues
       refresh_tokens  password_resets  alembic_version
```

**Catorce migraciones** en `migrations/versions/`. Las migraciones son además
**la fuente autoritativa de los `GRANT`** — importa para el punto 7.

### Frontend

HTML + **Tailwind v4** + JavaScript ES2022 con módulos nativos. **Sin React,
sin bundler.** Gráficos en SVG propio, sin librería. Una página, enrutado por
hash, 53 módulos en `web/src/js/`.

Siete vistas y cuatro pantallas de cuenta:

```
#/inicio  #/movimientos  #/historial  #/vencimientos
#/inversiones  #/patrimonio  #/config
#/login  #/registro  #/recuperar  #/nueva-clave
```

Cosas del frontend que se rompen fácil si no se saben:

- **`router.js` es el único que decide qué vista está activa.** Nadie lee la
  ruta del DOM ni del hash: se escucha el evento `epic:ruta`. Para navegar se
  llama `navegar(id)`.
- **La lista de secciones vive en `nav.js`** y la leen las dos barras y el
  enrutador. Nunca se escribe una pestaña a mano en el HTML.
- **Todo dato del servidor pasa por `esc()`** antes de entrar en una plantilla.
- **Ninguna vista inventa un número**: los de ejemplo están en
  `datos-muestra.js`, como strings ya formateados.
- **Cada vista implementa los cuatro estados** (cargando, error, vacío, mes
  consolidado) con `components/estados.js`. Nunca una pantalla en blanco.

### Autenticación

Propia, en FastAPI. Sin proveedor externo y **sin correo, a propósito**.

- JWT firmado **ES256** con el par de claves del proyecto; se verifica con la
  pública. La privada se generó dentro del servidor y no salió de ahí.
- Token de acceso de 1 hora. **Token de renovación rotatorio** de 30 días,
  guardado hasheado, con **familia**: si uno ya usado reaparece se corta la
  cadena entera.
- Contraseñas con **bcrypt**, que es lo que permitió importar los hashes sin
  que nadie restableciera nada.
- **Una sola renovación en vuelo** en `auth.js`, y no es una optimización: con
  tokens rotatorios, dos simultáneas hacen que el servidor tome la segunda por
  robada y corte la sesión.
- Recuperar contraseña: `docker compose exec api python -m app.cli recuperar
  <email>` imprime un link de un solo uso, 30 minutos, contra `#/nueva-clave`.
  **El enlace no se canjea por una sesión**: sirve para una sola cosa y se
  quema en esa misma petición.
- Ningún mensaje de error revela si un correo tiene cuenta. Ni el texto ni el
  reloj.

`auth.uid()` es una función nuestra que lee el mismo GUC
`request.jwt.claims` que setea `core/db.py`. Por eso **las políticas RLS no se
tocaron nunca** al salir del proveedor anterior.

---

## 6 · Respaldos: lo que funciona y el agujero conocido

| | |
|---|---|
| Diario | `cron` a las 3:15 hora argentina (`CRON_TZ`), log en `/var/log/epic-wallet-respaldo.log` |
| Retención | 7 diarios · 4 semanales · 6 mensuales |
| Verificación | el script **abre el dump que acaba de escribir y lista sus tablas**; si no abre, lo borra y falla |
| Copia afuera | la PC de Gustavo **tira** del servidor a las 8:00 → `D:\Respaldos\Epic_Wallet` |
| Restauración | `scripts/restaurar.sh`, probada de verdad; para la base real pide `--sobre-la-real` **y** el nombre a mano |
| Portón | `migrations/env.py` se niega a migrar sin constancia verificada **de las últimas 3 horas** |
| Aviso | `/api/health` informa `last_backup` y avisa pasadas 48 h; `revisar_respaldo.ps1` lo hace visible de tres formas |

**El agujero, abierto y anotado como F20-T21:** `respaldo.sh` hace el `pg_dump`
con `--no-privileges` y `restaurar.sh` restaura igual, así que **ningún archivo
de `respaldos/` guarda un solo `grant`**. Una restauración deja la base con
todos los datos y la aplicación ciega: la API se conecta como `epic` pero hace
`set local role authenticated` para que RLS actúe, y ese rol queda sin
permisos. `/api/health` sigue dando 200 porque su consulta no toca esas tablas.
Pasó de verdad el 2026-11-29 y se repuso a mano con lo que dan las
migraciones. **Son dos líneas y no se tocaron porque es el sistema de
respaldos: se arregla cuando Gustavo lo diga.**

### Migrar la base: el procedimiento es lo que protege los datos

Hay un solo esquema, así que **una migración toca los datos reales**.

```bash
# 1 · respaldo primero, y verificar que el archivo tiene algo adentro
./scripts/respaldo.sh && ls -lh respaldos/
# 2 · generar y REVISAR el archivo a mano
DB_SCHEMA=public APP_ENV=production alembic revision --autogenerate -m "..."
# 3 · aplicar
DB_SCHEMA=public APP_ENV=production alembic upgrade head
# 4 · verificar con /api/health, y recién entonces publicar el código
```

`DB_SCHEMA` y `APP_ENV` van explícitos porque `migrations/env.py` los exige.
Toda migración lleva su `downgrade` escrito y revisado. **Respaldo → migrar →
publicar, nunca al revés.**

---

## 7 · La interfaz

Sistema **«Neumorfismo»**, de F20-T01 en adelante. Reemplazó a «Vidrio
Grafito», que está en el historial de Git y no vuelve.

**`.claude/skills/epic-wallet-ui/SKILL.md` y
`.claude/skills/epic-wallet-ux/SKILL.md` se cargan ANTES de tocar cualquier
HTML, CSS o JS de interfaz, las dos.** La primera dice cómo se ve una pieza; la
segunda, de F21 en adelante, si la pieza tiene que estar ahí, cuántos toques
cuesta llegar y qué entiende alguien que no construyó la aplicación. Una
pantalla puede cumplir cada token de la primera y ser igual inusable.

No es una sugerencia. En la de interfaz están los tokens, la gramática del
relieve, la escala tipográfica, cada componente y las reglas de los gráficos,
cada una con el motivo por el que existe; en la de experiencia, el presupuesto
de toques por tarea, qué control es propio y qué se delega al sistema, los
estados de primera vez y el vocabulario. Lo que sigue es sólo para saber qué
esperar del estilo.

| Tema | 60% material | 30% dato y acción | 10% señal |
|---|---|---|---|
| claro | Gallery Stone `#f4f3f0` | Jet Black `#1f2227` | Rocket Orange `#d9480f` |
| oscuro | Raven Black `#191c21` | Pewter Grey `#8d949d` | Molten Orange `#ff6a1f` |

Las cinco que más fácil se deshacen sin querer:

1. **Todo va levantado. Hundido es sólo donde entra la mano** — un campo, un
   combo, el surco de un control, un botón apretado.
2. **La forma de una tarjeta la decide la clase de dato, no la pantalla** —
   maciza si es una dirección de la plata, material si es un saldo.
3. **El aire lateral de un gráfico que se desplaza se hace con borde
   transparente, no con relleno**, y esa pieza renuncia al canto iluminado.
4. **Un evento de arranque tiene que poder consultarse, no sólo escucharse** —
   el que llega tarde se queda sin datos para siempre.
5. **La punta redondeada de una barra va del lado que crece** — la negativa es
   plana contra el cero y redonda abajo.

Y el color significa, no decora: verde/rojo para el importe de un movimiento,
**azul sólo para el ahorro**, y el naranja de la señal sólo en egreso, alerta,
vencimiento y borrar — con dos excepciones escritas (el botón flotante y la
acción principal del acceso).

---

## 8 · Qué se testea y qué no

Se testea **lo que da un número o protege un dato**: `services/calc.py`, el
recálculo del mes, los casos borde (ingresos en cero, mes vacío), y que una
cuenta no vea los datos de otra.

**No se testea** la estructura del HTML, los tokens de CSS, el contraste, el
despliegue ni el contenido de la documentación. Eso se verifica **mirando la
pantalla en el celular**.

> Criterio para el futuro: *si el test falla, ¿me enteré de algo que la
> pantalla no me hubiera mostrado?* Si no, el test no se escribe. **No hay
> exigencia de cobertura.**

```bash
npm test               # 689 de frontend, corren en esta máquina
pytest                 # necesita una Postgres local (ver abajo)
ruff check . && mypy .
npm run build          # compila Tailwind a web/public/app.css
npm run dev            # Tailwind en modo watch
```

**`pytest` entero no corre en esta máquina sin levantar la base local**:
`tests/api/` necesita `TEST_DATABASE_URL` y, sin ella, ni siquiera colecta
—`docker compose -f docker-compose.yml -f docker-compose.desarrollo.yml up -d
db` y crear `epic_wallet_test`—. Sin eso, `pytest --ignore=tests/api` colecta
257. En el servidor la batería completa corre con
`scripts/pruebas_en_el_servidor.sh`, contra `epic_wallet_test` y con una copia
del repositorio **sin el `.env`**: desde ahí no hay forma de alcanzar la base
real.

**Las pruebas nunca tocan un servidor de verdad.** `conftest.py` vacía las
credenciales antes de que se importe la aplicación, y las pruebas se niegan a
correr si el nombre de la base no dice que es de pruebas.

---

## 9 · Cómo se trabaja

1. **Una tarea del roadmap a la vez.** Ninguna tarea se ejecuta sin estar
   escrita primero en `03_Roadmap.md`. No se adelantan fases.
2. **Dentro de la tarea: cálculo → backend → frontend.** Funciones puras con
   sus tests, después el endpoint, después la interfaz.
3. **Se para y se espera.** Al terminar: publicar en Contabo, decirle a Gustavo
   **qué tocar y qué tendría que ver**, y **detenerse ahí**. La tarea queda en
   `- [~]` y pasa a `- [x]` **sólo cuando él lo dice**.
4. **Gustavo prueba en Contabo, desde el celular.** Las pruebas automáticas
   corren contra la base local. Son dos cosas distintas y no se confunden.
5. **Un respaldo por tarea, antes de empezar**, si toca la base o los datos.
   Uno solo, antes del primer cambio.
6. **Escribir corto.** Las entradas del roadmap son «qué hacer» y «cómo se
   verifica». Sin ensayos.

Commits: `tipo(F0X-TYY): descripción en minúscula` — `feat`, `fix`, `docs`,
`chore`, `merge`.

**Convenciones.** Tablas y columnas **en inglés** `snake_case`; **el resto del
código —funciones, clases, variables, docstrings— en español**. Textos visibles
y documentación en español, **voseo argentino**. Importes en pesos con
`tabular-nums`. Zona de presentación `America/Argentina/Buenos_Aires`.

---

## 10 · Estado del roadmap

| Fases | Qué dejaron | Estado |
|---|---|---|
| **0 – 13** | La aplicación entera: estilo, cuentas, meses, movimientos, indicadores, gráficos, histórico, patrimonio, inversiones, escritorio, vencimientos | construidas |
| **14** | Repositorio y documentación propios | cerrada |
| **15** | El servidor, el proxy compartido, el compose | cerrada |
| **16** | El esquema sin proveedor externo, pruebas contra base local | cerrada |
| **17** | Autenticación propia, de punta a punta | cerrada |
| **18** | Respaldos, copia afuera, restauración probada, portón | cerrada salvo T05 (en pausa) y T06 (`[~]`) |
| **19** | Los datos reales y el corte | cerrada |
| **20** | Interfaz y funciones nuevas | en curso, todo en `[~]` |
| **21** | **Experiencia de uso — acá se trabaja hoy** | abierta el 2026-12-05 |

**La tabla «Resumen de fases» del roadmap quedó vieja** (dice «en curso» de la
14 y «pendiente» de la 15 a la 19): el estado real es tarea por tarea, en las
marcas de cada entrada. Vale la de acá.

### Lo que está abierto, con nombre

- **F21-T01 a T08 · la Fase 21 entera**, abierta el 2026-12-05: la auditoría de
  experiencia de `06_Mejoras_de_Experiencia.md`, ocho tareas que se publican
  solas. T01 —los datos que no eran de nadie, y el avatar, que no navegaba a
  ninguna parte— es la única hecha hasta ahora. **Sólo T02 toca la base**
  (nombre y apellido en `profiles`). Y **toda tarea visual de la fase se mira en
  un mockup de tres versiones antes de implementarse**: está en la cabecera de
  la fase, en el roadmap.
- **F20-T21 · Los respaldos no guardan los permisos.** El del punto 6. Lo único
  pendiente que puede doler.
- **F20-T01 a T22 en `- [~]`**: implementadas y publicadas, esperando el visto
  bueno de Gustavo. Las aprueba él, no se tachan solas.
- **F18-T05 · registro de cambios fila por fila** — en pausa por decisión suya.
- **F18-T06 · aviso cuando el respaldo no pasó** — implementado, en `[~]`.
- **F12-T03** — abierta a propósito: se llena con lo que Gustavo encuentre
  usando la aplicación.
- **De la 3.0 vieja, todavía sin retomar**: F12-T05, F12-T06, F13-T01, F13-T02
  y F13-T03 figuran `[ ]` pero **ya están implementadas** (entraron durante la
  Fase 20); lo que falta es la aprobación.
- **Deudas chicas anotadas**: la tabla de meses toca los bordes a mitad de
  scroll; el icono de pollería es flojo; el área táctil del conmutador quedó en
  40 px por pedido explícito; `enlace-correo.js` conserva un camino inerte.
- **`04_Migracion_a_Contabo.md` ya cumplió** y está marcado para borrarse.
  Sigue ahí: se borra cuando Gustavo lo diga.

---

## 11 · Las trampas que ya costaron tiempo

Cada una se pagó una vez. No hay motivo para pagarla dos.

- **Un `var()` sin definir no avisa.** El navegador descarta la declaración
  entera en silencio. Al agregar un token, **comprobar que quedó en el
  archivo**, no que el reemplazo «se ejecutó».
- **El `id` no identifica una fila entre dos bases que siguieron escribiendo.**
  Las dos numeran en paralelo y llegan al mismo número. Una fila se reconoce por
  su **clave natural**; en `transactions`, que no tiene, por el contenido
  entero emparejado **uno a uno por orden**. Esto borró cuatro movimientos
  reales en F20-T20.
- **Un respaldo no guarda los permisos.** Punto 6.
- **El `.venv` de esta carpeta fue una copia del de otro proyecto**, y sus
  lanzadores —`pip`, `pytest`, **`alembic`**— ejecutaban el intérprete del otro.
  Si alguna vez vuelven a nombrar otra carpeta, se frena.
- **Los totales guardados de un mes y sus movimientos pueden desincronizarse**
  en cualquier carga de datos: un mes `open` saca sus totales de
  `transactions`, así que después de importar hay que **recalcular** con la
  fórmula de `services/transactions.py`.
- **Las secuencias.** Sin un `setval` después de una carga, el primer
  movimiento nuevo pide un id que ya existe — y no se ve hasta que alguien
  intenta guardar.
- **Una columna `jsonb` que guarda un string** necesita las comillas: mirando
  el valor no hay forma de distinguir un texto de una cadena JSON, la
  diferencia la tiene el esquema.
- **Un aislamiento en verde que no sabe fallar no prueba nada.** Se verificó
  rompiendo a propósito una política y comprobando que las pruebas se pusieran
  rojas.
- **`docker compose exec -T` se come la entrada estándar**: un script invocado
  por una tubería se come sus propias líneas sin dar error.
- **La escala del texto de los gráficos** la fija `ajustarEscala()` midiendo el
  dibujo ya renderizado: **el tamaño en pantalla es el del token**, en
  cualquier ancho. Subir el piso de ancho de un gráfico no agranda la letra —la
  documentación decía lo contrario hasta F20-T22.

---

## 12 · Mapa rápido de archivos

```
CLAUDE.md                        las reglas de esta carpeta
README.md                        puesta en marcha y publicación
documentacion/
  01_Documento_General.md        QUÉ hace · el modelo financiero
  02_Documento_Tecnico.md        CÓMO · stack, datos, API, estilo
  03_Roadmap.md                  QUÉ SIGUE · única fuente de tareas
  04_Migracion_a_Contabo.md      el traslado (cumplido, se borra)
  05_Version_3.1_Resumen.md      este archivo
  06_Mejoras_de_Experiencia.md   la auditoría de uso · el porqué de la Fase 21
  NOTAS_CLAUDE.md                apunte viejo, de antes del traslado
  mockups/                       las pantallas aprobadas, en HTML
.claude/skills/epic-wallet-ui/   el sistema de diseño · NORMATIVO
.claude/skills/epic-wallet-ux/   la experiencia de uso · NORMATIVO
api/app/                         backend (routers → services → repos → core)
migrations/versions/             14 migraciones · fuente de los GRANT
web/src/js/                      53 módulos · charts/ components/ views/
web/src/styles/                  tokens.css base.css components.css
tests/                           unit/ api/ js/
scripts/                         respaldo restaurar traer_respaldos
                                 unir_datos_anteriores pruebas_en_el_servidor
respaldos/                       diario/ semanal/ mensual/ tarea/
                                 ultimo.json ← la constancia del portón
```
