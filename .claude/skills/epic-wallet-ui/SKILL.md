---
name: epic-wallet-ui
description: Sistema de diseño "Neumorfismo" de Epic Wallet 3.0 — paletas y tokens, las dos capas del material (levantado y hundido), escala tipográfica, componentes y gráficos SVG. Cargar SIEMPRE antes de escribir o modificar cualquier HTML, CSS o JavaScript de interfaz del proyecto, antes de crear un componente o una pantalla nueva, y antes de tocar un gráfico. Es la referencia normativa del frontend aprobado.
---

# Epic Wallet 3.0 · Sistema de diseño "Neumorfismo"

**Aprobado por Gustavo el 2026-11-27 (F20-T01)** sobre un mockup de prueba de cuatro pantallas, y **llevado al detalle del mockup en F20-T02** (2026-11-28): escala tipográfica, filas, anillo de la héroe y color de cada pieza, medidos uno por uno sobre el archivo. Reemplaza al sistema **"Vidrio Grafito"**, que rigió desde la Fase 1; su versión de esta skill y su mockup están en el historial de Git.
**La paleta clara se reemplazó en F20-T03** (2026-11-28): Ivory Porcelain / Jade Lacquer / Scarlet Signal salieron y entraron **Gallery Stone / Jet Black / Rocket Orange**, elegida por Gustavo entre seis versiones probadas en un mockup. **El tema oscuro no cambió.**
**En F20-T04 se invirtió el relieve** (§3) y **en F20-T05 las cuatro tarjetas del tablero pasaron a ser dos macizas y dos de material** (§8).
**Referencias vivas:** `documentacion/mockups/05_Mockup_Neumorfismo.html` para la forma —las cuatro pantallas y las piezas— y `documentacion/mockups/06_Mockup_Claro_Seis_Paletas.html`, versión 1, para el color del tema claro. Ante cualquier duda, esos archivos mandan.
**Documento normativo:** `documentacion/02_Documento_Tecnico.md` §13 y §14.

## Reglas que no se negocian

1. **Ningún valor de color, sombra o radio se escribe fuera de los tokens.** Si hace falta uno nuevo, se agrega al bloque `:root` de `tokens.css` **y a los dos bloques oscuros**, nunca suelto en un componente.
2. **Mobile-first de verdad.** Se escribe el CSS de teléfono (390 px) y se agrega lo demás con `min-width`. Nunca al revés.
3. **Sin neón, sin saturaciones altas.** El color significa (ingreso, egreso, ahorro, severidad), no decora.
4. **El gráfico nunca reemplaza los números.** Todo panel con gráfico lleva su pie de cifras.
5. **Todo dato del servidor pasa por `esc()`** antes de entrar en una plantilla.
6. **`prefers-reduced-motion` anula todas las animaciones.** Obligatorio.
7. **Sin framework de UI** y sin librería de gráficos: HTML, CSS (Tailwind + tokens) y JavaScript nativo.
8. Los textos de interfaz van en **español rioplatense** ("cargá", "tocá", "seguís").
9. **La aplicación es multiusuario.** Nunca se escribe un nombre de usuario en el código ni en una plantilla: siempre sale del perfil de la sesión.
10. **Todo va levantado. Hundido es sólo donde se escribe o se elige** —un campo, un combo, el surco de un control, la pista de una barra— **y el botón mientras está apretado.** Es la gramática del sistema (F20-T04) y vale para cada pieza nueva (§3). Ante la duda: levantado.

## Identidad

Una sola pieza de material. El relieve no es un borde ni una capa encima: son **dos sombras del mismo material** —una abajo-derecha oscura y una arriba-izquierda clara— sobre una superficie que es casi el mismo color que el fondo. Si la pieza contrasta con el fondo, deja de leerse como relieve y vuelve a ser una tarjeta pegada encima: ahí está todo el truco.

**El fondo no tiene dibujo propio.** Nada de lavados de color ni de capa de ruido: cualquier textura detrás de las dos sombras se lee como suciedad alrededor del borde.

**Las dos paletas, con su reparto:**

| Tema | 60% material | 30% dato y acción | 10% señal |
|---|---|---|---|
| claro | Gallery Stone `#f4f3f0` | Jet Black `#1f2227` | Rocket Orange `#d9480f` |
| oscuro | Raven Black `#191c21` | Pewter Grey `#8d949d` | Molten Orange `#ff6a1f` |

Dónde va cada uno: el material es todo lo que no es dato (fondos, piezas, relieve). El acento es la tarjeta héroe, la acción principal, la naturaleza del mes y las marcas de los gráficos. La señal es el egreso, la alerta, el vencimiento y borrar — y nada más, o deja de ser señal.

**El 60% va aclarado casi a papel.** El Gallery Stone de catálogo es bastante más oscuro que `#f4f3f0`: el fondo de la aplicación tiene que acercarse al blanco sin llegar, o el relieve se lee como gris sucio. Fue el pedido textual de Gustavo al elegir la paleta.

**El 30% es casi negro, y eso es a propósito:** es lo que hace que el claro y el oscuro se vean como la misma aplicación, porque el oscuro ya tenía el material casi negro. La tarjeta héroe en claro es azabache con la cifra en blanco.

**Ningún color sale de la paleta.** En F20-T03 las cuatro tarjetas del tablero traían un verde y un azul propios; duró un día (§8). Si una pieza nueva parece necesitar un color que no está acá, la respuesta es que no.

## 1 · Tokens

Van en `web/src/styles/tokens.css` y se registran en Tailwind con `@theme`. **Los nombres vienen de Vidrio Grafito y se conservaron a propósito**: `--glass-shell-bg` ahora vale un color sólido y `--sh-md` ahora son dos sombras. Renombrar 4.700 líneas de CSS para cambiar de estilo es de donde salen los `var()` sin definir, que no avisan (§3.2).

```css
:root{
  /* material */
  --color-bg-1:#edebe7; --color-bg-2:#e9e7e2;
  --surf:#f4f3f0;       /* la pieza levantada */
  --surf-2:#e9e7e2;     /* lo hundido */
  --kpi-surf:#eeece8;   /* base de la tarjeta de indicador */

  /* las dos sombras: todo lo demás se arma con éstas */
  --sh-lo:rgba(148,144,136,.50); --sh-hi:#ffffff;

  /* tinta, calibrada sobre la pieza: 13,7 · 7,3 · 5,0 · 3,1 :1 */
  --color-ink:#23262b; --color-ink-2:#4c5058;
  --color-ink-3:#656970; --color-ink-4:#878b93;

  /* acento y señal */
  --color-accent:#1f2227; --color-accent-2:#0d0f12; --color-on-accent:#f7f6f4;
  --color-inc:#0e7c5a; --color-egr:#bf400d; --color-sav:#1f5fa8;
  /* las barras del gráfico diario: el color de las tarjetas de arriba */
  --chart-inc:var(--card-entra); --chart-egr:var(--card-sale);
  /* las dos tarjetas macizas del tablero (§8) */
  --card-entra:#343a42; --card-sale:#d9480f;
  --on-card-maciza:#ffffff; --card-chip:rgba(255,255,255,.16);
  --card-entra-sh-lo:rgba(0,0,0,.35); --card-entra-sh-hi:#ffffff;
  --card-maciza-in:inset 1px 1px 0 rgba(255,255,255,.18);
  --color-ok:#0e7c5a; --color-warn:#8a6a05; --color-pend:#a2522a; --color-crit:#bf400d;

  /* levantado, a tres distancias */
  --sh-sm:4px 4px 9px var(--sh-lo),-4px -4px 9px var(--sh-hi);
  --sh-md:6px 6px 14px var(--sh-lo),-6px -6px 14px var(--sh-hi);
  --sh-lg:9px 9px 20px var(--sh-lo),-8px -8px 18px var(--sh-hi);

  /* hundido, a dos profundidades */
  --hundido:inset 5px 5px 11px var(--sh-lo),inset -5px -5px 11px var(--sh-hi);
  --hundido-sm:inset 3px 3px 7px var(--sh-lo),inset -3px -3px 7px var(--sh-hi);

  /* el campo de un conmutador: gris PLANO, no un surco (§8) */
  --switch-bg:#e5e3de; --switch-in:inset 0 0 0 1px rgba(88,92,100,.09);

  /* el canto iluminado de una pieza: no es un borde */
  --glass-in:inset 1px 1px 0 rgba(255,253,248,.75);
  --borde-pieza:transparent;

  /* la tarjeta héroe, única superficie maciza */
  --hero:#1f2227; --on-hero:#fbfaf8;
  --hero-sh-lo:rgba(0,0,0,.45); --hero-sh-hi:rgba(255,255,255,.55);
  --hero-in:inset 1px 1px 0 rgba(255,255,255,.16);  /* NO --glass-in */
  /* pieza CHICA de acento: tiñe el lado oscuro, no el claro */
  --acc-sh-lo:rgba(12,58,46,.42); --acc-sh-hi:var(--sh-hi);
}
html[data-theme="dark"]{
  --color-bg-1:#13151a; --surf:#191c21; --surf-2:#14171b; --kpi-surf:#23272d;
  --sh-lo:rgba(0,0,0,.70); --sh-hi:rgba(86,94,104,.30);
  --color-ink:#e7e9ec; --color-ink-2:#b9bfc6; --color-ink-3:#9aa1a9; --color-ink-4:#767d85;
  --color-accent:#8d949d; --color-accent-2:#a7aeb6; --color-on-accent:#14171b;
  --color-inc:#a7aeb6; --color-egr:#ff6a1f; --color-sav:#6fa8e8;
  /* en oscuro NO son los de la tarjeta: la pizarra no se ve de barra */
  --chart-inc:var(--color-inc); --chart-egr:var(--color-egr);
  --card-entra:#8d949d; --card-sale:#ff6a1f;   /* invertidas: acá la
     maciza es la superficie CLARA, y su texto va oscuro */
  --on-card-maciza:#14171b; --card-chip:rgba(0,0,0,.16);
  --card-entra-sh-lo:rgba(0,0,0,.6); --card-entra-sh-hi:rgba(203,209,215,.3);
  --hero-in:inset 1px 1px 0 rgba(255,255,255,.14);
  --color-ok:#a7aeb6; --color-warn:#e8b454; --color-pend:#ff8a4c; --color-crit:#ff6a1f;
  --hero:#c4511a; --on-hero:#fffaf6;     /* naranja profundo: el texto va en blanco */
  --glass-in:inset 1px 1px 0 rgba(203,209,215,.14);
  --acc-sh-lo:rgba(0,0,0,.6); --acc-sh-hi:rgba(203,209,215,.22);
}
```

**El tema oscuro redefine las mismas variables**, en `html[data-theme="dark"]` y en `@media (prefers-color-scheme: dark)`. Ningún componente conoce el tema; sólo usa tokens.

**Dos pares de sombras de color, no uno.** `--hero-sh-*` tiñe los dos lados y es sólo para la tarjeta héroe. `--acc-sh-*` tiñe el oscuro y deja el claro en la luz del material, y es para toda pieza chica de acento: el botón principal, la píldora sólida — y el sello de la marca, que desde F20-T23 ya no es de acento pero conserva esta sombra, porque lo que la define es el TAMAÑO de la pieza. En una pieza de 46 px el halo de color se ve como un aura verde —naranja en oscuro— alrededor del botón.

**La severidad dobla la paleta a propósito.** Con tres colores no se pueden representar cuatro severidades: `crit` es el naranja de la señal y `ok` el verde del ingreso; `warn` y `pend` son un ámbar y una terracota, en la misma temperatura. Sigue valiendo la regla que importa: el color nunca es el único portador (§8).

`color-mix` con `--mix-tint` (el material, no blanco) y `--mix-ink` es lo que hace que píldoras, iconos y marcas funcionen en ambos temas con una sola regla:

```css
background:color-mix(in srgb,var(--c) 15%,var(--mix-tint));
color:color-mix(in srgb,var(--c) 80%,var(--mix-ink));
```

## 2 · El fondo

Material plano y nada más. Va en una capa fija propia, no en `background-attachment: fixed` (Safari en iOS lo trata como `scroll`).

```css
--ambiente: linear-gradient(170deg,var(--color-bg-1),var(--color-bg-2) 72%);

body::after{
  content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:var(--ambiente);
}
```

Acá vivían tres lavados radiales de color y, encima de toda la aplicación, una capa de ruido en SVG que evitaba que el vidrio se viera plástico. **Las dos se fueron con el vidrio y no vuelven**: el relieve necesita exactamente lo contrario.

## 3 · Las dos capas del material

Toda la profundidad sale de dos clases. **No se inventan variantes.**

| Clase | Forma | Uso |
|---|---|---|
| `.shell` | **levantado** · `--glass-in, --sh-md` | contenedores: topbar, tarjetas, paneles, hojas, navegación |
| `.cg` | **levantado** · `--glass-in, --sh-sm` | contenido dentro de un `.shell`: fichas, ítems de lista, bloques |

```css
.shell{position:relative;overflow:hidden;background:var(--glass-shell-bg);
  border:1px solid var(--borde-pieza);box-shadow:var(--glass-in),var(--sh-md)}
.shell::before{content:"";position:absolute;inset:0;background:var(--glass-sheen);pointer-events:none}

.cg{background:var(--glass-content-bg);
  border:1px solid var(--borde-pieza);box-shadow:var(--glass-in),var(--sh-sm)}
```

Y la gramática, que vale para cada pieza nueva:

| Forma | Qué significa | Ejemplos |
|---|---|---|
| **Levantado** | esto se toca | botón, píldora, tarjeta, barra, hoja |
| **Hundido** | acá se escribe o se elige | campo de texto, `select`, surco del conmutador y del interruptor, pista de una barra, **botón apretado** |

> **Esto se invirtió en F20-T04** (2026-11-28). Hasta F20-T03, hundido quería decir «está elegido, o contiene contenido», y por eso iban hundidos el bloque del gráfico, las fichas, los ítems de vencimientos y la marca de cada fila. En la pantalla no funcionó: se leían como agujeros. Gustavo lo pidió con todas las letras —«el gráfico del inicio está como para adentro… todo tiene que ir como superponiéndose; solamente las cosas que son input sí tienen que estar para adentro»—. **Al agregar una pieza nueva, la pregunta ya no es si está elegida: es si se escribe adentro.**

Tres consecuencias que se verifican mirando:

- **Ninguna pieza lleva borde.** `--borde-pieza` es transparente; el píxel se conserva para no cambiarle la caja a lo que ya lo cuenta. Un borde alrededor de una pieza con relieve es justo lo que rompe la ilusión.
- **Ninguna pieza lleva `backdrop-filter`.** El sistema no desenfoca en ninguna parte: ni tarjetas, ni barras, ni el velo de una hoja. Dejarlo en `blur(0)` es peor que sacarlo — el navegador crea igual la capa y paga el costo para no hacer nada.
- **El radio no es decorativo.** Una esquina casi recta con dos sombras se ve como un error de render: la sombra necesita esquina redonda para girar alrededor de la pieza. Por eso los radios de este sistema son más generosos que los de Vidrio Grafito.

## 3.1 · Las dos barras de navegación

`.topbar` y `.botnav` son `.shell` y nada más: la misma pieza levantada que el resto.

En Vidrio Grafito eran un caso especial y el comentario merece quedar, porque explica un problema que este sistema no tiene: con el vidrio de una tarjeta (52% de opacidad y 22 px de desenfoque), las letras de 9,5 px de la barra inferior se mezclaban con el contenido que pasaba por detrás al hacer scroll y no llegaban al contraste mínimo. Hubo que darles su propio vidrio casi opaco y anularles el brillo diagonal.

**Con material sólido eso no puede pasar**: nada de lo que pasa por detrás se ve a través de una barra. Los tokens `--glass-bar-*` siguen existiendo y valen el mismo color de pieza que `--glass-shell-bg`.

Lo que **sí** se conserva de aquella decisión: la barra necesita separarse del contenido que le pasa por debajo. Eso lo hace su sombra (`--sh-lg`), no la opacidad.

## 3.2 · Un `var()` sin definir no avisa

Si un `var(--x)` no existe, el navegador **descarta la declaración entera en silencio** y el elemento se queda sin ese estilo. No hay error en consola ni nada que se vea al leer el CSS.

Pasó en este proyecto: ocho tokens que se creían agregados nunca entraron a `tokens.css`, y la barra inferior, el botón flotante y la hoja estuvieron en producción con las esquinas cuadradas desde F01-T06. Las pruebas no lo vieron porque comprobaban que el CSS *usara* `var(--radius-*)`, nunca que el token existiera.

**Al agregar un token: comprobar que quedó en el archivo, no que el reemplazo «se ejecutó».** La prueba que cubría esto vivía en `tests/unit/` y se fue con las pruebas de interfaz; la comprobación se hace a mano, recorriendo cada `var()` de los tres CSS y de los `style` en línea del JavaScript contra los tokens definidos.

Así se encontró, en F20-T01, un `var(--color-line-2)` —el token se llama `--line-2`— que dejaba sin fondo el hover de quitar una línea del historial, probablemente desde que se escribió.

## 4 · Tipografía

`Outfit` para cifras y títulos, `Inter` para todo lo demás. Base **15 px / 1,55**. Las cifras llevan `font-variant-numeric:tabular-nums` **siempre**, para que no bailen al actualizarse.

**La escala sale del mockup, medida sobre el archivo** (F20-T02). Lo que importa de ella no es cada valor sino la DISTANCIA entre la cifra héroe y todo lo demás: con la escala de Vidrio Grafito —cifra de indicador a 27,5 px contra una héroe de 35— las dos pesaban casi igual y el tablero quedaba plano. Ahora la héroe le saca doce píxeles y medio peso a la cifra de al lado, y eso es el tablero. (La de indicador subió de 17,5 a 20 px en F20-T05, cuando las cuatro del tablero pasaron a ser la pieza principal de la pantalla.)

| Rol | Fuente | Tamaño | Peso |
|---|---|---|---|
| Cifra héroe (ahorro del mes, cartera) | Outfit | 32 px | 800 |
| Importe en formulario | Outfit | 33 px | 700 |
| Cifra de indicador | Outfit | 20 px | 700 |
| Título de hoja / marca | Outfit | 18 px | 700 |
| Título de panel y de sección | Outfit | 14,5 px | 700 |
| Importe en fila · cifra en ficha `.kv` | Outfit | 14 px | 700 |
| Botón | Inter | 13,5 px | 700 |
| Nombre en fila | Inter | 13 px | 600 |
| Título de aviso | Inter | 12,8 px | 700 |
| Texto base | Inter | 15 px | 400 |
| Píldora de acción `.chip` | Inter | 11,5 px | 600 |
| Secundario de fila · subtítulo de indicador | Inter | 11 px | 400 |
| Etiqueta de indicador · separador de día | Inter | 10,5 px | 700, mayúsculas |
| Píldora de estado | Inter | 10 px | 700, mayúsculas |
| Etiqueta de la barra inferior | Inter | 9,5 px | 600 |
| Eje de gráfico (valores / días) | Inter | 10,5 / 9,75 px | 600 |

## 5 · Puntos de corte

| Corte | Ancho | Qué cambia |
|---|---|---|
| base | < 640 px | Una columna. KPI en 2 columnas. Barra inferior de 5. Botón `+` flotante. Detalle en hoja inferior. |
| `sm` | ≥ 640 px | KPI en 4 columnas. |
| `md` | ≥ 720 px | Cabeceras de panel en fila. Gráficos sin scroll horizontal. |
| `lg` | ≥ 960 px | Navegación superior en lugar de la inferior. Paneles en dos columnas. |
| `xl` | ≥ 1024 px | KPI en 6 columnas. Detalle como cajón lateral derecho. |

Áreas táctiles de **44 × 44 px** mínimo. `env(safe-area-inset-bottom)` respetado en navegación y botón flotante.

## 6 · Movimiento

| Gesto | Duración | Curva |
|---|---|---|
| Entrada de vista | 420 ms | `--ease` |
| Entrada de tarjetas (escalonada) | 500 ms, +60 ms por tarjeta | `--ease` |
| Hoja inferior y cajón | 380 ms | `--ease` |
| Hover de tarjeta y fila | 180–220 ms | `--ease` |
| Crecimiento de barras | 750 ms, +11 ms por barra | `--ease` |
| Trazado de líneas | 1400 ms (`stroke-dashoffset`) | `--ease` |
| Conteo de cifras | 900 ms | cúbica de salida |
| Cambio de tema | View Transitions API si existe | — |

Las dos view transitions —el círculo del cambio de tema y el deslizo entre vistas— **arrancan lisas por construcción**. Hasta F20-T01 había que apagarles el `backdrop-filter` a todas las tarjetas mientras duraban: una view transition saca dos fotos de la pantalla entera, y con una pantalla llena de vidrio el GPU del teléfono recalculaba todos los desenfoques en el primer cuadro y la animación arrancaba trabada. Sin desenfoque en el sistema, esas dos reglas se fueron y no hay nada que apagar.

```css
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
```

## 7 · Navegación y vistas

Una sola página con siete `<section class="view" data-vista="...">`. **`web/src/js/router.js` es el único que decide cuál está activa.**

```text
#/inicio  #/movimientos  #/historial  #/vencimientos
#/inversiones  #/patrimonio  #/config
```

*(`#/vencimientos` entró en F13-T03, entre Historial y Cartera. Con ella la barra inferior pasó a **seis** posiciones: en 390 px dan 58 px cada una, ajustado pero legible con la etiqueta `corta`. **Es la última que entra**: la próxima sección va a la hoja «Más», o alguna de las seis se muda ahí.)*

*(`#/analisis` existió hasta el 2026-10-21: se sacó —a pedido de Gustavo, era sólo datos de muestra sin ningún endpoint detrás— junto con su posición en `nav.js`.)*

Reglas:

- **Nadie lee la ruta del DOM ni del hash.** Se escucha el evento `epic:ruta` (`import { EVENTO } from "./router.js"`), que llega con `detail.id`. Así las barras no se ponen de acuerdo entre ellas sino cada una con el enrutador, y quedan bien también cuando se llega por «atrás» o por recarga.
- **Para ir a una sección se llama `navegar(id)`**, nunca se toca `location.hash` a mano. `navegar` valida: una ruta que no existe cae en inicio sin dejar entrada en el historial.
- **Las vistas inactivas llevan `hidden`,** que lo pone el enrutador. No alcanza una clase: sin `hidden`, el lector de pantalla lee las seis secciones seguidas y el tabulador recorre los botones de las que no se ven.
- **Hash, no rutas reales.** Con `/movimientos` el servidor tiene que devolver `index.html` en cada ruta o una recarga da 404; el hash ya da historial, «atrás» y enlaces que se pueden guardar.
- **Sólo `hashchange`.** Todas las entradas que crea el enrutador son de hash y el navegador emite `hashchange` tanto al cambiarlo como al recorrer el historial. Agregar `popstate` no cubre ningún caso más: es una línea que nunca se ejecuta sola.
- Al cambiar de vista **se vuelve arriba con `behavior: "instant"`.** Suave, un desplazamiento de miles de píxeles tarda segundos y parece que la aplicación se colgó.
- Una ruta inválida se corrige **reemplazando** la entrada (`replaceState`), no empujando otra: si no, «atrás» vuelve a la ruta mala y de ahí otra vez a inicio, un bucle del que no se sale.

**Las dos barras son navegación, no pestañas.** Marcan con `aria-current="page"`, nunca con `role="tab"` ni `aria-selected`: cambian la URL y el historial, y anunciarlas como un grupo de pestañas le miente a quien usa un lector sobre lo que va a pasar al activarlas.

El comportamiento del enrutador se prueba con jsdom en `tests/js/router.test.mjs` (`npm test`, y también desde `pytest`). Las pruebas que leen el código fuente no sirven acá: recargar en una ruta, volver con «atrás» y caer en inicio son comportamientos, no texto.

## 8 · Componentes

Funciones que reciben datos y devuelven HTML. Sin ciclo de vida, sin estado interno.

### Tarjeta de indicador

```javascript
// héroe: cifra grande + anillo con el porcentaje + barra + pie
`<article class="kpi kpi--hero shell">
  <div class="kpi-label">${esc(label)}</div>
  <div class="kpi-num num">${value}</div>
  <div class="kpi-sub">${sub}</div>
  <div class="kpi-aro" aria-hidden="true">
    <svg class="kpi-anillo" viewBox="0 0 40 40">…<text>24%</text></svg>
    <span class="kpi-aro-g">
      <span class="fin-track"><i class="fin-fill" data-ancho="${pct}"></i></span>
      <span class="fin-pie">Tasa de ahorro 24,4%</span>
    </span>
  </div>
</article>`

// métrica: etiqueta + icono + cifra + subtítulo
`<article class="kpi kpi-metric shell" style="--c:${color}">
  <div class="kpi-top">
    <div class="kpi-label">${esc(label)}</div>
    <span class="kpi-ico"><svg viewBox="0 0 24 24">${icon}</svg></span>
  </div>
  <div class="kpi-num num">${value}</div><div class="kpi-sub">${sub}</div>
</article>`
```

La barra se anima en el siguiente frame: `requestAnimationFrame(()=>el.style.width=el.dataset.w+'%')`.

### Filas de lista

`components/rows.js`. Dos filas y un separador, dentro de un contenedor `.rows`:

```javascript
filaMovimiento({ id, tipo, categoria, importe, fecha, descripcion, origen })
filaCategoria({ id, nombre, total, detalle, participacion, pie, destacada })
separadorDia("04 de octubre 2026")
pintarFilas(contenedor, [ ...filas ])   // escribe y arranca las barras
destacarFilaNueva(contenedor, id)       // hace entrar la fila recién creada
```

Rejilla de `34px 1fr auto`: marca, contenido, valor. **La fila es un `<button>`**, no un `div` con `onclick`: se abre para ver el detalle, así que tiene que alcanzarse con el tabulador y anunciarse.

**La fila NO es una pieza** (F20-T02). No lleva relieve, ni fondo, ni borde: va apoyada sobre el panel y lo único que la separa de la de abajo es una hairline (`.row + .row`). Ocho categorías hechas de ocho piezas hundidas son ocho veces la misma sombra, y el relieve deja de significar algo. Lo que se hunde es el bloque que las contiene, una sola vez. Su marca —la flecha, el icono o las iniciales— es una pastilla levantada: `.row-ico` va con relieve hacia afuera (F20-T04), con el color en el trazo y no en el fondo.

**La categoría lleva su icono, no sus iniciales** (F20-T10). El dibujo sale de `categorias-iconos.js`, un diccionario de palabras contra el nombre de la categoría —sin acentos ni mayúsculas—, y **si ninguna coincide la fila conserva las iniciales**: nunca queda un hueco. Nada de esto viaja desde el servidor: de la API llega el nombre, del diccionario sale una clave conocida y de `icono()` el trazo, que ya valida contra su propia lista.

**El icono de la categoría va en TINTA** (`.row-ico--tinta`), no en el `--c` de la fila. El `--c` sigue pintando la barra de participación, que es donde el color significa algo —la categoría que más gastó—; veintiún iconos del color del acento no dirían más que en tinta, y el de la destacada competiría con su propia barra.

**El signo lo decide `tipo`, nunca el valor del importe.** El importe llega ya formateado del backend y sin signo: el frontend sólo formatea y no hace aritmética. Si el signo saliera del texto, un importe que ya trajera un menos saldría con dos.

**Ingreso: `+`, verde y flecha hacia arriba. Egreso: `−`, naranja y flecha hacia abajo.** Los tres a la vez, porque el color no puede ser el único portador — y **el que no se negocia es el signo**, que además es texto y lo lee el lector de pantalla. El menos es **U+2212**, no el guión del teclado: el guión es más corto y a otra altura, y al lado de un `+` en una columna de cifras se nota.

> **La marca de un movimiento es la flecha, no el icono de su categoría.** Se probó al revés en F20-T11 y se volvió atrás al día siguiente: «prefiero que queden las flechas para arriba, para abajo y listo» (Gustavo, 2026-11-28). Además del gusto hay un motivo: con el icono, dos movimientos de la misma categoría —uno que entra y otro que sale— llevaban el mismo dibujo, y la dirección quedaba sólo en el signo y en el color. **Los iconos de categoría van donde sí suman: en la lista de categorías** (§8, tarjeta de categoría), donde cada fila es una categoría distinta y no hay ninguna dirección que decir.

**Los importes van en el color pleno de la paleta**, sin mezclar con la tinta: sobre el material —que no es blanco— el verde del ingreso y el naranja del egreso pasan el contraste mínimo, y mezclados quedaban dos grises con un tinte (F20-T02).

**Un importe sin dirección no lleva color.** El total de una categoría, el valor de una posición: van en tinta. Toda una lista en rojo no avisa de nada — es una lista de gastos, se espera que gasten. En la lista de categorías lo único que va en el color de la señal es **la que más gastó** (`destacada`), igual que el día más alto del gráfico diario.

La flecha y las iniciales van `aria-hidden`: la flecha repite el signo y las iniciales repiten el nombre de al lado — sin ocultarlas, el lector dice «AL Alquiler». La barra de participación también: el porcentaje ya está en el detalle.

**La fila recién cargada entra, no aparece.** Cae desde arriba empujando al resto, con un halo de acento que se apaga: cargar un movimiento tiene que *verse* en la lista (Gustavo, 2026-10-27). **El alto se mide en JavaScript y viaja a la animación en `--alto-fila`**: `height: auto` no se anima, y dejar la fila con un alto fijo después rompería cualquier descripción larga, así que la clase se saca sola al terminar. El id de la fila nueva llega por el evento `movimiento:creado` que emite `alta-movimiento.js`, nunca por una llamada directa entre pantallas.

**`.row-main` lleva `min-width: 0` y ellipsis.** Sin eso, el nombre largo de una categoría empuja el importe fuera de la fila.

#### El foco tiene que ganarle al hover

`:focus-visible` de `base.css` pone el halo con un selector de **menor especificidad** que `.row:hover`, que reemplaza `box-shadow` entero. Al pasar el dedo por una fila enfocada, el halo desaparecía. Por eso `.row:focus-visible` se declara aparte, con el halo **primero** dentro de su propia `box-shadow` — dibujado después del relieve, queda por debajo.

Esto vale para **cualquier componente que redefina `box-shadow` en `:hover`**: hay que repetir el halo en su propio `:focus-visible`.

#### Panel

`.panel` es la superficie que contiene una lista, y es mínima a propósito: la estructura final de cada vista, con cabeceras, conmutadores y pies de cifras, es de F01-T13.

### Pantallas de cuenta

Cuatro pantallas sin sesión, todas con la misma pieza levantada centrada (`.lock-card.shell`, máximo 372 px) sobre el material del fondo:

| Ruta | Pantalla | Campos |
|---|---|---|
| `#/login` | Iniciar sesión | correo, contraseña, enlaces a registro y recuperación |
| `#/registro` | Crear cuenta | correo, contraseña, repetir |
| `#/recuperar` | Olvidé mi contraseña | correo |
| `#/nueva-clave` | Contraseña nueva | contraseña, repetir |

**Las cuatro son caras de la misma pieza, y se pasa de una a otra girando** (F20-T18). Media vuelta sobre el eje Y: hacia adelante si se va a pedir algo nuevo, hacia atrás si se vuelve. El orden que decide el sentido es `login → registro → recuperar → nueva-clave`.

Tres cosas de ese giro no son adorno y se rompen fácil:

- **La cara de atrás es un CLON de la que se va, no la tarjeta que se va.** El enrutador sigue siendo el único que decide qué pantalla se ve, y su contrato —una sola tarjeta sin `hidden`, desde el primer cuadro— queda intacto. `giro-acceso.js` crea el clon al empezar y lo borra al terminar, con los `id` quitados y los valores de los campos copiados a mano (`cloneNode` copia el atributo, no lo que la persona tipeó).
- **En reposo, dentro del mazo hay una sola cara dibujada.** No se depende de `backface-visibility`: Chrome deja de respetarla cada tanto cuando la pieza está dentro de un ancestro con una animación compuesta, y como las cuatro pantallas no miden lo mismo, asomaba por abajo el pedazo que sobra de la más alta, con el texto espejado. No pasaba siempre, que es lo peor que puede pasar.
- **La rotación y el vuelo van en elementos distintos.** Una animación de `transform` pisa el `transform` en línea que lleva el ángulo, así que el escenario tiene tres capas: `.acceso-escena` (la perspectiva), `.acceso-vuelo` (la animación que aleja la pieza) y `.acceso-mazo` (el que rota).

El alto se fija a mano **sólo mientras dura el giro**, para poder animarlo; en reposo el mazo vuelve a medir lo que mide su tarjeta. Si el módulo no cargara, las pantallas cambiarían de golpe y nada más.

**La acción principal del acceso va en naranja** (`--btn-naranja`), con las sombras de la señal, el hundido teñido al apretarla y un halo que se apaga. Es la **segunda excepción** a la regla de la señal, después del botón flotante — ver §13.

Reglas de los campos de contraseña:

- **Botón de mostrar y ocultar siempre**, con `aria-label` que cambie entre "Mostrar contraseña" y "Ocultar contraseña". Escribir una contraseña a ciegas en un teléfono es la principal causa de errores de tipeo.
- `autocomplete` correcto para que el gestor del teléfono funcione: `current-password` en login, `new-password` en registro y en contraseña nueva.
- En registro y contraseña nueva se pide **repetir**, con validación en vivo de que coincidan.
- Medidor de fortaleza orientativo, nunca bloqueante más allá del mínimo de 8 caracteres.
- **Los mensajes de error nunca revelan si un correo tiene cuenta.** Ante un correo desconocido, la recuperación responde lo mismo que ante uno válido.

```javascript
// el patrón del campo con ojito
`<div class="field">
  <label for="${id}">${esc(label)}</label>
  <div class="pw-wrap">
    <input class="inp" id="${id}" type="password" autocomplete="${autocomplete}">
    <button class="pw-eye" type="button" aria-label="Mostrar contraseña">
      <svg viewBox="0 0 24 24">${ICO.eye}</svg>
    </button>
  </div>
</div>`
```

### Barra superior

`.topbar` es un `.shell` **pegajoso a 8 px del borde**, no a 0: el hueco deja ver el material por encima de la barra, y con relieve es además lo que deja lugar a su sombra de arriba — pegada al borde, la pieza pierde la mitad del relieve. Lleva `z-index` o el contenido le pasa por arriba al hacer scroll.

```text
.marca-app      sello + nombre · min-width:0 y ellipsis, o desborda en 320 px
.nav-escritorio pestañas, display:none hasta 960 px (abajo manda .botnav)
.acciones       alertas con .contador · [data-tema] · .avatar → configuración
```

El recuadro de `.boton-icono` y `.avatar` mide 37 px para no desarmar la proporción de la barra; el área táctil llega a los 44 px con un `::after` centrado e invisible. **Si se borra ese `::after`, el botón queda en 37 px** y se falla el toque en el teléfono.

El contador de alertas va `aria-hidden`: la cuenta ya está en el `aria-label` del botón ("Alertas: 4 sin leer"), y si no se oculta el lector la dice dos veces. Con cero alertas el globo se esconde con `[hidden]` — un cero rojo alarma sin motivo.

Las pestañas **se generan desde `SECCIONES` de `web/src/js/nav.js`**, nunca a mano en el HTML: la barra superior, la inferior y el enrutador leen de la misma lista y así no pueden discrepar. Son navegación, no un `tablist`: ver §7.0.

### El sello de la marca (F20-T23)

**El sello ya no es una pieza de acento: es el logotipo.** La billetera naranja sobre grafito que dibujó Gustavo (`documentacion/ejemplos/Icono_Inicio.svg`), en la barra superior y en las cuatro pantallas de acceso. Cuatro cosas suyas no son adorno:

- **El dibujo va UNA vez, como `<symbol>` al principio del `body`, y se referencia con `<use>`.** Lleva dos degradados con `id`, y cinco copias del SVG dejarían cinco `id` repetidos en la misma página: gana el primero del documento y todas las instancias terminan pintadas con el degradado de la barra superior. Es la misma regla que §9 pide para los gráficos.
- **El fondo redondeado lo pinta el CSS (`--marca-fondo`), no el SVG.** Con el fondo adentro del dibujo, su esquina y la del contenedor se ven como una doble curva en una pieza de 38 px.
- **Sus colores están en `tokens.css` (`--marca-*`) y son los únicos que NO se redefinen en oscuro.** El color de una marca no depende del tema: es la misma pieza en las dos pantallas y es la misma que está en el escritorio del teléfono. Que estén en los tokens y no sueltos en el SVG es la regla 1: si la marca cambia, cambia en un solo lugar.
- **Es una superficie MACIZA oscura y sigue la gramática de la héroe:** canto `--card-maciza-in` en lugar de `--glass-in` —blanco al 75% sobre grafito deja una línea dura arriba— y sin el brillo diagonal. La sombra sigue siendo la de una pieza chica, `--acc-sh-*`.

**El icono del escritorio es el mismo que el de la barra superior: la billetera sola.** Decisión de Gustavo el 2026-12-02, después de ver las dos versiones en el teléfono. Hay un segundo archivo suyo con «EPIC WALLET» escrito (`Icono_Desktop.svg`) que quedó sin usar: estuvo un rato en el escritorio y lo sacó. Lo que manda es que la aplicación se reconozca por la misma pieza en todos lados —barra superior, acceso, tab y escritorio— y no por su nombre escrito dos veces.

Los PNG los genera `scripts/generar-iconos.mjs`, que rasteriza el SVG con Playwright. Se corre a mano; no está en el build.

| Archivo | Qué es | Forma |
|---|---|---|
| `icon-192`, `icon-512`, `apple-touch-icon`, `favicon-32`, `favicon.svg` | `purpose: any` y el tab | el logotipo tal cual, con su esquina redonda: nadie lo enmascara |
| `maskable-512` | **el que se ve en el escritorio** | el dibujo sobre el fondo **a sangre**, sin esquina propia: la forma la pone el sistema |

Tres cosas que se aprendieron haciendo esto y son fáciles de repetir mal:

- **El manifiesto necesita PNG.** Con un SVG, Chrome en Android cae en el icono de respaldo del navegador y en el escritorio aparece una hoja en blanco.
- **El maskable NO es «el de respaldo para lanzadores raros»: es el que se ve.** Declarado uno, Android lo prefiere sobre el de `purpose: any` en cualquier forma, círculo o cuadrado redondo. Se comprobó mirando el teléfono (2026-12-02): lo que había en el escritorio era el maskable anterior, no el cuadrado. **Entonces el maskable tiene que ser el dibujo que se quiere ver**, y las dos salidas no pueden discrepar.
- **Su encuadre se mide, no se elige.** El script lee la caja del dibujo ya renderizado y calcula cuánto encogerlo para que su **diagonal** quede en el 76% del lado —la diagonal y no el ancho: lo que tiene que entrar en el círculo son las esquinas de la caja—. Hoy da 90,7%. Si el dibujo cambia, el número sale solo.

**Y el cambio no se ve hasta reinstalar.** Android guarda una copia del icono al instalar la aplicación y no la cambia sola: publicar el PNG nuevo no alcanza, hay que desinstalar y volver a instalar. El favicon del tab tiene su propia caché, igual de terca.


### Navegación del teléfono

`.botnav` es un `.shell` **fijo** abajo, con cinco posiciones en rejilla: las seis secciones no entran todas —en 390 px darían 53 px cada una y las etiquetas no se leen—, así que dos se mudan a la hoja de «Más». El reparto lo decide `en_barra_inferior` en `web/src/js/nav.js`, nunca el HTML.

```text
bottom: calc(10px + env(safe-area-inset-bottom))   ← sin el inset, la fila
                                                     queda bajo la barra
                                                     de gestos y no se toca
min-height: 44px en cada posición                  ← skill §5
.botnav button.activa → color Y fondo              ← el color solo no alcanza
aria-current="page", no aria-selected              ← es navegación, no pestañas
```

La etiqueta usa `corta` ("Movim."), no `label`: con el nombre largo se recorta. Y lleva `nowrap`, porque partida en dos líneas desparejaría las cinco alturas.

`.fab` va abajo a la derecha, **encima** de la barra (`bottom: calc(84px + inset)`): es el alcance natural del pulgar. Desde 960 px la barra inferior desaparece —dos navegaciones serían dos posiciones activas que mantener de acuerdo— pero el botón de alta se queda y sólo baja de altura, porque cargar un movimiento es la acción principal en cualquier tamaño.

**El `.app` lleva 104 px de relleno abajo.** La barra es `fixed`: sin ese hueco tapa las últimas filas y nunca se llega al final de una lista.

### Hoja inferior y cajón lateral

`components/sheet.js`. Una hoja es cualquier panel que se abre encima de la aplicación.

```javascript
const hoja = crearHoja(elemento, { disparador, fondo, alAbrir, alCerrar });
hoja.abrir();  hoja.cerrar();  hoja.alternar();  hoja.estaAbierta();
```

En el teléfono sube desde abajo. Desde 900 px, según su variante:

| Clase | Uso | Cómo entra |
|---|---|---|
| `.hoja--cajon` | ver un detalle sin perder de vista la lista | desde la derecha |
| `.hoja--modal` | un formulario, que pide atención completa | centrado, creciendo con fundido |

**380 ms y la curva del sistema**, de la tabla del Técnico §13.6.

#### Las cuatro cosas que hacen que una hoja sea usable

1. **El fondo no hace scroll — y `overflow: hidden` en el body NO alcanza.** iOS lo ignora para el scroller del documento y el fondo se sigue moviendo detrás de la hoja. Hay que usar `position: fixed`, que sí lo frena en todos lados pero salta al principio, así que se guarda `scrollY` y se devuelve al cerrar con `behavior: "instant"` (suave, se ve a la página viajando sola).
2. **El foco queda atrapado adentro**, con el ciclo del tabulador cerrado en los dos sentidos, y vuelve de donde vino al cerrar. Si el foco se fue afuera, el próximo Tab lo trae de vuelta. **Con la hoja cerrada el atrapado no actúa**, o la aplicación se queda sin tabulador.
3. **Lo de atrás queda `inert`.** Es lo que hace que `aria-modal` no sea una promesa vacía: sin eso, el lector de pantalla sigue leyendo la página de atrás aunque no se la vea. El velo NO se vuelve inerte, o deja de recibir el toque que cierra.
4. **Tres formas de cerrar**: toque en el velo, Escape y botón. El oyente de Escape va en `document`, no en la hoja: con el foco devuelto al disparador, una hoja no recibe la tecla.

**El bloqueo del scroll se cuenta, no se alterna.** Se bloquea con la primera hoja y se suelta con la última: si cada una lo manejara por su cuenta, abrir un detalle desde dentro de otra hoja soltaría el scroll al cerrar la de arriba.

Una hoja que puede quedarse sin nada accionable adentro necesita `tabindex="-1"`: si no, el foco no la puede recibir y se queda en el fondo, que está inerte.

### Barra de mes

`.monthbar` es un `.shell` arriba de las vistas: es la cabecera del mes en pantalla y aplica a todas.

```text
‹   Octubre 2026              Hoy  ›
    MES ABIERTO · TRANSACCIONAL
```

Dos reglas de negocio viven acá, no sólo estilo:

- **No hay meses futuros** (General §12.1). En el mes actual la flecha de siguiente va `disabled`, y «Hoy» también, porque no lleva a ninguna parte. Apagado **de verdad**, no mudo: un botón que se ve activo y no responde parece que la aplicación se colgó. Hay además un tope dentro de `mover()`, por si alguien la llama desde otro lado.
- **El subtítulo dice si el mes es transaccional o consolidado** (Regla 4), porque de eso depende lo que se puede hacer en la pantalla.

**El nombre del mes se calcula, nunca se escribe.** Un texto fijo sería mentira el mes que viene. Y se calcula en `America/Argentina/Buenos_Aires`: con la zona del dispositivo, el día 1 o el 31 el título muestra el mes equivocado. Para formatear se pide **sólo el mes** y el año se pega aparte — pidiendo los dos juntos, `es-AR` devuelve «octubre de 2026» y el «de» ocupa lugar en una pantalla angosta.

El título va en una región `aria-live="polite"`: quien no ve la pantalla toca la flecha y, sin eso, no se entera de a qué mes pasó.

### Píldora de acción · `.chip`

Botón chico de acción: las flechas de mes, «Hoy» y, desde F01-T12, los filtros. Variante `.chip.solid` cuando es la acción principal.

El recuadro mide unos 33 px, así que el área táctil llega a 44 con un `::after` centrado. **En `:disabled` ese `::after` se saca** (`content: none`): si se mantuviera, un toque al lado de un botón apagado caería en el apagado y no pasaría nada. El `:hover` y el `:active` llevan `:not(:disabled)`, o un botón apagado se levanta al pasarle el dedo y parece tocable.

### Tarjetas de indicador

`components/kpi.js`. Dos variantes y nada más: **héroe** (cifra grande, anillo, barra y pie) para el ahorro del mes y la cartera, y **métrica** (etiqueta, cifra, subtítulo) para todo lo demás.

```javascript
tarjetaHeroe({ etiqueta, cifra, sub, porcentaje, anillo, pie, pieIzq, pieDer, color })
tarjetaMetrica({ etiqueta, cifra, sub, color, icono, tarjeta })
pintarTarjetas(contenedor, [ ...tarjetas ])   // escribe y arranca las barras
```

- **Todo campo pasa por `esc()`, los seis.** El ejemplo del documento técnico §12.4 escapa `label` y `value` pero no `sub`: un subtítulo puede traer el nombre de una categoría que escribió el usuario, y es una puerta igual que los otros. Lo mismo el pie de la héroe y la cifra.
- **`color` sale de una lista cerrada** (`COLORES_VALIDOS`), no de un string libre: el valor termina dentro de un atributo `style` y la política del sitio admite estilos en línea, así que un color libre sería CSS inyectable. Un nombre inválido cae en el acento.
- **`icono` también es un nombre de `iconos.js`**, no un trazo. Un nombre que no existe devuelve cadena vacía, nunca `undefined` dentro del SVG.
- `porcentaje` se recorta a 0–100: un ahorro negativo daría una barra de ancho negativo y un 140 % desbordaría el surco.
- **`anillo` es `null` cuando no hay porcentaje que mostrar**, y entonces no se dibuja. Un anillo vacío se lee como «cero por ciento», que es justo lo que la regla de la tasa de ahorro con ingresos en cero no quiere decir (General §52). El valor del anillo se redondea al entero —adentro no entran dos cifras y una coma—; el decimal va en el pie.
- **El pie tiene dos formas y son excluyentes**: `pie` es una línea sola bajo la barra; `pieIzq`/`pieDer` son dos datos a los extremos. Sin ninguno, no se renderiza: un pie vacío suma el hueco de su `margin-top`.
- Todo el bloque de abajo (`.kpi-aro`) va `aria-hidden`: la cifra de arriba dice el valor y el pie dice el porcentaje con todas las letras — anunciarlo tres veces no agrega nada.
- **`pintarTarjetas` escribe todas de una vez.** Con siete asignaciones a `innerHTML` el navegador recalcula el layout siete veces y en un teléfono se ve el salto.

**La barra nace en 0 en el CSS y recibe su ancho en `requestAnimationFrame`.** Puesta directo, la transición no tiene de dónde partir y aparece ya llena. Y tiene que ser `requestAnimationFrame`: una microtarea corre antes del pintado, así que el ancho se junta con el primer render y tampoco se ve crecer. Ojo: **esa diferencia no se puede probar en jsdom**, los dos se ven iguales; por eso `tests/unit/test_kpi.py` la verifica leyendo el código y lo dice.

#### Las cuatro tarjetas del tablero

**La forma de una tarjeta sale de la CLASE DE DATO que muestra, no de la pantalla donde está.** Es la regla, y es lo único de esta sección que no se negocia:

| Tipo | Qué es | Forma | Dónde cae hoy |
|---|---|---|---|
| `entra` | lo que suma | **maciza**, carbón | Ingresos · Rendimiento positivo |
| `sale` | lo que resta | **maciza**, naranja | Egresos · Rendimiento negativo |
| `saldo` | una posición | **material**, cifra en tinta | Gasto de hoy · Total de ahorros · Invertido |

```javascript
tarjetaMetrica({ etiqueta, cifra, sub, tarjeta: "inc" | "egr" | "dia" | "pat" })
```

El catálogo de `components/kpi.js` traduce cada nombre a su tipo y a su icono, y el CSS hace el resto. **Por eso Cartera sale bien sin saber nada de esto** —pide `inc`/`egr` para el rendimiento según el signo y `pat` para lo invertido— y por eso vale para la tarjeta que se agregue mañana: la única pregunta es si el dato es una dirección de la plata o un saldo. Hay una prueba que lo cuida en las dos pantallas, y otra que obliga a decidir la forma si el catálogo crece.

**La maciza es la segunda superficie sólida del sistema**, después de la héroe:

```text
fondo    --card-entra / --card-sale   carbón y naranja · pewter y naranja en oscuro
texto    --on-card-maciza             TODO el texto, incluido el sello
etiqueta y subtítulo     bajan con OPACIDAD (.78 y .72), no con otro color:
                         mezclar el texto con el fondo da un gris sucio
                         distinto en cada tarjeta
sello    --card-chip                  calado en la propia superficie
brillo   .kpi-maciza::before { content: none }   igual que la héroe
```

**El carbón NO es el azabache de la héroe**, es un paso más claro: si fueran el mismo, la tarjeta chica y la grande se leerían como una sola pieza partida.

**EN OSCURO LA MACIZA TAMBIEN VA EN PROFUNDO, y es lo que hace que el tema funcione** (F20-T06). En claro, lo macizo es más oscuro que el fondo y por eso pesa sin molestar. F20-T05 tradujo eso al oscuro al revés —pewter y naranja pleno, texto oscuro— y las dos tarjetas quedaron como las superficies más brillantes de la pantalla, por encima de la tarjeta héroe. Duró un día. Ahora son **pizarra** `#39414a` para lo que entra y el **naranja hondo de la héroe** `#c4511a` para lo que sale, las dos con el texto en blanco, igual que en claro.

| | claro | oscuro |
|---|---|---|
| `--card-entra` | carbón `#343a42` | pizarra `#39414a` |
| `--card-sale` | naranja `#d9480f` | naranja hondo `#c4511a` |
| `--on-card-maciza` | blanco | blanco |

**La regla de fondo es la misma en los dos temas** —maciza lo que es dirección, material lo que es saldo—; lo único que cambia es de qué lado del fondo cae el macizo. Y sigue siendo todo tokens: el componente no conoce el tema.

**El subtítulo de una maciza va a 0,80 de opacidad y no menos.** Sobre el naranja hondo, el blanco pleno da 4,6:1: cualquier opacidad más baja deja un texto de 11 px por debajo del mínimo. Es la misma proporción que usa la héroe, que vive sobre ese mismo naranja.

**La de saldo no lleva nada**: es la pieza de material de siempre, con la cifra en tinta. Lo único suyo es el sello, sólido en el acento.

**El icono sale del catálogo y no lo elige quien llama** —flecha arriba, flecha abajo, calendario, caja fuerte—. Si fuera un parámetro, el mismo dato podría salir con la flecha en una pantalla y con el calendario en otra. Va `aria-hidden`: repite lo que dice la etiqueta de al lado.

**La etiqueta parte en dos líneas, no se corta.** «Total de ahorros» a 10,5 px no entra en media tarjeta de 390 px y salía «TOTAL DE AHORR…». `.kpi-top` lleva el alto mínimo de esas dos líneas, así las cuatro alinean su cifra aunque sólo una use las dos, y el sello se alinea arriba.

> **Las dos formas que tuvo esta pieza antes, y por qué se fueron.** Hasta F20-T01 eran cuatro tarjetas de **color sólido con texto blanco**, con el signo pesos recortado contra el borde (diseño de Gustavo, `mockups/tarjetas.png`): le competían a la héroe y se invirtieron, pasando a material teñido. En F20-T03 ese tinte subió al 18% y cada una recibió su color propio —verde, naranja, pizarra, azul— para que se distinguieran. Duró un día: la pantalla no tiene más color que el naranja y cuatro superficies pastel quedaban como manchas («arruinan un poco la estética», 2026-11-28). De las tres variantes de `mockups/07_Mockup_Cuatro_Tarjetas.html`, Gustavo eligió ésta. Lo que se ganó: el color sale entero de la paleta, y la pantalla pasó de cuatro bloques iguales a una jerarquía de dos y dos.

#### La tarjeta héroe

La única superficie maciza de la aplicación: el ahorro del mes y el patrimonio neto.

```text
fondo      --hero      azabache en claro · molten orange PROFUNDO en oscuro
texto      --on-hero   blanco, también la cifra y el pie
cifra      32 px / 800 — el doble que la tarjeta de al lado, a propósito
sombra     --hero-sh-* teñida de los dos lados (es grande: acá el halo
                       de color se lee como el canto de la pieza)
canto      --hero-in   NO --glass-in: ese vale blanco al 80%, que sobre el
                       material casi no se ve y sobre el azabache deja una
                       línea blanca dura en el borde de arriba
anillo     52 px, trazo 5, pathLength="100", el entero adentro
barra      canal negro al 22%, relleno en --on-hero
brillo     .kpi--hero::before { content: none }
```

El naranja del héroe en oscuro es **un paso más profundo que `--color-egr`**, y es a propósito: su texto va en blanco, y sobre el naranja pleno el blanco queda al límite de lo legible. El naranja pleno sigue intacto en todo lo demás.

### Rejilla y entrada escalonada

`.kpi-grid` va **2 → 4 → 6** columnas en los cortes de §5, y `.kpi--hero` ocupa siempre media fila (2 de 2, 2 de 4, 3 de 6) para que la cifra importante conserve su peso.

`.stagger > *` escalona **de a 60 ms, en CSS con `nth-child`**, no con `style` en línea desde JavaScript: el retardo vive con el resto del estilo y un componente no tiene que saber en qué posición lo van a pintar. A partir de la novena el retardo se congela — con 20 filas, la última entraría más de un segundo después y parecería que la pantalla se cuelga por partes.

**El bloque de `prefers-reduced-motion` de `base.css` anula la duración, no el retardo.** Sin anularlo aparte, con movimiento reducido las tarjetas siguen apareciendo de a una, sólo que de golpe.

### Avisos, píldoras y notificaciones

```javascript
aviso({ severidad: "ok"|"warn"|"pend"|"crit"|"info", titulo, texto })
pildora({ texto, tipo })          // las cinco + "neutral"
toast("Movimiento guardado")      // components/toast.js
toast("No se pudo guardar", { severidad: "crit" })
```

**Las mezclas de color NO son las del mockup.** Ahí el texto iba al 80% del color: en tema claro el ámbar daba 3,51:1 y el naranja 4,29:1, los dos por debajo del mínimo. Acá el texto va al **60%** y el fondo al **15%**, con lo que el peor caso de las cinco severidades en los dos temas queda en 4,98:1. El icono del aviso sí conserva el 80%, porque es un gráfico y su mínimo es 3:1.

#### El ámbar y el naranja son parecidos, y no se arregla con CSS

Medido: entre `warn` y `pend`, la distancia de color es **7 sobre 765** en el fondo de la píldora y sólo **31** en el texto. Ninguna proporción los separa, y subirla rompe el contraste.

Por eso la regla no es «que los colores se distingan» sino que **el color no sea el único portador**: cada severidad lleva su icono y su nombre (`aria-label` en el icono, no `aria-hidden`). Dos severidades de color parecido tienen que llevar iconos distintos — `warn` y `crit` comparten el triángulo porque sus colores están lejos (81 contra 31).

#### Notificación breve

Dos cosas la definen y las dos son fáciles de hacer mal:

1. **La región viva tiene que existir ANTES del mensaje.** Un lector anuncia los *cambios* dentro de una región `aria-live`; si la región se crea junto con el texto, no hay cambio que anunciar y el mensaje pasa en silencio. Por eso el `<div id="toast">` está en el HTML, vacío, desde que carga la página — y por eso vacío se achica con `padding: 0` y no con `display: none`, que lo sacaría del árbol y dejaría de observarse.
2. **Dos mensajes seguidos hacen cola, no se pisan.** Reemplazar es más simple, pero acá los mensajes son «movimiento guardado» o «no se pudo guardar»: perder uno es perder información. El siguiente espera a que el anterior **termine de irse** (`SALIDA`), o los dos se cruzan en pantalla durante la transición. **`SALIDA` tiene que ser ≥ la duración del CSS**; hay una prueba que compara los dos números.

2600 ms en pantalla. El toast va arriba de la barra inferior y del botón flotante, y baja desde 960 px cuando esos ya no están.

### Tarjeta plegable con interruptor

El patrón de la comparación por ítem (F13-T02), para lo que es una **consulta puntual** y no algo que tenga que estar abierto todo el tiempo:

```text
.card.shell[data-interruptores-propios]
  .cfg-row.comp-cabeza     título a tamaño de panel + bajada + .toggle
  .comp-cuerpo[hidden]     todo lo demás, con fundido corto al aparecer
```

Tres reglas:

- **Plegada no pide nada.** El módulo no llama a la API hasta que se prende el interruptor: si pidiera igual, la vista costaría una llamada más en cada carga sin que se note en la pantalla.
- **`data-interruptores-propios` en el contenedor.** El delegado genérico de `views/vistas.js` da vuelta cualquier `.toggle` que encuentre; un interruptor con dueño —que llama a la API y pinta la respuesta— tiene que quedar afuera, o el segundo cambio de `aria-checked` lo deja mintiendo sobre el estado real. Es el mismo bug que ya había tenido `#config-categorias`.
- **Los conmutadores de adentro se miden al abrirse.** Un `.view-switch` oculto mide 0, así que la pastilla quedaría apoyada en el borde: hay que llamar a `sincronizar(grupo)` cuando el cuerpo ya es visible.

### Fila de configuración con detalle

La lista de Vencimientos (F13-T03): una `.cfg-row` con el interruptor y, cuando está prendida, un `.venc-detalle` debajo con los dos selectores y el estado de hoy.

```text
.venc-lista            padding 12px 14px 14px  ← 14 px contra la tarjeta y
                                                 12 px contra el conmutador
                                                 de arriba; sin eso los ítems
                                                 quedan pegados a los bordes
.venc-item.cg          radius de tarjeta, overflow hidden
  .cfg-row             nombre + bajada + .toggle
  .venc-detalle        rejilla de 2 columnas; el estado ocupa el ancho
```

El estado va en una `.pill` **con su texto** («Faltan 3 días», «Vencido hace 2 días»), no sólo con el color: ámbar y rojo tienen que distinguirse sin verlos (§8, avisos).

### Otros

- **`.pill`** en cinco variantes: `ok`, `warn`, `pend`, `crit`, `neutral`.
- **`.alert`** con `--c` por severidad, borde y sombra teñidos.
- **`.view-switch`** conmutador de pastillas sobre un **campo gris plano** (`--switch-*`), no sobre un surco hundido: la pastilla de lo elegido ya es una pieza levantada, y con el campo hundido quedan dos relieves peleándose en 30 px de alto («esas sombras me generan confusión», Gustavo, 2026-11-28 · F20-T07). Todo el relieve es de la pastilla. Vale igual para `.nav-escritorio`, que es el mismo patrón.

  **`overflow-y: hidden` es obligatorio, y no es por el recorte.** El campo tiene `overflow-x: auto` para poder desplazarse cuando hay cuatro modos, y eso convierte el eje vertical en `auto` por su cuenta: con el área táctil de 44 px de cada botón sobresaliendo unos píxeles, el conmutador **se arrastraba en vertical** y la pastilla salía de su riel (Gustavo, 2026-11-28). Con `hidden` no se desplaza nunca, sobresalga lo que sobresalga.

  **El relleno vertical son 6,5 px, y el campo queda en 40 px de alto.** Es menos que el mínimo de 44 de §5: el `::after` se recorta al alto del campo. Es una decisión tomada mirando la pantalla —con 8,5 px el campo entraba justo en 44 pero se veía inflado («el margen de arriba y el de abajo lo hiciste muy ancho»)—, y 40 px por todo el ancho del botón se tocan sin esfuerzo. Si alguna vez se falla el toque, el camino es volver a 8,5. El token es propio y NO toca `--groove-*`, que lo usan el interruptor y las pistas de las barras, que sí son surcos de verdad. **Su comportamiento es de `components/switch.js` y de nadie más**: la pastilla marcada es UN elemento absoluto (`.vs-ind`) que se desliza hasta la opción elegida, y la clase `activa` la escribe sólo ese módulo (`activar(boton)`, o `sincronizar(grupo)` después de pintar el HTML del grupo). Dos módulos marcando la misma clase es de donde salían los estados raros que se corrigieron el 2026-10-27.
- **`.sheet`** hoja inferior en móvil; desde 900 px pasa a cajón lateral (`.sheet`) o modal centrado (`.sheet.center`). Cierra con toque afuera, Escape y botón.
- **`.toast`** con `aria-live="polite"`, cierre automático a 2,6 s.
- **`.toggle`** interruptor de encendido. Tres cosas lo definen: el pulgar se desliza con una curva con rebote, **se estira mientras se mantiene apretado** (`:active`, como un control físico que cede antes de soltar) y **el color del surco es una capa `::after` con opacidad**, no el `background` del botón — un degradado no se puede interpolar, así que puesto como fondo el color saltaba de golpe mientras el pulgar se deslizaba con todo el cuidado del mundo.
- **`.cfg-row`**, **`.kv`**, **`.mini`**, **`.ghost-note`**.

### Los controles propios · F21-T03

Nueve lugares usaban controles del sistema operativo. Ya no. Lo que entra en su lugar es parte del sistema y se usa **así**, sin inventarle variantes:

- **`.combo`** es el campo cerrado de un selector: **hundido**, como todo lo que se elige, con la marca de la opción a la izquierda y una flecha propia a la derecha (nunca la del sistema: `select.inp` lleva `appearance: none` como red por si queda alguno). Lo arma `components/selector.js`, que abre **`#hoja-selector`** —una sola hoja compartida por los siete— con las opciones como `.row`. Buscador (`.buscador`) desde **once** opciones, la fila «Nueva…» (`.sel-nueva`) siempre última, y teclado completo. **Un `<select>` nuevo no se escribe**: se llama `crearSelector`.
- **`.dias`** es la rejilla de números: 1 a 31 para el día de vencimiento, y la del mes dentro de `components/fecha.js`. Va en un **surco** (`.dias.surco`, sobre `--switch-bg`/`--switch-in`) y **el elegido es la única pieza levantada** adentro — es la gramática de §3 aplicada a un grupo: el campo es donde se elige, el elegido es lo que se tocó. Un día futuro va `:disabled` **de verdad**, no mudo: un botón que se ve tocable y no responde parece que la aplicación se colgó.
  **Nunca va abierta en reposo, y menos dentro de una lista.** En reposo se ve el valor puesto —un `.combo` que dice «Día 10», o la píldora «Otro día»— y la rejilla aparece al tocarlo. Se publicó una vez con la rejilla desplegada en cada ítem de Vencimientos: la pantalla era una pila de calendarios y para llegar al tercer vencimiento había que pasar noventa y tres botones («rompiste todo», Gustavo, 2026-12-05). En una lista, además, **una sola abierta a la vez**.
- **`.pildoras`** es una fila de `.chip`, y la elegida es `.chip.solid`. Para listas cortas de valores (el aviso de un vencimiento: 1, 2, 3, 5, 7, 10 días). **Va dentro de un panel que alguien abrió, no a la vista en reposo**, y es una **rejilla de columnas iguales, no una fila que envuelve**: así las piezas reparten el ancho del panel y la línea no se puede partir. De eso sale cuántos valores puede haber —cinco en 390 px—, y no al revés: **el ancho decide la cantidad de opciones, así que agregar una es sacar otra.** Hubo un juego de `@container` que escondía las de la derecha cuando no entraban a lo ancho; se fue con la versión en la que estaban siempre visibles, y mejor: **esconderle opciones a quien abrió la lista para elegir es lo contrario de lo que hay que hacer.** Si una fila de píldoras tiene que estar visible en reposo y no entra, lo que sobra no son las opciones: es la fila.
- **`.venc-fila` + `.venc-valor`** es la fila de ajuste: la etiqueta a la izquierda **en texto normal** y el valor a la derecha como pieza hundida chica (34 px; el área táctil la da la fila de 46). Es la forma de **todo ajuste de un ítem de lista**, y tocar el valor abre su panel debajo. Dos ajustes se ven y se abren **igual**, aunque uno abra una rejilla y el otro unas píldoras: lo que se eligió acá fue la consistencia, no el ahorro de un toque. **Una etiqueta en mayúsculas chiquitas por cada control, apilada dentro de una tarjeta de lista, se lee como un formulario metido donde no va** — se publicó así una vez y hubo que rehacerlo (F21-T05a).
- **`.fecha-chips` + `.fecha-rejilla`** es el selector de fecha: Hoy · Ayer · Otro día, y la rejilla **sólo** si se toca la tercera. El caso normal son cero toques.
- **`#hoja-confirmar`** (`components/confirmar.js`) reemplaza a `window.confirm()`. **Sólo para lo que no se puede deshacer.** Los botones dicen qué hacen —«Vender», «Reemplazar»—, nunca «Aceptar», el peligroso va a la derecha con `.btn--peligro`, y el foco arranca en el que cancela.
- **`.toast` con acción** (`toast(msg, { accion })`): un botón «Deshacer» y **6 s** de vida en lugar de 2,6. Es lo que va **en lugar** de preguntar, cuando la acción se puede revertir.

- **`.tipo-mov`** es la elección de naturaleza del alta: **dos piezas de media hoja cada una**, 46 px, con la flecha al costado de la palabra. La elegida es **maciza** con la regla de §8 (`--card-entra` / `--on-card-maciza`), la otra es material levantado **del mismo color que la hoja** —si contrasta, deja de ser relieve y es una tarjeta pegada encima—. **No es un `.view-switch`**: no tiene surco ni pastilla que viaje, así que `components/switch.js` no lo toca y la clase `activa` la escribe la pantalla. Es el patrón para toda elección **binaria y de peso** —la que define el signo de lo que viene después—; para filtrar una lista sigue estando el conmutador. **El alto no baja de 44 px** (§5): con el icono arriba de la palabra son dos renglones y la pieza se va a 71, que es lo que Gustavo rechazó («no vamos a robar espacio», 2026-12-05).

**Dos sombras que no son relieve.** Hay tres piezas donde las dos sombras de §3 **no** van, y tienen token propio:

| Token | Pieza | Por qué una sola sombra |
|---|---|---|
| `--sh-hoja` | `.hoja` (hoja inferior) | Una hoja **no está apoyada sobre el fondo**: entra desde afuera de la pantalla. El lado claro de `--sh-lg` le dibujaba un halo blanco de 18 px a lo largo de todo el canto de arriba, que es justo el canto más largo de la pieza más grande. La sombra va **para arriba** (`0 -8px`), que es de donde viene. |
| `--sh-hoja-modal` | `.hoja--modal` (≥ 900 px) | Lo mismo, centrada: ahí la sombra sí va hacia abajo, pero sigue siendo una. |
| `--sh-pulgar` | `.toggle::before` | En un pulgar de 20 px, dos sombras de 9 px de desenfoque son más grandes que la pieza: se lee como un brillo alrededor, no como relieve. Queda un milímetro de sombra abajo. |

> Pedido de Gustavo, 2026-12-05: «usás mucho el efecto del brillo… el brillo que tenés por atrás del modal es muy grande, demasiado, y arruina un poco la interfaz», y del interruptor, «en claro sí se nota y arruina mucho más la experiencia». **La regla general sigue siendo la de §3** —todo levantado, dos sombras—; la excepción es por **tamaño y por naturaleza de la pieza**, no por gusto: una pieza más chica que su propio desenfoque, o una que no está apoyada sobre el fondo. El botón `+` por la misma razón tiene el lado claro recortado a 5 px.

> **Tres cosas que ya se hicieron mal una vez.** (1) `.toast` lleva `pointer-events: none` para que vacío no tape la pantalla: el aviso con acción tiene que devolvérselos, o el botón se ve y no se puede tocar. (2) Con dos hojas abiertas —el selector encima del alta— Escape cerraba las dos y cerrar la de arriba destapaba la aplicación: `components/sheet.js` lleva una **pila**, no un contador. (3) **Todas las `.hoja` comparten el `z-index` del CSS**, así que con dos abiertas gana la que está más abajo en el HTML, no la que se abrió última: el selector de categoría se abría DETRÁS del formulario del alta y aparecía recién al cerrarlo. `sheet.js` apila el `z-index` según la profundidad y mete el velo entre las dos de arriba. **Una hoja nueva no escribe su propio `z-index`.**

## 9 · Gráficos

> **Un eje que se desplaza con el dibujo no es un eje.** Si un gráfico hace scroll de costado —el diario, los dos de Historial—, su eje de valores va en un **`<svg>` aparte**, al lado del contenedor que se desplaza, nunca adentro: `position: sticky` no existe dentro de un `svg`, así que es la única forma. Los dos comparten la escala y el alto, y no el ancho. Y si un gráfico se desplaza, **arranca mostrando el final** —lo último cargado—, no el principio. Las dos cosas salieron de F21-T05.
>
> **NO SE CAMBIA EL SISTEMA DE UNIDADES DE UN GRAFICO QUE FUNCIONA.** Un `<svg>` dibuja en unidades de su `viewBox`, y **cada constante del dibujo está medida contra ese lienzo**: el tope de ancho de una barra, el grosor de una línea, los radios, los desplazamientos del texto. Cambiar el lienzo —por ejemplo, pasarlo a 1:1 con los píxeles— las invalida **todas a la vez**, y se nota de a una: se arregla el alto y aparecen las barras gordas, se arreglan las barras y aparece la línea gruesa. Pasó en F21-T05 y terminó en una reversión completa después de tres publicaciones rotas. Si hace falta otro tamaño, se cambian los NUMEROS del lienzo que ya existe; el modelo se queda.
>
> **UN TOPE ABSOLUTO EN UN DIBUJO QUE SE ESTIRA ES UNA BOMBA.** `min(26, slot * 0.8)` se comporta distinto según cuántas columnas haya y cuánto se estire el dibujo: con pocos días el tope manda y las barras se tocan entre sí. Lo que se puede fijar en unidades absolutas es lo que no depende de la cantidad de columnas; lo demás va como **fracción del slot**.
>
> **UN `<svg>` CON `height: auto` NO MIDE LO QUE DICE SU `viewBox`.** Mide ancho × (alto/ancho del `viewBox`). Una columna de eje de 46 × 250, puesta a 250 px de ancho, mide **1.350 px de alto**. Toda pieza SVG que no tenga que estirarse lleva su alto escrito, y el número sale del JavaScript que la dibuja —nunca repetido en el CSS—, o el día que cambie una constante las cifras van a apuntar a una grilla que no es la suya. Y si una regla general del sistema la alcanza (`.chart-wrap svg`), el selector propio necesita **dos clases** para ganarle: con una empata en especificidad y decide el orden del archivo.
>
> **ESTO NO SE VE NI EN LAS PRUEBAS NI LEYENDO EL CSS.** jsdom no hace layout. Lo que lo encuentra es abrir la pieza en un navegador de verdad y **medirla**: `playwright` ya está en el proyecto. Antes de publicar un cambio de tamaño o de posición, se monta la pieza con el CSS compilado, se miden sus cajas en los dos temas y en dos anchos, y **se mira la captura**.
>
> **Y MEDIR NO ALCANZA SI NO SE MIRA.** En F21-T05 las medidas daban todas bien —eje 46 × 250, dibujo 558 × 250, los 31 días a 9,75 px— y el gráfico estaba igual de roto: lo que fallaba era el grosor de las barras y de la línea, que ninguna medición de cajas mira. **El mockup de un gráfico se renderiza con la función que dibuja de verdad**, nunca a mano: el mockup 16 se veía bien y no predijo nada, porque sus barras las dibujé yo con otras medidas.
>
> **UN COMENTARIO HTML VA ANTES DE LA ETIQUETA, NUNCA ENTRE `<div` y sus atributos.** Se publicó así en F21-T05 y rompió el gráfico del inicio: el navegador leyó el comentario como atributos y escribió el resto —`class="chart-wrap...`— como **texto a la vista**. No hay error en ninguna parte, ni en consola ni en el build; se ve sólo mirando la pantalla, y lo encontró Gustavo. Al explicar una clase en el HTML, el comentario va **arriba del `<div>`**.
>
> **Y nunca se saltea una categoría del eje.** Si no entran todas, lo que falta es ancho: se agranda el paso y se desplaza más. Un día sin su número es una barra sin referencia, y eso ya se rechazó tres veces (F06-T02, F20-T22, F21-T05).

SVG generado por JavaScript, `viewBox` para escalar, colores por **variable CSS** (`fill="var(--inc)"`) para heredar el tema sin redibujar. Ningún gráfico tiene sentido sin su pie de cifras.

### El gráfico diario — el más importante

> **DESDE F21-T05 ESTO YA NO ES ASÍ.** El eje derecho del ahorro se fue y la geometría pasó a ser **1:1 con los píxeles** de la pantalla: `PASO = 18` px por día y `ALTO = 250`, en lugar de un `viewBox` de 760 × 300 estirado a un piso de 900 px —que en un teléfono daba 355 px de alto—. El eje de valores es **otro `<svg>` de 46 px** que vive al lado del contenedor con scroll (`.chart-plot`), porque `position: sticky` no existe dentro de un `svg`: así las cifras **no se van de la pantalla** al arrastrar el mes. El nivel del ahorro lo dicen una guía punteada a la altura de hoy y **una sola** cifra en esa columna fija, y el punto del último día late (`.pulso-ahorro`). El ancho tampoco depende del modo, así que al cambiar de modo las barras no se corren. Lo de abajo queda como registro de por qué existió el doble eje.

Barras de ingresos y egresos por día **más la línea del ahorro acumulado del mes**. Tuvo **doble eje** hasta F21-T05:

```text
Eje X        días del mes (1…día actual)
Eje Y izq.   importe diario → barras (--chart-inc lo que entra,
             --chart-egr lo que sale: EL COLOR DE LAS TARJETAS DE ARRIBA,
             no el verde y el rojo del importe de una fila)
Eje Y der.   ahorro del mes acumulado → línea azul grafito 2,7 px
             · punto y etiqueta en el valor de hoy
             · línea de cero punteada si el ahorro se vuelve negativo
             · rótulo "AHORRO" sobre el eje
Modos        Ambos · Egresos · Ingresos · Acumulado
             (la línea de ahorro se mantiene visible en los cuatro)
```

**Por qué doble eje:** el gasto diario se mueve en decenas de miles y el ahorro acumulado en millones. Con un solo eje la línea aplastaría las barras. Esto es un pedido explícito de Gustavo: se ve de un golpe el salto del día del sueldo y cómo el ahorro baja con cada gasto.

```javascript
// la serie que alimenta la línea
const sav=[]; let acc=0;
for(let i=0;i<n;i++){ acc+=inc[i]-exp[i]; sav.push(acc) }
```

### Los demás

| Gráfico | Tipo | Modos |
|---|---|---|
| Últimos seis meses | Barras agrupadas (ingresos, egresos, ahorro) | Barras · Ahorro · Tasa |
| Gastos por categoría | Barras horizontales de mayor a menor | Mayor gasto · A–Z |
| Evolución del ahorro | Área con línea del saldo acumulado | — |
| Composición patrimonial | Barra apilada horizontal | — |
| Evolución salarial | Área con línea | — |

### Reglas comunes

- `niceMax()` para que los ejes caigan en valores redondos.
- Mínimo **1,5 px** de alto en las barras, para que un gasto chico se vea.
- **La punta redondeada de una barra va del lado que crece.** Una positiva nace en el cero y sube: plana abajo, redonda arriba. Una **negativa** hace lo mismo al revés: **plana arriba, contra el cero, y redonda abajo** (F20-T16). Lo decide el último parámetro de `trazoBarraRedondeada`; hasta esa fecha todas se dibujaban igual y la negativa salía con la curva pegada al eje y el corte recto en la punta.
- **LAS BARRAS DEL DIARIO VAN DEL COLOR DE LAS TARJETAS QUE TIENE ARRIBA** (`--chart-inc` / `--chart-egr`, F20-T22), no del verde y el rojo que lleva el importe de una fila. Es la misma pantalla y el mismo dato —lo que entra y lo que sale—, y con el verde el tablero se veía de dos paletas. En claro son exactamente los de las dos tarjetas macizas: carbón y naranja. **En oscuro NO pueden ser los de la tarjeta**: la maciza de ahí es pizarra sobre un fondo casi negro, que como superficie grande funciona y como barra de 16 px no se ve; el oscuro usa el pewter y el naranja pleno. El par se lee igual en los dos temas —gris lo que entra, naranja lo que sale— y el ahorro sigue siendo su azul.
- **El ahorro es AZUL, no verde** (`--color-sav`). Era el mismo verde del ingreso, así que en el gráfico de los seis meses las barras de ingreso y de ahorro salían iguales y sólo la leyenda las distinguía (F20-T16). Es el cuarto color del sistema y significa sólo eso: el ahorro, en esas barras y en la línea del gráfico diario.
- Los `<linearGradient>` llevan **id único** por instancia: si dos gráficos coexisten en el DOM, uno toma el color del otro.
- **Los tres gráficos de eje se desplazan: el diario y los dos de Historial** (F20-T07 y F20-T16). Llevan la clase `.chart-wrap--scroll`; la dona de la cartera no, porque no tiene eje que amontonar. Comprimidos en 390 px no se distingue nada. El piso general es `min-width: 560px` en su `svg`, y desde 720 px se ajustan al ancho.
- **El diario lleva ADEMAS `.chart-wrap--dias`, con piso de 900 px, y no se libera en ningún ancho** (F20-T22). Son 31 columnas contra las 6 de los seis meses: con el piso compartido cada día quedaba en 15 px, las barras se tocaban y el eje tenía que saltear días. A 900 px cada día tiene unos 24 y **el eje muestra los 31, siempre** (`todas: true` en `diario.js`). Las dos cosas están atadas: bajar el piso vuelve a amontonar los días. El selector lleva las **tres** clases, o empata en especificidad con el `min-width: 0` de la media query de 720.

- **EL PISO NO DECIDE EL TAMAÑO DEL TEXTO, y acá decía lo contrario.** El texto del gráfico se escala contra el ancho de referencia del sistema (520), pero `ajustarEscala()` mide el dibujo ya renderizado y escribe `--escala-grafico` con `viewBox / ancho real` (F20-T13): con eso, **lo que se ve en pantalla es el valor del token y nada más**, en cualquier ancho. El `--escala-grafico` del atributo `style` quedó como estimación para el primer cuadro. Lo que el piso decide es cuánto se desplaza de costado. **Para cambiar el tamaño del texto se toca el token** (`--text-axis`, `--text-axis-sm`); no el piso y no el `viewBox`. Los demás gráficos tienen pocas columnas, entran enteros y **no** llevan piso: ponérselo los hace desplazarse sin motivo, que es lo que se sacó en F20-T02.
- **El selector lleva las dos clases** (`.chart-wrap.chart-wrap--dias svg`). Más abajo en la hoja hay un `.chart-wrap svg { min-width: 0 }` con la misma especificidad, y entre iguales gana el último del archivo.
- **`touch-action` en un contenedor con scroll propio lleva LOS DOS EJES** (`pan-x pan-y`), nunca `pan-x` solo. `.app` pide `pan-y` para los gestos (§7) y el navegador cruza los dos valores: con `pan-x` a secas, el dedo apoyado sobre un gráfico o una tabla los movía de costado pero ya no scrolleaba la página hacia abajo. Vale igual para `.tbl-wrap` y para `.view-switch`.
- **El margen del bloque va en los cuatro lados, no sólo a los costados** (F20-T07). Desde que el bloque es una pieza levantada su sombra se sale de la caja: pegado arriba se come la leyenda de colores y pegado abajo se toca con el borde de la tarjeta. Son `12px 14px 14px`.
- **EL AIRE LATERAL DE UN GRAFICO QUE SE DESPLAZA SE HACE CON UN BORDE TRANSPARENTE, NO CON RELLENO** (F20-T15). Es la regla que más veces se intentó mal en este proyecto, así que conviene el porqué: un contenedor con scroll **recorta su contenido en el borde del relleno**, nunca en el del borde. El relleno viaja con el contenido, así que sólo deja aire al principio y al final del recorrido; **a mitad de scroll el dibujo pasa justo por debajo del canto** y las cifras del eje quedan cortadas contra él. Con `border-left`/`border-right` transparentes, el recorte sucede esos píxeles antes del canto visible y el dibujo no llega ahí en ninguna posición. El fondo se sigue pintando por debajo (`background-clip: border-box`), así que la pieza se ve igual y no hay ninguna línea a la vista.
- **Eso no contradice «ninguna pieza lleva borde»** (§3): esa regla habla de un borde que se VE y rompe el relieve. Éste es transparente y es una herramienta de recorte.
- **El margen sigue siendo margen, y es otra cosa:** separa el bloque de la tarjeta. Hoy son `margin: 12px 14px 14px`, `padding: 12px 0 8px` y `border: 0 14px` transparente.
- **Ese bloque NO lleva `--glass-in`, y es consecuencia del borde transparente.** El canto iluminado es una sombra INTERIOR, y una sombra interior se dibuja contra el borde del relleno: con 14 px de borde, la línea de luz se corre 14 px hacia adentro y queda como una raya vertical en el medio de la pieza. Y termina en esquina cuadrada, porque el radio interior de una caja es el exterior menos el ancho del borde (14 − 14 = 0). Se nota sólo del lado izquierdo, que es donde `--glass-in` ilumina. **Una pieza con borde transparente conserva su relieve con la sombra exterior y renuncia al canto iluminado.**
- **EL TAMAÑO DEL TEXTO SE COMPENSA POR LA ESCALA DEL GRÁFICO** (F13-T01). Un `font-size` dentro de un `<svg>` está en unidades del `viewBox`, no en píxeles de pantalla: el mismo 10 se ve a 6,8 px en el gráfico de 760 de ancho y a 9,6 px en uno de 540, porque cada uno se escala distinto para entrar en la tarjeta. `etiquetaSvg()` publica `--escala-grafico` (su ancho sobre el ancho de referencia del sistema, **520**) y `.axis-v`/`.axis-t` multiplican su token por esa variable. Consecuencia práctica: **el valor de `--text-axis` y `--text-axis-sm` es el tamaño real en el teléfono**, y es el mismo en los cuatro gráficos. Un `<svg>` armado sin `etiquetaSvg` se queda con la escala 1 y vuelve a depender de su ancho.
- Un gráfico que **entra** en la tarjeta sin scroll (hasta siete barras, como la comparación por ítem) usa un `viewBox` angosto —400— y pide `min-width: 0`; uno que no entra crece y desplaza, pero **a escala 1**, para que las cifras no se achiquen. Las dos formas conviven porque las dos pasan por la misma compensación.
- **Los márgenes internos del gráfico son lo que el eje necesita y ni un punto más** (F20-T13). El piso lo da el ancho del texto del eje: la etiqueta más larga del diario es `$0,00M`, seis caracteres de unos 8 unidades cada uno en el `viewBox`, y por eso su margen izquierdo son 66 y no los 96 que tenía. Si las cifras crecen de orden de magnitud, hay que volver a medirlo o el texto se superpone con la primera barra.
- **El ancho de cada categoría tiene tope, y el grupo va centrado.** Con pocas barras y el ancho repartido a secas, quedan separadas a media pantalla (Gustavo, 2026-11-10). Lo que sobra tiene que ser margen a los costados, nunca distancia entre barras.
- `role="img"` y `<title>` con el resumen en texto.

## 10 · Formato de importes

El backend manda strings decimales. El frontend **sólo formatea, nunca calcula**.

```javascript
fmt(3491280)    // "$3.491.280"
fmtS(-42000)    // "−$42.000"     (signo menos tipográfico U+2212)
fmtK(3491280)   // "$3,5M"   · fmtK(340000) → "$340k" · negativos con −
pct(31.7)       // "+31,7%"  · null → "N/A"
```

Separador de miles con punto y decimal con coma (es-AR). **Tasa de ahorro con ingresos en cero devuelve `N/A`, nunca 0 % ni error.**

## 11 · Estados

Cada vista implementa los cuatro, con `components/estados.js`. **Nunca una pantalla en blanco.**

| Estado | Tratamiento |
|---|---|
| Cargando | Esqueletos con la **forma** del contenido final: mismas alturas. Más bajos, la página salta al llegar los datos y se pierde el lugar. Van con `aria-busy` y un texto para lector: un esqueleto no dice nada, y sin eso parece que la sección está vacía. |
| Error | Qué pasó **y un botón para reintentar**. Nunca un callejón sin salida. |
| Vacío | Texto que explica, no un cero seco. En gris, no en acento: no es un problema. |
| Mes consolidado | Texto propio. **No se reusa el vacío**: decir «no hay movimientos» de un mes consolidado es falso — los movimientos existieron, lo que se guarda son los totales (regla 4). |
| Sin conexión | Banda arriba de todo, fuera de las vistas. Se escuchan `online`/`offline` **y además se consulta `navigator.onLine` al arrancar**: abriendo la aplicación ya sin conexión, el evento `offline` nunca llega porque no hubo transición. |

## 11.1 · Estructura de una vista

```text
.sec-head      cabecera fuera de un panel: título, bajada y acción
.card.shell    panel; su .card-head pasa a una fila desde 720 px
.view-switch   conmutador de modos, píldoras en un surco
.grid-2        dos columnas desde 960 px
.tbl-wrap      tabla
.kv-grid       fichas de dato (la ecuación del patrimonio, las métricas)
.cfg-row       fila de preferencia con su .toggle
.ghost-note    una regla de negocio que conviene que esté a la vista
```

**La tabla también lleva su aire a los costados, pero EN LAS CELDAS DE LAS PUNTAS** (F20-T14): `th:first-child`/`td:first-child` con `padding-left` y las últimas con `padding-right`. En el contenedor no sirve — `.tbl-wrap` es un bloque y ahí el relleno de la derecha no entra en el área desplazable, así que al llegar al final la última columna toca el borde igual. Es el mismo respiro que el bloque del gráfico resuelve con relleno propio; la solución es otra porque aquel es flex y éste no.

**La cabecera de la tabla es una banda gris** (`--switch-bg`, el mismo campo plano del conmutador: no entra ningún color nuevo por esto). Sin fondo no se leía como cabecera, y además **es `sticky`**: transparente, las filas se le veían por debajo al desplazar.

**La tabla y el gráfico diario son lo único con scroll horizontal, y es a propósito.** Seis columnas de números no entran en 390 px, y partirlas en dos líneas hace ilegible la comparación entre meses, que es para lo que está. Lleva `tabindex="0"` y nombre: una región con scroll que no recibe foco no se puede desplazar sin mouse y lo de la derecha queda inalcanzable. El gráfico diario se desplaza por el mismo motivo: un mes son 31 columnas (§9). En ningún otro lado puede haber `overflow-x` ni un `min-width` grande — es la causa más común de scroll horizontal en el teléfono.

**El interruptor de ajustes es un `<button role="switch" aria-checked>`**, no un `div` con clase: un div no se alcanza con teclado ni dice si está activado.

## 11.3 · Dos cosas que no van en el tablero

**Las alertas viven en una hoja que abre la campanita**, no en el tablero. Ahí competían con los indicadores y empujaban el resto de la pantalla hacia abajo. Es `.hoja--modal` y no `.hoja--cajon`: una alerta pide atención, no se mira de reojo mientras se sigue leyendo la lista. **El número del globo sale de la misma lista que llena la hoja** — escrito a mano, el botón diría un número y la hoja mostraría otro.

**Un gráfico que todavía no existe NO se marca con un esqueleto de carga.** Un esqueleto que brilla para siempre dice «esto está cargando», no «esto llega más adelante», y quien abre la aplicación se queda esperando. Va `.grafico-pendiente`: borde punteado, el alto real del gráfico —para revisar la maqueta con las proporciones de verdad— y un texto que dice **qué** gráfico va ahí y **en qué fase** llega. El esqueleto sigue existiendo para su uso real: mientras la API responde.

## 11.2 · Los datos de ejemplo

Todos en `web/src/js/datos-muestra.js`, **ninguna vista inventa un número**. Si una escribiera un importe propio, al conectar la API quedaría un número fijo en medio de los reales y nadie se daría cuenta; hay una prueba que lo impide.

Los importes son **strings ya formateados**, como los va a mandar el backend. Con números, las vistas se acostumbrarían a hacer cuentas y después habría que sacarlas: el frontend sólo formatea, nunca calcula.

Y la pantalla **dice que son de muestra**: una cifra creíble sin aclaración se puede tomar por un dato real.

## 12 · Accesibilidad

- Contraste mínimo 4,5:1 en ambos temas.
- `aria-label` en todo botón de sólo icono; `aria-live="polite"` en el toast; `aria-expanded` en lo que se expande.
- Foco visible: `box-shadow:0 0 0 4px var(--accent-ring)`.
- Navegación completa por teclado; foco atrapado dentro de una hoja abierta.

## 13 · Qué NO hacer

- No agregar librerías de UI ni de gráficos.
- No escribir colores, sombras ni radios fuera de los tokens.
- **No usar `backdrop-filter`.** El sistema no desenfoca en ninguna parte.
- **No poner borde a una pieza con relieve.** Es lo que rompe la ilusión.
- **No hundir nada que no sea un campo, un surco o un botón apretado.** La gramática de §3 es lo que hace que la interfaz se entienda sin explicarla, y desde F20-T04 tiene una sola excepción: donde entra la mano.
- **No teñir el lado claro de la sombra en una pieza chica de acento.** Queda un aura de color alrededor del botón: para eso están `--acc-sh-*`.
- **No poner relieve a cada fila de una lista.** La lista es un bloque; las filas son hairlines. Lo que sí lleva relieve es la marca de icono de la fila, que es una pieza chica.
- **No usar el color de la señal fuera de egreso, alerta, vencimiento y borrar.** El sistema tiene **dos** excepciones y las dos están escritas: el **botón flotante** —la acción que se toca cien veces por mes y la única pieza que flota— y la **acción principal de las pantallas de cuenta** (F20-T18): ahí no hay ningún otro color y el botón en azabache repetía el de la marca y el de los títulos. Una tercera no se agrega sin decidirlo mirando la pantalla.
- **No usar `--color-egr` pleno de fondo con texto blanco en el tema oscuro.** Da 4,2:1 y cualquier texto menor a 18,5 px queda por debajo del mínimo. Para eso el oscuro redefine `--btn-naranja` al naranja hondo de la héroe, que da 4,63:1. Es la misma razón por la que la tarjeta héroe del oscuro no usa el naranja pleno.
- **No escribir un `[style*="--c"]` sin los dos puntos.** `--c-card` también lo cumple, y el selector termina pintando tarjetas que no eran (F20-T02).
- No usar `innerHTML` con datos del servidor sin `esc()`.
- No hacer aritmética con dinero en el frontend.
- No inventar movimientos para un mes consolidado.
- No diseñar en escritorio y reducir.
- No neón, no gradientes estridentes, no sombras de color saturado.
- No JavaScript en línea en el HTML (lo bloquea la política de contenido).
