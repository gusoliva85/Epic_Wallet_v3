# Epic Wallet 3.1 — Auditoría de experiencia y plan de mejoras

**Qué es esto.** La revisión completa de la aplicación mirándola como la ve
alguien que no la construyó, y el plan para corregirla. Pedido de Gustavo el
2026-12-05: «van a usar muchas personas y por ahí hay muchas cosas que yo no me
doy cuenta».

**Qué NO es.** No es una tarea y no manda sobre nada. `03_Roadmap.md` sigue
siendo la única fuente de tareas: **lo de acá recién se ejecuta cuando Gustavo
elige qué entra y esas entradas se escriben en el roadmap** (Fase 21).

**Qué entró con esto.** `.claude/skills/epic-wallet-ux/SKILL.md`, la vara con la
que está medido todo lo que sigue. `epic-wallet-ui` dice cómo se ve una pieza;
la nueva dice si la pieza tiene que estar ahí, cuántos toques cuesta llegar y
qué entiende alguien que la abre por primera vez. **Las dos se cargan juntas de
acá en adelante.**

Escrito el 2026-12-05, antes de tocar una línea.

---

## 1 · El diagnóstico en un párrafo

La aplicación está **muy bien construida y mal explicada**. El backend es sólido,
el aislamiento entre cuentas es serio, los respaldos funcionan y el sistema
visual es mejor que el de la mayoría de las aplicaciones de finanzas que se
pagan. Lo que falta es lo otro: **no hay nada pensado para la persona que la abre
y no sabe qué es un mes consolidado.** Hay cero primera vez, cero ayuda, y la
interfaz delega al sistema operativo justo los controles que más se tocan, así
que cada dos toques la aplicación deja de parecer la aplicación.

Y hay **dos cosas que son errores, no mejoras**: las iniciales «GO» están
escritas a mano en el HTML y se le muestran a cualquiera que entre, y la tarjeta
«Datos laborales» muestra un sueldo inventado de $1.980.000 como si fuera el de
la persona. Esas dos no esperan a un plan.

Tu lectura era correcta en los seis puntos que marcaste. El único que matizo es
el del alta de movimiento: el formulario está bien pensado, lo que está mal es
que **no se puede crear una categoría desde ahí** y que el importe no viene
enfocado. Lo veremos en §4.

---

## 2 · Lo que está bien (y no se toca)

Vale escribirlo, porque el plan de mejoras no puede terminar rompiendo esto.

| Qué | Por qué está bien |
|---|---|
| **La separación de capas del backend** | `routers → services → repos → core`, respetada de verdad. Todo cálculo es una función pura en `calc.py`, 303 líneas, testeada. Nada de esto estorba para lo que sigue |
| **El aislamiento entre cuentas** | `user_id` + RLS activo y forzado, verificado rompiendo una política a propósito. Es lo único que no se podía fallar y no falla |
| **El dinero** | `numeric(14,2)` y `Decimal`, el frontend sólo formatea. En una aplicación de plata esto es la mitad del trabajo |
| **Una sola llamada para el tablero** | `GET /api/dashboard` alimenta las cinco tarjetas, el gráfico y el desglose. Las alertas de vencimiento viajan ahí adentro en vez de pedir aparte |
| **El sistema visual** | coherente, con cada decisión argumentada y con el motivo escrito. Es un activo real: el plan de abajo se apoya en él, no lo reemplaza |
| **Los cuatro estados de cada vista** | cargando, error, vacío y mes consolidado, con el consolidado distinguido del vacío. Casi nadie hace esto |
| **El doble eje del gráfico diario, como idea** | ver el salto del día del sueldo contra la curva del ahorro es la pregunta correcta. Lo que está mal es cómo se dibuja (§6) |
| **Las decisiones documentadas** | cada «por qué» está escrito donde se necesita. Es lo que permitió hacer esta auditoría en una sesión |

---

## 3 · Lo que está mal · los dos errores

**No son mejoras de experiencia: son datos equivocados en pantalla.** Van primero
y van solos.

### E1 · Las iniciales «GO» están escritas a mano

`web/index.html:238` tiene el texto `GO` adentro del botón del avatar, y **ningún
módulo lo reemplaza nunca**. No hay un solo `.avatar` en todo `web/src/js/`.

Consecuencia: Nélida, Diego y Sergio ven las iniciales de Gustavo arriba a la
derecha, siempre. Alguien que entra por primera vez entiende, con razón, que está
mirando la cuenta de otro.

Además viola la regla 9 de `epic-wallet-ui`, que está escrita con todas las
letras: «nunca se escribe un nombre de usuario en el código ni en una plantilla».

**Y tenés razón en lo de sacarlo** — más de lo que parecía. Al ir a reemplazar
las iniciales por un icono apareció el problema de fondo: **ese botón no tiene
oyente de clic ni `data-ir`**. El oyente de `barra-superior.js` está acotado a
`#nav-escritorio` y nunca lo ve. O sea que **nunca navegó a ninguna parte**,
desde F01-T05, mientras su `aria-label` prometía «Configuración de la cuenta».
Era un botón muerto en los 44 px más valiosos de la pantalla, y encima mentía a
quien usa un lector.

**Se saca entero** (decisión de Gustavo el 2026-12-05, al ver el icono: «una
silueta que no hace nada no tiene sentido que esté… arriba no pondría nada»), y
**no se reemplaza por un engranaje**:

- Ajustes es de lo que se toca una vez. La derecha de la barra superior es el
  lugar más valioso de la pantalla y es para lo frecuente — ahí quedan la
  campanita, que te dice algo, y el tema.
- Ya se alcanza: en el teléfono por la hoja «Más», y desde 960 px es una
  pestaña más de `.nav-escritorio`, como cualquier sección.
- Un engranaje arriba sería un **segundo acceso al mismo destino escrito a mano
  en el HTML**: el único que no sale de `SECCIONES` (`nav.js`), que es
  justamente lo que las dos barras leen para no poder discrepar. Es el primer
  candidato a quedar desincronizado.

**Y T2 queda igual, a pedido de Gustavo** (2026-12-05): el registro pide nombre
y apellido aunque **hoy nada los muestre**. «Por ahí en algún momento lo vamos a
usar, es importante tenerlo.» Es la decisión correcta por un motivo de
experiencia: el registro es el único momento en que pedir esos dos datos no
molesta, y después nadie los carga. La tarea captura el dato; quien lo estrene
será otra —el candidato más cercano es T6, saludando por el nombre.

### E2 · «Datos laborales» muestra un sueldo inventado

En Ajustes, la tarjeta «Datos laborales» tiene cuatro fichas. **Una es real** y
tres salen de `datos-muestra.js`:

```
Sueldo actual             $1.980.000      ← inventado
Vigente desde             Septiembre 2026 ← inventado
Saldo inicial del sistema $4.200.000      ← REAL, de GET /api/me
Primer mes registrado     Mayo 2026       ← inventado
```

La pantalla **no dice en ninguna parte que son de muestra**, aunque el comentario
de `datos-muestra.js` afirma que «cada pantalla lo dice». Acá no lo dice.

En una aplicación de finanzas esto no es una maqueta pendiente: es un sueldo
falso presentado como el tuyo, al lado de un dato cierto, sin forma de
distinguirlos.

**Salida:** las tres fichas inventadas se van. La tarjeta se queda con el saldo
inicial, que es real y es lo único que esa tarjeta hace hoy, y se renombra a lo
que es. El historial salarial vuelve cuando exista su endpoint, y mientras tanto
no ocupa lugar (`epic-wallet-ux` §6).

**De paso, el mismo problema, más chico:** `web/index.html:216` tiene el globo de
alertas con un `4` escrito a mano. `vencimientos.js` lo corrige, pero recién
cuando responde el tablero: en un teléfono lento se ve un «4» que no existe.
Arranca con `hidden` y listo.

---

## 4 · Lo que está mal · los recorridos

### R1 · No se puede crear una categoría desde donde hace falta

Éste es el que sentís como «agregar un ítem nuevo es muy complicado», y el
problema no es el formulario: es **dónde está**.

El alta de movimiento está bien pensada —tipo «Egreso» y fecha de hoy ya puestos,
el importe con el punto de miles mientras se escribe, el aviso de que el importe
va positivo—. Pero el selector de categoría ofrece sólo las que ya existen, y si
la que necesitás no está, el camino es: cerrar la hoja (y **perder el importe que
ya escribiste**), ir a Ajustes, bajar hasta Categorías, «+ Nueva», elegir tipo,
escribir el nombre, guardar, volver, abrir el alta y empezar de nuevo.

**Salida:** «+ Nueva categoría» como última opción del selector. Se crea sin
salir de la hoja, se elige sola al volver, y no se pierde nada de lo escrito.

### R2 · Cargar un gasto cuesta dos toques más de los que debería

Contado en el teléfono, desde Inicio:

| Hoy | Debería |
|---|---|
| 1 · botón **+** | 1 · botón **+** |
| 2 · tocar el campo importe | *(ya viene enfocado, con el teclado abierto)* |
| — escribir el importe | — escribir el importe |
| 3 · abrir el selector | 2 · abrir el selector |
| 4 · elegir la categoría | 3 · elegir la categoría |
| 5 · Guardar | 4 · Guardar |

El encabezado de `alta-movimiento.js` dice «menos de cinco toques»: son cinco
justos, y dos son regalados. El importe no recibe el foco al abrir la hoja, y la
categoría no tiene valor por defecto aunque la aplicación sabe perfectamente cuál
usás más.

**Salida:** foco en el importe al abrir, y la categoría más usada de ese tipo
preseleccionada. Quedan **tres** toques y un número escrito.

### R3 · Un movimiento de otro mes no se puede buscar

El buscador de Movimientos filtra **el mes en pantalla**. Para encontrar un gasto
de hace tres meses hay que adivinar en qué mes fue, ir hasta ahí con la flecha y
buscar de nuevo en cada uno.

**Salida:** que la búsqueda, cuando hay texto escrito, busque en todos los meses
abiertos y diga de qué mes es cada resultado. El filtro por tipo y por categoría
siguen siendo del mes.

### R4 · Poner un vencimiento es pelear con dos combos del sistema

La sección muestra las veintiuna categorías con un interruptor cada una. Al
prender uno aparecen **dos `<select>` nativos**, y el del día tiene **31
opciones** (`vencimientos.js:164`). En un teléfono eso es una rueda del sistema
operativo de 31 posiciones para elegir un número que se lee de un golpe en una
rejilla.

**Salida:** rejilla de 1 a 31, y el aviso («1, 2, 3, 5, 7, 10 días») como
píldoras. Los dos entran en el ancho de la tarjeta y se tocan de un toque.

### R5 · Un usuario nuevo abre la aplicación y no hay nada que lo guíe

No hay **ninguna** primera vez. Ni onboarding, ni tarjeta de bienvenida, ni
«empezá por acá». Lo comprobé: no existe la palabra en todo el frontend.

Lo que ve una cuenta recién creada: cinco tarjetas en cero, una tasa de ahorro
que dice `N/A`, un gráfico vacío, veintiuna categorías que no eligió y seis
secciones cuyos nombres no explican nada («Patrimonio», «Vencimientos»,
«Cartera»).

**Salida:** una tarjeta en el inicio, una sola, con los tres primeros pasos
—cargá tu primer gasto · poné tu saldo inicial · elegí qué vencimientos
seguir— que se tachan solos al cumplirse y desaparece cuando están los tres.
Nada que haya que cerrar a mano.

### R6 · Las reglas que la aplicación da por sabidas no están escritas en ninguna parte

Hay cuatro cosas que **nadie puede adivinar** y que, sin saberlas, hacen que la
aplicación parezca que calcula mal:

- un mes consolidado no tiene movimientos, tiene totales — y eso es correcto;
- comprar una inversión no es un gasto y no cambia el patrimonio neto;
- la tasa de ahorro dice `N/A` cuando no hubo ingresos, y eso no es un error;
- la alerta de un vencimiento **se apaga sola** cuando aparece un movimiento de
  esa categoría.

La cuarta sí está en pantalla, en una `.ghost-note` de Vencimientos, y está muy
bien: es exactamente el patrón que falta en las otras tres.

**Salida:** «Cómo funciona» en Ajustes, seis frases, y un botón «?» en la
cabecera de los paneles donde la duda aparece. Es el nivel 2 y 3 de
`epic-wallet-ux` §10.

---

## 5 · Lo que está mal · los controles

Tu observación de los combos es correcta y es más grande de lo que parece.
**Son nueve lugares.**

| Dónde | Control del sistema |
|---|---|
| Alta de movimiento · categoría | `<select>` |
| Alta de movimiento · fecha | `<input type="date">` |
| Movimientos · filtro de categoría | `<select>` |
| Comparación por ítem | `<select>` |
| Vencimientos · día (31 opciones) | `<select>` |
| Vencimientos · aviso | `<select>` |
| Cartera · tipo de inversión | `<select>` |
| Historial · mes y categoría | `<select>` + `type="month"` |
| Borrar movimiento · vender inversión · reemplazar mes | `window.confirm()` |

Y hay un detalle que lo empeora: **`.inp` no tiene `appearance: none`**
(`web/src/styles/components.css:2465`). O sea que el `select` conserva la flecha
nativa, la tipografía del sistema y sus métricas **dentro** de una pieza con
relieve. No es que el desplegable se vea distinto al abrirse: ya se ve distinto
cerrado.

Eso es, textual, «algunas veces se pierde la interfaz gráfica». Tenías razón.

**Salida: un componente propio, escrito una vez, usado en los nueve lugares.**
Hoja inferior con las opciones como filas de 44 px, el icono de la categoría a la
vista, buscador cuando hay más de diez, «+ Nueva» al final. Con teclado completo
—flechas, Enter, Escape, `role="listbox"`—, porque un desplegable propio sin
teclado es peor que el nativo.

Los tres `confirm()` también: dos de ellos (borrar un movimiento, vender una
inversión) **no necesitan confirmación en absoluto** si hay deshacer, que es lo
que corresponde (`epic-wallet-ux` §7). El tercero —reemplazar un mes histórico
cargado— sí se confirma, pero diciendo con números qué se pierde.

Lo que **sí** se sigue delegando al sistema, y no se toca: el teclado
(`inputmode`), el gestor de contraseñas (`autocomplete`), el scroll y «atrás».
Reemplazar eso rompe el teléfono de la persona.

---

## 6 · El gráfico del inicio

Dijiste «el gráfico del index está muy mal» y es el hallazgo más concreto de toda
la auditoría. Hay **dos** problemas y son independientes.

### Problema 1 · No cabe en un teléfono, y por bastante

`web/src/styles/components.css:2703` le pone `min-width: 900px` al gráfico
diario, **y la regla dice explícitamente que no se libera en ningún ancho**.

En un teléfono de 390 px eso significa que **se ve un 37% del mes a la vez**. El
gráfico más importante de la pantalla principal, en una aplicación cuya primera
regla es «prioridad celular», hay que descubrirlo arrastrando de costado. Nadie
que no construyó la aplicación va a adivinar que ahí hay algo más.

El motivo de ese piso está bien argumentado (31 columnas en 390 px dan 12 px por
día y las barras se tocan), pero la conclusión que se sacó fue la equivocada: **si
31 días no entran, el teléfono no mira 31 días.** Mira semanas, y los días
cuando los pide.

### Problema 2 · Dos escalas en un dibujo

El gráfico tiene eje izquierdo para las barras (decenas de miles) y eje derecho
para la línea del ahorro (millones). Esto es, según la práctica establecida de
visualización, **el error número uno que se comete en un gráfico**: la alineación
de las dos escalas es arbitraria, así que el dibujo **inventa una correlación que
el dato no tiene**. Dos lecturas del mismo mes con escalas distintas cuentan dos
historias distintas.

Y ya se tropezó con eso: la línea desaparece en los modos «Ingresos» y «Egresos»
porque los dos ejes dejaban de hablar de lo mismo. Eso no fue un bug, fue el
síntoma.

**La pregunta que querías contestar es la correcta** —el salto del día del sueldo
contra la curva del ahorro— y se puede contestar sin la mentira:

### Las tres salidas, en orden de lo que yo recomendaría

**A · Dos dibujos apilados que comparten el eje X.** Arriba las barras del día;
abajo, pegada, una banda de un tercio de alto con la línea del ahorro. **Un eje
por dibujo, ninguna escala inventada**, se sigue leyendo de un golpe —es el mismo
eje de tiempo, uno debajo del otro— y además la línea ya no necesita su eje
derecho, así que se liberan 70 px de ancho. Es el cambio más chico que arregla el
problema de fondo.

**B · Semanas en el teléfono, días cuando se piden.** Por defecto cinco columnas
(S1 a S5) que entran enteras en 390 px sin arrastrar nada, y el conmutador que ya
existe gana una posición «Por día» que abre el detalle desplazable. El mes se ve
completo de entrada, que es lo que hoy no pasa.

**C · Las dos juntas.** Es lo que yo haría: A arregla la mentira de la escala y B
arregla que no se vea. Son independientes y se pueden hacer en ese orden.

Lo que **no** recomiendo es comprimir las 31 columnas en 390 px: ahí no se
distingue nada, y la razón por la que se puso el piso de 900 sigue siendo válida.

### Los otros gráficos

Están mejor, y dos cosas valen para todos:

- **Los seis meses y la evolución del ahorro** también arrastran de costado (piso
  de 560 px) con seis y doce columnas. Seis columnas entran en un teléfono: ese
  piso se puede bajar y mirarlo.
- **La dona de la Cartera** compara porciones parecidas, que es justo lo que una
  dona no sabe hacer. Barras ordenadas de mayor a menor dicen lo mismo y se leen.
  Es el cambio más barato de los tres.

---

## 7 · Cosas más chicas, anotadas sin desarrollar

Ninguna justifica una tarea propia; se arreglan de paso.

- **Tres palabras para la misma cosa.** Una categoría se llama «categoría» en
  Ajustes y «ítem» en Vencimientos («Tus ítems») y en «Comparación por ítem».
  Una sola palabra: **categoría** (`epic-wallet-ux` §8).
- **«Mes actual» quiere decir dos cosas**: el mes de hoy y el mes que estás
  mirando. Lo segundo es **mes en pantalla**.
- **Los nombres de las secciones no dicen qué hay adentro.** «Patrimonio» y
  «Cartera» son la misma palabra para alguien que recién llega. Se resuelve con
  la bajada de cada sección, que ya existe en algunas.
- **El selector de modo vive adentro de cada tarjeta de gráfico.** A esta escala
  está bien; si alguna vez hay que filtrar dos gráficos a la vez, el filtro sube
  a una fila propia.
- **El error de un formulario aparece arriba del botón**, no pegado al campo que
  lo causó.
- **Si se cierra la hoja de alta sin querer, se pierde lo escrito.**
- **El importe sólo acepta pesos enteros.** Es decisión tuya y la respeto; lo
  anoto porque un gasto de $1.250,50 no se puede cargar como es.
- **Deudas chicas que ya estaban anotadas en el resumen 3.1** y siguen abiertas:
  la tabla de meses toca los bordes a mitad de scroll, el icono de pollería es
  flojo, el área táctil del conmutador quedó en 40 px, `enlace-correo.js`
  conserva un camino inerte.

---

## 8 · El plan

Ocho tareas, en el orden en que yo las haría. **Cada una se puede publicar sola y
se ve en el teléfono**; ninguna depende de la siguiente. Están pensadas como
**Fase 21 — Experiencia de uso** del roadmap, y no existen hasta que las escribas
ahí.

Ninguna toca la base ni los datos, salvo T2 (una columna para el nombre) y T4
(leer la categoría más usada, que es sólo una consulta).

| # | Tarea | Qué arregla | Toca base |
|---|---|---|---|
| **T1** | Los dos datos falsos | E1 (iniciales «GO», globo con «4») y E2 (sueldo inventado) | no |
| **T2** | Nombre y apellido en el registro | captura el dato, que hoy nada muestra: se pide donde no molesta | sí, chica |
| **T3** | El selector propio, y chau diálogos del sistema | §5 entero: los nueve lugares, con deshacer en lugar de `confirm` | no |
| **T4** | El alta en tres toques | R1 (crear categoría ahí mismo) y R2 (foco y categoría por defecto) | consulta |
| **T5** | El gráfico del inicio | §6: dos dibujos apilados + semanas en el teléfono | no |
| **T6** | La primera vez | R5: la tarjeta de tres pasos que se tacha sola | no |
| **T7** | «Cómo funciona» y los «?» en contexto | R6: las reglas que nadie puede adivinar | no |
| **T8** | Vocabulario y los detalles de §7 | una palabra por concepto, errores pegados al campo, los dos pisos de gráfico | no |

**Por qué ese orden.** T1 son datos equivocados en pantalla y no espera un plan.
T2 nació para darle contenido al avatar; T1 lo sacó, y Gustavo la mantuvo igual:
el dato se pide donde no molesta y se estrena cuando haya dónde.
T3 es el que más se nota en cada toque y desbloquea T4. T4 y T5 son las dos cosas que se usan todos los días. T6 y T7 son
para los que todavía no entraron. T8 se puede hacer en cualquier momento.

**Y el video al final, no acá.** Un video de una aplicación que vamos a cambiar
en ocho tareas es un video que hay que volver a grabar. Cuando T1 a T7 estén, el
«Cómo funciona» de T7 ya va a tener el guion escrito: eso se graba, no se
inventa.

---

## 9 · Lo que decidiste (2026-12-05)

Las tres contestadas el mismo día, y ya están escritas en la **Fase 21** del
roadmap, que es donde las tareas existen.

| | Decisión |
|---|---|
| **Las iniciales** | Primero: pedir el nombre en el registro. **Revisado el mismo día**, al ver el icono en pantalla: **el botón se saca entero**, porque no navegaba a ninguna parte, y arriba no va nada. Ajustes se queda abajo, en «Más». **T2 pasa a pausa** |
| **El gráfico del inicio** | **Las dos cosas**: dos dibujos apilados que comparten el eje X, y por semana en el teléfono con «Por día» a un toque |
| **El orden** | **Se arranca por T1**, los dos datos falsos |

| **El nombre** | **T2 queda igual**: el registro pide nombre y apellido, aunque hoy nada los muestre. «Es importante tenerlo» |
| **Los mockups** | **toda tarea visual de esta fase se mira antes de implementarla**: un archivo, cuatro columnas —ahora, la versión más fiel al sistema, y dos alternativas más distintas— en claro y oscuro. Está escrito en la cabecera de la Fase 21 |

Lo único sin decidir, que no bloquea nada: si la skill nueva te sirve
como quedó, va una fila en la tabla «Documentos que mandan» de `CLAUDE.md` para
que se cargue sola en cada sesión que toque pantalla. No la agregué: `CLAUDE.md`
es tuyo.
