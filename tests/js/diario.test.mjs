/* Pruebas de la lectura táctil del gráfico diario · F06-T09
   Referencia: 02_Documento_Tecnico.md §13.7, §14.3

   `dibujar()` ya está cubierta indirectamente por
   `tests/js/dashboard.test.mjs`; acá sólo lo nuevo de esta tarea: la
   geometría pura (`geometriaDeDias`), el texto que le corresponde a
   cada día (`contenidoDeLectura`) y el cableado del gesto
   (`conectarLectura`).

   El criterio de aceptación es "en el celular se puede leer el valor
   de un día con el dedo" — lo que puede fallar en silencio y la
   pantalla no avisa es justo la geometría: un día de más o de menos
   en la conversión de una coordenada X muestra el valor del día
   EQUIVOCADO, y nada en la pantalla lo delata. */

import { test, describe, mock } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import {
  dibujar,
  geometriaDeDias,
  contenidoDeLectura,
  conectarLectura,
} from "../../web/src/js/charts/diario.js";

// 350ms/10px, los mismos valores que RETARDO_MANTENER/UMBRAL_MOVIMIENTO
// en charts/diario.js — no se exportan (son detalle de implementación),
// así que acá se repiten a propósito: si algún día cambian ahí sin
// querer, una prueba que siga esperando los viejos lo nota.
const RETARDO_MANTENER = 350;
const UMBRAL_MOVIMIENTO = 10;

function daily({ dias = 5 } = {}) {
  return {
    days: dias,
    income: Array.from({ length: dias }, (_, i) => (i === 0 ? "500000.00" : "0.00")),
    expense: Array.from({ length: dias }, (_, i) => (i === 2 ? "20000.00" : "10000.00")),
    saving_cumulative: Array.from({ length: dias }, (_, i) => String(500000 - i * 10000)),
  };
}

describe("geometriaDeDias", () => {
  test("x(i) ubica el día i al medio de su franja, de izquierda a derecha", () => {
    const geo = geometriaDeDias(4, "ambos");
    const xs = [0, 1, 2, 3].map(geo.x);
    assert.ok(xs[0] < xs[1] && xs[1] < xs[2] && xs[2] < xs[3], "los días tienen que ir en orden");
  });

  test("indiceDesdeX es la inversa de x(i): tocar el centro de un día da ESE día", () => {
    const geo = geometriaDeDias(10, "ambos");
    for (let i = 0; i < 10; i++) {
      assert.equal(geo.indiceDesdeX(geo.x(i)), i, `falló para el día ${i}`);
    }
  });

  test("una X antes del primer día o después del último se clava en los extremos, no rompe", () => {
    const geo = geometriaDeDias(5, "ambos");
    assert.equal(geo.indiceDesdeX(-1000), 0);
    assert.equal(geo.indiceDesdeX(1e6), 4);
  });

  test("el ancho ya NO depende del modo: el día 9 cae en el mismo lugar en los tres", () => {
    /* Hasta F21-T05, "ambos" reservaba 70 px a la derecha para el eje
       del ahorro y los tres modos dibujaban con anchos distintos. Ese
       eje se fue, así que el dibujo mide lo mismo siempre: `PASO` por
       día. Importa porque al cambiar de modo el gráfico se repinta, y
       con anchos distintos las barras se corrían de lugar. */
    const dias = 10;
    const x = (modo) => geometriaDeDias(dias, modo).x(9);
    assert.equal(x("ambos"), x("egresos"));
    assert.equal(x("ambos"), x("ingresos"));
  });

  test("el ancho es 18 px por día: ni un píxel de margen que descontar", () => {
    // `PL` en 0 es lo que hace que el eje fijo y el dibujo compartan la
    // misma cuenta. Si volviera a haber margen izquierdo acá, el eje
    // quedaría desalineado de la grilla.
    const geo = geometriaDeDias(31, "ambos");
    assert.equal(geo.PL, 0);
    assert.equal(geo.ancho, 31 * 18);
  });
});

describe("el eje fijo y el dibujo comparten la escala", () => {
  /* El eje de valores salió del dibujo y es otro `<svg>` (F21-T05), así
     que ahora hay dos piezas que pueden desalinearse. Lo que protege
     esto es que la CIFRA DEL AHORRO de la columna fija quede a la misma
     altura que el punto del último día: si se corren, el número está
     señalando un nivel que no es el de la línea, y eso no se ve mirando
     la pantalla — se ve mal recién cuando alguien lo cree. */
  test("la cifra del ahorro queda a la altura del punto de hoy", () => {
    const html = dibujar(daily({ dias: 10 }), "ambos");

    const yCifra = Number(
      /class="axis-v"[^>]*y="([\d.]+)"[^>]*fill="var\(--color-sav\)"/.exec(html)[1],
    );
    const yPunto = Number(/class="areafill punto-brillante"[^>]*cy="([\d.]+)"/.exec(html)[1]);

    // La cifra lleva +3,2 de corrección de línea base, que es lo que
    // centra el texto contra su `y` (lo hace `grilla()` igual).
    assert.ok(Math.abs(yCifra - 3.2 - yPunto) < 0.2, `${yCifra} contra ${yPunto}`);
  });

  test("el ahorro ya no tiene eje propio: ni una cifra pegada al borde derecho", () => {
    const html = dibujar(daily({ dias: 10 }), "ambos");
    const dibujo = html.slice(html.indexOf('class="chart-plot"'));
    // En el dibujo no queda NINGUN texto en color de ahorro: la única
    // cifra del ahorro vive en la columna fija.
    assert.equal(/<text[^>]*fill="var\(--color-sav\)"/.test(dibujo), false);
  });

  test("en 'egresos' no hay línea de ahorro, así que tampoco su cifra", () => {
    const html = dibujar(daily({ dias: 10 }), "egresos");
    assert.equal(/fill="var\(--color-sav\)"/.test(html), false);
    assert.equal(html.includes("pulso-ahorro"), false);
  });
});

describe("contenidoDeLectura", () => {
  test("modo 'ambos' trae día, ingreso, egreso y ahorro acumulado, en ese orden", () => {
    const lineas = contenidoDeLectura(daily(), "ambos", 2);
    assert.equal(lineas.length, 4);
    assert.match(lineas[0], /Día 03/);
    assert.match(lineas[1], /Ingreso/);
    assert.match(lineas[2], /Egreso/);
    assert.match(lineas[3], /Ahorro acum\./);
  });

  test("modo 'ingresos' no muestra egreso ni ahorro acumulado", () => {
    const lineas = contenidoDeLectura(daily(), "ingresos", 0);
    assert.equal(lineas.length, 2);
    assert.match(lineas[1], /Ingreso/);
    assert.doesNotMatch(lineas.join(" "), /Egreso|Ahorro/);
  });

  test("modo 'egresos' no muestra ingreso ni ahorro acumulado", () => {
    const lineas = contenidoDeLectura(daily(), "egresos", 0);
    assert.equal(lineas.length, 2);
    assert.match(lineas[1], /Egreso/);
    assert.doesNotMatch(lineas.join(" "), /Ingreso|Ahorro/);
  });

  test("el día que muestra es el pedido, no el primero ni el último por descuido", () => {
    const lineas = contenidoDeLectura(daily({ dias: 28 }), "ambos", 27);
    assert.match(lineas[0], /Día 28/);
  });
});

describe("conectarLectura", () => {
  /** @param {number} dias los mismos que se le pasan a `conectarLectura` */
  function montarSvg(dias = 10) {
    const dom = new JSDOM(`<!doctype html><html><body></body></html>`, { pretendToBeVisual: true });
    // jsdom no implementa getBBox ni mide layout de verdad: se la
    // reemplaza por una caja de ancho fijo (220, bien ancha a
    // propósito) centrada en el `x` que el texto tenga puesto en ese
    // momento — así se puede ejercitar de verdad el recorte contra los
    // bordes del `viewBox` sin un navegador real, que es justo lo que
    // F06-T09 (segunda corrección) tiene que proteger: con un `x`
    // cerca de cualquiera de los dos bordes, una caja de ese ancho se
    // sale, tal como pasaría con la etiqueta real.
    dom.window.SVGElement.prototype.getBBox = function () {
      if (this.tagName.toLowerCase() !== "text") return { x: 10, y: 10, width: 80, height: 40 };
      const anchoFalso = 220;
      const centro = Number(this.getAttribute("x")) || 0;
      return { x: centro - anchoFalso / 2, y: 10, width: anchoFalso, height: 40 };
    };
    dom.window.SVGElement.prototype.setPointerCapture = () => {};
    const svg = dom.window.document.createElementNS("http://www.w3.org/2000/svg", "svg");
    /* EL `viewBox` DE PRUEBA TIENE QUE SER EL DE VERDAD. Desde F21-T05
       el dibujo mide `PASO` por día —18— y no un lienzo fijo de 760, así
       que un `viewBox` inventado hace que `conectarLectura` convierta un
       `clientX` a una X de otra escala y los días no coincidan con lo
       que dice `geometriaDeDias`. Se arma con la misma función que usa
       la aplicación, así que no se pueden desalinear. */
    const geo = geometriaDeDias(dias, "ambos");
    svg.setAttribute("viewBox", `0 0 ${geo.ancho} 250`);
    // getBoundingClientRect también da 0×0 en jsdom: se simula un
    // ancho real para poder convertir un clientX en una X del viewBox.
    // 1:1 con el `viewBox`, que es como se ve en un teléfono.
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: geo.ancho, height: 250 });
    dom.window.document.body.append(svg);
    return { dom, svg };
  }

  function puntero(dom, tipo, extra) {
    return new dom.window.PointerEvent(tipo, { clientX: 0, clientY: 0, pointerId: 1, bubbles: true, ...extra });
  }

  test("no rompe con un día (mes recién empezado)", () => {
    const { svg } = montarSvg(1);
    assert.doesNotThrow(() => conectarLectura(svg, daily({ dias: 1 }), "ambos"));
  });

  test("tocar y mantener quieto (sin moverse) activa la lectura recién tras el retardo", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");
    const geo = geometriaDeDias(10, "ambos");
    const xUltimo = geo.x(9);

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: xUltimo }));
    assert.equal(grupo.style.display, "none", "no aparece todavía: falta el retardo");

    t.mock.timers.tick(RETARDO_MANTENER - 1);
    assert.equal(grupo.style.display, "none", "un milisegundo antes, tampoco");

    t.mock.timers.tick(1);
    assert.equal(grupo.style.display, "", "cumplido el retardo, aparece");
    assert.match(svg.querySelector(".lectura-texto").textContent, /Día 10/);

    svg.dispatchEvent(puntero(dom, "pointerup"));
    assert.equal(grupo.style.display, "none", "se oculta al soltar");
  });

  test("moverse más del umbral antes del retardo se trata como scroll: nunca aparece", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: 0, clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER / 2);
    // Un desplazamiento horizontal franco, como el de un dedo
    // deslizando el gráfico al costado.
    svg.dispatchEvent(puntero(dom, "pointermove", { clientX: UMBRAL_MOVIMIENTO + 5, clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER); // de sobra para que el retardo original ya hubiera vencido

    assert.equal(grupo.style.display, "none", "un gesto que se movió de más nunca activa la lectura");
  });

  test("un temblor chico (menos del umbral) no cancela la espera", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: 0, clientY: 0 }));
    svg.dispatchEvent(puntero(dom, "pointermove", { clientX: UMBRAL_MOVIMIENTO - 2, clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);

    assert.equal(grupo.style.display, "", "un movimiento chico sigue contando como mantener quieto");
  });

  test("soltar antes de que se cumpla el retardo cancela la espera (nunca llega a aparecer)", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: 0, clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER / 2);
    svg.dispatchEvent(puntero(dom, "pointerup"));
    t.mock.timers.tick(RETARDO_MANTENER);

    assert.equal(grupo.style.display, "none", "soltar antes de tiempo no deja la lectura pendiente");
  });

  test("una vez activada, arrastrar sin soltar actualiza el día a medida que se mueve", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const geo = geometriaDeDias(10, "ambos");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: geo.x(0), clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);
    assert.match(svg.querySelector(".lectura-texto").textContent, /Día 01/);

    svg.dispatchEvent(puntero(dom, "pointermove", { clientX: geo.x(5), clientY: 0 }));
    assert.match(svg.querySelector(".lectura-texto").textContent, /Día 06/);
  });

  // ------------------------------------------- posición de la etiqueta
  // (F06-T09, segunda corrección: Gustavo scrolleó el gráfico hasta
  // los últimos días del mes y la etiqueta no aparecía — quedaba
  // dibujada pegada al borde izquierdo del `<svg>` entero, que con el
  // `.chart-wrap` scrolleado hacia la derecha queda fuera de lo que se
  // ve. Ahora sigue al día tocado en vez de un punto fijo.)

  test("la etiqueta queda centrada en el día tocado, no en un punto fijo del gráfico", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg(28);
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, "ambos");
    const fondo = svg.querySelector(".lectura-fondo");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: geo.x(14), clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);
    const centroDia14 = Number(fondo.getAttribute("x")) + Number(fondo.getAttribute("width")) / 2;

    svg.dispatchEvent(puntero(dom, "pointermove", { clientX: geo.x(20), clientY: 0 }));
    const centroDia20 = Number(fondo.getAttribute("x")) + Number(fondo.getAttribute("width")) / 2;

    // No tienen que coincidir: si la etiqueta estuviera fija, los dos
    // "centros" medirían lo mismo sin importar qué día se tocó.
    assert.notEqual(centroDia14.toFixed(0), centroDia20.toFixed(0));
    // Y tienen que seguir la dirección del dedo: el día 20 está más a
    // la derecha que el 14 en el gráfico.
    assert.ok(centroDia20 > centroDia14);
  });

  test("tocar el primer día no deja la etiqueta recortada por el borde izquierdo del viewBox", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg(28);
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, "ambos");
    const fondo = svg.querySelector(".lectura-fondo");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: geo.x(0), clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);

    assert.ok(Number(fondo.getAttribute("x")) >= 0, "el fondo de la etiqueta no puede arrancar en negativo");
  });

  test("tocar el último día no deja la etiqueta recortada por el borde derecho del viewBox (el bug reportado)", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg(28);
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, "ambos");
    const fondo = svg.querySelector(".lectura-fondo");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: geo.x(27), clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);

    const borde = Number(fondo.getAttribute("x")) + Number(fondo.getAttribute("width"));
    assert.ok(borde <= geo.ancho, `el fondo de la etiqueta (hasta ${borde}) no puede pasarse del ancho del gráfico (${geo.ancho})`);
  });

  test("arrastrar sin haber tocado antes (pointermove suelto) no muestra nada", () => {
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");

    svg.dispatchEvent(puntero(dom, "pointermove", { clientX: 100 }));
    assert.equal(grupo.style.display, "none");
  });
});
