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

// El ancho del dibujo EN UNIDADES, que es lo que recibe
// `geometriaDeDias` desde F21-T05: antes recibía el modo, que ya no
// cambia el ancho —el eje de valores salió afuera del dibujo—.
const ANCHO_UNIDADES = 624;

describe("geometriaDeDias", () => {
  test("x(i) ubica el día i al medio de su franja, de izquierda a derecha", () => {
    const geo = geometriaDeDias(4, ANCHO_UNIDADES);
    const xs = [0, 1, 2, 3].map(geo.x);
    assert.ok(xs[0] < xs[1] && xs[1] < xs[2] && xs[2] < xs[3], "los días tienen que ir en orden");
  });

  test("indiceDesdeX es la inversa de x(i): tocar el centro de un día da ESE día", () => {
    const geo = geometriaDeDias(10, ANCHO_UNIDADES);
    for (let i = 0; i < 10; i++) {
      assert.equal(geo.indiceDesdeX(geo.x(i)), i, `falló para el día ${i}`);
    }
  });

  test("una X antes del primer día o después del último se clava en los extremos, no rompe", () => {
    const geo = geometriaDeDias(5, ANCHO_UNIDADES);
    assert.equal(geo.indiceDesdeX(-1000), 0);
    assert.equal(geo.indiceDesdeX(1e6), 4);
  });

  test("un dibujo más ancho reparte los mismos días más separados", () => {
    const angosto = geometriaDeDias(10, 300);
    const ancho = geometriaDeDias(10, ANCHO_UNIDADES);
    // Es lo que hace que un mes recién empezado entre en la tarjeta y
    // uno completo se desplace: el ancho manda, los días se reparten.
    assert.ok(ancho.x(9) > angosto.x(9));
    assert.equal(ancho.indiceDesdeX(ancho.x(9)), 9);
    assert.equal(angosto.indiceDesdeX(angosto.x(9)), 9);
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
  function montarSvg() {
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
    svg.setAttribute("viewBox", `0 0 ${ANCHO_UNIDADES} 285`);
    // getBoundingClientRect también da 0×0 en jsdom: se simula un
    // ancho real para poder convertir un clientX en una X del viewBox.
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: ANCHO_UNIDADES, height: 285 });
    dom.window.document.body.append(svg);
    return { dom, svg };
  }

  function puntero(dom, tipo, extra) {
    return new dom.window.PointerEvent(tipo, { clientX: 0, clientY: 0, pointerId: 1, bubbles: true, ...extra });
  }

  test("no rompe con un día (mes recién empezado)", () => {
    const { svg } = montarSvg();
    assert.doesNotThrow(() => conectarLectura(svg, daily({ dias: 1 }), "ambos"));
  });

  test("tocar y mantener quieto (sin moverse) activa la lectura recién tras el retardo", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 10 }), "ambos");
    const grupo = svg.querySelector(".lectura");
    const geo = geometriaDeDias(10, ANCHO_UNIDADES);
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
    const geo = geometriaDeDias(10, ANCHO_UNIDADES);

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
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, ANCHO_UNIDADES);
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
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, ANCHO_UNIDADES);
    const fondo = svg.querySelector(".lectura-fondo");

    svg.dispatchEvent(puntero(dom, "pointerdown", { clientX: geo.x(0), clientY: 0 }));
    t.mock.timers.tick(RETARDO_MANTENER);

    assert.ok(Number(fondo.getAttribute("x")) >= 0, "el fondo de la etiqueta no puede arrancar en negativo");
  });

  test("tocar el último día no deja la etiqueta recortada por el borde derecho del viewBox (el bug reportado)", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { dom, svg } = montarSvg();
    conectarLectura(svg, daily({ dias: 28 }), "ambos");
    const geo = geometriaDeDias(28, ANCHO_UNIDADES);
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

/* ===================================================================
   F23-T04 · Ancho fijo por día, y el mes completado

   Gustavo, 2026-12-09, mirando el gráfico en el teléfono: el margen
   izquierdo era casi el doble que el derecho, y las barras se achicaban
   cada vez que se sumaba un día.

   Lo segundo pasaba porque el dibujo SE ESTIRABA para llenar la
   tarjeta: con 9 días cada día medía 27,3 px y con 10 medía 26. Ahora
   cada día mide siempre lo mismo y las franjas de los días que todavía
   no pasaron quedan reservadas hasta llenar la tarjeta, así que no hay
   ni huecos ni barras que cambien de ancho. Eligió esta de tres
   versiones del mockup 20.

   Lo que se prueba acá es lo que NO se ve mirando una pantalla: que el
   ancho no dependa del día del mes, y que no se invente un día que el
   mes no tiene. =================================================== */
describe("diario · ancho fijo y mes completado (F23-T04)", () => {
  const mes = (n) => {
    const d = { income: [], expense: [], saving_cumulative: [] };
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const ing = i === 0 ? 4000000 : 0;
      const eg = i === 0 ? 0 : 150000;
      acc += ing - eg;
      d.income.push(ing.toFixed(2));
      d.expense.push(eg.toFixed(2));
      d.saving_cumulative.push(acc.toFixed(2));
    }
    return d;
  };
  // El ancho DEL DIBUJO, no el del eje: los dos llevan `width` en
  // línea y el del eje va primero.
  const anchoDe = (svg) =>
    Number(svg.match(/trazo-diario[^>]*?style="width:([\d.]+)px/)[1]);
  const franjas = (svg) =>
    Number(svg.match(/data-ranuras="(\d+)"/)?.[1] ?? 0);
  const CAJA = 306; // lo que mide por dentro el .chart-wrap en 390 px

  test("cada día mide lo mismo, venga el día del mes que venga", () => {
    // Es el pedido, y es lo que antes no pasaba: 61,5 px el día 4,
    // 27,3 el día 9, 26 el día 10.
    const anchoPorDia = [];
    for (const n of [1, 3, 9, 10, 18, 20, 31]) {
      const svg = dibujar(mes(n), "ambos", CAJA, 31);
      const ranuras = franjas(svg) || n;
      anchoPorDia.push(anchoDe(svg) / ranuras);
    }
    assert.deepEqual(new Set(anchoPorDia), new Set([26]));
  });

  test("siempre se ve la misma cantidad de días sin arrastrar", () => {
    // "Si estamos en el día 18 se va a ver desde el 09 al 18"
    // (Gustavo, 2026-12-09). A 390 px entran diez franjas enteras.
    const visibles = (n) => {
      const svg = dibujar(mes(n), "ambos", CAJA, 31);
      const ranuras = franjas(svg) || n;
      return Math.min(ranuras, Math.floor((CAJA - 45) / 26));
    };
    assert.equal(visibles(3), 10);
    assert.equal(visibles(18), 10);
    assert.equal(visibles(31), 10);
  });

  test("a principio de mes reserva franjas, pero no dibuja barras de más", () => {
    const svg = dibujar(mes(4), "ambos", CAJA, 31);
    assert.ok(franjas(svg) > 4, "tiene que reservar los días que faltan");
    // Una barra por día con plata y ni una más: el día 1 tiene ingreso
    // y los otros tres egreso.
    assert.equal(svg.match(/class="bar"/g).length, 4);
    // Y el dibujo llena la tarjeta en vez de dejar medio hueco.
    assert.ok(anchoDe(svg) > CAJA - 45 - 26);
  });

  test("NUNCA se inventa un día que el mes no tiene", () => {
    // El borde que casi se escapa: en una pantalla ancha el dibujo
    // reservaría más franjas de las que el mes tiene.
    assert.equal(franjas(dibujar(mes(3), "ambos", 1400, 30)) || 3, 30);
    assert.equal(franjas(dibujar(mes(3), "ambos", 1400, 28)) || 3, 28);
    // Y un mes entero no reserva ni una de más.
    assert.equal(franjas(dibujar(mes(31), "ambos", 1400, 31)) || 31, 31);
  });

  test("el eje se mide contra su etiqueta, no contra una constante", () => {
    const ancho = (s) =>
      Number(s.match(/eje-diario[^>]*style="width:(\d+)px/)[1]);
    const chico = dibujar(mes(9), "ambos", CAJA, 31);
    const grande = dibujar(
      { ...mes(9), income: mes(9).income.map((_, i) => (i ? "0.00" : "150000000.00")) },
      "ambos",
      CAJA,
      31,
    );
    // Con `$1,00M` el eje es más angosto que los 60 px fijos de antes
    // —de ahí sale el margen que Gustavo marcó—, y con `$150,0M` crece
    // solo en vez de comerse la etiqueta.
    assert.ok(ancho(chico) < 60, `el eje chico mide ${ancho(chico)}`);
    assert.ok(ancho(grande) > ancho(chico), "con cifras más largas el eje crece");
  });
});
