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
   simple sacarla que tratar de explicarla ahí. Sin ese eje, el margen
   derecho también se achica (`PR_SIN_LINEA`): no tiene sentido
   reservarle espacio a un eje que no está. (Hubo un cuarto modo,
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

import { toNum, fmtK } from "../format.js";
import {
  escalaRedonda,
  alturaDeBarra,
  trazoBarraRedondeada,
  etiquetaSvg,
  grilla,
  ejeDeCategorias,
  ejeConCero,
  idUnico,
} from "./svg.js";

/* EL DIBUJO SE MIDE EN PIXELES PRIMERO, Y DE AHI SALE EL `viewBox` (F21-T05).

   Hasta F21-T05 el `<svg>` tenía 760 unidades de ancho —el eje de
   valores adentro— y se estiraba para llenar su caja, con la altura
   siguiendo al ancho. Ahora el eje vive aparte y fijo, y para que sus
   cifras caigan a la altura de las barras los dos tienen que tener la
   MISMA altura en píxeles: la del dibujo pasó a ser fija.

   Con la altura fija, el ancho no puede estirarse libre: si se
   estirara, el dibujo se deformaría —las letras salen aplastadas o
   estiradas, porque `preserveAspectRatio="none"` escala cada eje por
   su lado—. Así que el ancho se decide primero, en píxeles:

     el que más dé entre LO QUE MIDE LA TARJETA y 19,5 px POR DIA

   y el `viewBox` sale de dividirlo por el mismo factor que la altura
   (276 / 285). Las dos escalas quedan iguales siempre: nada se
   deforma, el texto mide lo que dice su token y las cifras del eje
   caen donde tienen que caer.

   Las consecuencias, que son las que se pidieron: un mes de 31 días
   mide 605 px y se recorre de costado con los días a 19,5 px —antes
   24—; un mes recién empezado entra entero en la tarjeta y no se
   desplaza; y el conjunto mide 276 px de alto contra los 355 de antes.

   El ancho en UNIDADES de un mes completo da 624, que es exactamente
   el ancho dibujable que tenía el gráfico de 760 con sus dos márgenes
   (760 − 66 − 70). O sea: el ancho de cada franja de día, el de cada
   barra, el grosor de la línea y los radios siguen valiendo lo mismo
   que antes. Eso es a propósito: cambiar el sistema de unidades
   invalida de un saque todas las constantes de adentro, y eso ya se
   intentó una vez (ver el registro de F21-T05 en el roadmap). */
const ALTO = 285; // unidades; `components.css` lo renderiza a 276 px
const ALTO_PX = 276;
const FACTOR = ALTO_PX / ALTO; // 0,968: el mismo para los dos ejes
/* 26 PX POR DIA, Y NO MENOS (Gustavo, 2026-12-06). Estuvo en 19,5 y a
   esa altura un día con ingreso Y egreso no se distinguía del de al
   lado: "no se entiende qué tiene el día 30, qué tiene el día 29".
   Prefiere desplazar más y que cada día se lea: "no puede estar todo
   encimado y que sea un lío para poder entenderlo". Un mes completo
   mide 806 px. */
const PX_POR_DIA = 26;
/* EL HUECO ENTRE DIAS TIENE QUE SER MUCHO MAS GRANDE QUE EL DE ADENTRO
   DEL DIA, o no se ve dónde termina un día y empieza el otro — que es
   lo que Gustavo no podía leer el 2026-12-06: "no se entiende qué
   tiene el día 30, qué tiene el día 29". Con el par ocupando el 68% de
   la franja y apenas 0,8 de aire entre sus dos barras, quedan 8,6
   unidades entre días contra 0,8 adentro: diez veces. Las dos barras
   de un día se leen como un bloque de dos colores, y el número de
   abajo cae justo en su medio. */
const PROPORCION_PAR = 0.68;
const SEPARACION_PAR = 0.8;
const ANCHO_MINIMO_PX = 240; // una tarjeta angosta no achica más que esto
const ANCHO_EJE = 62; // unidades; se renderiza a 60 px
const ANCHO_EJE_PX = 60;
/* LOS MARGENES SON LO QUE EL EJE NECESITA Y NI UN PUNTO MAS (F20-T13).
   Eran 96 de cada lado, y a 560 px de ancho en pantalla eso son 71 px
   de aire a la izquierda antes de que empiece el dibujo: "el margen
   izquierdo del gráfico tiene mucho margen" (Gustavo, 2026-11-28).

   El piso es el ancho del texto del eje. La etiqueta más larga es
   `$0,00M` —seis caracteres— y el texto del eje mide, en unidades del
   `viewBox`, `--text-axis` por la escala del gráfico: 10,5 × 760/520 ≈
   15,3, o sea unos 8 de ancho por carácter. Seis caracteres son 48, y
   con el respiro contra las barras quedan 66. Si algún día las cifras
   pasan de los miles de millones y la etiqueta crece, esto hay que
   volver a medirlo: el texto se superpondría con la primera barra. */
const PL = 0; // el eje de valores salió afuera: el dibujo arranca en 0
const PT = 20;
const PB = 34;

export const MODOS = Object.freeze(["ambos", "egresos", "ingresos"]);

/** La línea de ahorro acumulado, su área de relleno y su eje derecho.
 * Sólo se llama en modo "ambos" (F06-T02, corrección): en "ingresos"
 * o "egresos" el eje izquierdo cambia de escala para esa serie sola,
 * y el derecho se quedaba mostrando el ahorro sin relación con lo que
 * se estaba mirando. */
function lineaDeAhorro(serie, iw, ih, ranuras = 0) {
  const n = serie.length;
  const eje = ejeConCero(serie, { y: PT, alto: ih });
  const y = eje.yDe;
  const x = (i) => PL + (iw * (i + 0.5)) / (ranuras || n);
  // Hasta dónde llega lo que YA pasó: el final de la franja del
  // último día con dato. Sin ranuras vacías da exactamente `PL + iw`,
  // que es lo que estas dos líneas medían antes de F23-T04.
  const finDeDatos = PL + (iw * n) / (ranuras || n);

  const trazo = serie
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
    .join(" ");
  const base = (PT + ih).toFixed(1);
  const area = `${trazo} L${x(n - 1).toFixed(1)} ${base} L${x(0).toFixed(1)} ${base} Z`;
  const ultimo = serie[n - 1];
  const yUltimo = y(ultimo);

  // Línea de cero punteada sólo si el ahorro llegó a ser negativo
  // (Técnico §14.1): con el piso en cero, dibujarla sería repetir el
  // borde inferior del gráfico sin decir nada nuevo.
  const lineaCero =
    eje.ymin < 0
      ? `<line x1="${PL}" y1="${y(0).toFixed(1)}" x2="${finDeDatos.toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="var(--color-ink-4)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>`
      : "";

  // SIN EJE DERECHO (F21-T05). Tenía cinco cifras repetidas del ahorro
  // pegadas al borde y fue lo primero que Gustavo pidió sacar. Lo que
  // lo reemplaza es la GUIA PUNTEADA al nivel de hoy, que cruza el
  // dibujo entero: dice a qué altura está la línea sin escribir ningún
  // número. El número está una sola vez, en el punto.
  const guia =
    `<line class="guia-hoy" x1="${PL}" y1="${yUltimo.toFixed(1)}" x2="${finDeDatos.toFixed(1)}" y2="${yUltimo.toFixed(1)}" ` +
    `stroke="var(--color-sav)" stroke-width="1.2" stroke-dasharray="4 5" opacity=".55"/>`;

  const idArea = idUnico("da");

  const trazoSvg =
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
    // El punto y la etiqueta quedan en el último día de la serie: hoy,
    // cuando se mira el mes actual. Es lo que distingue el día de hoy
    // en el gráfico (criterio de aceptación de la tarea). El pulso va
    // DEBAJO del punto y es apenas un halo que se abre y se va: lo
    // pidió así, "muy suave y muy leve y muy poquito, como para que se
    // entienda que el punto está ahí".
    `<circle class="punto-pulso" cx="${x(n - 1).toFixed(1)}" cy="${yUltimo.toFixed(1)}" r="4.6" fill="var(--color-sav)"/>` +
    `<circle class="areafill punto-brillante" cx="${x(n - 1).toFixed(1)}" cy="${yUltimo.toFixed(1)}" r="4.6" fill="var(--color-sav)" stroke="var(--color-bg-1)" stroke-width="2"/>` +
    `<text class="axis-v" x="${(x(n - 1) - 7).toFixed(1)}" y="${(yUltimo - 13).toFixed(1)}" text-anchor="end" font-weight="700" fill="var(--color-sav)">${fmtK(ultimo)}</text>`;

  // EL EJE FIJO NO REPITE LA CIFRA DEL AHORRO (Gustavo, 2026-12-06).
  // La tuvo una vuelta, en una píldora a la altura de la guía: "si ya
  // lo dice donde está el punto, que se vuelva a repetir a la
  // izquierda no lo quiero". La guía punteada sola alcanza para leer a
  // qué altura está la línea; el número está una vez, en el punto.
  return { trazo: trazoSvg, yUltimo };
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
/** El tope del eje de valores. Depende del dato y del modo, NUNCA del
 * ancho: por eso se puede calcular antes de saber cuánto va a medir el
 * dibujo, que es lo que `dibujar()` necesita para medir el eje. */
function maximoDeBarras(daily, modo) {
  const mostrarIngreso = modo === "ambos" || modo === "ingresos";
  const mostrarEgreso = modo === "ambos" || modo === "egresos";
  return escalaRedonda(
    Math.max(
      ...(mostrarIngreso ? daily.income.map(toNum) : [0]),
      ...(mostrarEgreso ? daily.expense.map(toNum) : [0]),
    ),
  );
}

function barras(daily, iw, ih, modo, ranuras = 0) {
  const ingresos = daily.income.map(toNum);
  const egresos = daily.expense.map(toNum);
  const n = ingresos.length;
  const mostrarIngreso = modo === "ambos" || modo === "ingresos";
  const mostrarEgreso = modo === "ambos" || modo === "egresos";
  const maximo = maximoDeBarras(daily, modo);
  // `ranuras` es cuántas franjas tiene el dibujo, que puede ser más
  // que los días que YA pasaron: ver `completarElMes` en `dibujar()`.
  const slot = iw / (ranuras || n);
  // Más gruesas que antes a propósito (Gustavo, F06-T02): con muchos
  // días en el mes las barras finitas se perdían en el espacio vacío
  // entre franjas. Los dos TOPES son distintos (26 contra 14) y no el
  // mismo número: en un mes con pocos días la franja es grande y, con
  // un solo tope compartido, "sola" y "par" llegaban las dos al tope y
  // se veían idénticas — justo la distinción que center dinámico
  // necesita para leerse.
  const anchoSola = Math.max(4, Math.min(26, slot * 0.8)); // un solo tipo ese día: toda la franja
  // EL PAR OCUPA LO MISMO QUE UNA BARRA SOLA, y eso es lo que deja
  // aire ENTRE DIAS. El tope de 14 es para franjas anchas; con 31 días
  // la franja es chica y dos barras de 14 más su separación la
  // desbordaban: la del día de al lado se tocaba con la de éste ("del
  // día 1 al día 2 la barra de color naranja se choca una con la
  // otra", Gustavo, 2026-12-04), y después, ya sin chocarse pero
  // llenando la franja de punta a punta, seguía sin verse dónde
  // terminaba un día y empezaba el otro ("no se entiende qué tiene el
  // día 30, qué tiene el día 29", 2026-12-06).
  //
  // Con el par ocupando el mismo 80% que una barra sola, el 20% que
  // queda es el mismo hueco en los dos casos: ahí se lee el día.
  const anchoPar = Math.max(3, Math.min(14, (slot * PROPORCION_PAR - SEPARACION_PAR) / 2));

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
    const cx = PL + slot * i + slot / 2;
    const hayIngreso = mostrarIngreso && ingresos[i] > 0;
    const hayEgreso = mostrarEgreso && egresos[i] > 0;

    if (hayIngreso && hayEgreso) {
      salida += barra(cx, ingresos[i], `url(#${idIngreso})`, anchoPar, -anchoPar / 2 - SEPARACION_PAR / 2);
      salida += barra(cx, egresos[i], `url(#${idEgreso})`, anchoPar, anchoPar / 2 + SEPARACION_PAR / 2);
    } else if (hayIngreso) {
      salida += barra(cx, ingresos[i], `url(#${idIngreso})`, anchoSola, 0);
    } else if (hayEgreso) {
      salida += barra(cx, egresos[i], `url(#${idEgreso})`, anchoSola, 0);
    }
  }
  return { svg: salida, maximo };
}

/** El ancho del dibujo, en píxeles y en unidades, para `n` días dentro
 * de una tarjeta de `anchoCaja` píxeles. Una sola función para que
 * `dibujar()` y `geometriaDeDias()` —la lectura táctil, F06-T09— no
 * puedan desalinearse entre sí: las dos tienen que estar de acuerdo en
 * dónde cae cada día.
 *
 * Desde F21-T05 el modo ya no entra en la cuenta: no hay eje adentro
 * del dibujo ni de un lado ni del otro, así que las franjas miden lo
 * mismo en los tres modos — antes el margen derecho cambiaba con el
 * modo y los días se corrían al cambiarlo. */
function anchoDibujable(n, anchoCaja, opciones = {}) {
  const pxPorDia = opciones.pxPorDia ?? PX_POR_DIA;
  const estirar = opciones.estirar ?? true;
  const anchoEjePx = opciones.anchoEjePx ?? ANCHO_EJE_PX;
  // Lo que queda de la tarjeta después del eje fijo: el eje no se
  // desplaza, así que ese ancho no es del dibujo.
  // `estirar: false` es ANCHO FIJO DE VERDAD: ni el piso de la tarjeta
  // ni `ANCHO_MINIMO_PX` entran en la cuenta. Los dos son formas de
  // estirar el dibujo, y estirarlo es justo lo que hace que las barras
  // cambien de ancho de un día para el otro.
  const px = estirar
    ? Math.max((anchoCaja || 0) - anchoEjePx, ANCHO_MINIMO_PX, n * pxPorDia)
    : n * pxPorDia;
  return { px, unidades: px / FACTOR };
}

/* EL ANCHO DEL EJE SE MIDE CONTRA SU ETIQUETA MAS LARGA (F23-T04).

   El eje era fijo en 60 px, calculados a mano para `$0,00M` —seis
   caracteres— con el comentario de F20-T13 avisando que «si algún día
   las cifras crecen, esto hay que volver a medirlo». Dos problemas con
   eso: nadie se acuerda de volver a medir, y con una etiqueta CORTA
   sobra espacio muerto a la izquierda — el texto va anclado por la
   derecha, así que todo lo que le falta de ancho se convierte en aire
   contra el borde de la tarjeta. Medido a 390 px: 32,2 px de hueco a
   la izquierda contra 16,6 px del lado derecho, casi el doble
   (Gustavo, 2026-12-09, con la captura).

   Ahora el ancho sale de la etiqueta que de verdad se va a dibujar.
   `grilla()` arma sus rótulos con `fmtK` sobre cinco pasos de 0 al
   máximo, así que acá se recorren los mismos cinco y se mide el más
   largo. El hueco contra las barras (7 unidades, el `x - 7` de
   `grilla()`) y un cachito de respiro se suman aparte.

   ANCHO_CARACTER_PX se midió en Chrome con el CSS compilado, no se
   estimó: `$100k` 29,3 px, `$1,00M` 35,0 px y `$150,0M` 40,8 px dan
   5,83 px por carácter, parejo porque las cifras van en
   `tabular-nums`. Si cambia `--text-axis`, esto se vuelve a medir. */
const ANCHO_CARACTER_PX = 5.9;
const HUECO_EJE = 7; // unidades: el `x - 7` de `grilla()`
const RESPIRO_EJE_PX = 2;

function anchoDeEjePx(maximo, pasos = 4) {
  let largo = 0;
  for (let i = 0; i <= pasos; i++) {
    largo = Math.max(largo, fmtK((maximo * i) / pasos).length);
  }
  return Math.ceil(largo * ANCHO_CARACTER_PX + HUECO_EJE * FACTOR + RESPIRO_EJE_PX);
}

/**
 * El gráfico diario completo: DOS `<svg>` hermanos.
 *
 * El primero es el eje de valores y es FIJO (`position: sticky` en
 * `components.css`): se queda a la izquierda mientras el segundo —el
 * dibujo— se desplaza por los días del mes. Hasta F21-T05 era uno
 * solo, y al recorrer el mes el eje se iba de la pantalla: "si quiero
 * desplazarme por el gráfico no pierdo las referencias" (Gustavo,
 * 2026-12-03).
 *
 * Los dos comparten `ALTO`, `PT` e `ih`, y `components.css` les fija
 * la misma altura en píxeles: por eso una cifra del eje cae exactamente
 * a la altura de la barra que le corresponde. Si alguien le cambia la
 * altura a uno de los dos, hay que cambiársela al otro.
 *
 * @param {object} daily el campo `daily` de `GET /api/dashboard`
 * @param {"ambos"|"egresos"|"ingresos"} modo
 * @param {number} anchoCaja lo que mide por dentro el `.chart-wrap`, en
 *   píxeles: con pocos días el dibujo lo llena y no se desplaza; con un
 *   mes entero manda el piso de 19,5 px por día y se desplaza.
 */
export function dibujar(daily, modo = "ambos", anchoCaja = 0, opciones = {}) {
  const mostrarLinea = modo === "ambos";
  const n = daily.income.length;
  const ih = ALTO - PT - PB;
  const dias = daily.income.map((_, i) => String(i + 1));

  // El máximo decide los rótulos del eje, y los rótulos su ancho; el
  // ancho del eje decide cuánto le queda al dibujo. En ese orden, y por
  // eso `maximoDeBarras` existe aparte: no depende del ancho.
  const ejeAjustado = opciones.ejeAjustado ?? false;
  const anchoEjePx = ejeAjustado
    ? anchoDeEjePx(maximoDeBarras(daily, modo))
    : ANCHO_EJE_PX;
  // Sin ajustar, el eje conserva sus dos constantes TAL CUAL (62
  // unidades / 60 px). No se derivan una de la otra: 62 × FACTOR da
  // 60,04 y no 60, así que derivarlas cambiaría el dibujo de hoy por
  // un redondeo. El ancho en línea tampoco se escribe: lo pone el CSS.
  const anchoEje = ejeAjustado ? anchoEjePx / FACTOR : ANCHO_EJE;
  const vbEje = ejeAjustado ? anchoEje.toFixed(2) : ANCHO_EJE;
  const estiloEje = ejeAjustado
    ? `width:${anchoEjePx}px;flex-basis:${anchoEjePx}px;`
    : "";

  /* COMPLETAR EL MES: las franjas que faltan, vacías (F23-T04).
     Con ancho fijo por día, un mes recién empezado dibuja poquito y
     deja un hueco a la derecha de la tarjeta. Con esto, el dibujo
     reserva las franjas de los días que todavía no pasaron —sin barra
     y sin línea, sólo su número abajo— así que llena la tarjeta desde
     el día 1 y NINGUNA barra cambia de ancho en todo el mes. */
  // `floor` y no `ceil`: con `ceil` el dibujo pasa de largo y aparece
  // un scroll de veinte píxeles a principio de mes, sin nada que ver
  // del otro lado. Con `floor` llena la tarjeta y no se desplaza hasta
  // que hay días de verdad que mostrar.
  const minimo = opciones.completarElMes
    ? Math.floor(Math.max(0, (anchoCaja || 0) - anchoEjePx) / (opciones.pxPorDia ?? PX_POR_DIA))
    : 0;
  const ranuras = Math.max(n, minimo);

  const ancho = anchoDibujable(ranuras, anchoCaja, { ...opciones, anchoEjePx });
  const iw = ancho.unidades;

  const cuerpo = barras(daily, iw, ih, modo, ranuras);
  const linea = mostrarLinea
    ? lineaDeAhorro(daily.saving_cumulative.map(toNum), iw, ih, ranuras)
    : null;

  // El eje fijo: sus cifras salen de la MISMA cuenta que las líneas de
  // la grilla del dibujo (`grilla`, con una mitad cada uno), así que no
  // pueden quedar a distinta altura.
  const eje =
    `<svg class="eje-diario" viewBox="0 0 ${vbEje} ${ALTO}" preserveAspectRatio="none" ` +
    `aria-hidden="true" style="${estiloEje}--escala-grafico:${(1 / FACTOR).toFixed(4)}">` +
    grilla({ x: anchoEje, y: PT, ancho: 0, alto: ih, maximo: cuerpo.maximo, lineas: false }) +
    "</svg>";

  // El `style` del ancho se mete en el mismo atributo que ya trae
  // `etiquetaSvg` (la escala del texto): dos `style` en una etiqueta y
  // el navegador se queda sólo con el primero.
  const trazo =
    etiquetaSvg(iw, ALTO)
      .replace("<svg viewBox", '<svg class="trazo-diario" viewBox')
      .replace(
        'style="--escala',
        `style="width:${ancho.px.toFixed(1)}px;--escala`,
      )
      // El dibujo lleva su propia geometría: la lectura táctil
      // (`conectarLectura`) necesita saber en cuántas franjas se
      // reparte el ancho, y con el mes completado no coincide con los
      // días que hay. Igual que el `viewBox`, se lee del propio `svg`
      // y así los dos no pueden quedar en desacuerdo. Sólo se escribe
      // cuando hace falta, para no cambiar el dibujo de hoy.
      .replace(
        "<svg class=",
        ranuras === n ? "<svg class=" : `<svg data-ranuras="${ranuras}" class=`,
      ) +
    grilla({
      x: PL,
      y: PT,
      ancho: iw,
      alto: ih,
      maximo: cuerpo.maximo,
      rotulos: false,
    }) +
    cuerpo.svg +
    (linea?.trazo ?? "") +
    // TODOS LOS DIAS, SIEMPRE (Gustavo, F06-T02 y de vuelta en
    // F20-T22: "quiero que aparezcan todos los días, no quiero que
    // salte de 1 a 5 a 9"). Lo que decide si los 31 caben con su
    // número es el ancho FIJO del dibujo (`components.css`): a 605 px
    // cada día tiene 19,5. Están atados: si alguien baja ese ancho,
    // los números se vuelven a pisar acá.
    ejeDeCategorias(
      ranuras === n
        ? dias
        : Array.from({ length: ranuras }, (_, i) => String(i + 1)),
      {
      x: PL,
      ancho: iw,
      y: PT + ih + 18,
      centradoEnSlot: true,
      todas: true,
      },
    ) +
    "</svg>";

  return eje + trazo;
}

/**
 * Deja el gráfico mostrando los ULTIMOS días del mes, que es lo que se
 * quiere ver al abrir el tablero: "que siempre esté por defecto
 * mostrando lo último que está cargado" (Gustavo, 2026-12-03). Se
 * llama después de pintar, con el contenedor que se desplaza.
 *
 * @param {HTMLElement|null} caja el `.chart-wrap` del gráfico diario
 */
export function enfocarUltimo(caja) {
  if (!caja) return;
  const sobra = caja.scrollWidth - caja.clientWidth;
  if (sobra > 0) caja.scrollLeft = sobra;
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
 * y las dos comparten `anchoDibujable()` para no poder desalinearse.
 *
 * @param {number} n cantidad de días (`daily.income.length`)
 * @param {number} anchoUnidades el ancho del dibujo EN UNIDADES, que es
 *   el del `viewBox` del `<svg>` que dibujó `dibujar()` — varía con los
 *   días del mes y con lo que mida la tarjeta.
 */
export function geometriaDeDias(n, anchoUnidades, ranuras = 0) {
  const iw = anchoUnidades;
  const slot = iw / (ranuras || n);
  return {
    PL,
    PT,
    alto: ALTO - PT - PB,
    ancho: iw,
    x: (i) => PL + slot * i + slot / 2,
    indiceDesdeX: (xSvg) =>
      Math.min(n - 1, Math.max(0, Math.floor((xSvg - PL) / slot))),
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
  if (modo === "ambos")
    lineas.push(`Ahorro acum. ${fmtK(daily.saving_cumulative[i])}`);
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
  // El ancho sale del `viewBox` del propio `<svg>` que ya se dibujó:
  // así la lectura no necesita volver a medir la tarjeta ni puede
  // quedar en desacuerdo con el dibujo. El atributo como respaldo,
  // para un DOM que no arme `viewBox.baseVal` (jsdom, en las pruebas).
  const anchoUnidades =
    svg.viewBox?.baseVal?.width ||
    Number(String(svg.getAttribute("viewBox") || "").split(/\s+/)[2]) ||
    0;
  const geo = geometriaDeDias(
    n,
    anchoUnidades,
    Number(svg.getAttribute("data-ranuras")) || 0,
  );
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
      const distancia = Math.hypot(
        ev.clientX - inicio.x,
        ev.clientY - inicio.y,
      );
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
