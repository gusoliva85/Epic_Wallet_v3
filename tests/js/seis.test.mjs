/* Pruebas del gráfico de los últimos seis meses · F06-T05, mudado a
   Historial y simplificado a sólo barras el 2026-10-17.
   Referencia: 01_Documento_General.md §14 · 02_Documento_Tecnico.md §14.2

   Los criterios de aceptación de la tarea, cada uno con su prueba:
   con menos de seis meses cargados muestra los que hay sin huecos
   falsos, y (la parte que de verdad puede fallar en silencio) un
   ahorro negativo se dibuja como negativo — nunca clavado en cero ni
   mostrado como si fuera positivo. */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { dibujar } from "../../web/src/js/charts/seis.js";

function mes({ year = 2026, month = 10, label = "Octubre 2026", income = "500000.00", expense = "300000.00", saving = "200000.00", saving_rate = "40.0" }) {
  return { year, month, label, income, expense, saving, saving_rate };
}

describe("con menos de seis meses", () => {
  test("dibuja sólo los que hay, sin completar con meses falsos", () => {
    const meses = [mes({ month: 9, label: "Sep" }), mes({ month: 10, label: "Oct" })];
    const svg = dibujar(meses);
    // Dos meses, tres barras cada uno (ingreso/egreso/ahorro, todas
    // con valor en el fixture) = 6 barras, ni una más.
    assert.equal((svg.match(/class="bar"/g) || []).length, 6);
  });

  test("con un solo mes tampoco rompe", () => {
    assert.doesNotThrow(() => dibujar([mes({})]));
  });
});

describe("un mes con los tres valores en cero", () => {
  test("no dibuja ninguna barra ese mes", () => {
    const meses = [mes({ income: "0.00", expense: "0.00", saving: "0.00" })];
    const svg = dibujar(meses);
    assert.equal((svg.match(/class="bar"/g) || []).length, 0);
  });
});

describe("un mes con ahorro negativo (se gastó más de lo que entró)", () => {
  test("dibuja su barra, no la esconde", () => {
    const meses = [mes({ income: "0.00", expense: "0.00", saving: "-150000.00" })];
    const svg = dibujar(meses);
    assert.equal((svg.match(/class="bar"/g) || []).length, 1);
  });

  /* Las dos pruebas de abajo miran el trazo de la barra. Las `y` de un
     `<path>` crecen HACIA ABAJO: una `y` más chica está más arriba. */

  function trazosDeBarra(svg) {
    return [...svg.matchAll(/class="bar" d="([^"]+)"/g)].map((m) => {
      const d = m[1];
      // Todos los pares `x y` del trazo, para quedarse con el alto que
      // ocupa y con dónde están las curvas.
      const ys = [...d.matchAll(/[ML Q]\s*[\d.]+ ([\d.]+)/g)].map((p) => Number(p[1]));
      const curvas = [...d.matchAll(/Q[\d.]+ ([\d.]+)/g)].map((p) => Number(p[1]));
      return { arranque: Number(d.match(/^M[\d.]+ ([\d.]+)/)[1]), ys, curvas };
    });
  }

  test("la barra negativa crece desde el cero hacia abajo, no desde arriba", () => {
    /* Las dos barras NACEN en la línea del cero —ésa es la que
       comparten— y crecen para lados opuestos: la positiva hacia
       arriba (`y` más chicas) y la negativa hacia abajo (`y` más
       grandes). Ingreso y egreso en cero para aislar la de ahorro,
       una por mes. */
    const meses = [
      mes({ month: 9, income: "0.00", expense: "0.00", saving: "500000.00" }),
      mes({ month: 10, income: "0.00", expense: "0.00", saving: "-50000.00" }),
    ];
    const [positiva, negativa] = trazosDeBarra(dibujar(meses));

    assert.equal(
      positiva.arranque.toFixed(0),
      negativa.arranque.toFixed(0),
      "las dos tienen que nacer en la misma línea: el cero",
    );
    assert.ok(
      Math.min(...positiva.ys) < positiva.arranque,
      "la positiva tiene que subir por encima del cero",
    );
    assert.ok(
      Math.max(...negativa.ys) > negativa.arranque,
      "la negativa tiene que bajar por debajo del cero",
    );
  });

  test("la punta redondeada va del lado que crece", () => {
    /* La curva de una barra está en su PUNTA, nunca contra el eje: la
       positiva se redondea arriba y la negativa abajo. Hasta F20-T16
       las dos se dibujaban igual y la negativa salía con la curva
       pegada al cero y el corte recto en la punta. */
    const meses = [
      mes({ month: 9, income: "0.00", expense: "0.00", saving: "500000.00" }),
      mes({ month: 10, income: "0.00", expense: "0.00", saving: "-500000.00" }),
    ];
    const [positiva, negativa] = trazosDeBarra(dibujar(meses));

    assert.equal(
      Math.max(...positiva.curvas).toFixed(0),
      Math.min(...positiva.ys).toFixed(0),
      "la positiva tiene que curvarse en su borde de arriba",
    );
    assert.equal(
      Math.min(...negativa.curvas).toFixed(0),
      Math.max(...negativa.ys).toFixed(0),
      "la negativa tiene que curvarse en su borde de abajo",
    );
  });
});

describe("alineación a la derecha (pedido de Gustavo, 2026-10-17)", () => {
  // Ingreso y egreso en cero para que cada mes dibuje una sola barra
  // (la de ahorro) y sea fácil ubicarla en el SVG por su coordenada.
  function mesAislado(month, saving) {
    return mes({ month, income: "0.00", expense: "0.00", saving });
  }
  function posicionesDe(svg) {
    return [...svg.matchAll(/class="bar" d="M([\d.]+)/g)].map((m) => Number(m[1]));
  }

  test("el mes más nuevo cae en el mismo lugar, con seis meses o con menos", () => {
    const conSeis = dibujar([5, 6, 7, 8, 9, 10].map((m) => mesAislado(m, "100000.00")));
    const conDos = dibujar([mesAislado(9, "100000.00"), mesAislado(10, "100000.00")]);

    assert.equal(posicionesDe(conDos).at(-1), posicionesDe(conSeis).at(-1));
  });

  test("con menos meses, el hueco entre uno y el siguiente no se agranda", () => {
    const conSeis = posicionesDe(dibujar([5, 6, 7, 8, 9, 10].map((m) => mesAislado(m, "100000.00"))));
    const conDos = posicionesDe(dibujar([mesAislado(9, "100000.00"), mesAislado(10, "100000.00")]));

    const huecoConSeis = conSeis[1] - conSeis[0];
    const huecoConDos = conDos[1] - conDos[0];
    // Antes el hueco crecía a medida que había menos meses (se repartía
    // todo el ancho entre menos barras); ahora tiene que ser el mismo.
    assert.ok(Math.abs(huecoConDos - huecoConSeis) < 1, `${huecoConDos} tendría que ser igual a ${huecoConSeis}`);
  });
});

describe("las etiquetas del eje", () => {
  test("mes abreviado y año, todas visibles (hasta seis, nunca se amontonan)", () => {
    // "Oct 26", no "Octubre 26". Gustavo lo había pedido completo
    // (F06-T05) cuando el gráfico se desplazaba de costado y cada mes
    // tenía lugar de sobra. Desde F20-T02 entra entero en la pantalla:
    // seis nombres completos en 215 px se montan unos sobre otros. El
    // nombre completo sigue estando en el pie de cifras.
    const meses = [8, 9, 10].map((month) => mes({ month, year: 2026 }));
    const svg = dibujar(meses);
    const etiquetas = [...svg.matchAll(/class="axis-t"[^>]*>([^<]+)</g)].map((m) => m[1]);
    assert.equal(etiquetas.length, 3);
    assert.deepEqual(etiquetas, ["Ago 26", "Sep 26", "Oct 26"]);
  });
});
