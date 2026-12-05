/* Gráfico diario del mes · F06-T02
   Referencia: 02_Documento_Tecnico.md §14.1 · General §13 · skill §9

   Barras de ingresos y egresos por día (eje izquierdo) más la línea
   del ahorro acumulado del mes (eje derecho) — doble eje porque el
   gasto diario se mueve en decenas de miles y el ahorro acumulado en
   millones; con un solo eje la línea aplastaría las barras.

   Tres modos: "ambos" muestra las dos barras, "ingresos" y "egresos"
   sólo la suya. La línea de ahorro —y su eje derecho— sólo se dibuja
   en "ambos" (F06-T02, última corrección): en "ingresos" o "egresos"
   el eje izquierdo ya cambia de escala para mostrar sólo esa serie, y
   el derecho se quedaba mostrando el ahorro de siempre, sin
   actualizarse — los dos lados dejaban de hablar de lo mismo. Más
   simple sacarla que tratar de explicarla ahí. (El eje derecho del
   ahorro se fue del todo en F21-T05: lo reemplazan una guía punteada al
   nivel de hoy y una sola cifra en la columna fija.) (Hubo un cuarto modo,
   "acumulado", que reemplazaba las barras por áreas acumuladas;
   Gustavo pidió sacarlo — F06-T02, corrección anterior.)

   Un vidrio grafito con barras lisas quedaba chato al lado del resto
   de la aplicación, así que las barras llevan un degradé sutil de
   arriba hacia abajo (nunca un color inventado: mismo tono, menos
   opacidad arriba) y sólo las esquinas de arriba redondeadas —una
   barra con las cuatro esquinas iguales parece flotar en vez de
   pararse sobre el eje—, y la línea de ahorro lleva su propia área
   de relleno degradada debajo, el elemento protagonista del gráfico.

   Cada día decide solo cuánto ancho de barra usa (F06-T02, corrección:
   Gustavo aprobó la "opción A" de un mockup con cuatro alternativas).
   Un sueldo entra una vez al mes, no todos los días traen ingreso y
   egreso juntos: reservarle a cada día el espacio de las DOS barras
   aunque sólo existiera una dejaba un hueco vacío. Un solo tipo ese
   día → una barra ancha, centrada en toda su franja. Los dos ese
   día → dos barras finas, una al lado de la otra. Y el eje de abajo
   muestra los días TODOS, sin saltar ninguno.

   Pura: recibe `daily` (el mismo objeto de `GET /api/dashboard`) y el
   modo, devuelve el string del `<svg>`. No sabe de dónde salió el
   dato ni dónde se va a escribir — eso es trabajo de quien la llama
   (`dashboard.js`). Nunca se llama con un mes histórico: ahí
   `daily` es `null` (Regla 4) y no hay gráfico que dibujar.

   `conectarLectura` (F06-T09) es la excepción a "pura": tiene que
   tocar el DOM del `<svg>` que ya dibujó `dibujar()`, porque tocar y
   arrastrar tiene que mover una guía sin volver a armar el gráfico
   entero en cada movimiento — reconstruir el string completo en cada
   `pointermove` reiniciaría las animaciones de entrada de las barras y
   se vería mal. Quien llama conecta la lectura una vez por cada
   `<svg>` nuevo (`dashboard.js`, después de pintar el gráfico). */

import { esc, toNum, fmtK } from "../format.js";
import {
  escalaRedonda,
  alturaDeBarra,
  trazoBarraRedondeada,
  grilla,
  ejeDeCategorias,
  ejeConCero,
  idUnico,
} from "./svg.js";

/* LA GEOMETRIA ES 1:1 CON LOS PIXELES DE LA PANTALLA (F21-T05).

   Hasta acá el dibujo era un `viewBox` de 760 × 300 estirado a un piso
   de 900 px de ancho, así que en un teléfono medía 355 px de alto y cada
   día ocupaba 24. Ahora el `viewBox` del dibujo mide lo que mide en
   pantalla —`PASO` por día de ancho, `ALTO` de alto—, y el piso de CSS
   es ese mismo número. Las cuentas de este archivo son, por fin,
   píxeles.

   LOS CINCO PEDIDOS DE GUSTAVO (2026-12-05), y dónde vive cada uno:

     "lo veo muy alto"              ALTO, de 300 (→355 en pantalla) a 250
     "los días muy separados"       PASO, de ~24 a 18
     "que enfoque los últimos días" `enfocarUltimo()`, abajo
     "el eje pegado al margen
      y que esté fijo"              `dibujarEje()`: es OTRO `<svg>`, fuera
                                    del contenedor que se desplaza. Un
                                    `position: sticky` dentro de un `svg`
                                    no existe, así que la única forma es
                                    sacar el eje del dibujo.
     "el de la derecha no tiene
      sentido"                      se fue. Lo que lo reemplaza está en
                                    `lineaDeAhorro()`: la guía punteada al
                                    nivel de hoy y UNA cifra en la columna
                                    fija (mockup 16, versión B).

   PASO = 18 NO SE BAJA SIN AGRANDAR ALGO MAS. A 18 px, el «31» del eje
   ocupa unos 12 y entra con 6 de aire. Si alguna vez falta ancho, se
   agranda el paso y se desplaza más: **nunca se saltea un día**. Un día
   sin su número es una barra sin referencia, y eso ya se probó y se
   rechazó dos veces (F06-T02, F20-T22 y de nuevo en el mockup de esta
   tarea: "no podés omitir días, cada día tiene que tener su barra
   arriba"). */
const PASO = 18;
const ALTO = 250;
/** El ancho de la columna del eje, que es un `<svg>` aparte. Es lo que
 * mide la etiqueta más larga —`$0,00M`, seis caracteres de ~6 px— más el
 * respiro contra el dibujo. */
const EJE = 46;
const PT = 16;
const PB = 30;

/** El ancho del dibujo para `n` días. No depende del modo: ya no hay eje
 * derecho que reservar. */
function anchoDe(n) {
  return n * PASO;
}

export const MODOS = Object.freeze(["ambos", "egresos", "ingresos"]);

/* LA LINEA DE AHORRO, SIN EJE PROPIO (F21-T05, mockup 16 versión B).

   Tenía su propio eje de cinco cifras pegado al borde derecho. Se fue:
   "los detalles que están en la derecha ya casi carecerían de sentido"
   (Gustavo, 2026-12-05). Lo que lo reemplaza son tres cosas:

     · una guía punteada al nivel del ahorro de HOY, que cruza el dibujo;
     · UNA cifra —la de hoy— en la columna fija del eje, a esa misma
       altura y en el color del ahorro;
     · el punto del último día, con su pulso.

   Alcanza porque la pregunta que se le hace a esta línea es "¿cómo
   viene el mes?", no "¿cuánto había el día 12?" — para eso está la
   lectura táctil, que da el valor exacto de cualquier día.

   Sólo se llama en modo "ambos" (F06-T02): en "ingresos" o "egresos" el
   eje de las barras cambia de escala para esa serie sola, y la línea
   quedaría mostrando el ahorro sin relación con lo que se mira. */
function lineaDeAhorro(serie, iw, ih) {
  const n = serie.length;
  const eje = ejeConCero(serie, { y: PT, alto: ih });
  const y = eje.yDe;
  const x = (i) => (iw * (i + 0.5)) / n;

  const trazo = serie.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const base = (PT + ih).toFixed(1);
  const area = `${trazo} L${x(n - 1).toFixed(1)} ${base} L${x(0).toFixed(1)} ${base} Z`;
  const ultimo = serie[n - 1];
  const yUltimo = y(ultimo);

  // Línea de cero punteada sólo si el ahorro llegó a ser negativo
  // (Técnico §14.1): con el piso en cero, dibujarla sería repetir el
  // borde inferior del gráfico sin decir nada nuevo.
  const lineaCero =
    eje.ymin < 0
      ? `<line x1="0" y1="${y(0).toFixed(1)}" x2="${iw.toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="var(--color-ink-4)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>`
      : "";

  /* La guía al nivel de hoy. Va DEBAJO de la línea y de las barras en
     el orden de dibujo, así que no le tapa nada a nadie. */
  const guia =
    `<line class="guia-ahorro" x1="0" y1="${yUltimo.toFixed(1)}" ` +
    `x2="${iw.toFixed(1)}" y2="${yUltimo.toFixed(1)}" stroke="var(--color-sav)" ` +
    'stroke-width="1" stroke-dasharray="3 4" opacity=".45"/>';

  const idArea = idUnico("da");

  const svg =
    "<defs>" +
    `<linearGradient id="${idArea}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="var(--color-sav)" stop-opacity=".32"/>` +
    `<stop offset="1" stop-color="var(--color-sav)" stop-opacity="0"/>` +
    "</linearGradient>" +
    "</defs>" +
    lineaCero +
    guia +
    `<path class="areafill" d="${area}" fill="url(#${idArea})"/>` +
    `<path class="lineseries" d="${trazo}" stroke="var(--color-sav)" stroke-width="2.7"/>` +
    /* EL PULSO DEL PUNTO (Gustavo, 2026-12-05: "como si fuese un pulso
       o una especie de radar, muy suave y muy leve y muy poquito... como
       para que se entienda que el punto está ahí"). Es un círculo que
       crece de 4,6 a 11 px y se apaga, nada más: ni un anillo que queda
       ni varias ondas. La animación vive en `components.css` y
       `prefers-reduced-motion` la anula con todas las demás (regla 6 de
       la skill), así que el punto se queda quieto para quien lo pida.

       Va ANTES del punto en el orden de dibujo: el pulso sale de abajo
       del punto, no encima. */
    `<circle class="pulso-ahorro" cx="${x(n - 1).toFixed(1)}" cy="${yUltimo.toFixed(1)}" r="4.6" fill="var(--color-sav)"/>` +
    // El punto queda en el último día de la serie: hoy, cuando se mira
    // el mes actual. Es lo que distingue el día de hoy en el gráfico.
    `<circle class="areafill punto-brillante" cx="${x(n - 1).toFixed(1)}" cy="${yUltimo.toFixed(1)}" r="4.6" fill="var(--color-sav)" stroke="var(--color-bg-1)" stroke-width="2"/>`;

  // La cifra NO va acá: va en la columna fija, que es otro `<svg>`. Por
  // eso se devuelve su altura junto con el dibujo.
  return { svg, y: yUltimo, valor: ultimo };
}

/** Barras de ingresos y/o egresos, según el modo — con un degradé
 * sutil (mismo tono, menos opacidad arriba) y sólo las esquinas de
 * arriba redondeadas.
 *
 * Centrado dinámico por día (Gustavo, F06-T02 — opción A del mockup
 * que aprobó): la plata de un día casi siempre es de un solo tipo —
 * un sueldo una vez al mes, no todos los días traen ingreso y
 * egreso juntos. Reservarle a cada día el espacio de las DOS barras
 * aunque sólo exista una dejaba un hueco vacío donde habría ido la
 * otra, y quedaba feo. Acá cada día decide solo: si tiene un único
 * tipo, una barra ancha y centrada en toda su franja; si tiene los
 * dos, dos barras finas una al lado de la otra, igual que antes. */
function barras(daily, iw, ih, modo) {
  const ingresos = daily.income.map(toNum);
  const egresos = daily.expense.map(toNum);
  const n = ingresos.length;
  const mostrarIngreso = modo === "ambos" || modo === "ingresos";
  const mostrarEgreso = modo === "ambos" || modo === "egresos";
  const maximo = escalaRedonda(
    Math.max(...(mostrarIngreso ? ingresos : [0]), ...(mostrarEgreso ? egresos : [0])),
  );
  const slot = iw / n;
  // Más gruesas que antes a propósito (Gustavo, F06-T02): con muchos
  // días en el mes las barras finitas se perdían en el espacio vacío
  // entre franjas. Los dos TOPES son distintos (26 contra 14) y no el
  // mismo número: en un mes con pocos días la franja es grande y, con
  // un solo tope compartido, "sola" y "par" llegaban las dos al tope y
  // se veían idénticas — justo la distinción que center dinámico
  // necesita para leerse.
  const anchoSola = Math.max(4, Math.min(26, slot * 0.8)); // un solo tipo ese día: toda la franja
  const anchoPar = Math.max(4, Math.min(14, slot * 0.62)); // los dos ese día: una al lado de la otra

  const idIngreso = idUnico("bi");
  const idEgreso = idUnico("be");
  const degrade = (id, color) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${color}" stop-opacity=".82"/>` +
    `<stop offset="1" stop-color="${color}" stop-opacity="1"/>` +
    "</linearGradient>";

  const barra = (cx, valor, relleno, ancho, offset) => {
    if (!valor) return "";
    const alto = alturaDeBarra(valor, maximo, ih);
    const radio = Math.min(4, ancho / 2.2);
    return `<path class="bar" d="${trazoBarraRedondeada(cx + offset - ancho / 2, PT + ih - alto, ancho, alto, radio)}" fill="${relleno}"/>`;
  };

  let salida = "<defs>";
  if (mostrarIngreso) salida += degrade(idIngreso, "var(--chart-inc)");
  if (mostrarEgreso) salida += degrade(idEgreso, "var(--chart-egr)");
  salida += "</defs>";

  for (let i = 0; i < n; i++) {
    const cx = slot * i + slot / 2;
    const hayIngreso = mostrarIngreso && ingresos[i] > 0;
    const hayEgreso = mostrarEgreso && egresos[i] > 0;

    if (hayIngreso && hayEgreso) {
      salida += barra(cx, ingresos[i], `url(#${idIngreso})`, anchoPar, -anchoPar / 2 - 1.5);
      salida += barra(cx, egresos[i], `url(#${idEgreso})`, anchoPar, anchoPar / 2 + 1.5);
    } else if (hayIngreso) {
      salida += barra(cx, ingresos[i], `url(#${idIngreso})`, anchoSola, 0);
    } else if (hayEgreso) {
      salida += barra(cx, egresos[i], `url(#${idEgreso})`, anchoSola, 0);
    }
  }
  return { svg: salida, maximo };
}

/**
 * El gráfico diario: la columna fija del eje y, al lado, el dibujo que
 * se desplaza. Devuelve los DOS, porque son dos `<svg>` hermanos: el
 * eje tiene que quedar afuera del contenedor con scroll para no irse de
 * la pantalla, y eso no se puede hacer desde adentro de un `svg`.
 *
 * @param {object} daily el campo `daily` de `GET /api/dashboard`
 * @param {"ambos"|"egresos"|"ingresos"} modo
 */
export function dibujar(daily, modo = "ambos") {
  const n = daily.income.length;
  const iw = anchoDe(n);
  const ih = ALTO - PT - PB;
  const dias = daily.income.map((_, i) => String(i + 1));

  const cuerpo = barras(daily, iw, ih, modo);
  const ahorro =
    modo === "ambos" ? lineaDeAhorro(daily.saving_cumulative.map(toNum), iw, ih) : null;

  /* LA COLUMNA FIJA. Dibuja la MISMA escala que la grilla del dibujo de
     al lado —`cuerpo.maximo`, el mismo número— pero sin las líneas: ésas
     corren por el dibujo, que es por donde tienen que correr.

     Las etiquetas se arman acá y no con `grilla()` por una sola razón: la
     cifra del ahorro cae a cualquier altura, y si queda pegada a una del
     eje las dos se leen como un borrón. Cuando pasa, **gana la del
     ahorro** y la del eje no se dibuja: la del eje se puede deducir de
     las otras cuatro, la del ahorro no está en ninguna otra parte. */
  const eje = (() => {
    const paso = 4;
    const alto = (v) => PT + ih - (ih * v) / (cuerpo.maximo || 1);
    let txt = "";
    for (let i = 0; i <= paso; i++) {
      const v = (cuerpo.maximo * i) / paso;
      const y = alto(v);
      // 17 y no 11: el texto del eje mide unos 10,5 px de alto, así que
      // dos cifras a 14 de distancia ya se tocan. Medido mirando.
      if (ahorro && Math.abs(y - ahorro.y) < 17) continue;
      txt +=
        `<text class="axis-v" x="${EJE - 5}" y="${(y + 3.2).toFixed(1)}" ` +
        `text-anchor="end">${esc(fmtK(v))}</text>`;
    }
    if (ahorro) {
      txt +=
        `<text class="axis-v" x="${EJE - 5}" y="${(ahorro.y + 3.2).toFixed(1)}" ` +
        `text-anchor="end" font-weight="700" fill="var(--color-sav)">${esc(fmtK(ahorro.valor))}</text>`;
    }
    /* `--escala-grafico: 1` fijo: esta columna mide en pantalla
       exactamente lo que dice su `viewBox`, así que el texto no se
       escala. `--alto-grafico` y `--ancho-eje` salen de acá y no del CSS:
       son las mismas constantes con las que se dibuja, y repetirlas allá
       sería poder cambiar una sola y dejar las cifras apuntando a una
       grilla que no es la suya. */
    return (
      `<svg class="eje-grafico" viewBox="0 0 ${EJE} ${ALTO}" ` +
      `style="--escala-grafico:1;--alto-grafico:${ALTO}px;--ancho-eje:${EJE}px" ` +
      'aria-hidden="true">' +
      txt +
      "</svg>"
    );
  })();

  /* `etiquetaSvg()` NO sirve acá, y es por la geometría nueva: estima
     `--escala-grafico` como `ancho / 520`, que era cierto cuando el
     dibujo era un lienzo de 760 estirado al ancho de la tarjeta. Ahora el
     `viewBox` mide lo mismo que la pantalla, así que la escala es 1 —con
     la estimación vieja, un mes recién empezado daba 240/520 = 0,46 y los
     números de los días salían a 4,5 px, ilegibles hasta que
     `ajustarEscala()` corrigiera en el cuadro siguiente. */
  const dibujo =
    `<svg viewBox="0 0 ${iw} ${ALTO}" preserveAspectRatio="none" role="img" ` +
    'style="--escala-grafico:1">' +
    grilla({ x: 0, y: PT, ancho: iw, alto: ih, maximo: cuerpo.maximo, formatear: () => "" }) +
    (ahorro?.svg ?? "") +
    cuerpo.svg +
    // TODOS LOS DIAS, SIEMPRE (Gustavo, F06-T02, F20-T22 y otra vez en
    // F21-T05: "no podés omitir días"). Lo que decide si los 31 caben es
    // `PASO`, no este salto: con 18 px entran los dos dígitos.
    ejeDeCategorias(dias, {
      x: 0,
      ancho: iw,
      y: PT + ih + 18,
      centradoEnSlot: true,
      todas: true,
    }) +
    "</svg>";

  /* `--ancho-dibujo` es el piso de ancho del dibujo, y tiene que salir
     de acá: es `PASO` por día, la misma cuenta que usan las barras y el
     eje. En el CSS sería un número suelto que habría que acordarse de
     cambiar dos veces. Por debajo de eso el contenedor se desplaza; por
     encima, el dibujo crece y `ajustarEscala()` le arregla el texto. */
  return (
    eje +
    `<div class="chart-plot" style="--ancho-dibujo:${iw}px;--alto-grafico:${ALTO}px">${dibujo}</div>`
  );
}

/* ARRANCA MOSTRANDO EL FINAL (Gustavo, 2026-12-05: "que siempre esté
   enfocando los últimos días... lo último que está cargado").

   Se llama después de escribir el HTML. No pisa la posición si la
   persona ya movió el gráfico a mano: un repintado por cambiar de modo
   no tiene por qué devolverla al borde. */
export function enfocarUltimo(caja) {
  const plot = caja?.querySelector?.(".chart-plot");
  if (!plot) return;
  if (plot.dataset.movido === "si") return;
  plot.scrollLeft = plot.scrollWidth;
  plot.addEventListener(
    "scroll",
    () => {
      // Al borde derecho no cuenta como "movido": es donde lo dejamos.
      const alFinal = plot.scrollLeft + plot.clientWidth >= plot.scrollWidth - 2;
      if (!alFinal) plot.dataset.movido = "si";
    },
    { passive: true },
  );
}

// ===================================================================
//  Lectura táctil · F06-T09
//
//  Mantener el dedo quieto sobre el gráfico muestra el valor exacto
//  del día debajo: una línea guía más una etiqueta arriba, centrada en
//  el día tocado (no en un punto fijo del gráfico — segunda
//  corrección, F06-T09: con el `.chart-wrap` scrolleado hacia los
//  últimos días del mes, una etiqueta pegada al borde izquierdo del
//  `<svg>` entero quedaba fuera de lo que se ve. Centrada en el toque
//  está siempre a la vista, porque el dedo nunca puede estar en una
//  parte del gráfico que no se ve). Se mide con `getBBox()` y se
//  corrige sólo si se sale por un borde del `viewBox`.
//
//  Primera versión de esta tarea dejaba que CUALQUIER arrastre, desde
//  el primer píxel, activara la lectura — con `touch-action: pan-y`
//  para que ganara el gesto horizontal. Gustavo la probó y pidió
//  arreglarla: así tapaba el scroll lateral del `.chart-wrap` en
//  pantallas angostas, que antes de esta tarea funcionaba (primera
//  corrección, F06-T09). Ahora se distingue la intención con un
//  pequeño retardo:
//
//    el dedo se queda quieto RETARDO_MANTENER ms  → se activa la
//      lectura (toque sostenido)
//    el dedo se mueve más de UMBRAL_MOVIMIENTO px
//      antes de que se cumpla ese tiempo            → se cancela, el
//      navegador recibe el gesto entero y scrollea como siempre
//      (nunca se llama `preventDefault`ni `setPointerCapture` en ese
//      caso, así que no hay nada que "devolverle" al navegador)
//
//  `touch-action` queda en su valor por defecto a propósito: restringirlo
//  de entrada es lo que le sacaba el scroll al navegador sin que este
//  código llegara siquiera a decidir nada.
// ===================================================================

const RETARDO_MANTENER = 350; // ms para distinguir "mantener" de "scrollear"
const UMBRAL_MOVIMIENTO = 10; // px de tolerancia antes de esos 350ms

/**
 * La geometría que necesita la lectura táctil para ubicar un toque:
 * la posición X de cada día (misma cuenta que usa `barras()`) y la
 * conversión inversa, de una X del `<svg>` al día más cercano.
 *
 * Separada de `dibujar()` a propósito: la una dibuja, la otra ubica,
 * y las dos comparten `anchoDe()` para no poder desalinearse.
 *
 * `PL` quedó en 0 desde F21-T05: el eje de valores es otro `<svg>`, así
 * que el dibujo arranca en su propio borde y no hay margen que
 * descontar. Se sigue devolviendo porque la lectura táctil lo usa para
 * ubicar su etiqueta.
 *
 * @param {number} n cantidad de días (`daily.income.length`)
 * @param {"ambos"|"egresos"|"ingresos"} _modo
 */
export function geometriaDeDias(n, _modo = "ambos") {
  const iw = anchoDe(n);
  const slot = iw / n;
  return {
    PL: 0,
    PT,
    alto: ALTO - PT - PB,
    ancho: iw,
    x: (i) => slot * i + slot / 2,
    indiceDesdeX: (xSvg) => Math.min(n - 1, Math.max(0, Math.floor(xSvg / slot))),
  };
}

/**
 * Las líneas de texto que le corresponden al día `i` en el modo
 * dado — pura, nada de DOM: lo que la etiqueta de la lectura táctil
 * tiene que mostrar, en el mismo orden en que se dibujan sus barras.
 *
 * @param {object} daily
 * @param {"ambos"|"egresos"|"ingresos"} modo
 * @param {number} i
 */
export function contenidoDeLectura(daily, modo, i) {
  const lineas = [`Día ${String(i + 1).padStart(2, "0")}`];
  if (modo !== "egresos") lineas.push(`Ingreso ${fmtK(daily.income[i])}`);
  if (modo !== "ingresos") lineas.push(`Egreso ${fmtK(daily.expense[i])}`);
  if (modo === "ambos") lineas.push(`Ahorro acum. ${fmtK(daily.saving_cumulative[i])}`);
  return lineas;
}

const NS_SVG = "http://www.w3.org/2000/svg";
const PAD_ETIQUETA = 7;

/**
 * Conecta la lectura táctil sobre un `<svg>` ya dibujado por
 * `dibujar()`. Se llama una vez por cada vez que el gráfico se vuelve
 * a dibujar (cambia el mes, el modo, se reintenta tras un error):
 * el `<svg>` es nuevo cada vez, así que no hay nada que desconectar
 * de uno anterior.
 *
 * @param {SVGSVGElement} svg
 * @param {object} daily
 * @param {"ambos"|"egresos"|"ingresos"} modo
 */
export function conectarLectura(svg, daily, modo = "ambos") {
  const n = daily.income.length;
  if (!svg || n === 0) return;
  const geo = geometriaDeDias(n, modo);
  // El documento del propio `svg` y no el `document` global: así
  // funciona igual si alguna vez el gráfico vive en otro documento
  // (una prueba con su propio DOM, por ejemplo) y no depende de un
  // global implícito.
  const doc = svg.ownerDocument;

  const grupo = doc.createElementNS(NS_SVG, "g");
  grupo.setAttribute("class", "lectura");
  grupo.setAttribute("aria-hidden", "true");
  grupo.style.display = "none";

  const guia = doc.createElementNS(NS_SVG, "line");
  guia.setAttribute("class", "lectura-guia");
  guia.setAttribute("y1", String(geo.PT));
  guia.setAttribute("y2", String(geo.PT + geo.alto));

  const fondo = doc.createElementNS(NS_SVG, "rect");
  fondo.setAttribute("class", "lectura-fondo");
  fondo.setAttribute("rx", "7");

  const texto = doc.createElementNS(NS_SVG, "text");
  texto.setAttribute("class", "lectura-texto");
  texto.setAttribute("text-anchor", "middle");

  grupo.append(guia, fondo, texto);
  svg.appendChild(grupo);

  function mostrarEn(clientX) {
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    // `preserveAspectRatio="none"` escala ancho y alto de forma
    // independiente y lineal: una simple regla de tres contra el
    // `viewBox` basta, sin pasar por `getScreenCTM()`. `r.left` ya
    // viene corrido si el `.chart-wrap` está scrolleado, así que esta
    // cuenta da el día correcto sin importar cuánto se haya scrolleado
    // — lo que fallaba (Gustavo, F06-T09, segunda corrección) no era
    // esto, era que la ETIQUETA se dibujaba siempre pegada al borde
    // izquierdo del gráfico entero, y ese borde queda fuera de vista
    // apenas se scrollea hacia los últimos días del mes.
    const xSvg = geo.ancho * ((clientX - r.left) / r.width);
    const i = geo.indiceDesdeX(xSvg);
    const cx = geo.x(i);

    guia.setAttribute("x1", cx.toFixed(1));
    guia.setAttribute("x2", cx.toFixed(1));

    // Arranca centrada en el día tocado —ahí, por definición, está a
    // la vista: es donde está el dedo— y no en un punto fijo del
    // gráfico. Se mide y se corrige después si se sale por algún
    // borde (el `viewBox` entero, no el recorte visible del
    // `.chart-wrap`: con el margen que deja `PAD_ETIQUETA` alcanza,
    // porque el dedo nunca puede estar fuera de lo que se ve).
    texto.setAttribute("x", cx.toFixed(1));
    texto.replaceChildren(
      ...contenidoDeLectura(daily, modo, i).map((linea, k) => {
        const tspan = doc.createElementNS(NS_SVG, "tspan");
        tspan.setAttribute("x", cx.toFixed(1));
        tspan.setAttribute("dy", k === 0 ? "0" : "13");
        tspan.textContent = linea;
        return tspan;
      }),
    );

    grupo.style.display = "";
    texto.setAttribute("y", String(geo.PT + 11));

    // El fondo se mide después de poner el texto: su ancho depende
    // de cuál día quedó, "Día 09" no mide lo mismo que "Día 28". Si
    // la caja medida se sale por la izquierda o la derecha del
    // `viewBox`, se corrige corriendo texto y guiones el desvío
    // justo — la línea guía se queda donde está (sigue marcando el
    // día de verdad), sólo se mueve la etiqueta.
    //
    // El margen es `PAD_ETIQUETA` y no un número aparte: el fondo
    // dibuja `PAD_ETIQUETA` px más allá de la caja del texto de cada
    // lado (más abajo), así que recortar el texto a ese mismo margen
    // es lo que deja el FONDO —no sólo el texto— dentro del `viewBox`.
    // Con un margen más chico el texto quedaba adentro pero el fondo
    // se seguía saliendo unos píxeles.
    let caja = texto.getBBox();
    let corrimiento = 0;
    if (caja.x < PAD_ETIQUETA) corrimiento = PAD_ETIQUETA - caja.x;
    else if (caja.x + caja.width > geo.ancho - PAD_ETIQUETA)
      corrimiento = geo.ancho - PAD_ETIQUETA - (caja.x + caja.width);
    if (corrimiento !== 0) {
      const xCorregida = (cx + corrimiento).toFixed(1);
      texto.setAttribute("x", xCorregida);
      for (const tspan of texto.children) tspan.setAttribute("x", xCorregida);
      caja = texto.getBBox();
    }

    fondo.setAttribute("x", (caja.x - PAD_ETIQUETA).toFixed(1));
    fondo.setAttribute("y", (caja.y - PAD_ETIQUETA).toFixed(1));
    fondo.setAttribute("width", (caja.width + PAD_ETIQUETA * 2).toFixed(1));
    fondo.setAttribute("height", (caja.height + PAD_ETIQUETA * 2).toFixed(1));
  }

  function ocultar() {
    grupo.style.display = "none";
  }

  let activo = false;
  let temporizador = null;
  let inicio = null;

  function cancelarEspera() {
    if (temporizador != null) {
      clearTimeout(temporizador);
      temporizador = null;
    }
  }

  function activar(ev) {
    activo = true;
    // Recién acá, con el toque sostenido ya confirmado: capturar el
    // puntero y frenar el default es lo que mantiene la lectura
    // funcionando aunque el dedo se mueva después (para "arrastrar y
    // leer" una vez activada), sin afectar al scroll de un gesto que
    // ya se descartó como sostenido.
    svg.setPointerCapture(ev.pointerId);
    ev.preventDefault();
    mostrarEn(ev.clientX);
  }

  svg.addEventListener("pointerdown", (ev) => {
    inicio = { x: ev.clientX, y: ev.clientY };
    cancelarEspera();
    temporizador = setTimeout(() => {
      temporizador = null;
      activar(ev);
    }, RETARDO_MANTENER);
  });

  svg.addEventListener("pointermove", (ev) => {
    if (activo) {
      ev.preventDefault();
      mostrarEn(ev.clientX);
      return;
    }
    if (temporizador != null && inicio) {
      const distancia = Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y);
      if (distancia > UMBRAL_MOVIMIENTO) {
        // Se movió antes de cumplirse la espera: es un scroll, no un
        // toque sostenido. Nunca se llamó `preventDefault` ni
        // `setPointerCapture`, así que el navegador ya venía
        // procesando el gesto solo y sigue sin que esto lo toque.
        cancelarEspera();
      }
    }
  });

  function soltar() {
    cancelarEspera();
    if (activo) {
      activo = false;
      ocultar();
    }
  }

  svg.addEventListener("pointerup", soltar);
  svg.addEventListener("pointercancel", soltar);
}
