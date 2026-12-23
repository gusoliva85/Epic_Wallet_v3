/* Pruebas del recorrido de ayuda · F21-T06

   Se prueba lo que no se ve mirando la pantalla: que el recorrido no
   vuelva a aparecer solo una vez que se cerró, que cada cuenta tenga
   el suyo, y que los seis planos estén completos y sin un solo color
   escrito a mano. Que el naranja esté en su sitio se verifica en el
   teléfono. */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");

function modulo(...ruta) {
  // `pathToFileURL` y no un reemplazo a mano: en Windows la ruta trae
  // barras invertidas y espacios, y los dos hay que escaparlos.
  return pathToFileURL(resolve(RAIZ, "web", "src", "js", ...ruta)).href + `?t=${Math.random()}`;
}

/** Un `localStorage` de mentira, para poder mirar qué quedó escrito. */
function almacen(inicial = {}) {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => {
      datos[k] = String(v);
    },
    removeItem: (k) => {
      delete datos[k];
    },
  };
}

describe("las diez diapositivas", () => {
  test("todas tienen vista, título, texto y un plano que existe", async () => {
    const { SLIDES } = await import(modulo("guia.js"));
    const { PLANOS } = await import(modulo("guia-planos.js"));
    assert.equal(SLIDES.length, 10);
    for (const s of SLIDES) {
      assert.ok(s.vista && s.titulo && s.texto, "falta un texto");
      assert.equal(typeof PLANOS[s.plano], "function", `plano ${s.plano}`);
    }
  });
});

describe("los planos", () => {
  test("ninguno escribe un color a mano", async () => {
    const { PLANOS } = await import(modulo("guia-planos.js"));
    for (const [nombre, dibujar] of Object.entries(PLANOS)) {
      const svg = dibujar();
      assert.match(svg, /^<svg /, `${nombre} no empieza con <svg`);
      assert.ok(!/#[0-9a-f]{3,8}\b/i.test(svg), `${nombre}: color en hexa`);
      assert.ok(!/\brgba?\(/i.test(svg), `${nombre}: color en rgb()`);
    }
  });

  test("cada uno señala UNA pieza, ni ninguna ni dos", async () => {
    const { PLANOS } = await import(modulo("guia-planos.js"));
    for (const [nombre, dibujar] of Object.entries(PLANOS)) {
      const anillos = (dibujar().match(/class="anillo"/g) ?? []).length;
      assert.equal(anillos, 1, `${nombre} tiene ${anillos} anillos`);
    }
  });
});

describe("qué abre el «?» en cada pantalla", () => {
  /* Es LA diferencia entre el «?» y el recorrido: el «?» no abre las
     ocho paradas en una, abre sólo las de esa pantalla. */

  test("Inicio abre sus cuatro: el tablero, cargar, el gráfico y las categorías", async () => {
    const { grupoDe, SLIDES } = await import(modulo("guia.js"));
    const g = grupoDe("inicio");
    assert.deepEqual(g, [0, 1, 2, 3]);
    assert.deepEqual(
      g.map((i) => SLIDES[i].vista),
      ["Inicio", "Cargar", "Inicio", "Inicio"],
    );
  });

  test("Movimientos abre sus tres: la lista y las dos de la comparación", async () => {
    const { grupoDe, SLIDES } = await import(modulo("guia.js"));
    const g = grupoDe("movimientos");
    assert.equal(g.length, 3);
    for (const i of g) assert.equal(SLIDES[i].vista, "Movimientos");
  });

  test("cada una de las otras abre la suya, y sólo la suya", async () => {
    const { grupoDe, SLIDES } = await import(modulo("guia.js"));
    for (const [seccion, vista] of [
      ["historial", "Historial"],
      ["vencimientos", "Vencimientos"],
      ["config", "Ajustes"],
    ]) {
      const g = grupoDe(seccion);
      assert.equal(g.length, 1, `${seccion} abre ${g.length} diapositivas`);
      assert.equal(SLIDES[g[0]].vista, vista);
    }
  });

  test("una sección sin grupo propio abre el recorrido entero", async () => {
    const { grupoDe, SLIDES } = await import(modulo("guia.js"));
    for (const seccion of ["inversiones", "patrimonio", "cualquiera"]) {
      assert.equal(grupoDe(seccion).length, SLIDES.length, seccion);
    }
  });

  test("ninguna diapositiva queda fuera de todos los grupos", async () => {
    const { grupoDe, SLIDES } = await import(modulo("guia.js"));
    const cubiertas = new Set(
      ["inicio", "movimientos", "historial", "vencimientos", "config"].flatMap(grupoDe),
    );
    assert.equal(cubiertas.size, SLIDES.length);
  });
});

describe("cuándo se abre solo", () => {
  test("sin sesión no se abre nunca", async () => {
    globalThis.localStorage = almacen();
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo(null), false);
  });

  test("con sesión y sin constancia, se abre", async () => {
    globalThis.localStorage = almacen();
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo({ id: "u1" }), true);
  });

  test("una vez visto NO vuelve a aparecer solo", async () => {
    globalThis.localStorage = almacen({ "epic.wallet.guia.u1": "1" });
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo({ id: "u1" }), false);
  });

  test("la constancia es por cuenta: la segunda persona ve el suyo", async () => {
    globalThis.localStorage = almacen({ "epic.wallet.guia.u1": "1" });
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo({ id: "u2" }), true);
  });

  test("con la pantalla de ingreso delante, no", async () => {
    globalThis.localStorage = almacen();
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo({ id: "u1" }, { accesoVisible: true }), false);
  });

  test("ya abierto, no se abre de nuevo", async () => {
    globalThis.localStorage = almacen();
    const { debeAbrirseSolo } = await import(modulo("guia.js"));
    assert.equal(debeAbrirseSolo({ id: "u1" }, { abierta: true }), false);
  });
});
