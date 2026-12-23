# Roadmap de implementación — Epic Wallet 3.0

**Versión:** 3.0
**Fecha:** 22/11/2026
**Reemplaza:** el roadmap anterior, del 07/10/2026
**Documentos base:** `01_Documento_General.md` (qué) · `02_Documento_Tecnico.md` (cómo) · `04_Migracion_a_Contabo.md` (el traslado) · `mockups/01_Mockup_V1_Grafito_Clasico.html` (diseño aprobado)

---

## Por qué hay una versión 3.0

La aplicación está terminada y se usa todos los días. Lo que cambia es **dónde vive**.

Hasta ahora corría sobre servicios de terceros: el despliegue en uno, la base y la autenticación en otro. Funcionaba, pero el respaldo de años de contabilidad dependía del plan de otro y la base no era accesible de verdad. La 3.0 es **la misma aplicación en un servidor propio**, donde un respaldo es un archivo que se puede copiar, abrir, verificar y restaurar.

**No cambia nada de lo que ves.** Ni el modelo financiero, ni las seis pantallas, ni los seis indicadores, ni los cinco gráficos, ni el diseño «Vidrio Grafito». Cambia la infraestructura y la autenticación, que pasa a ser propia.

| | Antes | 3.0 |
|---|---|---|
| Servidor | plataforma serverless de terceros | **VPS propio, Docker Compose** |
| Base de datos | Postgres gestionado por un tercero | **Postgres 17 propio, volumen propio** |
| Autenticación | proveedor externo | **propia, en FastAPI, firma ES256** |
| Respaldos | el plan del proveedor | **`pg_dump` nuestro, verificado y restaurado** |
| Correo saliente | pendiente de contratar | **no hay, y no hace falta** |
| Pruebas de API | contra el servidor real del proveedor | **contra la base local** |

### La versión anterior es intocable

La versión anterior sigue encendida y **es el único sistema que hoy funciona**. Hasta que el corte de la Fase 19 esté aprobado, no se le escribe nada: ni un push a su repositorio, ni una migración, ni un cambio de variable. Leer está bien; escribir, no. Está anotado también en `CLAUDE.md`.

---

## Cómo se usa este documento

Es la guía de implementación. Ninguna tarea se ejecuta fuera de acá.

| Marca | Significado |
|---|---|
| `- [ ]` | Pendiente |
| `- [~]` | Implementada, esperando tu prueba |
| `- [x]` | Aprobada por vos |
| `- [!]` | Rechazada; abajo queda la nota de qué falló |

Una tarea pasa a `- [x]` sólo cuando vos lo decís.

### Reglas de ejecución

1. **Una tarea a la vez.** No se adelantan fases.
2. **Dentro de cada tarea: cálculo → backend → frontend.** Primero las funciones puras con sus tests, después el endpoint, después la interfaz.
3. **Se prueba en `https://13-140-36-93.sslip.io`, desde el celular.** Al terminar te digo qué probar y espero.
4. **Las tareas se escriben cortas:** qué hacer y cómo se verifica. Sin ensayos, sin relato de los errores encontrados. Lo que valga la pena recordar va a `docs/COMO_FUNCIONA.md`.
5. **Este documento es editable por vos.** Tu edición manda sobre lo que yo haya planificado.

### Política de pruebas

Se testea **lo que da un número o protege un dato**:

- toda función de `services/calc.py`, antes del endpoint que la usa;
- el recálculo del mes y la propagación a los saldos posteriores;
- los casos borde: ingresos en cero, mes vacío, mes histórico sin movimientos;
- que una cuenta no pueda leer ni escribir datos de otra;
- que el servidor rechace importes negativos o cero, no sólo el formulario.

**No se testea** la estructura del HTML, los tokens de CSS, el contraste calculado, la configuración del despliegue ni el contenido de la documentación. Eso se verifica mirando la pantalla en el celular. No hay exigencia de porcentaje de cobertura.

**Ninguna prueba toca un servidor de verdad.** Corren contra la base local.

### Tipo de tarea

`Infra` · `Cálculo` funciones puras y tests · `Backend` modelos, servicios y endpoints · `Frontend` interfaz · `QA` verificación.

---

## Resumen de fases

| Fase | Nombre | Estado |
|---|---|---|
| **0 – 13** | La aplicación: estilo, cuentas, meses, movimientos, indicadores, gráficos, histórico, patrimonio, inversiones, escritorio, vencimientos | **Construidas.** 9 tareas abiertas, ninguna bloquea el traslado |
| **14** | Repositorio y documentación propios | En curso |
| **15** | El servidor | Pendiente |
| **16** | El esquema sin proveedor externo | Pendiente |
| **17** | Autenticación propia | Pendiente |
| **18** | Respaldos | Pendiente |
| **19** | Los datos reales y el corte | Pendiente |

**El orden tiene un punto no negociable: la Fase 18 va antes que la 19.** No entran datos reales a un servidor que todavía no demostró que los puede devolver.

---

# LA APLICACIÓN QUE YA EXISTE

Fases 0 a 13, construidas entre octubre y noviembre de 2026. **El detalle tarea por tarea está en el historial de Git** (254 commits) y en `docs/COMO_FUNCIONA.md`, `docs/FASE_00_PUESTA_EN_MARCHA.md` y `docs/FASE_01_SISTEMA_DE_ESTILO.md`.

| Fase | Qué dejó funcionando |
|---|---|
| **0** | Repositorio, herramientas, Tailwind, Alembic, `/api/health`, URL pública y PWA instalable |
| **1** | Sistema «Vidrio Grafito»: tokens, las dos capas de vidrio, claro/oscuro, las seis vistas navegables |
| **2** | Cuentas: registro, entrar, salir, cambio de contraseña, y **aislamiento entre cuentas con RLS** |
| **3** | Meses reales y categorías administrables; las dos naturalezas de mes |
| **4** | Movimientos: alta, edición, baja y listado, con recálculo del mes |
| **5** | Los seis indicadores del tablero, con datos reales, en una sola llamada |
| **6** | Los cinco gráficos, en SVG propio |
| **7** | Desglose ordenable y detalle de categoría |
| **8** | Histórico consolidado y carga del Excel |
| **9** | Ahorro acumulado y patrimonio neto |
| **10** | Inversiones: cartera, compra, venta y rendimientos |
| **11** | Cierre del MVP: configuración, exportación y respaldo, revisión de seguridad |
| **12** | Apronte de escritorio y navegación por gestos en el celular |
| **13** | Comparación de un ítem mes a mes, y vencimientos con alertas |

## Lo que quedó abierto de esas fases

Ninguna bloquea el traslado. Se retoman cuando la 3.0 esté en pie.

### Implementadas, esperando que las pruebes

- [ ] **F12-T03 · El resto, guiado por lo que vayas encontrando**
  **Tipo:** Frontend
  **Hacer:** queda abierta a propósito. A medida que uses la aplicación desde la PC y encuentres algo —una tarjeta fuera de lugar, un gráfico pobre, algo demasiado grande o chico—, se agrega acá como entrada concreta, se corrige y se tacha. Sin lista inventada de antemano.
  **Aceptación:** cada entrada se marca `[x]` cuando confirmás que ya se ve bien.

- [ ] **F12-T05 · Cuatro correcciones de uso: scroll, color, orden y conmutadores**
  **Tipo:** Frontend · **Ref:** `.claude/skills/epic-wallet-ui/SKILL.md` §1, §8, §9
  **Hacer:** scroll vertical sobre gráficos y tablas; margen del gráfico contra el borde de la tarjeta; paleta con más saturación en `tokens.css` sin tocar componentes; «Variación» fuera del orden de gastos por categoría; conmutadores con un solo dueño (`components/switch.js`) y pastilla deslizante; el círculo del cambio de tema sin trabarse en el primer cuadro.
  **Aceptación:** · deslizar de arriba abajo sobre el gráfico diario y sobre la tabla de Cartera scrollea la página, y de lado a lado sigue moviendo el gráfico o la tabla · al final del scroll del gráfico queda margen contra el borde · los colores se ven más vivos en los dos temas · en «Gastos por categoría» quedan dos órdenes · ningún conmutador queda con dos marcadas ni con ninguna · el círculo del cambio de tema sale parejo desde el primer cuadro.
  `npm test`: 630/630.

- [ ] **F12-T06 · Dos animaciones: el interruptor y la fila que entra**
  **Tipo:** Frontend · **Ref:** `.claude/skills/epic-wallet-ui/SKILL.md` §8
  **Hacer:** el interruptor se estira mientras se mantiene apretado y el color del surco se funde (el color pasa a una capa `::after`, porque un degradado no se interpola); la fila del movimiento recién cargado entra desde arriba, empuja a la lista y deja un halo que se apaga.
  **Aceptación:** · apretar un interruptor sin soltar estira el pulgar, y al soltarlo el color se funde junto con el movimiento · cargar un movimiento estando en Movimientos lo muestra entrando en la lista · con un filtro que lo deja afuera, no pasa nada raro.
  `npm test`: 633/633.

- [ ] **F13-T01 · El tamaño de la letra de los gráficos, parejo en todos**
  **Tipo:** Frontend · **Ref:** `.claude/skills/epic-wallet-ui/SKILL.md` §9
  **Hacer:** un `font-size` dentro de un `<svg>` está en unidades del `viewBox`, no en píxeles de pantalla. `etiquetaSvg` publica `--escala-grafico` y `.axis-v`/`.axis-t` multiplican su token por esa variable, así el número del token es el tamaño real en el teléfono. Tokens en 10,5 px (valores) y 9,75 px (meses y días).
  **Aceptación:** · la letra de los ejes se lee en el celular en los cuatro gráficos · es del mismo tamaño en todos · no cambia el tamaño del dibujo.

- [ ] **F13-T02 · Comparación por ítem, dentro de Movimientos**
  **Tipo:** Cálculo → Backend → Frontend · **Ref:** General §14 · Técnico §9.1
  **Hacer:** tarjeta **plegada** en Movimientos que al prenderla muestra un ítem mes a mes, con rango de 3, 6, 12 meses o todo. `services/calc.py::resumen_de_comparacion` (pura): promedio, máximo, mínimo, último cerrado, diferencia y variación contra el mes anterior; un mes sin el ítem es `None`, no cero; el mes en curso queda afuera del promedio. `GET /api/categories/{id}/history?months=N` sale de `monthly_category_totals`.
  **Aceptación:** · plegada no pide nada · prendida muestra gráfico, seis cifras y la lista mes a mes · el rango cambia la cantidad de meses · un mes sin el ítem dice «sin dato» · la pantalla dice qué dos meses compara.

- [x] **F13-T03 · Vencimientos: sección nueva, entre Historial y Cartera**
  **Tipo:** Cálculo → Base → Backend → Frontend · **Ref:** General §29 · Técnico §6.2, §9.1
  **Hacer:** las categorías de egreso activas con un interruptor cada una; prendido, día de vencimiento y cuántos días antes avisar. `services/vencimientos.py` (puro): hasta el aviso **atención**, a un día o menos **crítico**; el 31 en un mes de 30 vence el 30. Tabla `category_dues` con RLS forzado, que guarda la configuración aunque esté apagado. `GET /api/dues` y `PUT /api/dues/{category_id}`. Las alertas viajan dentro de `GET /api/dashboard` (`dues_alerts`): el tablero sigue siendo una sola llamada. Un movimiento del ítem en el mes lo da por pagado y deja de avisar. La barra inferior pasa a seis posiciones.
  **Aceptación:** · la lista trae todos los ítems de egreso, apagados · prender uno y elegir día y aviso sobrevive a recargar · a 3 y 2 días amarilla, a 1 día roja · cargar el movimiento del mes apaga la alerta sola · la campanita cuenta lo mismo que la hoja · ninguna cuenta ve los vencimientos de otra.
  *Pendiente de tu decisión, no bloquea:* cómo se llama la sección y si la barra de seis posiciones se ve bien en tu teléfono.

---

# FASE 14 — Repositorio y documentación propios

**Objetivo:** que el proyecto no nombre ni dependa de ningún proveedor externo, y que el roadmap vuelva a ser una lista de tareas ejecutable.

**Al cerrar esta fase:** la documentación describe el sistema que vamos a construir, no el que dejamos atrás, y las pruebas corren sin una sola credencial de terceros.

> Los dos primeros commits de esta fase se etiquetaron `F00-T01` y `F00-T02` antes de fijar la numeración. Son `109efc7` y `2fede55`; corresponden a F14-T01 y F14-T02.

- [x] **F14-T01 · Plan de traslado**
  **Tipo:** Infra
  **Hacer:** `04_Migracion_a_Contabo.md` con el servidor, las tres decisiones de arquitectura, las fases y qué se baja de la versión anterior.
  **Aceptación:** · el documento existe y está en el repositorio nuevo.

- [x] **F14-T02 · `CLAUDE.md` pasa a la 3.0**
  **Tipo:** Infra
  **Hacer:** stack nuevo, la regla de que la versión anterior es intocable, Jarvis conviviendo en el mismo servidor, comandos del servidor.
  **Aceptación:** · ninguna mención a los proveedores anteriores · la regla de intocable está escrita.

- [x] **F14-T03 · Este roadmap**
  **Tipo:** Infra
  **Hacer:** fases 0 a 13 resumidas, las 9 tareas abiertas preservadas, las fases 14 a 19 detalladas, cero referencias a proveedores externos.
  **Aceptación:** · `./scripts/sin_proveedores.sh --docs` pasa · las 9 tareas abiertas siguen estando con sus criterios de aceptación.

- [x] **F14-T04 · El Documento Técnico**
  **Tipo:** Infra
  **Hacer:** reescribir §4 (base de datos), §8 (autenticación), §11 (variables de entorno), §16 (despliegue), §17 (seguridad) y §18 (respaldo) para el servidor propio. El resto —modelo de datos, API, cálculo, estilo— no se toca.
  **Aceptación:** · `./scripts/sin_proveedores.sh --docs` pasa · un lector que no estuvo en estas conversaciones puede levantar el proyecto siguiéndolo.

- [x] **F14-T05 · El README**
  **Tipo:** Infra
  **Hacer:** puesta en marcha local y en el servidor, sin proveedores externos.
  **Aceptación:** · `./scripts/sin_proveedores.sh --docs` pasa · los comandos del README funcionan tal como están escritos.

- [x] **F14-T06 · Sacar el proveedor externo del frontend y de la configuración**
  **Tipo:** Infra
  **Hacer:** quitar del proyecto todo lo que lista `04_Migracion_a_Contabo.md` en «Lo que se va»: el paquete de autenticación heredado y su copia en `web/src/js/vendor/`, sus variables de entorno en `.env.example` y en `core/config.py`, y su dominio en la CSP. `web/public/config.js` pasa a llevar sólo la URL de la API.
  **Aceptación:** · `npm install` no baja nada del proveedor anterior · ningún archivo versionado lo nombra · la aplicación sigue levantando en local.
  *Va después de F17-T03, que es la que reemplaza `auth.js`. Antes de eso, sacarlo deja la aplicación sin forma de entrar.*
  ***La hizo F17-T06**, que barrió los 84 archivos del repositorio entero. Los tres criterios se comprobaron: la dependencia no está en `package.json` ni en `package-lock.json`, el verificador pasa sobre todo lo versionado, y la aplicación levanta (`/api/health` en `ok`). La CSP que sirve el borde es `connect-src 'self'` y no nombra ningún dominio ajeno.*

---

# FASE 15 — El servidor

**Objetivo:** que exista una dirección con candado, servida desde el VPS propio, con Epic Wallet y Jarvis conviviendo sin pisarse.

**Al cerrar esta fase:** abrís `https://13-140-36-93.sslip.io` desde el celular y responde la aplicación, con certificado válido; Jarvis sigue levantando como antes.

- [x] **F15-T01 · Base del servidor**
  **Tipo:** Infra
  **Hacer:** 2 GB de swap con `vm.swappiness=10`; clave de despliegue **generada dentro del servidor**, para que la privada no viaje, y su pública cargada en el repositorio.
  **Aceptación:** · `swapon --show` muestra 2 GB y sobrevive a un reinicio · el servidor puede clonar el repositorio solo, sin credenciales de nadie.
  *El firewall y las actualizaciones automáticas ya estaban bien configurados: `ufw` declara 22, 80 y 443 en IPv4 e IPv6, con política `deny` de entrada, y `unattended-upgrades` está activo con los orígenes de seguridad. No hizo falta tocarlos.*

- [x] **F15-T02 · Proxy de borde compartido**
  **Tipo:** Infra
  **Hacer:** sacar Caddy del compose de Jarvis y dejarlo en `/opt/edge/` como único dueño de 80 y 443, con un archivo de sitio por proyecto en `conf.d/`. Red externa compartida; Jarvis y Epic Wallet se conectan a ella. El compose anterior de Jarvis se conserva para poder volver atrás.
  **Aceptación:** · Jarvis responde igual que antes · `https://13-140-36-93.sslip.io` da candado válido · reiniciar un proyecto no afecta al otro.
  *Hecho. El certificado lo emitió Let's Encrypt para `13-140-36-93.sslip.io`, vence el 21/02/2027 y lo renueva Caddy solo. Jarvis no tiene dominio: queda como sitio por defecto del puerto 80, así que la IP pelada responde igual que antes y el kiosco de la Raspberry no se entera. En la red compartida la API de Jarvis se alcanza como `jarvis-api`, porque `api` a secas chocaría con la de Epic Wallet.*
  *Corrección sobre el supuesto de partida: Jarvis **no** estaba parado, estaba corriendo. El cambio se hizo igual, con respaldo previo en `/opt/jarvis/docker-compose.yml.antes-del-borde` y unos segundos de corte.*
  *Los archivos de `/opt/edge/` no se versionan acá: son compartidos con Jarvis y este repositorio es sólo de Epic Wallet. **F18 los incluye en el respaldo.***

- [x] **F15-T03 · El compose de Epic Wallet**
  **Tipo:** Infra
  **Hacer:** `/opt/epic-wallet/` con Postgres 17 y la API, red propia, volumen propio, **sin publicar ningún puerto al exterior** —sólo el proxy habla con ellos—. Los estáticos de `web/` los sirve Caddy. Bases separadas de Jarvis, que sigue con su Postgres 16.
  **Aceptación:** · `docker compose ps` muestra los dos contenedores sanos · `/api/health` responde a través del proxy · `ss -tlnp` no muestra Postgres escuchando afuera.
  *Hecho. Son tres servicios, no dos: `db` y `api` quedan corriendo y `web` compila el frontend al volumen que sirve el borde y termina. El `.env` del servidor fija `COMPOSE_FILE`, así que allá también alcanza con `docker compose up -d`. La contraseña de Postgres se generó dentro del servidor.*
  *La base está **vacía**: las tablas las crea F16-T02. Hasta entonces `/api/health` responde pero cualquier endpoint de datos falla.*

- [x] **F15-T04 · Adaptar el backend a un servidor que no es serverless**
  **Tipo:** Backend
  **Hacer:** en `core/db.py`, sacar `NullPool` y `prepare_threshold=None` —existían por un pooler en modo transacción que ya no está— y poner un pool normal; corregir el aviso de `validar_coherencia` que exige el puerto del pooler. Borrar los tres archivos de despliegue heredados que lista `04_Migracion_a_Contabo.md`; el arranque pasa a ser `uvicorn` dentro del contenedor.
  **Aceptación:** · la API levanta en el servidor · `pytest` en verde · ningún archivo de despliegue del proveedor anterior queda en el repositorio.
  *Entra en el mismo commit que F15-T03, para que el proyecto nunca quede sin forma de desplegarse.*
  *Hecho. Dos cosas que no estaban en el enunciado y hacían falta: `uvicorn` pasa a dependencia de producción —lo ponía la plataforma— y la URL del proveedor de autenticación deja de ser una variable obligatoria, para que el servidor arranque sin ella. Las cabeceras y la CSP que vivían en el archivo de despliegue de la plataforma anterior se mudaron al proxy de borde; `connect-src` ya no nombra ningún dominio ajeno.*
  *`pytest` se corrió **sin `tests/api/`**, que todavía pega contra el servidor real: 237 unitarios y 670 de frontend en verde. La suite completa vuelve a ser exigible en F16-T03.*

---

# FASE 16 — El esquema sin proveedor externo

**Objetivo:** que las 12 migraciones y las 9 políticas RLS corran sobre Postgres puro **sin modificarlas**.

**Al cerrar esta fase:** `alembic upgrade head` sobre una base vacía deja el esquema completo, con RLS activo, y las pruebas de aislamiento pasan.

- [x] **F16-T01 · El shim de `auth`**
  **Tipo:** Base · **Ref:** `04_Migracion_a_Contabo.md`
  **Hacer:** migración nueva que crea el esquema `auth`, los roles `anon` y `authenticated`, la función `auth.uid()` —lee el mismo GUC `request.jwt.claims` que ya setea `core/db.py`— y la tabla `auth.users` (`id`, `email`, `encrypted_password`, `email_confirmed_at`, `created_at`). El rol de la aplicación recibe `grant authenticated`, sin lo cual `set local role` falla.
  **Aceptación:** · `select auth.uid()` devuelve el uuid de los claims y `null` sin claims · `profiles.id` sigue con su clave foránea en cascada · el trigger que crea el perfil y las 21 categorías sigue disparando al dar de alta un usuario.
  *Hecho, y verificado en el servidor: sin claims devuelve nulo, con claims devuelve el uuid, y dar de alta dos cuentas creó dos perfiles y 21 categorías cada una. Las cuentas de prueba se borraron.*
  *Va dentro de la revisión inicial, que estaba vacía, y no en una migración nueva: la segunda migración de la cadena ya declara una clave foránea contra `auth.users`, y una migración nueva sólo puede ir al final.*
  *Dos cosas que el enunciado no tenía: `auth.users` necesita además `raw_user_meta_data` —el trigger la lee para el nombre a mostrar, y sin ella la cuenta nace sin perfil— y la tabla queda con RLS activo y forzado, para que una cuenta no pueda leer la fila ni el hash de otra.*

- [x] **F16-T02 · Las 12 migraciones, limpias, sobre Postgres puro**
  **Tipo:** Base
  **Hacer:** correr la cadena completa sobre una base vacía y ajustar lo mínimo que falle. Las políticas RLS **no se tocan**: si alguna hay que cambiarla, es señal de que el shim está mal.
  **Aceptación:** · `alembic upgrade head` y `downgrade base` corren sin error sobre una base vacía · las 9 tablas quedan con RLS activo y forzado · ninguna política fue modificada.
  *Hecho. La cadena completa sube, baja y vuelve a subir. Las 9 tablas quedan con RLS activo y forzado, y hay 9 políticas. Ninguna política se tocó.*
  *Lo único que hubo que ajustar: dos migraciones tenían `postgres` escrito a mano —el nombre del rol del proveedor anterior— y fallaban con «role postgres does not exist». Ahora leen `current_user`, que es exactamente el rol cuyos privilegios por defecto hay que cambiar.*

- [x] **F16-T03 · Las pruebas, contra la base local**
  *Se corre después de F17-T01, y no antes: estas pruebas necesitan firmar sus propios tokens, y hasta esa tarea el backend sólo aceptaba los de un emisor ajeno. La dependencia no estaba vista cuando se escribió el orden.*
  **Tipo:** QA
  **Hacer:** `tests/api/` hoy pega contra el servidor real del proveedor con su clave de servicio. Pasa a levantar su base de prueba local y a firmar sus propios tokens. Se borra `tests/api/ayudas_auth.py`, que existía sólo para confirmar correos por la API de administración ajena.
  **Aceptación:** · `pytest` completo en verde **sin una sola credencial externa en el entorno** · ninguna prueba abre una conexión a internet.
  *Hecho. **491 pruebas de Python en verde** contra una base local, sin una credencial externa en el entorno: `conftest.py` las vacía antes de que se importe la aplicación, así ninguna prueba puede alcanzar nada aunque queden puestas en un `.env`. La única salida HTTP que queda es en proceso, contra la propia aplicación.*
  *Las cuentas se insertan en `auth.users` y el trigger de la base les crea el perfil y las 21 categorías, igual que a una cuenta de verdad. Los tokens los firma la batería con un par ES256 que vive en memoria.*
  *1.100 líneas repetidas en 17 archivos pasan a `tests/api/entorno.py`. Se borró `tests/api/ayudas_auth.py`.*
  *`TEST_DATABASE_URL` no cae por defecto en `DATABASE_URL` a propósito, y las pruebas se niegan a correr si el nombre de la base no dice que es de pruebas.*
  *Y algo que no estaba en el enunciado: **las once pruebas de aislamiento entre cuentas se estaban salteando en silencio.** La corrección de urgencia del accidente del 2026-11-10 las dejó buscando cuentas descartables ya existentes, y casi nunca las encontraba. Ahora las crean ellas: corren siempre.*

---

# FASE 17 — Autenticación propia

**Objetivo:** entrar, salir, renovar la sesión y cambiar la contraseña, sin proveedor y sin correo.

**Al cerrar esta fase:** te registrás y entrás desde el celular, la sesión se renueva sola sin que lo notes, y una segunda cuenta no ve ni un dato de la primera.

- [x] **F17-T01 · Las claves y la verificación**
  **Tipo:** Backend · **Ref:** Técnico §8
  **Hacer:** par de claves ES256 (P-256) del proyecto; la privada firma, la pública verifica. `core/security.py` deja de usar el cliente JWKS y verifica con la pública del entorno: sin viaje de red y sin depender de que un servicio ajeno responda. Los claims no cambian (`sub`, `aud: authenticated`, `exp`, `email`), así que el resto del backend no se toca.
  **Aceptación:** · un token nuestro se verifica · uno firmado con otra clave se rechaza · uno vencido da «la sesión expiró» · ningún endpoint privado quedó accesible sin token.
  *Se conserva la firma asimétrica por el mismo motivo de siempre: con un secreto compartido, quien lo tenga puede fabricar sesiones. Acá sólo se puede verificar.*
  *Hecho, y probado contra el servidor: un token firmado con la clave del proyecto pasa la puerta; uno firmado con otra clave, uno vencido, uno con basura adentro y uno ausente dan 401, y los mensajes distinguen «la sesión expiró» de «la sesión no es válida».*
  *El par se generó **dentro del servidor** y la privada no salió de ahí. `scripts/generar_claves.py` queda para rehacerlo; imprime en pantalla y no escribe archivos, para que nadie termine con una copia olvidada en su disco.*
  *Se adelanta a F16-T03, que no podía terminarse antes: las pruebas de API necesitan firmar sus propios tokens, y hasta acá el backend sólo aceptaba los de un emisor ajeno.*

- [x] **F17-T02 · Los endpoints de sesión**
  **Tipo:** Backend
  **Hacer:** `signup`, `login`, `refresh`, `logout` y `cambiar-clave` bajo `/api/auth`. Contraseñas con bcrypt —el mismo algoritmo que usa el proveedor anterior, que es lo que permite importar los hashes sin que nadie resetee nada—. Token de acceso de una hora; token de renovación rotatorio, guardado hasheado, de 30 días. Los mensajes de error **no distinguen** «no existe el usuario» de «contraseña equivocada», ni acá ni en el registro.
  **Aceptación:** · se crea una cuenta y entra · la cuenta nueva aparece con su tablero vacío y sus 21 categorías · un token de renovación usado dos veces se rechaza · ningún mensaje revela si un email tiene cuenta.
  *`/api/auth/signup`, `/login`, `/refresh`, `/logout` y `PUT /password`. Las cuatro primeras son públicas y están declaradas como tales en `test_api_protegida.py`; la quinta pide sesión.*
  *Tabla `refresh_tokens` con **familia**: todos los tokens que descienden de un login la comparten. Si uno ya usado reaparece se corta la cadena entera —no se puede saber si lo presenta el legítimo o quien lo copió—, y las otras sesiones de la cuenta no se tocan. 29 pruebas nuevas.*
  *Ni el texto ni el reloj delatan qué correos tienen cuenta: contra un email desconocido se verifica igual contra un hash de relleno.*
  *bcrypt a propósito, que es lo que usaba el proveedor anterior: sus hashes entran tal cual en F19 y nadie restablece su contraseña.*
  *Un error que encontró la prueba y no el diseño: el 401 por token repetido revertía la transacción y deshacía la revocación. La respuesta decía 401 y la sesión robada seguía viva.*

- [x] **F17-T03 · `auth.js` nuevo**
  **Tipo:** Frontend · **Ref:** Técnico §8.7
  **Hacer:** reemplazar la librería del proveedor conservando **la misma superficie pública del módulo**, para que las otras 50 pantallas no se enteren. Las tres cosas que daba la librería y hay que sostener: renovación silenciosa antes del vencimiento, **una sola renovación en vuelo** aunque lleguen dos peticiones juntas, y sincronía entre pestañas por el evento `storage`.
  **Aceptación:** · entrar, salir y recargar funcionan en el celular · dejar la aplicación dormida una hora y volver no pide entrar de nuevo · cerrar sesión en una pestaña cierra la otra · dos peticiones simultáneas con el token vencido disparan una sola renovación.
  *Misma superficie pública del módulo: cambiaron **dos** archivos de pantalla, no cincuenta. 35 pruebas, 676 JS en verde.*
  *La renovación única en vuelo dejó de ser una optimización y pasó a ser obligatoria: con tokens rotatorios, dos renovaciones simultáneas hacen que el servidor tome la segunda por robada y corte la sesión. Abrir dos pantallas a la vez cerraría la sesión.*
  *Sin red **no** se borra la sesión: el token de renovación sigue siendo bueno y lo único que pasó es que alguien entró al subte.*
  *El cambio de contraseña pasa a ser una sola petición. Antes la pantalla verificaba la actual con `entrar()` y después cambiaba, con un instante en el medio; ahora las dos van juntas y verifica el servidor.*
  *Se fueron del repositorio la dependencia del proveedor, su copia en `web/src/js/vendor/` y el script que la traía.*
  *Queda para T04 el camino del enlace de recuperación (`verificarEnlace`), y para T06 `scripts/generar-config.mjs`, que todavía escribe un `config.js` con la URL del proveedor aunque nadie lo lea.*

- [x] **F17-T04 · Recuperar la contraseña sin correo**
  **Tipo:** Backend · **Ref:** General §48.1
  **Hacer:** `python -m app.cli recuperar <email>` imprime un link de un solo uso, válido 30 minutos, contra la pantalla `#/nueva-clave` **que ya existe**. El link se entrega a mano. El token se guarda hasheado y se quema al usarse.
  **Aceptación:** · el link abre la pantalla y permite poner una contraseña nueva · usarlo dos veces falla · a los 31 minutos falla · cambiar la contraseña desde Ajustes sigue pidiendo la actual.
  *`api/app/cli.py` + tabla `password_resets` + `POST /api/auth/reset`. El enlace lleva la misma forma que ya leía `enlace-correo.js`, así que esa pantalla no se tocó.*
  ***El enlace no se canjea por una sesión.** El camino obvio —enlace → sesión abierta → cambiar la clave— es peor: quien lo intercepte entra a la cuenta aunque no cambie nada. Acá sirve para una sola cosa y se gasta en esa misma petición.*
  *Se quema **antes** de tocar la contraseña: un enlace que sobrevive a un intento fallido es una llave que se puede volver a probar.*
  *Pedir uno nuevo invalida el anterior. Si no, pedir tres veces porque el primero no llegó dejaría tres llaves vivas en vez de reemplazarlas.*
  *Los tres rechazos —no existe, ya se usó, venció— son indistinguibles.*
  *Probado en el servidor de punta a punta: el comando imprime el enlace, canjearlo cambia la clave y abre sesión, usarlo dos veces da 401, la contraseña vieja deja de servir, y un correo inexistente avisa en la consola (ahí sí: el único que puede correr esto es Gustavo, y necesita saber si se equivocó al escribirlo).*

- [x] **F17-T05 · Aislamiento entre cuentas, de punta a punta**
  **Tipo:** QA · **Ref:** Técnico §6.5
  **Hacer:** rehacer el barrido completo contra la autenticación nueva: con el token de una cuenta, intentar leer y escribir por identificador directo los recursos de la otra, en todos los endpoints.
  **Aceptación:** · ningún recurso ajeno es accesible, ni pasando su `id` a mano · RLS bloquea incluso salteando el filtro del endpoint · la prueba queda automatizada.
  *`tests/api/test_aislamiento_f17.py`, 16 pruebas. Las cuentas se crean con `POST /api/auth/signup` y el token es **el que emitió el servidor**, no uno que la batería se firma a sí misma: eso es lo que F11-T04 no podía probar.*
  *La lista de endpoints con id **se importa** de F11-T04 en vez de copiarse. Allá hay una prueba que la compara contra el esquema OpenAPI; una lista duplicada se queda vieja en silencio.*
  *Lo que no existía antes: renovar, salir, cambiar la contraseña y canjear un enlace, cruzados entre dos cuentas. Cerrar la sesión de una no deja afuera a la otra, y un enlace de recuperación sirve para una sola cuenta.*
  *RLS se comprueba **sin pasar por la API**: con el rol y los claims de B, se intenta leer y escribir las filas de A en las once tablas de datos de usuario, descubiertas de `information_schema` —una tabla nueva entra sola— y exigiendo `enable`, `force` y política en todas.*
  *Se verificó rompiendo a propósito la política de `categories` en la base de pruebas: las tres pruebas de RLS fallaron, y con la política restaurada volvieron al verde. Un aislamiento en verde que no sabe fallar no prueba nada.*
  *Lo encontró esa rotura a propósito: el intento era un `delete` y lo frenaba una clave foránea, no RLS, y el código tomaba cualquier error por «bloqueado». Ahora el intento es un `update` que no cambia nada y sólo «permiso denegado» cuenta como bloqueo.*
  *`scripts/pruebas_en_el_servidor.sh` corre la batería en Contabo contra `epic_wallet_test`, montando una copia del repositorio sin el `.env`: desde esa corrida no hay forma de alcanzar la base real.*

- [x] **F17-T06 · La reja final**
  **Tipo:** QA
  **Hacer:** correr `./scripts/sin_proveedores.sh` **sin argumentos**, sobre todo el repositorio, y limpiar lo que quede: variables, dependencias, comentarios y URLs de prueba. Hasta acá sólo se exigía `--docs`, porque el código todavía dependía del proveedor anterior.
  **Aceptación:** · el verificador pasa sobre todo el repositorio · `pytest` y `npm test` en verde.
  *Pasa. Eran **84 archivos**. La batería del servidor queda en **569 en verde, 3 salteadas y ninguna roja** —el rojo conocido de `git` desapareció—, y 681 en JS.*
  *Se fue el código que ya no hacía nada: los cuatro ajustes del proveedor en `config.py` con su validador, su bloque en el `.env.example`, sus dos variables en el compose, su carpeta en el gitignore, la dependencia que seguía viva en `package-lock.json` y `scripts/verificar_auth.py`, que verificaba la configuración del proveedor contra su proyecto real.*
  *Y el que podía esconder una falla: las tres ramas «rate limit» de `test_alta_de_cuenta.py`. `_registrar` es local y no puede devolver eso, así que lo único que podían hacer era saltearse una prueba que falló de verdad.*
  *`load_history.py` entra por `POST /api/auth/login` en vez del endpoint del proveedor: es lo que va a usar la importación de F19.*
  ***`test_secretos_fuera_del_frontend.py` cuida ahora `JWT_PRIVATE_KEY` y `DATABASE_URL`.*** Cuidaba la clave de servicio del proveedor, que ya no existe. Lo que hay hoy es peor si se escapa: con la privada se fabrica la sesión de cualquier usuario, sin contraseña y sin dejar rastro. Busca por **forma** (el encabezado de un PEM, una cadena de conexión) y por **valor**, porque la forma no cubre una contraseña de base.*
  *Un error real que destapó esa reescritura: `_del_env` buscaba el valor con `\s*` alrededor del `=`, y `\s` incluye el salto de línea. Con la variable vacía leía la línea de abajo, así que la prueba comparaba contra otro secreto.*
  *`test_security.py` exige que la firma siga siendo **asimétrica** —ni `HS256` ni un secreto compartido en `security.py`— en lugar de nombrar una variable borrada. Es la misma protección, dicha de una forma que no caduca.*
  *En las cinco migraciones aplicadas se reescribió **sólo la prosa**: el diff no toca una línea de DDL.*
  *El modelo que declaraba `auth.users` se llamaba por el nombre del proveedor; ahora es `models/auth_users.py`, porque esa tabla es nuestra desde F16-T01.*
  *Queda una cosa a propósito, anotada en `web/src/js/enlace-correo.js`: el camino del enlace con `?code=` está **inerte**, porque la librería que hacía ese canje se fue en F17-T03. No se borró porque no abre nada —sin token no se cambia ninguna contraseña— y borrarlo es una limpieza de pantalla, no de esta tarea.*
  *Cuando esta pasa, el script y `04_Migracion_a_Contabo.md` —las dos únicas excepciones— ya no tienen razón de existir. Se borran en F19.*

---

# FASE 18 — Respaldos y resguardo de los datos

**Objetivo:** el motivo por el que existe la 3.0. Que exista un archivo con tus datos, fuera del servidor, y que **ya se haya probado que se puede restaurar**.

**Al cerrar esta fase:** hay copias diarias verificadas, una copia fuera del servidor, una restauración hecha de verdad, y la base guarda sola la versión anterior de cada fila que se toca.

**T05, T06 y T07 se pospusieron el 2026-11-23** con este motivo: «protegen datos que todavía no están en el servidor».

**Ese motivo se venció el 2026-11-25**, cuando entraron las tres cuentas con sus 405 filas. Ahora hay datos que perder, así que las tres vuelven a la mesa. La más urgente es **T06**: un respaldo que falla en silencio es peor que ninguno, y hoy no hay forma de enterarse.

**Se adelanta sobre F17 por decisión de Gustavo (2026-11-23).** Es independiente del login propio, y así la red existe **antes** de que haya algo que perder y antes de las dos etapas donde se puede romper algo: la autenticación nueva (F17) y la importación (F19).

**El agujero que la justifica:** `scripts/respaldo.sh` y `scripts/restaurar.sh` se citan en `CLAUDE.md` y en el README —incluido el procedimiento de migración, «respaldo primero»— y **nunca se escribieron**. Hoy ese primer paso fallaría.

- [x] **F18-T01 · El respaldo diario, verificado**
  **Tipo:** Infra
  **Hacer:** `scripts/respaldo.sh` con `pg_dump -Fc`, nocturno, retención de 7 diarios, 4 semanales y 6 mensuales. El script **abre el archivo que acaba de escribir y lista sus tablas**, y falla ruidosamente si no abre. Un dump que nadie leyó no es un respaldo.
  **Aceptación:** · a la mañana siguiente hay un archivo nuevo · un dump corrupto a propósito hace fallar el script · la retención borra lo viejo y no lo que hay que guardar.
  *Implementado y probado en el servidor. Seis casos de archivo malo detectados: truncado, basura aleatoria, vacío, inexistente, fuera de la carpeta, y el bueno pasa. Exigiéndole 999 tablas, el script **borra el respaldo que no sirve** y no toca `ultimo.json`. Con 12 archivos en `diario/`, la retención deja 7 y borra los 6 más viejos. El respaldo de tarea (`--etiqueta`) sobrevive a tres corridas diarias.*
  *Corre por `cron` a las 3:15 **hora de Argentina** —declarada con `CRON_TZ`, porque el servidor está en hora europea—, con registro en `/var/log/epic-wallet-respaldo.log`.*
  *Dos errores que encontró la prueba y no el diseño: `--solo-verificar` con una ruta relativa decía que el archivo estaba corrupto cuando lo que estaba mal era la ruta, y `docker compose exec -T` se come la entrada estándar, así que el script invocado por una tubería se comía sus propias líneas sin dar error.*
  *Aprobado por Gustavo el 2026-11-23: corrió el respaldo, vio las 11 tablas verificadas y comprobó que un archivo truncado da FALLA.*
  *Falta la copia fuera del servidor: eso es F18-T02.*

- [x] **F18-T02 · La copia en la PC de Gustavo**
  **Tipo:** Infra
  **Hacer:** una tarea programada de Windows que se trae el respaldo del día. **La PC tira del servidor**, no al revés: así el servidor no necesita ninguna credencial de la PC, y si la PC estuvo apagada, al volver se trae todos los pendientes. Una copia en el mismo disco que la base no es una copia.
  **Aceptación:** · el archivo del día aparece en la PC sin que nadie haga nada · se abre desde la PC · apagar la PC tres días y prenderla trae los tres.
  *`scripts/traer_respaldos.ps1` + `scripts/instalar_tarea_respaldos.ps1`. Destino `D:\Respaldos\Epic_Wallet`, tarea programada a las 8:00 con `StartWhenAvailable`, registro en `traer_respaldos.log`.*
  *Usa el `jarvis-vps` de `~/.ssh/config`: no hay una segunda credencial que mantener.*
  *Probado: 9 archivos bajados, segunda corrida trae 0, borrar una copia y mutilar otra las repone a ambas, y con el servidor inalcanzable sale `FALLA` con código 1. Disparada desde el Programador de tareas da `LastTaskResult 0`.*
  *Baja por un archivo temporal y lo renombra recién al final, así una bajada cortada no deja un archivo con el nombre bueno y el contenido malo. En la PC no hay retención: se acumula todo.*
  *Acá se comprueba el tamaño y la firma `PGDMP`: abrir el dump y contar sus tablas ya lo hizo el servidor, y repetirlo exigiría instalar Postgres en Windows.*

- [x] **F18-T03 · La restauración, probada**
  **Tipo:** QA
  **Hacer:** `scripts/restaurar.sh` de un comando, y **ejecutarlo de verdad** sobre una base vacía a partir del dump de la noche anterior.
  **Aceptación:** · la base restaurada tiene las mismas filas que la original, tabla por tabla · la aplicación levanta contra ella y el tablero muestra los mismos números · **el procedimiento quedó escrito y ejecutado, no sólo escrito**.
  *Esta es la tarea que justifica toda la mudanza. Un respaldo que nunca se restauró no es un respaldo.*
  *`scripts/restaurar.sh`. Restaura en `epic_wallet_restaurado`, una base aparte que crea y pisa; para la base real hace falta `--sobre-la-real` **y** escribir su nombre a mano.*
  *Lo que decide si salió bien no es el código de `pg_restore` —que avisa de cosas que no son errores— sino **contar las filas de cada tabla** contra el origen. Si una sola difiere, falla.*
  *Ejecutada de verdad el 2026-11-23 con una cuenta de QA de 40 movimientos: 11 de 11 tablas iguales, y la aplicación levantó contra la base restaurada (`/api/health` → `connected`). La cuenta y la base de prueba se borraron al terminar.*
  *Tres negativas probadas: apuntar a la base real sin el permiso, un dump truncado —que además **no llega a borrar la base de destino**, porque se verifica antes—, y restaurar un respaldo viejo sobre un origen con 5 filas nuevas, que marca `transactions 45 vs 40 <- DIFIERE` y falla.*

- [x] **F18-T04 · El portón: no se migra sin respaldo fresco**
  **Tipo:** Base
  **Hacer:** que `migrations/env.py` se niegue a correr contra la base real si no hay un respaldo verificado de las últimas horas. Hoy «respaldo primero» es una regla escrita que depende de que alguien se acuerde.
  **Aceptación:** · migrar sin respaldo fresco falla y dice por qué · con respaldo fresco corre normal · se puede saltear sólo con una variable explícita, que queda registrada.
  *Una regla que depende de la memoria de alguien no es una protección.*
  *`migrations/env.py` llama a `exigir_respaldo()` antes de migrar en línea. El modo offline no se toca: sólo imprime SQL.*
  *La decisión vive en `api/app/core/respaldos.py` como funciones puras, con 18 tests. La reusa `/api/health` en F18-T06.*
  *Tres horas, no veinticuatro: con el nocturno de las 3:15 alcanzando, migrar a la noche podría perder el día entero de carga. Lo que se exige es el respaldo del momento.*
  *La api monta `./respaldos` de **sólo lectura**: lee la constancia y no puede escribirla. Si pudiera, un error en la api declararía un respaldo inexistente y el portón dejaría pasar.*
  *Siete casos probados en el servidor contra la base real: sin constancia, de 17 h, fresca pero no verificada → las tres se niegan; `MIGRAR_SIN_RESPALDO=si-entiendo-el-riesgo` pasa avisando por stderr; cualquier otro valor no; con respaldo recién tomado migra; y una base `_test` no pide nada.*

- [ ] **F18-T05 · Registro de cambios: deshacer fila por fila** — *en pausa*
  **Tipo:** Base
  **Hacer:** tabla `audit_log` **sólo-agregar**, llenada por disparadores de Postgres en las 9 tablas de datos: guarda la fila anterior en `jsonb` en cada `update` y cada `delete`, con quién y cuándo. Lo escribe la base, no la aplicación, así que ningún código olvidado lo puede saltear. Más un comando para recuperar una fila concreta.
  **Aceptación:** · borrar un movimiento deja su versión anterior en `audit_log` · el comando lo devuelve sin tocar nada de lo cargado después · RLS activo: una cuenta no ve el registro de otra.
  *Los respaldos cubren «se rompió la base». Esto cubre «se borró algo puntual el martes y me di cuenta el viernes», que restaurando un dump costaría perder miércoles y jueves.*
  ***En pausa por decisión de Gustavo (2026-11-25):** no le encuentra uso hoy. Queda escrita, no se hace. Se retoma si alguna vez borra algo sin querer y restaurar el dump entero resulta demasiado caro — que es exactamente el día en que se va a entender para qué servía.*

- [x] **F18-T06 · Aviso cuando el respaldo no pasó**
  **Tipo:** Infra
  **Hacer:** que `/api/health` informe la fecha del último respaldo verificado, y que haya una señal visible cuando pasaron más de 48 horas sin uno.
  **Aceptación:** · con el respaldo al día, `/api/health` lo muestra · simulando dos días sin respaldo, avisa.
  *Un respaldo que falla en silencio es peor que ninguno: creés que estás cubierto.*
  *Son **dos piezas**, porque el endpoint solo no alcanzaba. Gustavo lo dijo con todas las letras: no entra a mirar la pantalla de salud. Y tiene razón — un aviso que nadie ve no es un aviso.*
  *`/api/health` informa `last_backup` —cuándo, si quedó verificado, hace cuántas horas, si está al día y por qué no— y suma un aviso a `warnings` pasadas 48 horas. **No cambia el estado a `degraded`**: la aplicación funciona perfecto sin respaldo fresco, y confundir las dos cosas haría que un monitor avise de una caída que no pasó.*
  *`scripts/revisar_respaldo.ps1` es la parte que Gustavo sí ve. `traer_respaldos.ps1` ya corre todos los días en su máquina a las 08:00, así que el aviso aparece ahí de **tres formas**, porque cada una falla distinto: notificación de Windows (se ve con la sesión abierta), un archivo `RESPALDO_ATRASADO.txt` en la carpeta de respaldos (se ve siempre) y código de salida 2 (el Programador de tareas lo muestra como «último resultado»). La marca se borra sola cuando el respaldo vuelve.*
  ***48 horas y no 24:*** *el respaldo corre a las 3:15, y con 24 cualquier demora encendería la alarma sin que haya nada roto. A las 48 se perdieron **dos noches seguidas**, y eso no es una demora.*
  *Está en su propio script para poder probarlo **contra una constancia inventada**. Los cinco casos dan lo que tienen que dar —sin constancia, de 72 horas, fresca pero sin verificar, con fecha del futuro, y al día—, y en el quinto la marca se levanta sola. Esperar a que el respaldo falle de verdad para ver si avisa no es una prueba: es enterarse tarde.*
  *Del lado del servidor, 14 pruebas en `test_health.py` y las 18 de `test_respaldos.py`.*

- [x] **F18-T07 · Jarvis también** — *no se hace*
  **Tipo:** Infra
  ***Descartada por Gustavo (2026-11-25):** Jarvis tiene su versión en la máquina local, así que no depende de este servidor para existir. Si alguna vez se vuelve a subir, se decide ahí.*
  *Queda dicho lo que sí sigue sin copia, para que no se pierda el dato: la configuración del proxy de borde (`/opt/edge/`) no vive en ningún repositorio. Si el servidor se pierde, hay que rearmarla de memoria. No es de Epic Wallet, pero es de este servidor.*

---

# FASE 19 — Los datos reales y el corte

**Objetivo:** que tus datos estén en el servidor propio, verificados contra el original, y que la versión anterior se pueda apagar.

**Al cerrar esta fase:** usás la 3.0 todos los días y los números coinciden con los de antes.

- [x] **F19-T01 · Bajar los datos**
  **Tipo:** QA
  **Hacer:** `pg_dump` del esquema de datos y de la tabla de usuarios desde la versión anterior, más el `GET /api/export?format=json` como red de seguridad legible. **Sólo lectura**: no se le escribe nada.
  **Aceptación:** · los dos dumps abren y listan sus tablas · el JSON se puede leer · la versión anterior quedó exactamente como estaba.
  *`scripts/bajar_datos_anteriores.ps1`. **Lo corre Gustavo en su máquina**, no el servidor: las credenciales de la versión anterior viven en `D:\Respaldos\Epic_Wallet\credenciales_2.0.env`, fuera de los dos repositorios, y así no tienen que viajar a ningún lado. `pg_dump` sale de la imagen oficial de Postgres por Docker; no hay nada que instalar.*
  ***Sólo lectura, y la base lo garantiza:*** *la conexión se abre con `default_transaction_read_only=on`, así que un `INSERT`, `UPDATE` o `DELETE` que llegue por ahí lo rechaza el servidor, no el script. Si el host no acepta ese parámetro, avisa fuerte y sigue; lo único que corre son `pg_dump` y un `copy … to`.*
  ***El detalle que haría fallar todo:*** *la `DATABASE_URL` de la aplicación apunta al pooler en modo **transacción** (6543), donde no hay sesión y `pg_dump` falla con un error que no explica por qué. El script detecta el puerto y usa 5432, el de **sesión**, con el mismo usuario y la misma clave.*
  *Baja cuatro cosas: el esquema de datos entero, las filas de `auth.users` tal como están allá, **un CSV con las seis columnas que tiene la `auth.users` de la 3.0** —allá son unas 35, así que un restore directo no encajaría— y **los conteos de filas tabla por tabla**, que son la prueba de aceptación de T02 y hay que tomarlos antes de importar, no después.*
  *El `encrypted_password` viaja tal cual: es un hash bcrypt y la 3.0 usa bcrypt a propósito (F17-T02), así que nadie restablece su contraseña.*
  ***Baja las tres cuentas, no una.*** *No pasa por la aplicación: lee las tablas enteras, así que trae las filas de Gustavo, de Nélida y de Diego juntas. El «Exportar JSON» de Ajustes → Respaldo **no** reemplaza esto: ese pasa por la API y devuelve sólo la cuenta de quien lo toca. Sirve como control aparte, para leer los números con los ojos y compararlos después de importar.*
  ***El corte que evita un archivo hueco.*** *Las once tablas tienen `force row level security`: una fila se ve sólo si la política la deja pasar, y las políticas comparan contra `auth.uid()`, que sale del token. Una conexión de `psql` no tiene token. Si el usuario con el que se entra no puede saltear RLS, el dump **no da error**: abre perfecto, lista las once tablas y no trae una sola fila. Se comprueba antes de empezar —`rolsuper` o `rolbypassrls`— y se corta; y después otra vez contando filas, porque `transactions`, `profiles`, `months` y `categories` no pueden venir en cero en un sistema que se usa todos los días.*
  *Baja también el esquema en texto (`esquema_<fecha>.sql`), para poder poner los dos esquemas uno al lado del otro antes de importar: la 3.0 agregó tablas y pudo cambiar alguna columna, y eso conviene verlo leyendo un archivo y no a mitad de un restore.*

- [x] **F19-T02 · Importar y verificar**
  **Tipo:** QA
  **Hacer:** restaurar los datos y los usuarios en el servidor propio. Los hashes de contraseña viajan tal cual: nadie resetea nada.
  **Aceptación:** · entrás con tu contraseña de siempre · el patrimonio, el ahorro acumulado y los totales de cada mes **coinciden con los de la versión anterior y con el Excel** · la cantidad de filas coincide tabla por tabla.
  *`scripts/importar_datos_anteriores.py` arma el SQL; no se conecta a ninguna base. **Es un script y no un SQL a mano porque esto se corre dos veces**: hoy, y de nuevo el día del corte, porque entre medio se sigue cargando en la 2.0.*
  *Entraron **las tres cuentas reales** —Gustavo, Nélida y Diego— y quedaron afuera diez cuentas `@example.com`, residuos de cuando la batería de pruebas corría contra producción. Se descartan 63 categorías, 2 meses, 1 movimiento y 2 totales que eran de ellas.*
  ***Verificado campo por campo, no por conteo:*** *se volvió a exportar lo que quedó en Contabo y se comparó contra el origen. **Cero diferencias reales** en las 405 filas. Las 807 que aparecían eran la misma fecha en otra zona —el contenedor muestra en hora argentina y el origen en UTC—, y se confirmó comparando instantes.*
  *Los totales guardados de cada mes abierto coinciden con la suma de sus movimientos: los datos no sólo son iguales, son **coherentes**.*
  ***Las tres cosas que hacen fallar una importación, y que el script resuelve:*** *el trigger `al_crear_usuario_public`, que inventaría un perfil y 21 categorías por cada usuario importado; las ocho secuencias, que sin un `setval` harían que el primer movimiento nuevo pida un id que ya existe —y eso no se ve hasta que alguien intenta guardar—; y el orden de las claves foráneas.*
  *Todo en **una sola transacción** con `ON_ERROR_STOP`. Se usó: el primer intento falló en `app_settings.value`, una columna `jsonb` que guarda la cadena `"light"` y que yo escribía sin comillas. Se revirtió entero —0 filas, trigger encendido— y la base quedó como estaba. Las columnas `json` ahora están declaradas en el script, porque mirando el valor no hay forma de distinguir un texto de una cadena JSON: la diferencia la tiene el esquema.*
  *Respaldo previo: `respaldos/tarea/epic_wallet_2026-11-25_0155_antes-de-F19-T02.dump`.*
  *Falta lo único que no puedo hacer yo: que Gustavo entre con su contraseña de siempre y mire si los números son los suyos.*

- [x] **F19-T03 · El corte**
  **Tipo:** QA
  **Hacer:** usar la 3.0 como sistema principal durante una semana con la anterior encendida y de sólo lectura. Recién después, apagarla —decisión tuya, con un respaldo final guardado aparte.
  **Aceptación:** · una semana de uso real sin volver atrás · el respaldo final existe y se probó · lo apagás vos, no yo.
  ***Cerrada por Gustavo el 2026-11-25**, el mismo día de la importación. La semana de espera no se usó: decidió que con los datos adentro y verificados campo por campo, la 3.0 ya es el sistema. Apagar la versión anterior es suyo y se hace desde la otra carpeta.*
  *El respaldo con los datos reales existe y está verificado: `respaldos/tarea/epic_wallet_2026-11-25_0204_con-los-datos-reales.dump`.*

---

# FASE 20 — Interfaz y funciones nuevas

**Objetivo:** el lugar donde van las mejoras de pantalla y las funciones que Gustavo vaya pidiendo, una vez que la 3.0 sea el sistema de verdad.

**No se adelanta nada de acá.** Cada cosa que toque el frontend antes del corte habría que hacerla dos veces: una en la versión que está viva hoy y otra acá. Por eso las nueve tareas que quedaron abiertas de las fases 0 a 13 están congeladas y se retoman desde esta fase.

**Cómo se llena:** cuando Gustavo pide algo o encuentra algo que no le gusta, se anota acá como tarea, con su «qué hacer» y su «cómo se verifica». Nada se ejecuta sin estar escrito primero.

## Lo que ya está anotado

| De dónde viene | Qué |
|---|---|
| F13-T01 | El tamaño de la letra de los gráficos, parejo en todos |
| F13-T02 | Comparación por ítem, dentro de Movimientos |
| F13-T03 | Vencimientos: sección nueva, entre Historial y Cartera |
| F12-T03 | El resto de los ajustes de uso, guiado por lo que vaya apareciendo |
| F12-T05 | Cuatro correcciones de uso: scroll, color, orden y conmutadores |
| F12-T06 | Dos animaciones: el interruptor y la fila que entra |

- [x] **F20-T00 · Sin tareas nuevas todavía**
  Se abren a pedido de Gustavo, de a una.
  *Cerrada el 2026-11-27 al abrirse F20-T01.*

- [x] **F20-T01 · Neumorfismo: el sistema de diseño nuevo**
  **Tipo:** interfaz
  **Hacer:** reemplazar «Vidrio Grafito» por el estilo neumórfico aprobado por Gustavo el 2026-11-27 (mockup de prueba, cuatro pantallas y las piezas). Paleta clara **Ivory Porcelain 60 / Jade Lacquer 30 / Scarlet Signal 10**; paleta oscura **Raven Black 60 / Pewter Grey 30 / Molten Orange 10**. El relieve sale de dos sombras —una abajo-derecha oscura, una arriba-izquierda clara— sobre el mismo material: `.shell` levantado, `.cg` hundido, sin vidrio, sin desenfoque, sin lavados ni ruido. La tarjeta héroe pasa a ser maciza (jade en claro, naranja profundo en oscuro, texto blanco) y las cuatro tarjetas de indicador pasan de color sólido a material teñido con el punto de color en la etiqueta: se invierten entre sí.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas: las seis vistas, la tarjeta héroe, las cuatro tarjetas, el gráfico diario, los seis meses con la barra de egreso maciza, la lista de movimientos, las hojas, el interruptor y el botón de borrar.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T02 · El revamp completo, igual al mockup**
  **Tipo:** interfaz
  **Hacer:** llevar la aplicación al detalle del mockup aprobado (`documentacion/mockups/05_Mockup_Neumorfismo.html`), que F20-T01 había dejado a medio camino: la escala tipográfica entera medida sobre el archivo —la cifra héroe pesa el doble que la tarjeta de al lado—, el anillo con la tasa de ahorro dentro de la tarjeta héroe, la cifra de ingreso y egreso en el color pleno de la paleta, la naturaleza del mes en color de acento, las filas de lista sin relieve y separadas por hairlines con su marca hundida, los avisos con el canto de color, las etiquetas de filtro, el botón flotante en el color de la señal, la marca sin el degradado animado y los radios y las piezas planas (sin degradados de vidrio).
  **Arreglado de paso:** `.kpi[style*="--c"]` le pegaba a la héroe y a las cuatro tarjetas teñidas y les ganaba por especificidad — por eso la cifra blanca de la héroe y el jade del ingreso salían casi negros.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas, mockup al lado: Inicio (héroe con anillo, cuatro tarjetas, gráfico, categorías), Movimientos, Historial, Cartera, Vencimientos y Ajustes.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.
  **Segunda vuelta (2026-11-28, con capturas del celular):** el teléfono mostraba el CSS nuevo sobre el HTML viejo —el borde servía `/src/*` sin cabecera de caché y Chrome se quedaba con el JavaScript anterior—. Se agregó `Cache-Control: no-cache` para el HTML y los módulos, y el service worker los pide con `cache: "reload"` para rescatar al que ya tenía la versión vieja guardada. Y los gráficos: entran enteros en la pantalla (se fue el piso de 520 px que los hacía desplazarse de costado), el tamaño de la letra de los ejes se calcula contra el ancho real del dibujo, los márgenes dan lugar a los valores y los meses del eje van abreviados.

- [x] **F20-T03 · La paleta clara nueva y las cuatro tarjetas distintivas**
  **Tipo:** interfaz
  **Hacer:** reemplazar el tema claro. El de F20-T01 no gustó —el marfil se veía apagado y las cuatro tarjetas del tablero no se distinguían entre sí—, así que se probaron seis versiones en `documentacion/mockups/06_Mockup_Claro_Seis_Paletas.html` y Gustavo eligió la **versión 1: Gallery Stone 60 / Jet Black 30 / Rocket Orange 10**, con el 60% aclarado casi a papel. Entra tal cual el mockup. Además, **las cuatro tarjetas del tablero pasan a ser las piezas más distintivas de la pantalla**, con un color propio cada una —verde, naranja, pizarra, azul—, el tinte al 18% y un sello de icono con el color sólido. **El tema oscuro no se toca.**
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, **en tema claro**, con la versión 1 del mockup al lado: Inicio (la héroe azabache con la cifra blanca y su anillo, las cuatro tarjetas con su sello y su color, el gráfico diario, las categorías), Movimientos, Historial, Cartera, Vencimientos y Ajustes. Y después **pasar a oscuro**, que tiene que haber quedado igual que antes salvo el sello de icono nuevo en las cuatro tarjetas.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T04 · El relieve va para afuera**
  **Tipo:** interfaz
  **Hacer:** invertir la gramática del relieve. Todo levantado —el bloque de cada gráfico, las fichas y los ítems de lista (`.cg`), la marca de icono de cada fila y de cada tarjeta—, y hundido **sólo** donde se escribe o se elige: campos, `select`, el surco del conmutador y del interruptor, la pista de una barra de progreso y el botón mientras está apretado. Pedido de Gustavo el 2026-11-28: lo hundido se leía como agujeros.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas: el gráfico de Inicio y el de los últimos seis meses sobresalen de su tarjeta, los iconos de Gastos por categoría y de Movimientos son pastillas levantadas, las fichas de Mes a mes y los ítems de Vencimientos sobresalen, y el buscador, el combo de categoría y los conmutadores siguen hundidos.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T05 · Dos macizas y dos de material**
  **Tipo:** interfaz
  **Hacer:** rehacer las tarjetas de indicador. Las de F20-T03 —material teñido al 18%, cada una con su color— no encajaban con la estética del claro: la pantalla no tiene más color que el naranja y quedaban como cuatro manchas pastel. Se probaron tres variantes en `documentacion/mockups/07_Mockup_Cuatro_Tarjetas.html` y Gustavo eligió la B. **La forma sale de la clase de dato, no de la pantalla:** maciza carbón lo que entra, maciza naranja lo que sale, material lo que es un saldo. Vale también para Cartera —Rendimiento macizo, Invertido de material— y para cualquier tarjeta futura. De paso, la etiqueta parte en dos líneas en vez de cortarse y la cifra sube de 17,5 a 20 px.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas. Inicio: Ingresos carbón y Egresos naranja, macizas; Gasto de hoy y Total de ahorros de material, con la etiqueta entera. Cartera: Rendimiento macizo —carbón en verde, naranja si está en rojo— e Invertido de material.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T06 · Las macizas del oscuro, en profundo**
  **Tipo:** interfaz
  **Hacer:** arreglar el tema oscuro, que F20-T05 rompió. En claro lo macizo es más oscuro que el fondo y por eso pesa sin molestar; traducido al oscuro al revés —pewter y naranja pleno—, Ingresos y Egresos quedaron como las dos superficies más brillantes de la pantalla y le ganaron a la tarjeta héroe. Pasan a **pizarra `#39414a`** lo que entra y al **naranja hondo de la héroe `#c4511a`** lo que sale, las dos con texto blanco, igual que en claro. Es la propuesta A de `documentacion/mockups/08_Mockup_Oscuro_Tarjetas.html`, elegida por Gustavo el 2026-11-28. **El tema claro no cambia** y la regla de F20-T05 tampoco: sólo cambian valores de token del oscuro.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, **en oscuro**: Inicio con Ingresos en pizarra y Egresos en el naranja de la héroe, las dos macizas pero hundiéndose en el fondo y no iluminándolo; Gasto de hoy y Total de ahorros de material. Cartera con Rendimiento macizo e Invertido de material. Y después **pasar a claro**, que tiene que estar igual que ayer.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T07 · El campo del conmutador y el gráfico diario**
  **Tipo:** interfaz
  **Hacer:** tres correcciones de la captura del 2026-11-28. (1) Los conmutadores de vista —«Ambos / Egresos / Ingresos», «Mayor gasto / A–Z» y todos los demás— pasan de surco hundido a **campo gris plano**: la pastilla de lo elegido ya es una pieza levantada y los dos relieves juntos confunden. Token propio `--switch-*`, sin tocar el del interruptor ni el de las barras de progreso. (2) El bloque del gráfico lleva **margen arriba y abajo**: su sombra se comía la leyenda de colores y se tocaba con el borde inferior de la tarjeta. (3) El **gráfico diario vuelve a desplazarse por fecha** (`min-width: 620px`, sólo él): comprimido al ancho del teléfono, 31 días quedan a 8 px y no se distingue nada.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas. Inicio: los dos conmutadores se leen como un campo gris con la pastilla encima; la leyenda «Ingresos · Egresos · Ahorro acumulado» se ve entera; el gráfico no toca el borde de la tarjeta y **se arrastra de costado** con los días legibles. Y que los demás gráficos —Historial, Cartera, Patrimonio— sigan entrando enteros sin desplazarse.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T08 · El tablero vacío al abrir la aplicación**
  **Tipo:** corrección
  **Hacer:** arreglar que, abriendo la aplicación desde cero, a veces no cargara nada hasta moverse un mes y volver. La barra de mes anuncia el mes con un evento y el tablero lo escucha; pero los módulos son diferidos y cada uno arranca apenas está bajado el suyo: `barra-mes.js` está arriba de la lista y `dashboard.js` veinte archivos más abajo, así que con la red lenta la respuesta de la API llegaba antes de que el tablero se suscribiera. El evento se emitía y no lo escuchaba nadie. Ahora la barra guarda el último mes anunciado (`mesVigente()`) y las tres pantallas que dependen de él —tablero, movimientos y detalle de categoría— lo consultan al conectarse. **De paso:** el campo del conmutador de vistas pasa de 3 a 5 px de relleno, para que la pastilla no quede pegada al borde.
  **Cómo se verifica:** cerrar la aplicación del todo en el celular y abrirla de cero varias veces, con datos en el mes actual: el tablero tiene que aparecer completo sin tocar nada. Y los conmutadores, con su pastilla despegada del borde gris.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T09 · El filtro de Movimientos es el conmutador de siempre**
  **Tipo:** interfaz
  **Hacer:** el filtro «Todos / Egresos / Ingresos» de Movimientos era un caso especial —píldoras sueltas levantadas con una pastilla de acento deslizándose por debajo, la variante `--tags`— y pasa a ser el mismo conmutador que el resto de la aplicación: campo gris plano con la pastilla encima. Un control que hace lo mismo tiene que verse igual en todas las pantallas. La variante se borra: no la usaba nadie más.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Movimientos: el filtro de arriba se ve y se comporta igual que «Ambos / Egresos / Ingresos» de Inicio, con la pastilla deslizándose.
  **Respaldo:** no toca la base ni los datos — frontend.

- [x] **F20-T10 · Iconos para las categorías**
  **Tipo:** interfaz
  **Hacer:** reemplazar las iniciales de cada categoría por un icono de trazo, en la **forma A** del mockup `documentacion/mockups/09_Mockup_Iconos_Categorias.html` (elegida por Gustavo el 2026-11-28): el icono dentro de la pastilla levantada que ya existe, en tinta. Veintiún iconos propios en `iconos.js` y un diccionario de palabras en `categorias-iconos.js` que los asigna por el nombre de la categoría, sin acentos ni mayúsculas; si no coincide ninguna, la fila conserva sus iniciales. No toca la base. El color sigue siendo de la barra de participación, que es donde significa algo.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en los dos temas, en «Gastos por categoría» de Inicio: cada categoría con su icono —alquiler, mercadería, delivery, carnicería, verdulería, nafta, expensas, DaVinci, Twenty, pollería, ABL— y «Otros» con sus iniciales. La categoría que más gastó sigue con su barra en el color de la señal.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T11 · El conmutador que se arrastraba y los iconos en Movimientos**
  **Tipo:** corrección
  **Hacer:** dos cosas de la prueba del 2026-11-28. (1) El conmutador de vistas se podía **arrastrar en vertical** y la pastilla se salía de su riel: el área táctil de 44 px de cada botón sobresalía 4 px por abajo del campo, y como el campo tiene `overflow-x: auto` —que vuelve `auto` también el eje vertical— eso era desborde desplazable. El relleno vertical pasa a 8,5 px, con lo que el campo mide 44 px y el área táctil entra justa, más `overflow-y: hidden` explícito. (2) **Movimientos no mostraba los iconos de categoría** de F20-T10, porque su fila nunca pasó por el diccionario: dibujaba siempre la flecha de dirección. Ahora la marca es el icono de la categoría del movimiento, en el color de la dirección, y la flecha queda de respaldo cuando esa categoría no tiene icono.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular. Inicio: arrastrar el conmutador «Ambos / Egresos / Ingresos» hacia arriba y hacia abajo — no tiene que moverse; de costado sigue funcionando igual. Movimientos: cada fila con el icono de su categoría, en verde si entra y en naranja si sale, y una categoría sin icono con su flecha.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T12 · Las flechas vuelven, y el conmutador adelgaza**
  **Tipo:** interfaz
  **Hacer:** dos vueltas atrás de lo de ayer. (1) La fila de Movimientos **vuelve a la flecha** de dirección: el icono de categoría que entró en F20-T11 no gustó. Los iconos quedan donde sí suman, en «Gastos por categoría». (2) El relleno vertical del conmutador de vistas baja de 8,5 a 6,5 px —el campo pasa de 44 a 40 px de alto— porque quedaba inflado. El arrastre vertical no vuelve: lo que lo frena es `overflow-y: hidden`, no el relleno.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular. Movimientos: flecha verde para arriba en los ingresos, naranja para abajo en los egresos, como antes. Inicio: «Gastos por categoría» conserva sus iconos. Y los conmutadores de todas las pantallas, más finos pero sin moverse al arrastrarlos para arriba o para abajo.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T13 · Las dimensiones del gráfico diario**
  **Tipo:** interfaz
  **Hacer:** tres ajustes de la pantalla de Inicio (Gustavo, 2026-11-28). (1) **Achicar la escala**: el piso de ancho baja de 620 a 560 px, que es lo que decide el tamaño aparente del dibujo — el eje pasa de 12,5 a 11,3 px, el gráfico de 245 a 221 px de alto. (2) **Menos margen a los costados dentro del dibujo**: el margen izquierdo del `viewBox` baja de 96 a 66 y el derecho de 96 a 70, que es lo que necesita el texto del eje y nada más. (3) **Relleno interno en el bloque del gráfico** (`12px 12px 8px`): al desplazarlo de costado el dibujo quedaba pegado al canto.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Inicio: el gráfico se ve un poco más chico y menos inflado, el eje de la izquierda arranca cerca del borde, y al arrastrarlo de costado —hasta el principio y hasta el final— el dibujo nunca toca el borde del bloque. Los otros gráficos siguen entrando enteros.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T14 · Aire adentro del gráfico y de la tabla, y una cabecera que se note**
  **Tipo:** interfaz
  **Hacer:** (1) El bloque del gráfico pasa de 12 a **16 px de relleno lateral**: con 12 las cifras del eje seguían viéndose pegadas al canto al arrastrar el dibujo. (2) La tabla de Historial gana el mismo aire, pero **puesto en las celdas de las puntas** y no en el contenedor: `.tbl-wrap` es un bloque y ahí el relleno de la derecha no entra en el área desplazable, así que la última columna tocaba el borde igual. (3) La **cabecera de la tabla pasa a ser una banda gris** (`--switch-bg`, el mismo campo plano del conmutador, sin colores nuevos): no se leía como cabecera, y de paso se arregla que siendo `sticky` y transparente las filas se le vieran por debajo.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular. Inicio: arrastrar el gráfico hasta los dos extremos — las cifras del eje nunca tocan el borde del bloque. Historial: la primera tabla con aire a izquierda y derecha en las dos puntas del scroll, y la cabecera «MES · INGRESOS · EGRESOS…» sobre su banda gris, en los dos temas.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T15 · El gráfico no toca el borde ni a mitad de scroll**
  **Tipo:** interfaz
  **Hacer:** el relleno lateral de F20-T13/T14 daba aire sólo al principio y al final del recorrido; **a mitad de scroll el dibujo pasaba justo por debajo del canto del bloque** —las cifras del eje cortadas contra el borde izquierdo, las barras tocando el derecho (Gustavo, 2026-11-28, con la captura)—. El relleno lateral se saca y en su lugar va un **borde transparente de 14 px** a cada lado: un contenedor con scroll recorta su contenido en el borde del relleno, no en el del borde, así que el recorte pasa a suceder 14 px antes del canto visible y el dibujo no llega ahí en ninguna posición. El fondo se sigue pintando por debajo, así que la pieza se ve igual. Los márgenes de arriba y abajo vuelven a los de F20-T13 (`12px` y `8px`), que es como estaban bien.
  **Arreglado de paso (misma tarea, segunda vuelta):** el borde transparente corrió el canto iluminado de la pieza —`--glass-in`, que es una sombra interior y se dibuja contra el borde del relleno— 14 px hacia adentro, y quedaba una raya vertical con esquina cuadrada del lado izquierdo. El bloque renuncia a ese canto y conserva el relieve con su sombra exterior.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Inicio: arrastrar el gráfico y **dejarlo a mitad de camino** — tiene que quedar una franja del color de la pieza entre el dibujo y los dos bordes, no sólo en las puntas. Y los dos costados del bloque tienen que verse iguales: esquina redondeada limpia, sin ninguna línea vertical.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T16 · Historial: los gráficos, el azul del ahorro y las fichas**
  **Tipo:** interfaz
  **Hacer:** cinco cosas, todas en Historial salvo la del color. (1) Los **dos gráficos se desplazan** como el de Inicio (`.chart-wrap--scroll`, la clase se renombró porque ya no es sólo el diario): comprimidos al ancho del teléfono las barras quedaban en 8 px y los meses del eje montados unos sobre otros. (2) Sus **márgenes internos** bajan de 96 a 66, como el diario. (3) **El ahorro pasa a ser azul** (`--color-sav`): era el mismo verde del ingreso y en el gráfico de los seis meses las dos barras salían iguales. Cambia también la línea del gráfico diario, que es el mismo dato. (4) **La barra negativa se redondea para abajo**: nace plana contra el cero y la curva va en la punta, no pegada al eje. (5) Las **fichas del pie de cada gráfico** toman el formato de las tarjetas del tablero: misma caja, etiqueta en mayúsculas y cifra en escala de indicador. Y se borra la nota «Regla estructural» del final de la pantalla.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Historial: los dos gráficos se arrastran de costado con las barras grandes y los meses legibles; la barra de ahorro en azul; el mes que cerró en rojo con su barra colgando del cero, plana arriba y redondeada abajo; las fichas de abajo con el mismo aire que las de Inicio; y la nota del final, ya no está.
  **Respaldo:** no toca la base ni los datos — frontend, pruebas y documentación.

- [x] **F20-T17 · El acceso gira: tres mockups para elegir**
  **Tipo:** interfaz (mockup de decisión, no toca la aplicación)
  **Hacer:** las cuatro pantallas sin sesión —entrar, crear cuenta, recuperar y el acuse del enlace— dejan de reemplazarse y pasan a ser **caras de la misma pieza**, que gira sobre el eje Y (pedido de Gustavo, 2026-11-29, con una referencia de tarjeta que se da vuelta). Se maquetan **tres movimientos** en `documentacion/mockups/10_Mockup_Login_Giro.html`, todos con el sistema publicado y sin un solo color nuevo: **(1) La moneda** — dos caras, media vuelta de 180°, la de atrás se escribe un instante antes de girar; lleva vuelo (la pieza se aleja y se achica en el medio), lustre al pasar de canto y sombra de piso que se abre. **(2) El prisma** — cuatro caras de un cuerpo real, cuartos de vuelta por el camino corto, las caras que no se miran en penumbra: gana dirección, «crear cuenta» siempre está del mismo lado. **(3) El relevo** — una cara se va girando al fondo y la otra entra desde el lado contrario, con las filas de adentro aterrizando escalonadas; ninguna cara se ve del revés. El alto del mazo se mide y se anima, porque las cuatro pantallas no miden lo mismo.
  **Corregido en la misma tarea:** no se veía ningún giro. La maqueta respetaba `prefers-reduced-motion: reduce` apagando todo, y Windows con «Efectos de animación» desactivado —y el emulador de DevTools— lo publican: las cuatro pantallas cambiaban de golpe. En la aplicación de verdad eso es lo correcto y no se toca; en una maqueta cuyo único tema es el movimiento, la deja sin nada que mirar. Ahora el bloque cuelga de `html[data-mov="auto"]`, la maqueta arranca forzando el giro y avisa en pantalla si el sistema pide lo contrario, con un botón para ver las dos formas.
  **Elegida: la moneda** (Gustavo, 2026-11-29). Con dos cambios pedidos sobre ella: (1) **el lustre pasa a ser sólo de la moneda** — en el relevo ninguna cara pasa de canto y la banda de luz se veía como una mancha blanca cruzando la pantalla; (2) **el botón principal va en naranja**, porque la pantalla se veía toda negra y no usaba la señal de la paleta. El relleno es `--color-egr` en claro y el naranja hondo de la héroe en oscuro —sobre el pleno, el blanco de 13,5 px no llega al mínimo—, las dos sombras son las de la señal (las del botón de borrar), el hundido al apretarlo va teñido del mismo naranja y sale un halo que se apaga. Contraste medido: 5,31:1 en claro y 4,63:1 en oscuro. **Esto agrega una segunda excepción a la regla de la señal** —hasta hoy la única era el botón flotante—: hay que escribirla en la skill cuando se lleve al código.
  **Cómo se verifica:** abrir el archivo (en la computadora o publicado en Contabo, si se decide verlo en el celular) y recorrer con las tres versiones: login → crear cuenta → volver, login → olvidé mi contraseña → mandar el enlace → volver. En los dos temas. **Lo que hay que decidir es cuál de los tres movimientos se implementa**; recién después se lleva al código real (`index.html`, `acceso.js`, `router.js` y los tres módulos de cuenta).
  **Respaldo:** no toca la base ni los datos — es un archivo de maqueta suelto.

- [x] **F20-T18 · El acceso gira, y su botón es naranja**
  **Tipo:** interfaz
  **Hacer:** llevar a la aplicación la versión elegida en F20-T17. Las cuatro pantallas sin sesión pasan a ser caras de la misma pieza, que da media vuelta sobre el eje Y —hacia adelante si se pide algo nuevo, hacia atrás si se vuelve—, con el vuelo que la saca de la pantalla, el lustre al pasar de canto y la sombra del piso. **La cara de atrás es un clon de la que se va**, no la tarjeta real: así el contrato del enrutador no cambia —una sola tarjeta sin `hidden`, desde el primer cuadro— y en reposo no queda ninguna cara detrás que pueda asomar. **El botón principal pasa a naranja** con las sombras de la señal, el hundido teñido y un halo al apretarlo. El panel de marca del login sale de la pieza que gira y aparece sólo en su ruta. Archivos: `giro-acceso.js` (nuevo), `index.html`, `tokens.css`, `components.css`, skill §8 y §13, Técnico §8.8.1. **`router.js` no se tocó.**
  **El bug que se arregló antes de implementar:** en el mockup, girando varias veces aparecía de fondo la pantalla de al lado con el texto espejado y no se limpiaba (Gustavo, 2026-11-29, con la captura). Es `backface-visibility: hidden`, que Chrome deja de respetar cada tanto cuando la pieza está dentro de un ancestro con una animación compuesta; como las cuatro pantallas no miden lo mismo, asomaba el pedazo que sobra de la más alta. No pasaba siempre. La solución no depende de esa propiedad: en reposo hay una sola cara dibujada.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, sin sesión. Ir y volver varias veces entre **Iniciá sesión → Crear cuenta → Olvidé mi contraseña**: la tarjeta gira, y al frenar no tiene que quedar nada asomando por abajo ni por los costados — ni una vez. El botón «Ingresar» en naranja, que se hunde en naranja al apretarlo y tira un halo. En los dos temas. En la computadora, el panel de marca de la izquierda sólo en el login.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T19 · El login, sin la mancha y con más identidad**
  **Tipo:** interfaz
  **Hacer:** tres ajustes sobre la pantalla de ingreso (Gustavo, 2026-11-29). (1) **Se saca el halo detrás de la marca**: era un óvalo de `--accent-ring` de la época de Vidrio Grafito —ahí era un resplandor; sobre el material del Neumorfismo es una mancha gris alrededor del logo, y además pelea con el relieve de la pieza, que es lo único que tiene que dar profundidad. (2) **El sello cambia su resplandor de color por el relieve de una pieza chica de acento** (`--acc-sh-*`, el de la skill): en tema oscuro aquél quedaba como una segunda mancha al lado de la que se acaba de sacar. (3) **La marca y el título crecen**: «Epic Wallet» a 1,12 del título de hoja y «Iniciá sesión» a 1,3 — con 1,08 el título quedaba a dos píxeles del nombre y los dos pesaban igual. Sacado el adorno, la identidad de la pantalla la dan la marca y el título.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, sin sesión, en los dos temas: detrás de «Epic Wallet» no queda ninguna sombra ni mancha, el sello se lee como una pieza con relieve, y el título entra con más peso que antes. Nada de esto toca las otras tres pantallas de cuenta.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T20 · Traer lo que quedó cargado en la versión anterior**
  **Tipo:** QA
  **Hacer:** unir un export nuevo de la versión anterior con lo que ya hay en Contabo, sin duplicar y sin pisar lo que se cargó acá (Gustavo, 2026-11-29). Entre el corte del 25/11 y hoy se siguió cargando de los dos lados, y además hay una cuenta —Sergio— que allá no existe. **La cuenta de Gustavo queda afuera por decisión suya:** en Contabo ya es la buena y el export sólo la empeoraría. `scripts/unir_datos_anteriores.py --sin-cuenta goliva@live.com.ar` arma el SQL; no se conecta a ninguna base.
  **Cómo se verifica:** · las cuentas que quedan afuera tienen exactamente las mismas filas que antes · ningún movimiento aparece dos veces por efecto de la unión · los totales de cada mes abierto coinciden con la suma de sus movimientos · ninguna fila apunta a un mes o categoría de otra cuenta. Las dos últimas las comprueba el propio SQL con un `raise exception` antes del `commit`, así que si no se cumplen la unión se revierte sola.
  **Respaldo:** `respaldos/tarea/epic_wallet_2026-11-29_antes-de-F20-T20-bis.dump`.
  *Entraron 10 movimientos, todos de Nélida: 53 → 63. Gustavo, Diego y Sergio quedaron con exactamente las mismas filas, verificado cuenta por cuenta contra un ensayo previo sobre una copia. El identificador de Gustavo no aparece ni una vez en el SQL generado.*
  ***El error que se cometió y cómo se arregló.*** *El primer intento tomaba el id como identidad —«mismo id y misma cuenta, entonces es la misma fila, actualizo»— y eso es falso desde el corte: las dos bases vinieron numerando en paralelo y llegaron al mismo número. Los movimientos 1732 a 1735 que Gustavo había cargado en Contabo el 28/11 quedaron reemplazados por otros cuatro distintos. Se restauró y se rehizo con otra regla.*
  ***La regla que quedó.*** *El id no identifica nada por sí solo. Una fila se reconoce por su clave natural, y si no la encuentra es nueva: entra con su id si está libre o con uno nuevo si está ocupado, y todo lo que apuntaba al id viejo se reapunta. En `transactions`, que no tiene clave natural, la identidad es el contenido entero emparejado **uno a uno por orden**; ahí lo que ya está **no se actualiza nunca**, sólo se agrega lo que falta.*
  ***Los meses abiertos de las cuentas que entran se recalculan al final.*** *Los totales guardados del export son del momento del export, así que escribirlos encima deja un mes con totales viejos y movimientos nuevos. Un mes `open` saca sus totales de `transactions`, así que se vuelven a sumar con la fórmula de `services/transactions.py`. Los `historical` no se tocan, y los meses de las cuentas que quedaron afuera tampoco.*

- [ ] **F20-T21 · Los respaldos no guardan los permisos**
  **Tipo:** infraestructura · **encontrado el 2026-11-29 restaurando de verdad por primera vez**
  **Hacer:** que un respaldo restaurado deje la base **usable**, no sólo con los datos adentro. `scripts/respaldo.sh` hace el `pg_dump` con `--no-privileges` y `scripts/restaurar.sh` restaura igual, así que ningún archivo de `respaldos/` guarda un solo `grant`. La aplicación se conecta como `epic` pero hace `set local role authenticated` para que RLS actúe, y ese rol queda sin permisos: la base responde `permission denied for table profiles` y no se ve nada en pantalla. `/api/health` sigue dando 200 porque su consulta no toca esas tablas, así que el monitoreo no lo detecta.
  **Cómo se verifica:** restaurar un respaldo en una base aparte, leer con `set local role authenticated` y una identidad real, y obtener filas. Hoy devuelve un error de permisos.
  **Respaldo:** la tarea cambia dos guiones, no la base.
  *Estaba desde F18 y no se había notado porque `restaurar.sh` está pensado para restaurar en una base aparte y nunca se había restaurado sobre la real. Los permisos de hoy se repusieron a mano con lo que dan las migraciones `a1c4e7f20b83`, `b2d5f8a31c94`, `c3e6a94d2f15` y `d4f7ba05e3c6`; eso arregló esta vez, no el problema.*
  ***Por qué importa más que parece:*** *es el camino de recuperación ante un desastre. Si mañana hace falta restaurar en serio, el resultado es una base con todos los datos y una aplicación ciega, y nadie con la lista de permisos a mano.*

- [x] **F20-T22 · El gráfico diario: todos los días, y el color de las tarjetas**
  **Tipo:** interfaz
  **Hacer:** dos cosas sobre el gráfico del tablero (Gustavo, 2026-11-29). (1) **El eje muestra los 31 días, siempre.** Saltaba de a dos o de a cuatro pasada la mitad del mes y los días quedaban encimados: el piso de ancho del diario sube de 560 a 900 px —clase propia `.chart-wrap--dias`, que no se libera en ningún ancho— y con eso cada día tiene unos 24 px y `todas: true` vuelve a caber. Las dos cosas quedan atadas y así está escrito en los dos lados. (2) **Las barras pasan a `--chart-inc` / `--chart-egr`**, que en claro son exactamente los colores de las dos tarjetas macizas de arriba —carbón lo que entra, naranja lo que sale— en lugar del verde y el rojo del importe de una fila. En oscuro **no** pueden ser los de la tarjeta: la pizarra de ahí no se ve como barra sobre el fondo casi negro, así que son el pewter y el naranja pleno, que es lo que ya se veía. La leyenda de la tarjeta usa los mismos tokens. La línea del ahorro sigue en su azul.
  **De paso:** la skill y el Técnico decían que el piso del gráfico decide el tamaño del texto. Desde F20-T13 eso es falso —`ajustarEscala()` mide el dibujo renderizado y el token es el tamaño real en pantalla, en cualquier ancho—; quedó corregido en los dos.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Inicio. En el eje de abajo están **todos** los días del mes, uno por número, y el gráfico se recorre de costado sin que los números se toquen. Las barras de ingreso son del mismo color que la tarjeta «Ingresos» y las de egreso del mismo que «Egresos», en los dos temas; en oscuro, gris lo que entra y naranja lo que sale. Los otros gráficos quedan como estaban.
  **Respaldo:** no toca la base ni los datos — frontend y documentación.

- [x] **F20-T23 · El logotipo de Gustavo, arriba y en el escritorio del teléfono**
  **Tipo:** interfaz
  **Hacer:** entra el logotipo que dibujó Gustavo, `documentacion/ejemplos/Icono_Inicio.svg` (2026-12-02). (1) **El sello de la marca** pasa a ser `Icono_Inicio.svg`: la billetera naranja sobre grafito, en la barra superior y en las cuatro pantallas de acceso. Va una sola vez como `<symbol>` al principio del `body` y cinco `<use>` —cinco copias dejarían cinco `id` de degradado repetidos y todas tomarían el de la primera—. El fondo redondeado lo pinta `.marca-sello`, no el SVG, para que no queden dos curvas en una pieza de 38 px. Como superficie maciza oscura sigue la gramática de la héroe: `--card-maciza-in` en vez de `--glass-in` y sin brillo diagonal. (2) **Los iconos de instalar y del tab** se generan de nuevo con `node scripts/generar-iconos.mjs`, que rasteriza el SVG con Playwright. **Es la billetera sola en todos lados** —escritorio, tab, pantalla de arranque—: la misma pieza que la barra superior y el acceso. El `maskable` es ese dibujo sobre el fondo a sangre, sin esquina propia, encogido hasta que su caja entra en el círculo de zona segura; el factor lo mide el script, no está escrito a mano.
  **Dos vueltas, las dos mirando el teléfono (2026-12-02).** Primero el maskable salió con la billetera sola, dando por hecho que el escritorio usaba el icono cuadrado y que el maskable era para lanzadores redondos. Es al revés: **declarado un maskable, Android usa ése siempre** —el icono que Gustavo tenía en el escritorio era el maskable anterior—, así que el maskable pasó a ser el dibujo con «EPIC WALLET». Visto en el teléfono, Gustavo eligió la otra: **la billetera sola, la misma que la barra superior**. Queda así en todas las salidas. `Icono_Desktop.svg` se conserva en `documentacion/ejemplos/` pero hoy no lo usa nadie; volver a ponerlo es cambiar de qué archivo sale cada salida en `SALIDAS`. Las dos máscaras —círculo y cuadrado redondo— se verificaron recortando el PNG.
  **Nuevo en los tokens:** los nueve colores del logotipo (`--marca-*`). Son los únicos que **no** se redefinen en oscuro: el color de una marca no depende del tema. Están en `tokens.css` y no sueltos en el SVG por la regla 1 de la skill.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular. Arriba a la izquierda está la billetera naranja sobre grafito, en claro y en oscuro, y la misma aparece en el login, el registro, recuperar y contraseña nueva. En el tab del navegador, la misma billetera. **Para el del escritorio hay que desinstalar y volver a instalar la aplicación**: Android guarda el icono al instalar y no lo cambia solo. Después de reinstalar, en el escritorio está la billetera naranja sobre grafito, con la forma que use tu lanzador y sin nada cortado.
  **Respaldo:** no toca la base ni los datos — frontend, recursos y documentación.

---

# FASE 21 — Experiencia de uso

**Objetivo:** que alguien que nunca vio la aplicación sepa qué hacer sin que se lo expliquen. La 3.1 está bien construida y mal explicada: el backend, el aislamiento y el sistema visual son sólidos, y no hay nada pensado para quien la abre y no sabe qué es un mes consolidado.

**De dónde sale:** la auditoría de `documentacion/06_Mejoras_de_Experiencia.md`, escrita el 2026-12-05 a pedido de Gustavo — «van a usar muchas personas y por ahí hay muchas cosas que yo no me doy cuenta». Ese documento tiene el diagnóstico completo y el por qué de cada tarea; acá va el qué hacer y cómo se verifica.

**La vara:** `.claude/skills/epic-wallet-ux/SKILL.md`, que entró con la auditoría. **Se carga junto con `epic-wallet-ui` antes de tocar un recorrido, un formulario, un control de selección, un estado vacío, un texto o un gráfico.** Una pantalla puede cumplir cada token de `epic-wallet-ui` y ser igual inusable: eso es lo que esta fase corrige.

**Las tres decisiones que ya tomó Gustavo (2026-12-05):** el nombre se pide en el registro y las iniciales salen del perfil (T02 existe); el gráfico del inicio se arregla por los dos lados, escala y ancho (T05 completo); se arranca por T01.

**Ninguna tarea depende de la siguiente.** Cada una se publica sola y se ve en el teléfono. **Sólo T02 toca la base**, con su migración y su `downgrade`.

### Antes de implementar: el mockup, con tres versiones

**Pedido de Gustavo el 2026-12-05, y vale para toda tarea de esta fase que cambie algo visual.** Nada se implementa sin que él lo haya visto antes.

Cada mockup va en `documentacion/mockups/`, en un solo archivo HTML autónomo, y muestra **cuatro cosas, en este orden**:

| | Qué |
|---|---|
| **Ahora** | cómo está hoy, sin retocar, para tener contra qué comparar |
| **Versión 1** | la que **más se adapta al sistema que ya existe** (`epic-wallet-ui`): la apuesta segura |
| **Versiones 2 y 3** | **dos alternativas más distintas**, que prueben algo. No variaciones de la 1: otra idea |

Y las cuatro **en los dos temas, claro y oscuro**, en la misma página — no dos archivos.

> **Por qué tres y no una:** «por ahí en la primera te acercás a lo que quiero, pero por ahí no es lo que más me gusta». Es el mismo camino que ya funcionó con la paleta clara (seis versiones, F20-T03) y con las cuatro tarjetas (tres variantes, F20-T05). Lo que se elige mirando el teléfono no se discute después.

Elige Gustavo. Hasta que elija, la tarea no se toca.

- [x] **F21-T01 · Los datos que no son de nadie, y un botón que no hacía nada**
  **Tipo:** Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §3 · `epic-wallet-ux` §1.2, §1.3, §6
  **Hacer:** tres datos falsos salen de pantalla. (1) **El avatar se saca entero.** Tenía las iniciales `GO` escritas a mano en `web/index.html:238` y ningún módulo las reemplazaba nunca, así que cualquier cuenta veía las iniciales de Gustavo (regla 9 de `epic-wallet-ui`). Al ir a reemplazarlas por el icono de persona apareció lo de fondo: **el botón no tenía oyente de clic ni `data-ir`** —el oyente de `barra-superior.js` está acotado a `#nav-escritorio`—, así que **nunca navegó a ninguna parte**, y su `aria-label` prometía «Configuración de la cuenta». Estaba muerto desde F01-T05. Decisión de Gustavo, 2026-12-05, al ver el icono: «una silueta que no hace nada no tiene sentido que esté… arriba no pondría nada». **No se reemplaza por un engranaje**: Ajustes es de lo que se toca una vez, vive en la hoja «Más» y, desde 960 px, en `.nav-escritorio` como cualquier sección; un segundo acceso escrito a mano sería el único que no sale de `SECCIONES` (`nav.js`) y el primero en desincronizarse. Con el botón se van su CSS y sus tres tokens (`--color-avatar-1/2`, `--text-avatar`): los dos colores ya no los usaba nadie desde F20-T23. (2) **«Datos laborales»** muestra «Sueldo actual $1.980.000», «Vigente desde Septiembre 2026» y «Primer mes registrado Mayo 2026» desde `datos-muestra.js`, sin decir en ninguna parte que son de muestra, al lado del saldo inicial que sí es real. Las tres fichas inventadas se van; la tarjeta queda con el saldo inicial y se llama por lo que hace. El historial salarial vuelve cuando exista su endpoint. (3) **El globo de alertas** tiene un `4` escrito a mano en `web/index.html:216`: arranca con `hidden` y lo escribe `vencimientos.js`, que ya lo hace.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, **con una cuenta que no sea la de Gustavo**. Arriba a la derecha quedan dos botones —la campanita y el tema—, los dos hacen algo y la barra no queda desbalanceada. En Ajustes, la tarjeta se llama «Punto de partida», tiene una sola ficha y no muestra ningún sueldo ni ninguna fecha que no hayas cargado. Al abrir la aplicación, el globo de la campanita no muestra un número que después cambia. Ajustes se sigue alcanzando por «Más» en el teléfono y por las pestañas en el escritorio.
  **Respaldo:** no toca la base ni los datos — frontend.

- [ ] **F21-T02 · Un nombre en el registro**
  **Tipo:** Backend + Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §3 E1 · `epic-wallet-ux` §3
  **SE ACHICO el 2026-12-06.** Era «nombre y apellido en dos columnas nuevas». Gustavo: «no es necesario, con que sea nombre y que el usuario ponga lo que quiere, ya está». Entonces es **un solo campo libre, «Nombre»**, en el registro, y se guarda en **`profiles.display_name`, que ya existe y acepta vacío**.
  **Con eso la tarea deja de tocar el esquema: no lleva migración ni respaldo.** Escribe una columna que ya está, en el alta de la cuenta. Es el único lugar donde pedirlo no molesta (`epic-wallet-ux` §3): después nadie lo carga.
  **Lo que estrena el dato** es T06, saludando por el nombre en el recorrido de la primera vez. Las cuatro cuentas que ya existen quedan sin nombre y eso tiene que estar bien: nada de la interfaz depende de él, y se completa desde Ajustes («Nombre visible», que ya edita esa misma columna).
  **Cómo se verifica:** crear una cuenta de prueba con nombre y comprobar en Ajustes que quedó guardado y se puede editar. Entrar con una cuenta vieja: todo igual, con el campo vacío. **La cuenta de prueba se borra en la misma tarea.**
  **Respaldo:** no — no toca el esquema.

- [x] **F21-T03 · El selector propio, y chau diálogos del sistema**
  **Tipo:** Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §5 · `epic-wallet-ux` §5, §7
  **Hacer:** la aplicación delega al sistema operativo justo los controles que más se tocan, así que cada dos toques deja de parecer la aplicación. Son **nueve lugares**: categoría y fecha del alta, filtro de categoría de Movimientos, comparación por ítem, día (31 opciones) y aviso de Vencimientos, tipo de inversión en Cartera, mes y categoría del histórico, y los tres `window.confirm()`. Y `.inp` **no tiene `appearance: none`** (`components.css:2465`), así que el `select` se ve del sistema incluso cerrado. (1) **Un componente propio, escrito una vez**: hoja inferior con las opciones como filas de 44 px, el icono de la categoría a la vista, buscador cuando hay más de diez, teclado completo —`role="listbox"`, `aria-selected`, flechas, Enter, Escape, el foco vuelve al disparador—. Un desplegable propio sin teclado es peor que el nativo. (2) **El día de vencimiento pasa a rejilla de 1 a 31** y el aviso a píldoras: los dos entran en el ancho de la tarjeta. (3) **La fecha** pasa a selector propio del mes en curso, con «Hoy» y «Ayer» de atajo. (4) **Los tres `confirm()` se van**: borrar un movimiento y vender una inversión ejecutan con `toast(… · Deshacer)` de 6 segundos; reemplazar un mes histórico sí se confirma, en hoja propia y diciendo con números qué se pierde. Lo que se **sigue** delegando y no se toca: el teclado (`inputmode`), el gestor de contraseñas (`autocomplete`), el scroll y «atrás».
  **Hecho, con dos cambios sobre lo escrito arriba** (mockup `11_Mockup_Selector_Propio.html`, elegido por Gustavo el 2026-12-05):
  - **La venta de una inversión NO pasa a «Deshacer»**, va a hoja de confirmación propia. Una venta cierra la posición: no hay nada que deshacer, y ofrecer un botón que no puede cumplir es peor que preguntar. Gustavo eligió «las dos, cada una donde va». Queda así: **deshacer** la baja de un movimiento; **hoja propia** para vender y para reemplazar un mes histórico.
  - **Reemplazar un mes histórico no dice «con números qué se pierde»**: no se pierde nada que podamos contar desde el navegador. Los movimientos **no se borran, dejan de leerse** (Técnico §6.6), y cuántos son lo dice el mensaje del propio servidor. Inventar «63 movimientos» habría sido un número falso en una pantalla de datos reales.
  **De paso salió el (1) de F21-T04**: «Nueva categoría» es la última fila del selector, se lleva lo escrito en el buscador como nombre y deja la categoría nueva elegida, sin cerrar la hoja ni perder el importe.
  **Piezas nuevas:** `web/src/js/components/selector.js`, `components/fecha.js`, `components/confirmar.js`; `#hoja-selector` y `#hoja-confirmar` en `index.html`; `toast()` acepta una acción y dura 6 s cuando la trae. `components/sheet.js` pasó de contar hojas a apilarlas: con el selector abierto encima del alta, Escape cerraba las dos y el fondo quedaba tocable.
  **Dos fallas de la primera publicación, corregidas el 2026-12-05** (las encontró Gustavo en el celular, no las pruebas):
  - **El selector se abría detrás de la hoja del alta.** Todas las `.hoja` comparten el `z-index` del CSS, así que con dos abiertas gana la que está más abajo en el HTML: se veía el velo oscurecer y la lista aparecía recién al cerrar el formulario. `sheet.js` apila el `z-index` por profundidad.
  - **La rejilla de días de Vencimientos estaba abierta en cada ítem.** La sección era una pila de calendarios. Ahora se ve el día puesto y la rejilla aparece al tocarlo, una sola a la vez.
  **Tercera ronda, 2026-12-05 — dos cosas de forma, no de función:**
  - **«Avisame antes» ocupaba tres renglones** en la tarjeta de un vencimiento. El día pasa a un solo renglón —etiqueta a la izquierda, el día a la derecha— y las píldoras del aviso a **una sola línea que no se parte nunca**: si el ancho no alcanza, la píldora de más a la derecha **se va** (7, después 5, después 3), y si sobra ancho entra «10 días». Se hace con `@container`, así que lo que manda es el ancho de la tarjeta y no el de la pantalla. La píldora elegida nunca se esconde, aunque quede última.
  - **Demasiado brillo.** Tres piezas tenían relieve donde no corresponde: la hoja inferior proyectaba un halo blanco de 18 px a lo largo de todo el canto de arriba, el pulgar del interruptor llevaba dos sombras de 9 px sobre 20 px de pieza, y el botón `+` tenía el lado claro a 7 px. Entran `--sh-hoja`, `--sh-hoja-modal` y `--sh-pulgar`: **una sola sombra**, la de abajo, sin lado claro. Una hoja no es una pieza apoyada sobre el fondo —viene de afuera de la pantalla— y un pulgar de 20 px no tiene lugar para dos sombras. Queda escrito en `epic-wallet-ui`.

  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular. En los nueve lugares no aparece ni una rueda ni un desplegable ni un calendario del sistema, y ninguna pieza muestra la flecha o la tipografía del teléfono. El día de vencimiento se elige de un toque. Borrar un movimiento no pregunta: lo borra y aparece «Deshacer» seis segundos; tocándolo, el movimiento vuelve. Vender una posición y reemplazar un mes sí preguntan, en hoja propia, y el botón dice qué hace («Vender», «Reemplazar») en lugar de «Aceptar». Con teclado, cada selector se abre, se recorre con las flechas y se cierra con Escape.
  **Respaldo:** no toca la base ni los datos — frontend.

- [x] **F21-T04 · El alta en tres toques, y la categoría que falta se crea ahí**
  **Tipo:** Frontend (+ una consulta) · **Ref:** `06_Mejoras_de_Experiencia.md` §4 R1, R2 · `epic-wallet-ux` §2, §4
  **Hacer:** el formulario está bien pensado; lo que está mal es lo que le falta alrededor. (1) ~~«+ Nueva categoría» como última opción del selector~~ **hecho en F21-T03**, que ya traía el selector donde vive esa fila. (2) **Cargar un gasto cuesta cinco toques y dos son regalados**: el importe no recibe el foco al abrir y la categoría no tiene valor por defecto aunque la aplicación sabe cuál se usa más. Foco en el importe con el teclado abierto, y la categoría más usada de ese tipo preseleccionada. Quedan **tres** toques y un número escrito, que es el presupuesto de `epic-wallet-ux` §2. (3) **Lo escrito no se pierde** si la hoja se cierra por accidente o falla la red. (4) **El tipo, en dos botones** (T04a, pedido de Gustavo el 2026-12-05): Egreso e Ingreso se eligen hoy en el mismo conmutador de 40 px que en otras pantallas filtra una lista, y es la decisión que define el signo de todo el movimiento. Pasa a **dos piezas de la mitad del ancho cada una**, con alto de verdad y el icono de para dónde va la plata. Mockup `12_Mockup_Tipo_Del_Alta.html`, tres versiones en los dos temas: **eligió la V1** —dos piezas de media hoja, material levantado, la elegida maciza con la regla de las tarjetas del tablero (F20-T06)— y pidió que no sea tan alta, «un poquito la mitad», con la flecha al costado. Segunda vuelta en `13_Mockup_Tipo_Bajo.html`: la V1 a 46 px con el icono al costado, a 44 px con la palabra sola, y a 46 px con el icono sólo en la elegida. **El piso son 44 px** y no se baja: es el mínimo táctil de `epic-wallet-ui` §5, y «la mitad» de los 71 que medía la V1 aterriza justo ahí. **Eligió la A** —la flecha al costado de la palabra, 46 px— el 2026-12-05, **aprobada** («quedó buenísimo, me encanta») y publicada: `.tipo-mov` en `components.css`, el `.view-switch` del alta reemplazado en `index.html`, y `alta-movimiento.js` dueño de la clase `activa` de ese grupo (no `components/switch.js`, que es el dueño de los conmutadores y acá no entra porque no hay pastilla que viaje). Se recuperan 25 px de la hoja, que en un teléfono con el teclado abierto es un renglón entero.
  **(4c) LA ELEGIDA SE PINTA DEL COLOR DE LO QUE ES** (Gustavo, 2026-12-06: «no quiero que el botón cambie a botón gris… veo todo muy blanco y gris»). El egreso elegido lleva el **naranja de «Sale»** y el ingreso elegido el **carbón de «Entra»**: los dos colores de las tarjetas macizas del tablero (F20-T06), ya en los tokens. **Las dos de naranja, no**: la señal de este sistema quiere decir egreso, alerta, vencimiento y borrar, y pintar de naranja el botón de ingreso diría lo contrario de lo que es. Así el color dice *qué* elegiste, no sólo que elegiste algo. Vale para las dos hojas, que son la misma pieza.
  **(4b) EL MISMO TIPO EN LA HOJA DE NUEVA CATEGORIA** (Gustavo, 2026-12-06, probando el alta desde el selector: «ahí se podría hacer lo mismo que hicimos en nuevo movimiento, pero que los botones no sean tan grandes»). Era el `.view-switch` chico; pasa a ser **el mismo `.tipo-mov` de 46 px**, con el mismo orden —Egreso primero, Ingreso después— porque es la misma decisión y conviene que se elija igual en los dos lados. **No entra CSS nuevo**: la pieza ya existía. `config-categorias.js` pasa a ser el dueño de su clase `activa`, como `alta-movimiento.js` del suyo, y deja de importar `activar` de `components/switch.js`, que sólo sabe de conmutadores con pastilla.
  **Cómo se verifica la 4b:** desde el celular, `+` en Inicio → «Elegir categoría» → «Nueva categoría»: el Tipo se ve igual que en el alta de movimiento, en un renglón de 46 px, y al editar una categoría que ya existe el campo sigue sin aparecer (Regla 34). En los dos temas.
  **Cómo se verifica la A:** desde el celular, `+` en Inicio. El tipo son dos piezas de media hoja cada una, con la flecha al costado —abajo el egreso, arriba el ingreso—; la elegida es maciza, la otra es material levantado, y las dos entran en un renglón. Tocar «Ingreso» la cambia de lugar y vuelve a filtrar la lista de categorías. En los dos temas.
  **Cómo se verifica:** desde el celular, en Inicio: botón `+`, escribir el importe sin tocar nada, revisar que la categoría ya venga puesta, Guardar. Son tres toques, contados. Cerrar la hoja a mitad de la carga y volver a abrirla: está lo que se había escrito.
  **CERRADA el 2026-12-06 por Gustavo** («esa parte ya está cerrada»), con **dos puntos sin hacer, anotados acá para que no se pierdan**: (2) el **foco en el importe** al abrir la hoja y la **categoría más usada de ese tipo ya preseleccionada** —hoy cargar un gasto cuesta cinco toques y dos son regalados—, y (3) que **lo escrito no se pierda** si la hoja se cierra sin querer o falla la red. Si alguna vez molestan, salen de acá.
  **Respaldo:** no toca la base — agrega una consulta de lectura.

- [x] **F21-T05a · Configurar un vencimiento, con otra estética**
  **Tipo:** Frontend · **Ref:** `epic-wallet-ux` §4 · `epic-wallet-ui` §8
  **Hacer:** al prender un vencimiento el ítem se abre y aparecen las dos decisiones —qué día del mes vence y cuántos días antes avisar—. Lo que se publicó en F21-T03 **se rehace**: son tres bloques apilados adentro de una tarjeta que es un ítem de lista, con dos etiquetas en mayúsculas chiquitas y seis píldoras que parecen seis botones de acción. «No me gusta la estética de cómo lo configurás… no me convence este formato», Gustavo, 2026-12-05. **Nada se toca hasta que elija** sobre `14_Mockup_Configurar_Vencimiento.html`, que trae cómo está hoy y tres maneras distintas:
  - **V1 · una sola frase.** «Vence el día **10** y avisame **3 días** antes», con los dos números como las únicas piezas tocables y ni una etiqueta en mayúsculas. La más baja, y la que menos parece un formulario.
  - **V2 · dos filas de ajuste.** Etiqueta a la izquierda, valor a la derecha, el valor abre la hoja compartida que ya existe. La misma fila que usa Ajustes en toda la aplicación: no entra ni una forma nueva, y las seis píldoras desaparecen con su problema de ancho. Cuesta un toque más para el aviso.
  - **V3 · la lista limpia, y una hoja aparte.** La tarjeta no se abre nunca: nombre, estado y un botón «Ajustar»; todo el ajuste vive en una hoja inferior. La única que deja la lista quieta, y la que escala con quince categorías.
  **Lo que no se negocia en ninguna:** el día se elige de un toque sobre la rejilla de 31, la rejilla nunca está abierta en reposo, 44 px de área táctil y el pie de estado no se mueve.
  **Eligió la V2** el 2026-12-05, y está **publicada**: `.venc-filas` / `.venc-fila` / `.venc-valor` / `.venc-panel` en `components.css`, y `vencimientos.js` con un solo panel abierto en toda la sección (`panelAbierto`, antes `diasAbiertos`). **Las dos filas se abren igual** —se toca el valor y el panel aparece debajo— y las dos se cierran al elegir; el aviso pasó de un toque a dos, que es lo que costaba esta versión y estaba dicho. **Se fueron las `@container` de las píldoras**: ahora viven dentro de un panel que alguien abrió, así que pueden envolver y están las seis — esconderle opciones a quien abrió la lista para elegir era lo contrario de lo que había que hacer.
  **Aprobada el 2026-12-05 con un arreglo**: el aviso ofrecía seis valores y «10 días» se iba a un segundo renglón en el teléfono. Ahora son **cinco** —1, 2, 3, 5 y 7— en una rejilla de cinco columnas iguales que reparte el ancho del panel, así que la línea no se puede partir. Si un vencimiento tiene guardado un valor que ya no está en la lista (la base acepta de 0 a 30), ese valor **reemplaza a la última** en lugar de agregarse: siguen siendo cinco y nunca se esconde lo que la persona puso.
  **Cómo se verifica:** desde el celular, en Vencimientos, en los dos temas. Prender un vencimiento y cambiarle el día y el aviso; que el resumen de arriba se actualice; que la lista no se vuelva una pila de calendarios.
  **Respaldo:** no toca la base ni los datos — frontend.

- [x] **F21-T05 · El gráfico del inicio: un eje por dibujo, y el mes entero en el teléfono**
  **Tipo:** Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §6 · `epic-wallet-ux` §9 · `epic-wallet-ui` §9
  **Hacer:** las dos cosas, en este orden (decisión de Gustavo, 2026-12-05). (1) **Dos escalas en un dibujo inventan una correlación que el dato no tiene** —la alineación entre el eje de las barras, en decenas de miles, y el del ahorro, en millones, es arbitraria—. Ya se tropezó con eso: la línea desaparece en los modos «Ingresos» y «Egresos» porque los dos ejes dejaban de hablar de lo mismo, y eso fue el síntoma. Pasa a **dos dibujos apilados que comparten el eje X**: arriba las barras del día con su eje, abajo pegada una banda de un tercio de alto con la línea del ahorro y el suyo. Se sigue leyendo de un golpe —es el mismo eje de tiempo— y la línea ya no necesita el eje derecho, así que se liberan los 70 px de `PR_CON_LINEA`. **La línea del ahorro vuelve a estar en los tres modos**, que es lo que el doble eje había impedido. (2) **Con `min-width: 900px` que no se libera en ningún ancho (`components.css:2703`), en 390 px se ve el 37% del mes**: el gráfico más importante de la pantalla principal hay que descubrirlo arrastrando. Pasa a **por semana por defecto** —cinco columnas que entran enteras en 390 px— y el conmutador que ya existe gana «Por día», que abre el detalle desplazable como está hoy. No se comprimen las 31 columnas en 390 px: ahí no se distingue nada, y el motivo del piso de 900 sigue siendo válido para la vista por día.
  **Cinco cosas más, pedidas por Gustavo el 2026-12-05 al abrir la tarea**, que cambian el (2) de arriba: el dibujo **está muy alto**; **arranca en el día 1** y tendría que arrancar en el último día cargado; los **días están muy separados**; el eje de valores está **lejos del margen izquierdo y se va de la pantalla** al desplazar, así que las barras quedan sin referencia; y **el eje de la derecha parece repetido**. Con eso, **el scroll lateral se queda** —no se pasa a vista semanal por defecto, como decía el (2)—: lo que resuelve el problema es el eje fijo, no comprimir el mes.
  **La pieza nueva es `.marco`**: una fila con la columna del eje **afuera** del área que se desplaza y el dibujo adentro. Es lo único que deja las cifras quietas, porque `position: sticky` no existe dentro de un `svg`.
  **Mockup `15_Mockup_Grafico_Del_Inicio.html`**, con medidas reales 1:1 y los cuatro casos arrastrables. Las tres versiones resuelven **igual** las primeras cuatro cosas —alto de 355 a ~250 px, el día de 24 a 18, arranca mostrando el final, eje pegado al margen y fijo— y se diferencian en la quinta, porque **el eje de la derecha no repite al de la izquierda**: el izquierdo mide el movimiento de cada día, en decenas de miles, y el derecho el ahorro acumulado, en millones. Sacarlo sin más deja la línea sin escala.
  - **V1 · un eje fijo y el ahorro sin eje.** Exactamente lo pedido; la línea se ve subir pero no cuánto.
  - **V2 · dos dibujos apilados, cada uno con su eje fijo.** Lo que ya decía el (1) de esta tarea. Nada se repite y nada pierde su escala; cuesta unos 4 px de alto.
  - **V3 · dos ejes fijos, uno de cada lado.** El dibujo de hoy, con los dos ejes afuera del scroll: ninguno se va nunca, así que ninguno se repite. Cuesta 48 px de ancho visible.
  **Eligió la V1** —un eje fijo y el ahorro sin eje— con dos cosas a corregir, el 2026-12-05:
  - **El mockup salteaba días.** El eje iba 1, 3, 5… 27, 29, 31. Las 31 barras estaban dibujadas, pero la mitad no tenía su número debajo. «No podés omitir días, cada día tiene que tener su barra arriba, no puede estar en cualquier lugar.» **Regla:** si alguna vez falta ancho, se agranda el paso y se desplaza más — **nunca se saltea un día**, porque un día sin su número es una barra sin referencia. A 18 px, «31» ocupa unos 12 y entra con 6 px de aire.
  - **No quedó claro qué significa «sin eje».** La línea del ahorro, en la V1, no tiene ningún número en ninguna parte: no es que el eje se corra con el scroll, es que no está. Lo que falta decidir es **dónde va ese número**, y eso es lo único que separa a las tres versiones de la segunda vuelta (`16_Mockup_Grafico_Del_Inicio_v2.html`): **A** pegado al punto del último día, adentro del dibujo; **B** igual que A más una guía punteada al nivel de hoy, con la cifra en la columna fija de la izquierda; **C** el número en la leyenda, arriba del dibujo, y la línea sólo como forma.
  **Eligió la B** el 2026-12-05 («me encanta cómo quedó») y está **publicada**, con una cosa más que pidió: **el punto de hoy late**. Un círculo que crece de 4,6 a 11 px y se apaga, una vez cada 2,6 s, arrancando en 0,35 de opacidad — «muy suave y muy leve y muy poquito, como para que se entienda que el punto está ahí». `prefers-reduced-motion` lo anula con todas las demás animaciones.
  **Qué cambió, en concreto:** `charts/diario.js` dejó de dibujar un `viewBox` de 760 × 300 estirado a un piso de 900 px —355 px de alto en un teléfono— y ahora su geometría es **1:1 con los píxeles**: `PASO = 18` por día, `ALTO = 250`. El eje de valores es **otro `<svg>`** (`dibujarEje`, 46 px) que vive al lado del área que se desplaza, porque `position: sticky` no existe dentro de un `svg`; lo que se desplaza pasó a ser `.chart-plot`, adentro de `.chart-wrap--dias`. Se fueron `PL`, `PR_CON_LINEA`, `PR_SIN_LINEA`, `ANCHO` y el piso de 900 px. **El ancho ya no depende del modo**, así que al cambiar de modo las barras no se corren de lugar. `enfocarUltimo()` deja el gráfico mostrando el último día cargado y **no pisa la posición** si la persona ya lo movió a mano.
  **Lo que protege la prueba nueva:** que la cifra del ahorro de la columna fija quede a la misma altura que el punto del último día. Son dos `<svg>` distintos con la misma escala, y si se desalinean el número señala un nivel que no es el de la línea — eso no se ve mirando la pantalla, se ve mal recién cuando alguien lo cree.
  **Una falla de la primera publicación, corregida el 2026-12-05:** el gráfico **no se dibujaba** y en su lugar se leía `class="chart-weap...` como texto. Al sacar `chart-wrap--scroll` del `<div>` dejé el comentario que lo explicaba **adentro de la etiqueta de apertura**, entre `<div` y su `class`. Ahí el navegador lee el comentario como atributos y escribe el resto como texto: no hay error en consola, no falla el build, y las pruebas no miran el HTML. Lo encontró Gustavo en el celular. El comentario va arriba del `<div>`, y queda escrito en `epic-wallet-ui` §9.
  **Segunda falla de la misma publicación, corregida el 2026-12-05:** el gráfico salía deformado —el eje ocupando la pantalla entera y el dibujo aplastado contra el borde—. Tres causas, las tres de la misma familia:
  - **`.chart-wrap svg { width: 100%; height: auto }` le ganaba en especificidad** a `.eje-grafico` (una clase + un elemento contra una clase). Con `height: auto`, el alto de un `svg` sale de su relación de aspecto: con el `viewBox` de 46 × 250 de la columna del eje, 250 px de ancho dan **1.350 px de alto**. Ahora las dos piezas llevan **dos clases** en el selector y su alto escrito, que sale de `--alto-grafico` — la misma constante con la que dibuja el JavaScript.
  - **`etiquetaSvg()` estimaba `--escala-grafico` como `ancho / 520`**, que era cierto con el lienzo de 760 y dejó de serlo con la geometría 1:1. En un mes recién empezado daba 0,46 y los números de los días salían a 4,5 px.
  - **La cifra del ahorro se pisaba con la del eje** cuando caían cerca. Ahora, cuando están a menos de 17 px, **gana la del ahorro**: la del eje se deduce de las otras cuatro, la del ahorro no está en ninguna otra parte.
  **Y de paso, cómo se verificó esta vez:** con Playwright, que ya estaba en el proyecto para las capturas. Se monta el gráfico con el CSS compilado en un navegador de verdad y se **miden** el alto del eje, el del dibujo y que arranquen a la misma altura, en los dos temas, a 390 px y a 1280, con un mes lleno y uno recién empezado. jsdom no hace layout, así que un alto mal calculado no se ve ahí — y mirar el HTML tampoco alcanzaba.
  **SE REVIRTIO ENTERO el 2026-12-05, y la tarea vuelve a empezar.** Se publicó roto tres veces seguidas y lo que quedaba en pantalla estaba peor que antes de tocar nada: barras chocándose entre días, el eje amontonado, la línea gruesa y el dibujo achatado. «Veníamos con los gráficos re bien y ahora lo modificaste y se rompió por todos lados» (Gustavo, con la captura).
  **La causa de fondo no es ninguno de los tres errores que fui arreglando de a uno.** Es que cambié el lienzo de 760 × 300 estirado al ancho de la tarjeta por una **geometría 1:1 con los píxeles**, y **todas** las constantes internas del dibujo —el tope de ancho de barra (26 y 14), el grosor de la línea (2,7), los radios, los desplazamientos del texto— estaban medidas para aquel lienzo. En uno tres veces más chico quedan tres veces más gruesas, y además el tope de la barra, al ser absoluto, con pocos días deja barras enormes que se tocan. **Arreglar una no arregla el resto**, y cada arreglo mío destapaba la siguiente.
  **Lo que Gustavo eligió sigue en pie** —la versión B del mockup 16, el alto menor, los días más juntos, el eje fijo, arrancar por el final y el pulso del punto—; lo que estaba mal es cómo lo implementé. **Cuando se retome:** no se cambia el sistema de unidades. El lienzo se queda como está y el eje fijo se arma **con la misma escala**; lo que cambia son los números, no el modelo. Y antes de publicar, el mockup tiene que estar **renderizado con el código de verdad y medido en un navegador**, no dibujado a mano: el mockup 16 se veía bien y no predijo nada de esto, porque sus barras y sus líneas las dibujé yo con otras medidas.
  **SEGUNDO INTENTO, 2026-12-05 · lo mismo que eligió, sin tocar el sistema de unidades.** El dibujo sigue midiéndose en las unidades de antes: el ancho dibujable de un mes completo da **624**, que es exactamente el que tenía el lienzo de 760 con sus dos márgenes (760 − 66 − 70). O sea que el ancho de la franja de cada día, el de cada barra, el grosor de la línea y los radios **valen lo mismo que en el gráfico que funcionaba**. Lo que cambió son dos números y un reparto:
  - **El ancho se decide en píxeles y el `viewBox` sale de ahí:** el que más dé entre lo que mide la tarjeta y **19,5 px por día**, dividido por el mismo factor que la altura (276 / 285). Las dos escalas quedan iguales siempre, así que nada se deforma y el texto mide lo que dice su token. Un mes completo da 605 px y se desplaza; **uno recién empezado entra entero y ya no se desplaza**, que antes tampoco pasaba.
  - **El eje de valores es otro `<svg>`, de 60 px, con `position: sticky` adentro del mismo contenedor que se desplaza** — no una columna afuera. El dibujo le pasa por detrás. Los dos tienen la misma altura fija (276 px) y comparten la cuenta de `grilla()`, con una mitad cada uno (`lineas` / `rotulos`), así que una cifra no puede quedar a distinta altura que su línea.
  - **La cifra del ahorro va en una píldora llena del color de la línea**, no suelta: suelta se leía como un escalón más de la escalera del eje —que es otra escala— y la escalera quedaba sin sentido («$100k, $246k, $75k»).
  - **El par de barras de un día no puede pasarse de su franja:** el tope de 14 unidades daba 28 con la separación, contra una franja de 20, y la barra del día siguiente se tocaba con la de éste. El segundo tope es `(franja − 3) / 2`.
  **Cómo se verificó antes de publicar:** el mockup `17_Mockup_Grafico_Diario_v3.html` está **renderizado por `dibujar()`** con el CSS compilado en un navegador de verdad, en los dos temas, con tres casos —mes completo con el sueldo el día 5, mes de 4 días, mes con ingreso y egreso todos los días— y al lado el gráfico de antes para comparar. **Se miró la captura**, no sólo las medidas: lo que falló la vez pasada —barras gruesas, línea gruesa, letra chica— no lo ve ninguna medida de caja.
  **Tres correcciones sobre el mockup 17, pedidas el 2026-12-06:**
  - **La cifra del ahorro no se repite.** Estaba en el punto y otra vez en una píldora sobre el eje fijo: «si ya lo dice donde está el punto, que se vuelva a repetir a la izquierda no lo quiero». Queda sólo la del punto; la guía punteada alcanza para leer a qué altura está la línea.
  - **Los días, bien separados: 26 px y no 19,5.** A 19,5 un día con ingreso Y egreso no se distinguía del de al lado — «no se entiende qué tiene el día 30, qué tiene el día 29». **Prefiere desplazar más antes que apretar**: «no puede estar todo encimado y que sea un lío para poder entenderlo». Un mes completo mide 806 px. Y el par de barras de un día pasó a ocupar el **68%** de su franja con **0,8** de aire adentro: el hueco entre días es diez veces el de adentro del día, así que las dos barras se leen como un bloque y el número cae en su medio.
  - **El pulso tiene que verse.** Llegaba a 1,9 veces el punto con 0,3 de opacidad y Gustavo lo dio por faltante; ahora llega a 2,8 arrancando en 0,42, en 2,4 s. Sigue siendo un halo que se desvanece.
  **Cómo se verifica:** `https://13-140-36-93.sslip.io` desde el celular, en Inicio, en los dos temas. El gráfico es más bajo, arranca mostrando los últimos días y se arrastra hacia atrás; **las cifras de la izquierda no se mueven** al arrastrar. Están los 31 días, cada número bajo su barra, y en un día con ingreso y egreso se ve de un golpe qué dos barras son de ese día. No hay eje a la derecha ni ninguna cifra del ahorro repetida: el nivel lo dice la guía punteada. El punto de hoy late. En un mes recién empezado no hay nada que arrastrar.
  **Aprobado por Gustavo el 2026-12-06** («quedó perfecto»), publicado y verificado en el celular en los dos temas.
  **De paso, queda pendiente:** los dos gráficos de Historial arrastran de costado con seis y doce columnas y un piso de 560 px, y su eje se va de la pantalla igual que se iba el del diario. Seis columnas entran en un teléfono: bajar ese piso y mirarlo.
  **Respaldo:** no toca la base ni los datos — frontend.

- [~] **F21-T06 · La primera vez, y el «?» de cada pantalla**
  **Tipo:** Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §4 R5, R6 · `epic-wallet-ux` §3, §10
  **T06 Y T07 SON LA MISMA PIEZA, y se juntan acá** (Gustavo, 2026-12-06: «la tarea 6 y la tarea 7 las veo más o menos similares… utilizás el mismo modelo, podés reutilizar lo del mensaje de bienvenida»). **Un solo recorrido de diapositivas**, usado de dos maneras:
  - **la primera vez**, se abre solo y recorre las seis pantallas de punta a punta;
  - **el «?»** de la cabecera de cada vista abre **ese mismo recorrido, parado en esa pantalla**.
  Un componente, un contenido, dos puertas. Se escribe una vez y sirve dos veces.
  **Los seis slides:** (1) Inicio, las cinco tarjetas y qué dice cada una; (2) el botón `+`, cargar un movimiento; (3) el gráfico del día; (4) los gastos por categoría y el detalle al tocarlos; (5) Historial; (6) Vencimientos. Cartera queda como séptimo candidato si hace falta.
  **Las ilustraciones son PLANOS, no capturas** (acordado el 2026-12-06). Una captura envejece mal: se cambia una pantalla y la ayuda queda mintiendo — es el mismo motivo por el que el video salió de la fase. Son **dibujos en SVG con los tokens del sistema**: la silueta de la pantalla con la pieza de la que habla el slide resaltada. Cambian de tema solos y no se desactualizan cuando se mueve un píxel.
  **La navegación, decidida el 2026-12-06:** **no hay X de cerrar**. Un solo botón principal, **«Siguiente»**, que **en la última diapositiva pasa a «Cerrar»**. Terminado el recorrido no vuelve a aparecer solo nunca más; desde el «?» se abre cuando la persona quiera. Si se puede volver atrás —y cómo— es lo que separa a las tres versiones del mockup.
  **ELIGIO LA V3 · pantalla completa** el 2026-12-06 («me gusta mucho, creo que es una de las mejores»), con dos pedidos: **falta el naranja** —«no quiero que sea todo blanco y negro… tiene una relevancia que sean 3 colores en diferentes proporciones»— y **que tenga algo de vida**, movimiento o transición, no algo tan estático.
  **El botón naranja es la TERCERA excepción escrita** a «la señal es el egreso, la alerta, el vencimiento y borrar»: la primera es el botón flotante de alta, la segunda el del acceso (F20-T18), y el criterio de aquélla vale igual acá — una pantalla que no tiene ningún otro color, donde el azabache del botón repite el de los títulos. Mismos tokens (`--btn-naranja`, `--on-btn-naranja`, `--ring-naranja`) y mismas sombras de señal.
  **El movimiento:** cada diapositiva entra escalonada —paso, título, plano, texto, botón, 60 ms entre cada uno— y la barra de progreso avanza animada. `prefers-reduced-motion` lo apaga todo.
  **Segunda vuelta del mockup** (`18_Mockup_Recorrido_De_Ayuda.html`): la V3 tres veces, con el naranja en **tres dosis** — **A** sólo la barra y el botón; **B** más un anillo naranja que señala la pieza de la que habla el slide; **C** la pieza del plano pintada de naranja y el número del paso también.
  **ELIGIO LA DOSIS B** el 2026-12-06 («me gusta el B, está muy bueno. Quiero que ese sea el mensaje de inicio»): barra de progreso y botón naranjas, más el anillo naranja que señala la pieza de la que habla el slide. El número del paso queda en tinta, no en naranja.
  **Hecho el 2026-12-06:** `web/src/js/guia.js` (las seis diapositivas y el recorrido), `web/src/js/guia-planos.js` (los seis planos), el bloque `.guia*` de `components.css`, el overlay y el botón «?» de `index.html`. El recorrido reusa `crearHoja`, así que trae foco atrapado, fondo inerte y Escape sin escribir nada nuevo. La constancia de «ya lo vio» va en `localStorage` **con el id de la cuenta adentro**: dos personas en el mismo teléfono tienen cada una su recorrido.
  **Segunda vuelta, 2026-12-06.** Gustavo probó el recorrido en Contabo y pidió tres cosas: título más grande, el plano **más chico** —«le das mucha entidad a la imagen y no se ve de qué trata»— y el texto a tamaño de lectura, con aire antes del botón. Hecho en dos vueltas: la diapositiva pasó a ser una **rejilla de cuatro filas** —paso y título arriba de todo, el plano flotando en el medio de lo que sobra, el texto abajo pegado al botón—, con el título en **30 px**, el plano con tope de 38vh y el texto en **16,5 px**. Centrar la columna entera dejaba un hueco grande arriba y amontonaba el título contra la imagen.
  **Y el «?» cambió de significado:** no abre las ocho paradas en una, abre **sólo las diapositivas de esa pantalla** («si estoy en movimiento y abro, quiero que me explique qué es lo que veo en movimiento»). Inicio se lleva cuatro —tablero, cargar, gráfico, categorías—; Movimientos, Historial, Vencimientos y Ajustes, una cada una. Cartera y Patrimonio no tienen diapositiva propia: ahí abre el recorrido entero.
  **Son ocho diapositivas, no seis:** entró **Movimientos** —pedida: «entre la página 4 y el historial tendría que haber una que sea de movimiento»— y **Ajustes**, que él dejó a elección («o si querés, sí, también, ya que estamos»).
  **Falta de esta tarea:** los estados vacíos.
  **Y los estados vacíos**, que venían de T06 y se quedan acá: donde se puede hacer algo, el vacío trae su acción adentro. «Sin gastos este mes» describe; «Cargá tu primer gasto» enseña.
  **Cómo se verifica:** crear una cuenta de prueba y **no hacer nada más**: el recorrido se abre solo y se entiende sin explicación. Terminarlo: no vuelve. Tocar el «?» de Movimientos: abre el slide de Movimientos. En la cuenta de Gustavo, que ya tiene todo, no se abre solo nunca. **La cuenta de prueba se borra en la misma tarea.**
  **Respaldo:** no toca la base ni los datos — frontend. *(Guarda en `localStorage` que el recorrido ya se vio.)*

- [x] **F21-T07 · Traer lo que los otros cargaron en la versión anterior (06-dic)**
  **Tipo:** Datos · **Ref:** el export que Gustavo dejó en `documentacion/Export Database/` (carpeta fuera de Git: ahí viven datos de personas)
  **Hecho el 2026-12-06.** Pidió volcar a Contabo todo lo del export **menos lo suyo**, que lo carga acá.
  **Qué había de verdad:** de los seis perfiles del export, **tres son personas** —Gustavo y dos más— y los otros tres son cuentas de prueba de la versión anterior, que **no se importan**.
  **Qué cambió:** una sola cuenta. **+23 movimientos** (4 de noviembre, 19 de diciembre), **+1 mes** y los **17 totales por categoría** de sus dos meses. La otra persona no cargó nada desde el export anterior. Gustavo, intacto por orden expresa.
  **LO QUE NO SE TOCÓ, Y ES LO QUE IMPORTA:** en Contabo hay **tres cuentas que no existen en el export**, gente que se registró directo acá, y una de ellas ya tiene veinte movimientos propios. Un import de «reemplazar todo» las habría borrado. Por eso el script es **sólo INSERT y UPDATE de filas de la cuenta que cambió**, sin un `DELETE` en ninguna línea, y empieza comprobando que la cuenta sea la que se cree.
  **El procedimiento, que es lo que protege los datos:** respaldo verificado antes —en el servidor y en la carpeta de respaldos—, ensayo completo con `rollback` para ver que entrara limpio, `commit` recién después, y un segundo respaldo al terminar. El script y su generador quedan en la carpeta del export, fuera de Git.
  **Cómo se verificó:** los totales guardados de cada mes coinciden al peso con la suma de los movimientos; ninguna fila quedó cruzada entre cuentas; las otras cinco cuentas tienen exactamente los mismos números que antes.

- [ ] **F21-T08 · Una palabra por concepto, y los detalles sueltos**
  **Tipo:** Frontend · **Ref:** `06_Mejoras_de_Experiencia.md` §7 · `epic-wallet-ux` §8
  **Hacer:** (1) **Una categoría se llama «categoría» en Ajustes e «ítem» en Vencimientos y en «Comparación por ítem»**: queda **categoría** en todos lados. Y «mes actual» quiere decir dos cosas —el mes de hoy y el que estás mirando—: lo segundo pasa a **mes en pantalla**. (2) **El error de un formulario aparece arriba del botón**, no pegado al campo que lo causó: se mueve. (3) Las deudas chicas que arrastra el resumen 3.1: la tabla de meses toca los bordes a mitad de scroll, el icono de pollería, el camino inerte de `enlace-correo.js`.
  **Cómo se verifica:** desde el celular, recorrer las siete vistas: la misma cosa se llama igual en todas. Dejar un campo mal en cada formulario: el error está al lado del campo. La tabla de Historial no toca los bordes en ninguna posición del scroll.
  **Respaldo:** no toca la base ni los datos — frontend.

### Lo que NO entra en esta fase, y por qué

- **El video explicativo.** Un video de una aplicación que cambia en ocho tareas es un video que hay que volver a grabar. Se graba cuando T01 a T07 estén: el «Cómo funciona» de T07 deja el guion escrito.
- **Buscar un movimiento en todos los meses** (`06` §4 R3). Es real —hoy el buscador sólo mira el mes en pantalla— pero necesita un endpoint nuevo, así que es una tarea de backend y se abre aparte cuando Gustavo la pida.
- **Importes con centavos.** El campo acepta sólo pesos enteros por decisión de Gustavo. Queda anotado en `06` §7, no se cambia.

---

# FASE 22 · El administrador

**Decidida con Gustavo el 2026-12-06.** Una pantalla aparte, con su propia dirección, para ver **cómo va la aplicación** sin entrar en lo que cada persona carga.

## Las tres decisiones que la definen

1. **Vive en `admin.13-140-36-93.sslip.io`** — subdominio propio, certificado propio, bloque de Caddy propio. Verificado el 2026-12-06: `sslip.io` resuelve el subdominio sin registrar nada. **Mismo repositorio y mismo `docker compose`**, en `web-admin/`, **importando `tokens.css` y `components.css` del mismo origen, no copiados**: es lo único que garantiza que las dos pantallas no se despeguen. Desde la billetera no se llega: no hay enlace, no hay botón, no comparten dominio.
2. **La persona puede pedir su contraseña nueva desde la billetera.** Un «¿Olvidaste tu contraseña?» que **no emite nada**: deja un pedido en una cola. El enlace lo genera Gustavo con un botón. Es el **primer endpoint público que escribe en la base** y por eso lleva límite de intentos y respuesta siempre idéntica, exista o no la cuenta.
3. **El correo se muestra entero.** Elegido sobre enmascararlo: con pocos usuarios conocidos, saber a quién le estás dando una llave importa más.

## Lo que el administrador NO puede hacer, y es una regla, no una omisión

**Ningún endpoint de `/api/admin/*` sabe devolver un movimiento, un importe, una descripción ni un nombre de categoría.** Devuelve cuentas y fechas. No es que la pantalla no los muestre: es que la API no los tiene. Se prueba con un test que recorre toda respuesta de administrador buscando `amount` y `description`.

**La sesión de administrador es la única del proyecto que ve todas las cuentas.** Es la contracara de la regla que no se negocia. Vive en una función sola, explícita, que ningún otro módulo puede importar.

- [~] **F22-T01 · La columna, la cola y el portón**
  **Tipo:** Backend · base
  **Hacer:** una migración con (1) `profiles.is_admin boolean not null default false`, en `true` sólo en la fila de Gustavo; (2) la tabla `password_requests` (`user_id`, `created_at`, `state`, `attended_at`), con RLS como cualquier tabla de datos de usuario. Y la dependencia `AdminActual`: valida el token, lee el perfil y **contesta 404 —no 403— si no es admin**, para que la ruta no se delate.
  **Cómo se verifica:** con tu token, `/api/admin/ping` responde; con el token de otra cuenta, 404. Un test lo cubre.
  **Respaldo:** **sí** — toca la base. Antes del primer cambio.
  **Hecho el 2026-12-06.** Migración `d9e5f1a2b3c4`, aplicada con respaldo previo (`respaldos/tarea/antes_de_F22-T01.dump`) y probada en los dos sentidos contra la base de pruebas. Suma `api/app/core/admin.py` (la dependencia), `api/app/routers/admin.py` (`/api/admin/ping`), `api/app/models/password_request.py` y el comando `python -m app.cli admin <correo> [--quitar]`.
  **En la billetera no cambió nada:** ninguna pantalla, ningún endpoint existente, ninguna fila. La batería entera —588 pruebas— pasa.
  **De paso quedó arreglado que `tests/api/` no corría en esta máquina:** faltaban `POSTGRES_PASSWORD` y `TEST_DATABASE_URL` en el `.env` de trabajo, así que las 300 y pico de pruebas de API se salteaban solas sin decir nada. Ahora corren contra una Postgres local en Docker.

- [~] **F22-T02 · Los números, sin los datos**
  **Tipo:** Backend
  **Hacer:** `GET /api/admin/usuarios` y `GET /api/admin/usuarios/{id}`: alta, último ingreso, fecha del último movimiento, cuántos movimientos, cuántos meses, cuántas categorías, activa o no, y si tiene un pedido de contraseña en cola. Más `GET /api/admin/resumen`: altas por mes, cuántos cargaron algo en los últimos 7 y 30 días, y el estado del respaldo que ya devuelve `/api/health`.
  **Cómo se verifica:** el test que busca `amount` y `description` en toda respuesta de administrador no encuentra ninguno.
  **Respaldo:** no toca datos — sólo lee.
  **Hecho el 2026-12-06.** Quedó en **una sola llamada**, `GET /api/admin/tablero`, y no en tres: son tres cosas que se dibujan juntas, igual que `/api/dashboard`. Más `GET /api/admin/usuarios/{id}` y las dos que escriben, `.../activa` y `.../descartar`.
  **El último ingreso sale de `max(refresh_tokens.created_at)`** y no de `profiles.last_login_at`, que no lo escribe nadie: así el administrador **no agrega ni una escritura** al camino de ingreso de la billetera.
  **El barrido de aislamiento de F11 excluye `/api/admin/*`**, con el motivo escrito —ahí el id ajeno es el punto del endpoint— y `test_admin.py` paga la exclusión recorriendo todas las rutas con un token común: ninguna contesta otra cosa que 404, y todas el mismo cuerpo.

- [~] **F22-T03 · La contraseña: la cola y el botón**
  **Tipo:** Backend · el delicado
  **Hacer:** (1) `POST /api/auth/pedir-clave {email}` público: inserta un pedido y **siempre** contesta lo mismo, exista o no la cuenta; límite de intentos por IP y por correo. (2) `POST /api/admin/usuarios/{id}/clave-nueva`: hace lo que hoy hace `python -m app.cli recuperar`, marca el pedido atendido y devuelve el enlace **una sola vez**. No se guarda en ningún lado.
  **Cómo se verifica:** pedir con un correo que no existe contesta igual que con uno que sí. El enlace generado sirve una vez, caduca a los 30 minutos y tira las sesiones abiertas de esa cuenta.
  **Respaldo:** **sí**.
  **Hecho el 2026-12-06**, los dos endpoints. El límite es **tres por hora y por origen**, en un diccionario en memoria (`api/app/core/limites.py`): a esta escala alcanza, y lo único que puede pasar de más es una fila en la cola.
  **Pasado el límite se contesta `{"ok": true}` igual**, no un 429: frenar no puede ser una señal.
  **LA PANTALLA DE LA BILLETERA NO SE HIZO.** El «¿Olvidaste tu contraseña?» del punto 2 de las decisiones toca la billetera, y la consigna de esta tanda fue no tocarla. El endpoint está y funciona; la pantalla espera que Gustavo diga.

- [~] **F22-T04 · Cómo se ve: mockup antes de construir**
  **Tipo:** Diseño
  **Hacer:** el mockup de las tres pantallas —entrar, la lista, el detalle de una cuenta— **en los dos temas y en los dos tamaños**: teléfono igual que la billetera, y escritorio de verdad, que no es la pantalla del teléfono estirada. Tres versiones, como siempre.
  **NADA SE CONSTRUYE HASTA QUE ELIJA.**
  **Hecho el 2026-12-06:** `documentacion/mockups/19_Mockup_Administrador.html`, interactivo, con el **CSS compilado de la billetera**: las mismas tarjetas, las mismas filas, los mismos tokens. Selectores de versión, tema y tamaño; las tres pantallas a la vez.
  **Las tres versiones no cambian el estilo, cambian el ORDEN y el PESO:** V1 «La billetera» (las mismas piezas que Inicio), V2 «Tablero» (seis indicadores, gráfico de altas, lista densa), V3 «Bandeja» (lo que hay que hacer arriba y grande, las cuentas abajo como consulta).
  **Los datos del mockup son inventados**, incluidos los correos: el archivo se publica como enlace y los correos de las personas no salen del servidor. Las cantidades sí son las reales.
  **Respaldo:** no toca nada.

- [~] **F22-T05 · El front**
  **Tipo:** Frontend
  **Hacer:** `web-admin/` con entrar, la lista y el detalle, con el CSS compartido. En teléfono, tarjetas; en escritorio, tabla densa — el escritorio es donde esta pantalla se usa de verdad.
  **Respaldo:** no toca datos.
  **Hecho el 2026-12-06, versión 1 del mockup**, con transiciones: las pantallas entran, las tarjetas y las filas escalonadas, y la hoja del detalle es la misma de la billetera.
  **El CSS no se copia: se importa.** `web-admin/src/app.css` hace `@import` de los tres archivos de `web/src/styles/`, así que un token que cambie allá cambia acá en el próximo build. Propio son 140 líneas: medidas y tiempos, ningún color.
  **Tres módulos de JavaScript también se comparten** —`sheet.js`, `format.js`, `tema.js`— vía `scripts/compartir-admin.mjs`, que los copia en cada build con un aviso de «no editar». El original sigue teniendo un solo dueño.
  **Lo que es propio del administrador** —`api.js`, `vistas.js`, `tiempo.js`, `app.js`— no importa nada de la billetera: así no hubo que tocarla ni una línea para que esto exista.
  **Cómo se verifica:** 29 pruebas nuevas de JavaScript sobre las vistas, las fechas y los estilos. Que ningún dato entre sin `esc()`, que ninguna vista escriba un color a mano, y que las fechas se cuenten contra el día de Buenos Aires.
  **Corrección del 2026-12-06, después de verla en el celular:** la distribución estaba mal. (1) El `gap` entre bloques vivía sólo dentro de `@media (min-width: 960px)`, así que en el teléfono el resumen, la cola, el gráfico y las cuentas se apilaban pegados. (2) El sello de la marca era un cuadrado negro: **un `<path>` sin reglas se pinta relleno**, y el fondo del sello es casi negro en los dos temas — la billetera no lo sufre porque su sprite trae sus propios `fill`. Lo mismo el ojo nuevo. (3) Faltaba el botón de ver y no ver la contraseña. (4) El «Atender» de la cola colgaba debajo del texto: ahora el aviso entero se toca, con su flecha, como una fila.
  **Las dos pruebas que se agregaron son de lo que se rompió:** que toda pieza de SVG propia declare `fill: none`, y que la separación entre bloques no vuelva a quedar encerrada en un `@media`.

- [~] **F22-T06 · El sitio**
  **Tipo:** Despliegue
  **Hacer:** el bloque de Caddy del subdominio, con sus cabeceras y su `Content-Security-Policy` propias, y el servicio que compila `web-admin`. Un `git pull && docker compose up -d` publica las dos cosas.
  **Cómo se verifica:** `https://admin.13-140-36-93.sslip.io` abre con certificado válido; la billetera sigue igual.
  **Respaldo:** no toca datos.
  **Hecho el 2026-12-06.** El bloque queda **versionado** en `servidor/epicwallet-admin.caddy` y no sólo escrito en la documentación: es un archivo que se despliega, no una cita. Servicio `web-admin` en los dos composes, volumen `epicwallet_admin`.
  **`/api/*` del subdominio va al MISMO contenedor de api.** No hay una api aparte: el portón vive adentro de esa, y duplicarla sería duplicar el camino a la base.

## Lo que NO entra, y por qué

- **Borrar una cuenta.** Desactivar (`profiles.active = false`) es reversible; borrar no. Si alguna vez hace falta, es otra tarea y se piensa aparte.
- **Ver los movimientos de alguien.** Es justamente lo que esta fase decide no poder hacer.
- **Un segundo repositorio.** Duplica el despliegue y despega el CSS.

---

# FASE 23 · Que se pueda entrar siempre

**De dónde sale.** El 2026-12-09 Nélida no pudo abrir la aplicación: `ERR_FAILED`, sin más explicación, mientras el servidor respondía 200 a todo el mundo y Gustavo entraba sin problema. La reacción de Gustavo es la que define la fase: *«no puede depender del usuario; el dueño de la aplicación somos nosotros»*. **Ninguna tarea de esta fase le pide nada a quien usa la aplicación.**

**La regla de la fase:** si para entrar hay que tocar una configuración del teléfono, el problema es nuestro. Una solución que empieza con «decile que entre a Ajustes y…» no es una solución.

- [~] **F23-T01 · Dejar de anunciar un puerto cerrado**
  **Tipo:** Despliegue
  **Hacer:** Caddy levanta HTTP/3 en UDP/443 dentro del contenedor, pero el compose del borde publica `443:443`, que en Docker es **sólo TCP**. El puerto UDP nunca estuvo abierto. Aun así, cada respuesta salía con `Alt-Svc: h3=":443"; ma=2592000`: le daba a todo navegador una dirección que no existe y se la renovaba por un mes. Chrome casi siempre vuelve a TCP solo —en tres días de registro, 1827 peticiones por HTTP/2, 37 por HTTP/1.1 y **cero** por HTTP/3—, pero ese rescate falla justo en redes móviles y al cambiar de wifi a datos, y **cuando falla no deja ni una línea en el registro**, porque la petición nunca llega.
  **Se apaga, no se abre el UDP.** Hoy el 100% del tráfico real ya va por HTTP/2: apagarlo no pierde nada, y abrir un protocolo que nunca servimos para tapar esto sería cambiar un problema conocido por uno nuevo. Si algún día se quiere HTTP/3 de verdad, son **dos cosas juntas o ninguna**: publicar `"443:443/udp"` y recién entonces sacar el bloque.
  **Cómo se verifica:** `curl -sI https://13-140-36-93.sslip.io/ | grep -i alt-svc` no devuelve nada, y los tres sitios del borde siguen respondiendo 200.
  **Respaldo:** no toca datos. Sí se copia la configuración del borde antes de tocarla.
  **Hecho el 2026-12-09.** El Caddyfile global queda **versionado** en `servidor/Caddyfile`, con el motivo escrito —no sólo citado en la documentación—, igual que el bloque del administrador en F22-T06. Se aplicó con `caddy reload`, en caliente: el contenedor sigue marcando `Up 3 days` y nadie perdió la conexión.

- [~] **F23-T02 · El service worker no puede dejar a nadie afuera**
  **Tipo:** Frontend
  **Hacer:** el manejador de `fetch` interceptaba la navegación y, si la red fallaba, dejaba `respondWith` con una promesa **rechazada**. Una promesa rechazada ahí no le devuelve el control al navegador: Chrome no muestra su pantalla de «sin conexión», no reintenta y no se recupera — muestra `ERR_FAILED` pelado. Interceptar la navegación le quitaba a Chrome su propia red de contención sin poner nada en su lugar.
  **No se construye una pantalla nueva: se saca la intercepción.** El manejador existía como rescate temporal para los teléfonos que ya tenían la versión vieja guardada; **el arreglo de fondo —`Cache-Control: no-cache` en el borde— está vivo desde el 2026-11-28** y obliga a revalidar igual, así que forzar la red desde el worker ya no agregaba nada. El manejador **sigue existiendo** (es lo que Chrome mira para considerar la aplicación instalable) y conserva el rescate para `/src/*`, que es un subrecurso: si falla, no hay pantalla que romper.
  **Cómo se verifica:** `tests/js/service-worker.test.mjs`, seis pruebas. La que importa dice que **una navegación nunca se intercepta**, e incluye el caso real (`/?source=pwa`, el `start_url` de la PWA). Se corrió contra la versión vieja del archivo para confirmar que la detecta: con el código anterior, falla.
  **Si algún día esto vuelve a atender navegaciones**, va con una pantalla propia cacheada en el `install` y **nunca** con una promesa que pueda rechazar. Las dos cosas juntas o ninguna.
  **Respaldo:** no toca datos.
  **Hecho el 2026-12-09.** Versión del worker `0.2.0` → `0.3.0`.

- [~] **F23-T03 · El dominio propio**
  **Tipo:** Despliegue
  **Hacer:** `sslip.io` es un servicio gratuito de un tercero y, además, **no puede tener registro AAAA**: si un filtro de DNS lo bloquea —lo bloquean seguido, porque se usa para phishing— o la red de alguien es IPv6, no hay nada que podamos hacer del lado del servidor. **Gustavo registró `epic-wallet.com.ar` en NIC Argentina el 2026-12-09**, AR$ 8.500 al año, mismo monto de alta y de renovación.
  **NIC no aloja zonas DNS: sólo delega.** Hace falta un DNS externo gratuito con los dos registros, **sin proxy** (si un intermediario termina el TLS, Caddy no puede pedir su propio certificado y se suma un tercero al camino):
  · `A` → `13.140.36.93`
  · `AAAA` → `2605:a144:2357:3476::1` — el servidor **ya atiende HTTPS por IPv6**, verificado desde adentro con `200`. Es justamente el registro que `sslip.io` no puede dar.
  **Del lado del servidor es una línea.** El manifiesto usa rutas relativas, la CSP es toda `'self'`, y en producción no hay CORS porque el frontend y la API comparten dominio: alcanza con que el bloque de Caddy atienda los dos nombres (`13-140-36-93.sslip.io, epic-wallet.com.ar`) y el certificado lo pide Caddy solo. **El nombre viejo se mantiene sirviendo, no se redirige:** una PWA instalada que recibe una redirección a otro origen se abre en una pestaña suelta, que es peor que lo que hay.
  **El costo real es la reinstalación.** Una PWA está atada a su origen: en el dominio nuevo hay que instalarla de nuevo y volver a iniciar sesión. Los datos no se tocan, viven en la base y no en el teléfono.
  **No se publicó por el caso de Nélida.** Esa tarde se comprobó que su teléfono venía entrando por IPv4 todos los días hasta el 2026-12-08 a las 14:24, así que lo suyo no era IPv6 ni el nombre. El dominio se hace porque la fragilidad es real, no porque esté probado que sea su causa.
  **Cómo se verifica:** `dig epic-wallet.com.ar A` y `dig epic-wallet.com.ar AAAA` devuelven las dos direcciones; `https://epic-wallet.com.ar/api/health` responde 200 con certificado válido; el nombre viejo sigue respondiendo 200.
  **Respaldo:** no toca datos. Sí se copia la configuración del borde antes de tocarla.

  ### Ya no es una fragilidad teórica: pasó, y está probado (2026-12-10)

  El 2026-12-10 Gustavo dejó de poder entrar desde datos móviles, con `ERR_CONNECTION_REFUSED`, mientras por el wifi de su casa entraba igual que siempre. El servidor respondía 200 a todo el mundo y el día anterior le había pasado lo mismo a Nélida.

  **La causa, textual, del registro interno de Chrome (`chrome://net-export`, 6.015 eventos):**

  ```
  domain_name:  13-140-36-93.sslip.io
  alias_target: walledgardenloopback.telefonica
  endpoints:    127.9.9.9
  TCP_CONNECT_JOB_CONNECTOR_CONNECT_START    address: 127.9.9.9:443
  TCP_CONNECT_JOB_CONNECTOR_CONNECT_COMPLETE net_error: ERR_CONNECTION_REFUSED
  ```

  El DNS de la red móvil no devuelve `13.140.36.93`: devuelve un alias de *walled garden* que apunta a **`127.9.9.9`**, el loopback del propio teléfono. El navegador intenta conectarse ahí, nada escucha, y el rechazo es instantáneo. **Ningún paquete salía del teléfono.** En el mismo registro, todos los demás nombres (`google.com`, `gstatic.com`, `googleapis.com`) resolvieron normal: el único desviado, 26 veces, es el nuestro.

  Eso explica cada síntoma sin forzar ninguno: por qué con wifi sí, por qué el rechazo es inmediato y no una espera, por qué el servidor no registraba nada, por qué borrar la caché y reiniciar no cambiaba nada, y por qué le pasó a Nélida primero.

  **Dos capturas en el servidor se gastaron persiguiendo la hipótesis equivocada** —se miró el saludo TLS, que efectivamente llegaba roto en un intento anterior— antes de pedir el dato del lado del cliente, que era el único que podía cerrarlo. La lección: **cuando el servidor no registra la petición, el registro que vale es el del navegador, no el del servidor.**

  ### El paso intermedio que quedó puesto

  Buscando la causa se encontró —y se arregló— una fragilidad real, aunque **no era ésta**: el borde **no tenía sitio por defecto**. Un saludo TLS sin nombre, o con uno desconocido, no encontraba ningún sitio y Caddy cerraba con una alerta fatal `internal_error`, que el navegador muestra como «rechazó la conexión». Un portazo, no una respuesta. Se agregaron `default_sni` y `fallback_sni` en el Caddyfile global, versionados con el motivo. Reproducido antes (alerta 80 con tres SNI distintos) y después (certificado válido en los tres).

  ### Estado al 2026-12-10

  - `epic-wallet.com.ar` **registrado** (NIC Argentina, IF-2026-118265971, vence el 9/12/2027).
  - Zona DNS en **Cloudflare, plan gratuito**, los tres registros `A` a `13.140.36.93` y **los tres en *DNS only* (nube gris)**: con proxy, Caddy no podría pedir su propio certificado.
  - Delegación ejecutada en NIC.ar a `cheryl.ns.cloudflare.com` y `garrett.ns.cloudflare.com`. Cloudflare ya responde bien los tres nombres; **los servidores de `.com.ar` todavía no publicaron la delegación.**
  - Configuración del borde preparada y **validada contra Caddy 2.11.7 real** (`Valid configuration`), sin aplicar.
  - `www` **redirige** a la raíz en vez de servir la aplicación: dos nombres sirviendo lo mismo serían dos orígenes distintos para el navegador, con sesiones separadas.
  - Falta: los registros `AAAA`. **No se cargan hasta comprobar la IPv6 desde afuera** — la fase dejó escrito que no se anuncia una capacidad que no se tiene, y vale igual para un registro DNS.

  ### Aplicado el 2026-12-11

  La delegación propagó a los tres servidores de `.com.ar`. Se respaldó el borde (`/opt/edge/respaldo-borde-20261211-125349.tar.gz`), se subieron los tres archivos y se aplicó con `caddy reload`, en caliente. Caddy emitió los tres certificados de Let's Encrypt en **4 segundos**.

  Verificado **desde afuera del servidor**, por internet real, certificado válido (`ssl_verify_result=0`) y en 0,6 s:

  | | |
  |---|---|
  | `https://epic-wallet.com.ar/` · `/api/health` | **200** |
  | `https://admin.epic-wallet.com.ar/` | **200** |
  | `https://www.epic-wallet.com.ar/` | **301** → la raíz |
  | `http://epic-wallet.com.ar/` | **308** → HTTPS |
  | Los tres nombres de `sslip.io` | **200**, intactos |

  `PUBLIC_APP_URL` pasó a `https://epic-wallet.com.ar` en el `.env` del servidor (con copia previa) y la API se reinició: **los enlaces de contraseña nueva ya salen con el dominio propio**, que es lo que importa — los de `sslip.io` llegarían a un nombre bloqueado en redes móviles. Las constantes `SITIO_POR_DEFECTO` del código quedan sólo como respaldo; `PUBLIC_APP_URL` manda.

  **De paso se cerró un agujero del vecino.** Antes de aplicar, `epic-wallet.com.ar` llegaba al servidor sin dueño y lo atendía el bloque `:80` sin nombre de `jarvis.caddy`, que mostraba la pantalla de Jarvis en nuestro dominio. Al existir el sitio con nombre, deja de ser huérfano. **El bloque `:80` sin nombre sigue ahí** y se queda con cualquier otro nombre que apunte a esta IP: merece su propia tarea, no es de Epic Wallet.

  **Falta la prueba que importa:** que Gustavo entre desde **datos móviles**, sin wifi.

- [~] **F23-T04 · El gráfico diario: margen y ancho fijo**
  **Tipo:** Frontend
  **De dónde sale:** Gustavo, 2026-12-09, mirando el gráfico en el teléfono. Dos cosas: el margen izquierdo es casi el doble que el derecho, y las barras se achican cada vez que se suma un día.
  **(1) El margen.** Medido a 390 px: **32,2 px a la izquierda contra 16,6 a la derecha**. Sale de que el eje de valores tiene ancho fijo (60 px) y su cifra va anclada a la derecha: todo lo que a la etiqueta le falta de ancho se convierte en aire contra el borde. El comentario de F20-T13 ya avisaba que «si algún día las cifras crecen, esto hay que volver a medirlo». Ahora el eje **se mide solo** contra su etiqueta más larga (`anchoDeEjePx`), así que no hay que acordarse nunca más. Queda en **17,3 px**.
  **(2) El ancho por día.** El dibujo se estira para llenar la tarjeta, así que del día 1 al 10 cada día es un poco más angosto que el anterior: 61,5 px el día 4, 27,3 el día 9, 26,0 el día 10. **Del 10 en adelante quedan clavadas en 26 px y el scroll pegado a la derecha ya funciona** (`enfocarUltimo`, F21-T05): eso no hay que construirlo, ya está.
  **Mockup `20_Mockup_Grafico_Diario_Scroll.html`**, tres versiones en los dos temas, **dibujadas con `dibujar()` de verdad** (skill §9: el mockup 16 se dibujó a mano y no predijo nada):
  · **V1 · ancho fijo.** 26 px por día desde el día 1. Lo que pidió al pie de la letra. A principio de mes queda tarjeta vacía a la derecha (173 px el día 4).
  · **V2 · ancho fijo con el mes completado.** Las franjas de los días que no pasaron quedan reservadas, con su número y **sin barra**; la línea de ahorro corta en el último día con dato. Llena la tarjeta desde el día 1 y ninguna barra cambia de ancho en todo el mes.
  · **V3 · como hoy, con el margen corregido.** Nunca hay huecos, pero las barras siguen achicándose la primera semana y media.
  **Eligió la V2 el 2026-12-09** —«pero siempre se van a ver 10 posiciones… si estamos en el día 18 se va a ver desde el 09 al 18, pero así está perfecto»— y se publicó. Las opciones del mockup **se borraron**: una bandera que nadie usa es una rama que nadie prueba. Quedó un solo camino, más corto que el de antes (se fueron `ANCHO_EJE`, `ANCHO_EJE_PX` y el estirado).
  **Medido después de publicar, a 390 px:** 26 px por día en los días 3, 9, 18, 20 y 31; diez franjas a la vista siempre; el día 18 muestra del 09 al 18 y el 31 del 22 al 31. Margen izquierdo **17,3 px** contra 16,6 del derecho.
  **`diasDelMes` viaja desde `dashboard.js`** (de `month.year`/`month.month`, con el día 0 del mes siguiente). Es el tope de las franjas que se reservan: sin él, en una pantalla ancha el dibujo reservaba más días de los que el mes tiene y aparecía **un día 32**. Hay una prueba que lo cuida, con febrero y con un mes de 30.
  **Queda una cosa para mirar:** al angostar el eje de 60 a 45 px cambió **qué tapa** mientras el gráfico se desplaza, y según dónde caiga el scroll puede asomar la mitad de un número contra el borde del eje (se vio un «1» que era el 21). No es del dibujo —los números siguen estando enteros— sino de la ventana, y no se puede tener a la vez margen chico, tapado completo y el último día pegado a la derecha: hay que elegir dos. Decisión de Gustavo si vale cambiar unos píxeles de margen por eso.
  **Respaldo:** no toca datos.

- [~] **F23-T05 · La comparación por ítem no puede vivir abajo de todo**
  **Tipo:** Interfaz (mockup de decisión y, elegida la versión, la pantalla)
  **De dónde sale:** Gustavo, 2026-12-23, mirando Movimientos en el teléfono: «está muy abajo y cuando hay muchos movimientos se pierde y uno no ve que está ahí abajo». La tarjeta plegable de F13-T02 está al final de la vista: con nueve movimientos su cabecera ya arranca a **955 px** del borde de arriba, debajo del alto útil de un celular de 390 px. Con un mes cargado, a tres pantallazos.
  **Mockup `21_Mockup_Comparacion_Arriba.html`**, el estado de hoy y tres versiones, en los dos temas, con el CSS publicado y el gráfico dibujado por `charts/comparacion.js` de verdad. **Cada teléfono es un iframe de 390 px**: en un `div` angosto las media queries miden la ventana y la pantalla que se ve no es la del celular.
  · **V1 · la tarjeta sube.** La misma tarjeta plegable, entre la barra del mes y la lista. No cambia una pieza: cambia de lugar. Cuesta 70 px arriba de la lista, siempre.
  · **V2 · un botón en la cabecera y una hoja.** «Comparar» en el espacio en blanco al lado del título de «Movimientos del mes», y la comparación sube como `.hoja--modal`, igual que el selector propio. Cero lugar en reposo.
  · **V3 · dos modos de la vista.** Un `.view-switch` arriba de todo, «Movimientos | Comparación». La comparación pasa a ser media pantalla. Cuesta 44 px fijos y un segundo conmutador en una pantalla que ya tiene uno.
  **Las tres mantienen la regla de F13-T02:** plegada no pide nada a la API.
  **Eligió la V3 el 2026-12-23** —«es lo mejor que pude haber hecho, me gusta mucho»— y pidió tres arreglos sobre ella, que están en el mismo archivo como **V3 bis**:
  · **Los dos conmutadores miden lo que mide el panel.** `Todos/Egresos/Ingresos` y el rango pasan a 334 px —igual que el buscador y que el combo de categoría— con cada opción en 106 px. Es una clase de ancho sobre el `.view-switch` de siempre; no cambia ninguna pieza.
  · **El rango queda en tres opciones con la palabra entera:** 3 meses · 6 meses · 12 meses. **«Todo» se va:** con cuatro a lo ancho hay que abreviar, con tres entra «12 meses» sin abreviar.
  · **El gráfico, dos salidas para elegir.** El margen izquierdo (86 px contra 39 del derecho, medidos a 390 px) era el eje de valores: 96 de las 400 unidades del dibujo. Y la mitad del texto era el mismo número dicho dos veces —la cifra sobre cada barra y la escala del eje—. **A ·** se queda el eje, angosto, y se van las cifras sobre las barras: **52/40 px** y 11 textos en lugar de 18. **B ·** se va el eje entero y cada barra dice su cifra: **40/40 px**, simétrico, 12 textos. En las dos, el rótulo del promedio sale del dibujo —pisaba la última barra a la derecha y la primera cifra a la izquierda— y pasa a la leyenda con su número.
  **`charts/comparacion.js` recibió opciones para poder maquetar con la función de verdad** (`margenIzq`, `conEje`, `cifraSobreBarra`, `rotuloPromedio`, `salteoEje`, `slotMax`), con los valores por omisión idénticos a lo que ya hacía. **Se comprobó byte por byte que la salida no cambió** —seis casos, geometría incluida—, y las 755 pruebas siguen pasando. La aplicación publicada dibuja exactamente lo mismo que antes.
  **Eligió la B el 2026-12-23** y pidió ver el rango: 3 y 12 meses.
  · **3 meses no rompe nada y ya estaba resuelto:** la función tiene tope de ancho por mes (`SLOT_MAX`) y centra el grupo, así que la barra llega a 44 px contra los 39 que tiene con 6. Están las dos en el mockup, por si prefiere que sea idéntica (`slotMax: 56` → 38 px).
  · **12 meses hoy se comprime al ancho de la tarjeta:** el `<svg>` queda en 278 × 108 px —escala 2,6—, el eje saltea uno de cada dos meses y, sin eje de valores, no queda ninguna cifra en pantalla. **Con scroll lateral** cada mes conserva los mismos 56 px que tiene con 6, el dibujo mide 722 px a escala 1, están los doce meses en el eje y cada barra dice su cifra. Arranca mostrando el final, como el diario.
  · **Efecto a decidir:** con scroll el dibujo deja de achicarse, así que el bloque pasa de 195 a 280 px de alto al cambiar de rango.
  **Dos cosas que aparecieron y no son de esta tarea:** el promedio de la línea toma los seis meses (parcial incluido) y el del pie toma los cinco cerrados — dos números distintos que hoy se llaman igual; en la V3 bis la leyenda dice de cuál habla. Y ese promedio lo calcula el frontend, que no debería calcular plata.
  **Eligió el 2026-12-23: la barra de 3 meses idéntica a las otras (`slotMax: 56`) y el scroll lateral con 12 meses**, con el bloque creciendo de alto. Implementado en la pantalla ese mismo día.
  **Lo que cambió en la aplicación:** el conmutador de modos vive en `index.html` y lo maneja `comparacion.js` (el pliegue, `.comp-cabeza` y `.comp-cuerpo` se fueron); `view-switch--ancho` reparte los dos conmutadores en partes iguales; el gráfico se dibuja con `margenIzq: 28, conEje: false, rotuloPromedio: "ninguno", slotMax: 56, cifraSobreBarra: true, salteoEje: false`; **el promedio de la línea ahora es el del servidor** (`average`, los meses cerrados), que es el mismo que el del pie, y la leyenda lo dice con todas las letras. Con eso se cierra el primero de los dos hallazgos de abajo.
  **Cómo se verifica:** en el teléfono, la vista Movimientos. Arranca en «Movimientos» y no pide nada; al tocar «Comparación» pide una sola vez; con 12 meses el gráfico se arrastra de costado y arranca mostrando diciembre.
  **Verificado el 2026-12-23:** `?months=12` tiene su prueba de API contra la base local —catorce meses cargados, devuelve los doce más nuevos, en orden y sin huecos— y las **616 de Python + 755 de JavaScript** pasan. Y la pantalla, medida en Chrome a 390 px con la API doblada, en los dos temas: con 12 meses el `<svg>` mide **722 × 280** a escala 1, los doce meses tienen su etiqueta y su cifra (24 textos) y el bloque arranca con el scroll en el final; con 3, **306 × 214**, sin scroll y la barra en 38 px; volver a «Movimientos» esconde el panel y no vuelve a pedir.
  **Tres correcciones del 2026-12-23, después de probarlo en el teléfono** («me gustó cómo quedó todo»):
  · **La línea punteada del promedio se fue** —«no me gusta cómo quedó»—. Cruzaba por encima de las cifras cuando una barra quedaba cerca del promedio. Con ella se fue su entrada de leyenda: el promedio sigue en el pie, con su cifra y con de cuántos meses cerrados sale. `promedio: null`.
  · **Con 3 meses la barra se ensancha:** «queda muy solo». Es la única excepción al modelo de que el ancho de una barra no dependa de cuántas haya, y es por el vacío del dibujo: `slotMax: 70` y `barraMax: 48` con tres meses o menos, contra 56 y 44 del resto. En pantalla: 36,4 px contra 29,1.
  · **Los 12 meses no estaban rotos: la cuenta no tiene doce meses cargados.** La que más tiene llega a seis (julio a diciembre de 2026), así que el servidor devuelve seis y el dibujo entra sin scroll. Verificado con la pantalla doblada a cinco meses: pide `?months=12`, dibuja los cinco, sin scroll y sin errores. El scroll aparece solo a partir de ocho meses.
  **Verificado otra vez el 2026-12-23:** 616 de Python y 755 de JavaScript, y la pantalla medida en Chrome a 390 px en los dos temas — ninguna punteada en el dibujo, barra de 36,4 px con 3 meses y de 29,1 con 6, y los 12 meses con 722 px de dibujo cuando los hay. La salida de `dibujar()` con los valores por omisión sigue siendo **idéntica byte por byte** a la de antes de F23-T05.
  **Respaldo:** no toca datos.

- [~] **F23-T06 · La ayuda cuenta la comparación, y los conmutadores de Inicio al ancho**
  **Tipo:** Interfaz
  **De dónde sale:** Gustavo, 2026-12-23, para cerrar la pantalla de Movimientos: el «?» explicaba una sola cosa —la lista— y ahora la pantalla tiene dos modos. «La comparación merece 2 slides porque es mucha información que puede ser útil para el usuario.» Y, de paso, los dos conmutadores de Inicio con el mismo tratamiento que los de Movimientos.
  **Hacer:**
  · **Dos diapositivas nuevas en la guía, las dos de Movimientos** (`guia.js` pasa de ocho a diez, y `GRUPOS.movimientos` de `[4]` a `[4, 5, 6]`): «Comparar un gasto mes a mes» —dónde se toca, el ítem, el rango y qué es cada barra— y «Lo que te dicen esos números» —las seis cifras del pie y la lista mes por mes—. Con sus dos planos nuevos (`comparacion`, `comparacionCifras`), dibujados con las mismas piezas que los otros ocho: ningún color a mano y un solo anillo por plano.
  · **`#diario-modo` y `#categorias-orden` llevan `view-switch--ancho`:** el campo mide lo que mide el panel y las opciones reparten en partes iguales, como el filtro de Movimientos. **Desde 720 px vuelven a medir su contenido**, porque ahí `.card-head` es una fila y un conmutador al 100% se comería el título. No se toca el gráfico diario, que quedó congelado el 2026-12-09.
  **Cómo se verifica:** en Movimientos, el «?» abre tres diapositivas y la tercera dice «Cerrar». En Inicio, los dos conmutadores llegan de borde a borde del panel.
  **Los textos de la guía, corregidos el 2026-12-23:** la palabra clave de cada diapositiva va en **negrita** y no entre comillas angulares («Comparación»), y lo que iba entre rayas va **entre paréntesis** («no uses —, usá (), porque es más entendible qué es»). La negrita sube a `--color-ink`: sobre el párrafo en `--color-ink-2`, el peso solo casi no se nota.
  **Verificado el 2026-12-23:** 616 de Python y **756** de JavaScript. Medido en Chrome a 390 px, en los dos temas: los dos conmutadores en **334 px** —el ancho del panel— con botones de 106/106/106 y de 161/161; la guía de Movimientos abre tres, con «2 de 3» y «3 de 3», y cierra al final. Sin errores de consola.
  **Respaldo:** no toca datos.

- [~] **F23-T07 · Las seis fichas de la comparación, con color**
  **Tipo:** Interfaz (mockup de decisión, no toca la aplicación)
  **De dónde sale:** Gustavo, 2026-12-23: «las tarjetas de promedio, último cerrado, etc. están en blanco», aplicarles color como en Inicio.
  **Mockup `22_Mockup_Fichas_Comparacion_Color.html`**: el estado de hoy y tres versiones, en los dos temas, con el CSS publicado, el gráfico dibujado por `charts/comparacion.js` y cada teléfono en un iframe de 390 px. Una sección final repite las tres con el mes que **gastó más**, para ver el otro signo.
  **La regla que decide** es la de las cuatro tarjetas de Inicio: la forma sale de la clase de dato. **Promedio, último cerrado, más caro y más barato son posiciones** (material, cifra en tinta); **diferencia y variación son dirección** (macizas, carbón si gastó menos y naranja si gastó más).
  · **V1 · las dos de dirección, macizas.** La regla tal cual, sin nada nuevo. Suma dos piezas de color.
  · **V2 · el color va en la cifra**, no en la superficie: el más caro en naranja, el más barato en verde, y la diferencia y la variación según el signo. Lo más liviano.
  · **V3 · jerarquía completa**: el promedio pasa a ficha héroe a lo ancho, las dos de dirección macizas, y el último cerrado cierra la rejilla a lo ancho (con cinco fichas abajo, una queda sola sí o sí).
  **Ningún color nuevo:** `--card-entra`, `--card-sale`, `--hero` y los dos colores de importe, todos publicados.
  **Lo que hay que decidir, además de la versión:** en oscuro la héroe es naranja (token `--hero`), así que la V3 con un mes que gastó más deja tres piezas naranjas seguidas. En claro no pasa.
  **Eligió la V3 el 2026-12-23, y pidió sacar «Más barato»:** con cinco fichas debajo de la héroe siempre quedaba una suelta; con cuatro son dos filas parejas. Lo que se pierde es la cifra del mes más barato — el dato sigue a la vista en la barra más baja del gráfico y en la lista de meses. El mockup quedó actualizado con esa forma.
  **Implementado el 2026-12-23**, con la V3 confirmada. El pie pasa de seis fichas a cinco: `Promedio` con `mini--hero` a lo ancho, `Diferencia` y `Variación` con `mini--maciza` y el color según el signo, y `Último cerrado` y `Más caro` de material. **La dirección depende del tipo de la categoría, no sólo del signo**: un gasto que sube saca plata (naranja) y un ingreso que sube la mete (carbón), igual que el rendimiento de Cartera. Sin diferencia con qué comparar, las dos quedan de material: una maciza diciendo «—» sería color sin dato.
  **Cómo se verifica:** Movimientos → Comparación. El promedio arriba, a lo ancho; las dos de dirección macizas; dos filas parejas.
  **Verificado el 2026-12-23:** 616 de Python y **757** de JavaScript, y la pantalla medida en Chrome a 390 px en los dos temas, sin errores de consola.
  **Respaldo:** no toca datos.

## Lo que esta fase deja escrito

- **Una promesa rechazada en `respondWith` es una pantalla muerta.** No es un detalle de implementación: es la diferencia entre «el navegador te muestra su pantalla conocida con un botón de recargar» y «un código de error sin salida».
- **No se anuncia una capacidad que no se tiene.** Vale para `Alt-Svc` y para cualquier cabecera que prometa algo: si el puerto no está abierto, no se anuncia.
- **Un error que no deja rastro en el registro no es un error que no pasó.** Las fallas de conexión se ven en el teléfono de la persona, nunca en el log del servidor. Si alguien dice que no puede entrar y el log está limpio, el log no lo desmiente.
- **Un mockup de un gráfico se dibuja con la función que dibuja de verdad.** Para que eso sea posible sin publicar nada, la función recibe opciones con valores por omisión idénticos a lo que ya hace, y se comprueba que la salida no cambió —byte por byte, no «pasan las pruebas»—.
- **Y el mockup tiene que replicar lo que la aplicación le hace al dibujo después de dibujarlo.** `ajustarEscala()` corrige el tamaño del texto de los ejes contra el ancho real; sin replicarlo, el mockup mostraba los números de los días diminutos en una de las versiones y habría hecho descartar la mejor por un motivo falso.
- **Lo que se le pide al usuario es la medida del fracaso.** Cada instrucción del tipo «entrá a Ajustes y cambiá…» es una tarea nuestra sin hacer.

---

# Después del traslado

Temas reales del documento general que no entran ahora. No tienen tareas detalladas a propósito: se detallan cuando les llegue el turno.

| Tema | De qué se trata | Por qué puede esperar |
|---|---|---|
| **Cotizaciones automáticas** | Actualizar solo el valor de las inversiones (General §25, §26) | El documento general lo condiciona a «si se encuentra una fuente viable». La actualización manual ya cubre la necesidad |
| **Alertas analíticas** | Gasto muy superior al promedio, categoría disparada, ahorro bajo (General §29). Las de vencimiento ya existen | Nada depende de ellas. Con los datos cargados vas a saber mejor qué umbrales querés |
| **Historial salarial y análisis** | Evolución salarial y métricas históricas (General §28, §53) | Dato interesante, no operativo |
| **PWA offline** | Service worker con caché de lectura y atajos (General §45) | Ya se instala y se abre en modo aplicación. El offline es comodidad |
| **Integraciones futuras** | Importación de Excel y Mercado Pago (General §60, §61) | Fuera del MVP en el documento general. La anti-duplicación ya está en la base |
| **Un dominio propio** | Reemplazar `13-140-36-93.sslip.io` | **Ya no es comodidad: es F23-T03.** El 2026-12-09 se vio que un filtro de DNS sobre `sslip.io` deja a alguien afuera sin que podamos hacer nada |
| **Correo saliente** | Recuperación de contraseña por mail | A esta escala es resolver un problema que no existe. El comando de F17-T04 alcanza |

### Lo que se descartó

- **Los dos esquemas de base de datos.** El proyecto trabaja contra **un solo esquema**. A cambio, el procedimiento de migración es: respaldo primero, migrar después. Con los respaldos de la Fase 18 funcionando, el riesgo que esto tenía antes queda cubierto.
- **Las pruebas de interfaz con Playwright en CI.** La interfaz se verifica a mano en el celular, tarea por tarea.
- **Las exigencias numéricas** de cobertura del 90 %, Lighthouse ≥ 90 y presupuesto de KB. El objetivo de 400 ms de `/api/dashboard` se conserva.
- **Autohospedar el stack completo del proveedor anterior.** Ocho contenedores y mucha más superficie para mantener y respaldar, para no reescribir un archivo de autenticación. Va contra «lo simple gana».

### Identificadores

La numeración de las fases es continua: la 3.0 sigue donde quedó la versión anterior, en la Fase 14. Los identificadores de las fases 0 a 13 conservan su significado, y los de la versión 1.0 que desaparecieron están en el historial de Git.

---

# La Fase 20 de un vistazo

Qué cambió en la interfaz entre el 2026-11-27 y el 2026-11-28, en una línea por tarea. **Todas están en `[~]`: publicadas en Contabo y esperando el visto bueno de Gustavo.** El detalle de cada una está en su entrada de arriba; esto es el mapa.

| | Qué cambió | Dónde se nota |
|---|---|---|
| T01 | **Neumorfismo** reemplaza a «Vidrio Grafito»: el relieve sale de dos sombras del mismo material, sin vidrio ni desenfoque | toda la aplicación |
| T02 | El revamp al detalle del mockup: escala tipográfica, anillo de la héroe, filas sin relieve | toda la aplicación |
| T03 | **Paleta clara nueva**: Gallery Stone 60 / Jet Black 30 / Rocket Orange 10, elegida entre seis | tema claro |
| T04 | **El relieve va para afuera**: todo levantado, hundido sólo donde se escribe o se elige | toda la aplicación |
| T05 | Las cuatro del tablero pasan a **dos macizas y dos de material**, por clase de dato | Inicio, Cartera |
| T06 | Las macizas del oscuro van **en profundo**, no en claro | tema oscuro |
| T07 | El conmutador pasa a **campo gris plano**; el gráfico diario vuelve a desplazarse por fecha | toda la aplicación, Inicio |
| T08 | **Corrección:** el tablero quedaba vacío al abrir la aplicación (carrera de arranque) | Inicio, Movimientos |
| T09 | El filtro de Movimientos usa el conmutador de siempre | Movimientos |
| T10 | **Iconos de categoría**, con diccionario de palabras e iniciales de respaldo | Inicio |
| T11 | **Corrección:** el conmutador se arrastraba en vertical | toda la aplicación |
| T12 | Las flechas vuelven a Movimientos; el conmutador adelgaza | Movimientos |
| T13 | Las dimensiones del gráfico diario: escala, márgenes del eje | Inicio |
| T14 | Aire adentro de la tabla y **cabecera con banda gris** | Historial |
| T15 | El gráfico **no toca el borde ni a mitad de scroll** (borde transparente) | Inicio |
| T16 | Historial: los dos gráficos se desplazan, **el ahorro pasa a azul**, la barra negativa se redondea para abajo | Historial, Inicio |

### Las cinco reglas nuevas que dejó esta fase

Están en la skill y en el Técnico; se repiten acá porque son las que más fácil se deshacen sin querer.

1. **Hundido es sólo donde entra la mano** — un campo, un combo, el surco de un control, un botón apretado. Todo lo demás va levantado (T04).
2. **La forma de una tarjeta la decide la clase de dato, no la pantalla** — maciza si es una dirección de la plata, material si es un saldo. Por eso Cartera sale bien sin saber nada (T05).
3. **El aire lateral de un gráfico que se desplaza se hace con borde transparente, no con relleno** — el relleno viaja con el contenido y sólo da aire en las puntas. Y una pieza con borde transparente renuncia al canto iluminado (T15).
4. **Un evento de arranque tiene que poder consultarse, no sólo escucharse** — el que llega tarde al evento se queda sin datos para siempre (T08).
5. **La punta redondeada de una barra va del lado que crece** — la negativa es plana contra el cero y redonda abajo (T16).

### Lo que quedó pendiente, dicho por su nombre

- **La tabla de meses toca los bordes a mitad de scroll.** Es el mismo problema que T15 resolvió en el gráfico, pero ahí el borde transparente cortaría la banda gris de la cabecera: necesita otra solución.
- **El icono de pollería** es el más flojo del muestrario — queda entre muslo y lupa.
- **El área táctil del conmutador quedó en 40 px** y no en los 44 que pide la skill §5, por pedido explícito después de ver la versión de 44. El camino de vuelta está anotado.
- **F20-T02 sigue en `[~]`** desde antes de esta tanda, igual que F20-T01.
