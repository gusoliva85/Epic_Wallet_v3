/* Pruebas de la vista Cartera · F10-T08
   Se corren con `npm test` (`node --test tests/js/*.test.mjs`).

   Misma técnica que `alta-movimiento.test.mjs` (dos hojas, POST/PUT/DELETE
   doblados) y `patrimonio.test.mjs`/`dashboard.test.mjs` (el HTML sale del
   `index.html` real, `kpi.js`/`format.js`/`estados.js`/`sheet.js` se
   importan de verdad). `GET /api/investments` trae los indicadores Y la
   tabla en una sola llamada: se dobla una sola vez.

   La cartera es información, no bitácora de gastos (decisión de
   Gustavo, 2026-10-17, revisa F10-T06): comprar, actualizar el valor y
   vender nunca tocan el ahorro del mes. Revisado 2026-10-20: no hay
   modo de valuación — "precio de compra" y "precio actual" son
   siempre el importe total de la posición, nominales es sólo
   informativo. Los criterios de aceptación de la tarea, cada uno con
   su prueba: cargar una posición y actualizar su precio actual (POST
   y PUT), el rendimiento en color según el signo (tabla y tarjeta), y
   vender pide confirmación (`window.confirm`) sin acreditar nada al
   ahorro. */

import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");
const INDEX = resolve(RAIZ, "web", "index.html");

function rutaAbsoluta(...partes) {
  return `file:///${resolve(RAIZ, "web", "src", "js", ...partes).replace(/\\/g, "/")}`;
}

const { ApiError } = await import(rutaAbsoluta("api.js"));

const ventanas = [];
after(() => {
  for (const v of ventanas) {
    try {
      v.close();
    } catch {
      /* ya cerrada */
    }
  }
});

function recortarEtiqueta(html, etiqueta, ancla) {
  const desde = html.lastIndexOf(`<${etiqueta}`, ancla);
  const hasta = html.indexOf(`</${etiqueta}>`, ancla) + `</${etiqueta}>`.length;
  return html.slice(desde, hasta);
}

function htmlDeCartera() {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf('data-vista="inversiones"');
  assert.notEqual(ancla, -1, "no se encuentra la vista Cartera en index.html");
  return recortarEtiqueta(html, "section", ancla);
}

function htmlDeHojaAlta() {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf('id="hoja-inversion"');
  assert.notEqual(
    ancla,
    -1,
    "no se encuentra la hoja de alta de inversión en index.html",
  );
  return recortarEtiqueta(html, "aside", ancla);
}

function htmlDeHojaDetalle() {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf('id="hoja-inversion-detalle"');
  assert.notEqual(
    ancla,
    -1,
    "no se encuentra la hoja de detalle de inversión en index.html",
  );
  return recortarEtiqueta(html, "aside", ancla);
}

/** Una hoja cualquiera, por id. */
function htmlDeHoja(id) {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf(`id="${id}"`);
  assert.notEqual(ancla, -1, `no se encuentra #${id} en index.html`);
  return recortarEtiqueta(html, "aside", ancla);
}

/** `#hoja-selector`, que comparten todos los selectores propios. */
function htmlDeHojaSelector() {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf('id="hoja-selector"');
  assert.notEqual(ancla, -1, "no se encuentra #hoja-selector en index.html");
  return recortarEtiqueta(html, "aside", ancla);
}

/* OJO AL REFORMATEAR `cartera.js`: los reemplazos de acá abajo son
   literales y esperan cada `import` EN UNA SOLA LINEA. Si Prettier los
   parte en varias —lo hace apenas la lista de nombres pasa el ancho—,
   el reemplazo no encuentra nada, el módulo queda pidiendo
   "./components/estados.js" sin resolver y TODA esta suite falla con
   un ERR_UNSUPPORTED_RESOLVE_REQUEST que no dice nada del formato.
   Pasó el 2026-11-28. Por eso `cartera.js` no está formateado con
   Prettier y no hay que "arreglarlo". */
async function cargarConDobles() {
  let codigo = readFileSync(
    resolve(RAIZ, "web", "src", "js", "cartera.js"),
    "utf8",
  );
  codigo = codigo
    .replace(
      'import { api, ApiError } from "./api.js";',
      `import { ApiError } from "${rutaAbsoluta("api.js")}";\n` +
        "const api = {\n" +
        "  get: (...a) => globalThis.__espia.apiGet(...a),\n" +
        "  post: (...a) => globalThis.__espia.apiPost(...a),\n" +
        "  put: (...a) => globalThis.__espia.apiPut(...a),\n" +
        "  del: (...a) => globalThis.__espia.apiDel(...a),\n" +
        "};",
    )
    .replace(
      'import { esc, fmt, fmtS, pct } from "./format.js";',
      `import { esc, fmt, fmtS, pct } from "${rutaAbsoluta("format.js")}";`,
    )
    .replace(
      'import { bloqueCargando, error as estadoError, vacio } from "./components/estados.js";',
      `import { bloqueCargando, error as estadoError, vacio } from "${rutaAbsoluta("components", "estados.js")}";`,
    )
    .replace(
      'import { tarjetaHeroe, tarjetaMetrica, pintarTarjetas, animarCifras } from "./components/kpi.js";',
      `import { tarjetaHeroe, tarjetaMetrica, pintarTarjetas, animarCifras } from "${rutaAbsoluta("components", "kpi.js")}";`,
    )
    .replace(
      'import { crearHoja } from "./components/sheet.js";',
      `import { crearHoja } from "${rutaAbsoluta("components", "sheet.js")}?t=${Math.random()}";`,
    )
    .replace(
      'import { toast } from "./components/toast.js";',
      "const toast = (...a) => globalThis.__espia.toast(...a);",
    )
    .replace(
      'import { EVENTO as EVENTO_RUTA } from "./router.js";',
      'const EVENTO_RUTA = "epic:ruta";',
    )
    // El selector propio del tipo va real (F21-T03).
    .replace(
      'import { confirmar } from "./components/confirmar.js";',
      // La hoja de confirmación propia va real: la prueba la contesta
      // tocando su botón, como lo haría un dedo.
      `import { confirmar } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "confirmar.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    )
    .replace(
      'import { crearSelector } from "./components/selector.js";',
      `import { crearSelector } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "selector.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    );

  const unico = `\n// ${Math.random()}\n`;
  const url = `data:text/javascript;base64,${Buffer.from(codigo + unico, "utf8").toString("base64")}`;
  return import(url);
}

/** Dos posiciones: una con nominales y rendimiento positivo, otra sin
 * nominales (no aplica, tipo "otro") y rendimiento negativo — cubre
 * los dos casos de "Nominales: —" y los dos signos a la vez. */
function respuestaBase() {
  return {
    indicators: {
      current_value: "1250000.00",
      total_invested: "1100000.00",
      return_amount: "150000.00",
      return_percentage: "13.6",
      position_count: 2,
    },
    positions: [
      {
        id: 1,
        symbol: "AL30",
        name: "Bonar 2030",
        investment_type: "bono",
        nominal_quantity: "732.0000",
        initial_value: "1000000.00",
        current_value: "1118151.96",
        return_amount: "118151.96",
        return_percentage: "11.8",
        active: true,
        created_at: "2026-10-17T00:00:00Z",
        updated_at: "2026-10-17T00:00:00Z",
      },
      {
        id: 2,
        symbol: "DEP",
        name: "Depósito a plazo fijo",
        investment_type: "otro",
        nominal_quantity: "0.0000",
        initial_value: "100000.00",
        current_value: "88000.00",
        return_amount: "-12000.00",
        return_percentage: "-12.0",
        active: true,
        created_at: "2026-10-17T00:00:00Z",
        updated_at: "2026-10-17T00:00:00Z",
      },
    ],
  };
}

async function montar({ apiGet, apiPost, apiPut, apiDel } = {}) {
  const dom = new JSDOM(
    `<!doctype html><html><body>${htmlDeCartera()}${htmlDeHojaAlta()}${htmlDeHojaDetalle()}` +
      `${htmlDeHojaSelector()}${htmlDeHoja("hoja-confirmar")}` +
      `<div class="fondo-hoja" id="fondo-hoja"></div></body></html>`,
    { url: "https://epic-wallet.test/#/inversiones", pretendToBeVisual: true },
  );
  ventanas.push(dom.window);

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.CustomEvent = dom.window.CustomEvent;
  globalThis.requestAnimationFrame = (fn) =>
    dom.window.requestAnimationFrame(fn);
  // Sin movimiento reducido, el conteo de cifras tarda 900ms: las
  // pruebas sólo necesitan el valor final (mismo truco que dashboard.test.mjs).
  dom.window.matchMedia = () => ({ matches: true });

  const llamadas = {
    apiGet: [],
    apiPost: [],
    apiPut: [],
    apiDel: [],
    toasts: [],
  };
  globalThis.__espia = {
    apiGet: async (...a) => {
      llamadas.apiGet.push(a);
      return (apiGet ?? (async () => structuredClone(respuestaBase())))(...a);
    },
    apiPost: async (...a) => {
      llamadas.apiPost.push(a);
      return (
        apiPost ?? (async () => structuredClone(respuestaBase().positions[0]))
      )(...a);
    },
    apiPut: async (...a) => {
      llamadas.apiPut.push(a);
      return (
        apiPut ?? (async () => structuredClone(respuestaBase().positions[0]))
      )(...a);
    },
    apiDel: async (...a) => {
      llamadas.apiDel.push(a);
      return (apiDel ?? (async () => null))(...a); // 204 sin cuerpo
    },
    toast: (...a) => llamadas.toasts.push(a),
  };

  const mod = await cargarConDobles();
  return { dom, mod, llamadas };
}

const $ = (dom, id) => dom.window.document.getElementById(id);
const esperar = (ms = 15) => new Promise((listo) => setTimeout(listo, ms));

function entrarA(dom, id) {
  dom.window.document.dispatchEvent(
    new dom.window.CustomEvent("epic:ruta", { detail: { id } }),
  );
}

function tarjeta(caja, etiqueta) {
  return [...caja.querySelectorAll(".kpi")].find(
    (t) => t.querySelector(".kpi-label")?.textContent === etiqueta,
  );
}

function cifraDe(caja, etiqueta) {
  return tarjeta(caja, etiqueta)?.querySelector(".kpi-num").textContent;
}

function filas(dom) {
  return [...$(dom, "cartera-tabla").querySelectorAll("tr[data-id]")];
}

function enviar(dom, idFormulario) {
  const form = $(dom, idFormulario);
  const evento = new dom.window.Event("submit", {
    bubbles: true,
    cancelable: true,
  });
  form.dispatchEvent(evento);
  return evento;
}

async function entrarYEsperar(dom) {
  entrarA(dom, "inversiones");
  await esperar();
}

// ===================================================================

describe("antes de entrar a Cartera", () => {
  test("no pide nada todavía", async () => {
    const { llamadas } = await montar();
    await esperar();
    assert.equal(llamadas.apiGet.length, 0);
  });
});

describe("al entrar a Cartera", () => {
  test("pide /api/investments una sola vez y pinta los tres indicadores", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);

    assert.deepEqual(llamadas.apiGet, [["/investments"]]);
    const caja = $(dom, "kpis-cartera");
    assert.equal(cifraDe(caja, "Valor de la cartera"), "$1.250.000");
    assert.equal(cifraDe(caja, "Invertido"), "$1.100.000");
    assert.equal(cifraDe(caja, "Rendimiento"), "$150.000");
  });

  test("otra ruta que no es inversiones no dispara ningún pedido", async () => {
    const { dom, llamadas } = await montar();
    entrarA(dom, "inicio");
    await esperar();
    assert.equal(llamadas.apiGet.length, 0);
  });

  test("volver a entrar pide todo de nuevo", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    entrarA(dom, "inicio");
    await esperar();
    await entrarYEsperar(dom);
    assert.equal(llamadas.apiGet.length, 2);
  });

  test("si falla el pedido, los dos paneles muestran el error con botón para reintentar", async () => {
    const { dom } = await montar({
      apiGet: async () => {
        throw new Error("red caída");
      },
    });
    await entrarYEsperar(dom);

    assert.match($(dom, "kpis-cartera").innerHTML, /No se pudo cargar/);
    assert.match($(dom, "cartera-tabla").innerHTML, /No se pudo cargar/);
    assert.ok($(dom, "kpis-cartera").querySelector("[data-reintentar]"));
  });

  test("reintentar vuelve a pedir la cartera", async () => {
    let falla = true;
    const { dom, llamadas } = await montar({
      apiGet: async () => {
        if (falla) throw new Error("red caída");
        return structuredClone(respuestaBase());
      },
    });
    await entrarYEsperar(dom);
    falla = false;

    $(dom, "kpis-cartera").querySelector("[data-reintentar]").click();
    await esperar();

    assert.equal(llamadas.apiGet.length, 2);
    assert.match(
      cifraDe($(dom, "kpis-cartera"), "Valor de la cartera"),
      /\$1\.250\.000/,
    );
  });

  test("sin posiciones, la tabla muestra el estado vacío y no una fila inventada", async () => {
    const { dom } = await montar({
      apiGet: async () => ({
        indicators: {
          current_value: "0.00",
          total_invested: "0.00",
          return_amount: "0.00",
          return_percentage: null,
          position_count: 0,
        },
        positions: [],
      }),
    });
    await entrarYEsperar(dom);

    assert.equal(filas(dom).length, 0);
    assert.match($(dom, "cartera-tabla").textContent, /Sin posiciones todavía/);
  });
});

describe("la tabla de posiciones", () => {
  test("una fila por posición, con sus nominales y valores", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);

    const [al30, dep] = filas(dom);
    assert.match(al30.textContent, /AL30/);
    assert.match(al30.textContent, /Bonar 2030/);
    assert.match(al30.textContent, /732/);

    assert.match(dep.textContent, /DEP/);
    // Sin nominales (no aplica a este tipo de posición): "—", nunca "0".
    assert.match(dep.querySelectorAll("td")[1].textContent, /^—$/);
  });

  test("el rendimiento: el monto queda neutro, sólo el porcentaje lleva el color del signo", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);

    const [al30, dep] = filas(dom);
    const celdaAl30 = al30.querySelectorAll("td")[4];
    const celdaDep = dep.querySelectorAll("td")[4];
    assert.equal(
      celdaAl30.classList.contains("amt-in"),
      false,
      "el monto no lleva color",
    );
    assert.ok(
      celdaAl30.querySelector("span").classList.contains("amt-in"),
      "el porcentaje sí: amt-in",
    );
    assert.equal(
      celdaDep.classList.contains("amt-out"),
      false,
      "el monto no lleva color",
    );
    assert.ok(
      celdaDep.querySelector("span").classList.contains("amt-out"),
      "el porcentaje sí: amt-out",
    );
  });

  test("la forma de cada tarjeta sale de la clase de dato, tambien aca", async () => {
    // La regla del sistema (F20-T05): maciza si el dato es una
    // dirección de la plata, material si es un saldo. Cartera no sabe
    // nada de eso —pide `pat` e `inc`/`egr`—, y por eso esta prueba
    // está: es la que avisa si la regla deja de valer fuera del
    // tablero de Inicio.
    const { dom } = await montar();
    await entrarYEsperar(dom);

    // Invertido es un saldo: material.
    const invertido = tarjeta($(dom, "kpis-cartera"), "Invertido");
    assert.ok(
      invertido.classList.contains("kpi-saldo"),
      "Invertido deberia ser de material",
    );
    assert.ok(!invertido.classList.contains("kpi-maciza"));

    // Rendimiento es una dirección. Positivo en respuestaBase: entra.
    const rendimiento = tarjeta($(dom, "kpis-cartera"), "Rendimiento");
    assert.ok(
      rendimiento.classList.contains("kpi-maciza"),
      "Rendimiento deberia ser maciza",
    );
    assert.ok(rendimiento.classList.contains("kpi-entra"));
    assert.ok(!rendimiento.classList.contains("kpi-sale"));
  });

  test("con la cartera entera en rojo, Rendimiento es la maciza que resta", async () => {
    const { dom } = await montar({
      apiGet: async () => {
        const r = structuredClone(respuestaBase());
        r.indicators.return_amount = "-50000.00";
        return r;
      },
    });
    await entrarYEsperar(dom);

    const rendimiento = tarjeta($(dom, "kpis-cartera"), "Rendimiento");
    assert.ok(rendimiento.classList.contains("kpi-sale"));
    assert.ok(!rendimiento.classList.contains("kpi-entra"));
  });

  test("la tarjeta héroe colorea el porcentaje de su subtítulo según el signo", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);

    const sub = tarjeta(
      $(dom, "kpis-cartera"),
      "Valor de la cartera",
    ).querySelector(".kpi-sub");
    assert.match(sub.innerHTML, /amt-in/);
    assert.match(sub.textContent, /sobre lo invertido/);
  });

  test("con rendimiento negativo, el subtítulo de la héroe usa amt-out", async () => {
    const { dom } = await montar({
      apiGet: async () => {
        const r = structuredClone(respuestaBase());
        r.indicators.return_amount = "-50000.00";
        r.indicators.return_percentage = "-4.5";
        return r;
      },
    });
    await entrarYEsperar(dom);

    const sub = tarjeta(
      $(dom, "kpis-cartera"),
      "Valor de la cartera",
    ).querySelector(".kpi-sub");
    assert.match(sub.innerHTML, /amt-out/);
  });
});

// ===================================================================
//  Alta (comprar)
// ===================================================================

describe("abrir la hoja de alta", () => {
  test("arranca limpia", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);

    $(dom, "btn-nueva-inversion").click();
    await esperar();

    assert.equal($(dom, "hoja-inversion").classList.contains("abierta"), true);
    assert.equal($(dom, "inversion-simbolo").value, "");
    assert.equal($(dom, "inversion-nominales").value, "");
    assert.equal($(dom, "inversion-precio-compra").value, "");
  });

  test("el precio de compra separa los miles; nominales no", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    $(dom, "btn-nueva-inversion").click();
    await esperar();

    const precioCompra = /** @type {HTMLInputElement} */ (
      $(dom, "inversion-precio-compra")
    );
    precioCompra.value = "150000";
    precioCompra.dispatchEvent(
      new dom.window.Event("input", { bubbles: true }),
    );
    assert.equal(precioCompra.value, "150.000");

    const nominales = /** @type {HTMLInputElement} */ (
      $(dom, "inversion-nominales")
    );
    nominales.value = "732.5";
    nominales.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    assert.equal(
      nominales.value,
      "732.5",
      "nominales no lleva el enmascarado de miles",
    );
  });

  test("falta el símbolo o el nombre: no envía nada", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    $(dom, "btn-nueva-inversion").click();
    await esperar();

    enviar(dom, "form-inversion");
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
    assert.equal($(dom, "inversion-error").hidden, false);
  });
});

describe("guardar el alta", () => {
  async function completarComun(dom) {
    $(dom, "btn-nueva-inversion").click();
    await esperar();
    $(dom, "inversion-simbolo").value = "AL30";
    $(dom, "inversion-nombre").value = "Bonar 2030";
  }

  test("manda initial_value y nominal_quantity", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await completarComun(dom);

    $(dom, "inversion-nominales").value = "732";
    $(dom, "inversion-precio-compra").value = "1118152";
    enviar(dom, "form-inversion");
    await esperar();

    assert.equal(llamadas.apiPost.length, 1);
    const [ruta, datos] = llamadas.apiPost[0];
    assert.equal(ruta, "/investments");
    assert.equal(datos.symbol, "AL30");
    assert.equal(datos.nominal_quantity, "732");
    assert.equal(datos.initial_value, "1118152.00");
  });

  test("sin nominales (no aplica), manda nominal_quantity en cero", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await completarComun(dom);

    $(dom, "inversion-precio-compra").value = "150000";
    enviar(dom, "form-inversion");
    await esperar();

    const [, datos] = llamadas.apiPost[0];
    assert.equal(datos.initial_value, "150000.00");
    assert.equal(datos.nominal_quantity, "0");
  });

  test("después de comprar: cierra la hoja, recarga la cartera y avisa — sin tocar el ahorro", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await completarComun(dom);

    $(dom, "inversion-nominales").value = "10";
    $(dom, "inversion-precio-compra").value = "100";
    enviar(dom, "form-inversion");
    await esperar();

    assert.equal($(dom, "hoja-inversion").classList.contains("abierta"), false);
    assert.equal(
      llamadas.apiGet.length,
      2,
      "recarga /api/investments después de comprar",
    );
    assert.match(llamadas.toasts[0][0], /AL30/);
  });

  test("si la API rechaza, muestra el mensaje y no cierra la hoja", async () => {
    const { dom, llamadas } = await montar({
      apiPost: async () => {
        throw new ApiError({
          code: "VALIDATION_ERROR",
          message: "Ya existe una posición con ese símbolo.",
        });
      },
    });
    await entrarYEsperar(dom);
    await completarComun(dom);
    $(dom, "inversion-nominales").value = "10";
    $(dom, "inversion-precio-compra").value = "100";

    enviar(dom, "form-inversion");
    await esperar();

    assert.equal($(dom, "hoja-inversion").classList.contains("abierta"), true);
    assert.equal(
      $(dom, "inversion-error").textContent,
      "Ya existe una posición con ese símbolo.",
    );
    assert.equal(llamadas.apiGet.length, 1, "no recarga la cartera si falló");
  });
});

// ===================================================================
//  Detalle: actualizar valor y vender
// ===================================================================

async function abrirDetalle(dom, { conClick = true } = {}) {
  const fila = filas(dom)[0]; // AL30
  if (conClick) {
    fila.click();
  } else {
    fila.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
  }
  await esperar();
}

describe("abrir el detalle de una posición", () => {
  test("un click en la fila abre la hoja con los datos de esa posición", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      true,
    );
    assert.equal($(dom, "inversion-detalle-titulo").textContent, "AL30");
    assert.equal($(dom, "inversion-detalle-sub").textContent, "Bonar 2030");
    assert.match($(dom, "inversion-detalle-kv").textContent, /Nominales/);
    assert.match($(dom, "inversion-detalle-kv").textContent, /732/);
  });

  test("Enter en la fila también abre el detalle (teclado, sin botón dentro de la celda)", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom, { conClick: false });

    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      true,
    );
  });

  test("el campo de precio actual arranca con el valor de hoy", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    assert.equal($(dom, "inversion-detalle-valor").value, "1.118.152");
  });

  test("una posición sin nominales también se puede abrir y actualizar", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    filas(dom)[1].click(); // DEP, sin nominales
    await esperar();

    assert.equal($(dom, "inversion-detalle-valor").value, "88.000");
  });

  test("en el detalle, el monto del rendimiento es neutro y sólo el porcentaje lleva color", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    const kv = $(dom, "inversion-detalle-kv");
    const filaRendimiento = [...kv.children].find((d) =>
      d.textContent.includes("Rendimiento"),
    );
    const monto = filaRendimiento.querySelector("b");
    assert.equal(
      monto.classList.contains("amt-in"),
      false,
      "el <b> que envuelve todo no lleva color",
    );
    assert.ok(
      monto.querySelector("span.amt-in"),
      "el porcentaje sí, en su propio span",
    );
  });
});

describe("actualizar el valor", () => {
  test("PUT con current_value en pesos con .00, sin tocar el ahorro", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-valor").value = "1600000";
    enviar(dom, "form-inversion-valor");
    await esperar();

    assert.equal(llamadas.apiPut.length, 1);
    assert.equal(llamadas.apiPut[0][0], "/investments/1");
    assert.deepEqual(llamadas.apiPut[0][1], { current_value: "1600000.00" });
    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      false,
    );
  });

  test("también sirve para una posición sin nominales", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    filas(dom)[1].click(); // DEP, sin nominales
    await esperar();

    $(dom, "inversion-detalle-valor").value = "95000";
    enviar(dom, "form-inversion-valor");
    await esperar();

    assert.deepEqual(llamadas.apiPut[0][1], { current_value: "95000.00" });
  });

  test("si la API rechaza, muestra el error y no cierra la hoja", async () => {
    const { dom, llamadas } = await montar({
      apiPut: async () => {
        throw new ApiError({
          code: "NOT_FOUND",
          message: "No se encontró la posición.",
        });
      },
    });
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-valor").value = "1600000";
    enviar(dom, "form-inversion-valor");
    await esperar();

    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      true,
    );
    assert.equal(
      $(dom, "inversion-detalle-error").textContent,
      "No se encontró la posición.",
    );
  });
});

/** Contesta la hoja de confirmación propia (F21-T03). Tiene que estar
 * abierta: si no preguntó, la prueba falla ahí mismo. */
async function responder(dom, si) {
  await esperar();
  assert.equal(
    $(dom, "hoja-confirmar").classList.contains("abierta"),
    true,
    "tenía que preguntar antes de hacer nada",
  );
  $(dom, si ? "confirmar-si" : "confirmar-no").click();
  await esperar();
}

describe("vender (Regla 10: pide confirmación)", () => {
  test("sin confirmar, no borra nada", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-vender").click();
    await responder(dom, false);

    assert.equal(llamadas.apiDel.length, 0);
    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      true,
    );
  });

  test("confirmado: vende, cierra la hoja, recarga la cartera y avisa — sin acreditar nada al ahorro", async () => {
    const { dom, llamadas } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-vender").click();
    await responder(dom, true);

    assert.deepEqual(llamadas.apiDel[0], ["/investments/1"]);
    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      false,
    );
    assert.equal(
      llamadas.apiGet.length,
      2,
      "recarga la cartera después de vender",
    );
    assert.match(llamadas.toasts[0][0], /AL30/);
    assert.match(llamadas.toasts[0][0], /vendida/i);
  });

  test("la confirmación dice qué pasa con la plata y no promete acreditar el ahorro", async () => {
    const { dom } = await montar();
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-vender").click();
    await esperar();

    const texto =
      $(dom, "hoja-confirmar-titulo").textContent +
      " " +
      $(dom, "confirmar-cuerpo").textContent +
      " " +
      $(dom, "confirmar-detalle").textContent;
    assert.match(texto, /AL30/, "dice qué posición se vende");
    assert.doesNotMatch(texto, /se acredita al ahorro/i);
    assert.match(texto, /No se acredita nada al ahorro/i);
    assert.match(texto, /cargala como ingreso/i, "dice qué hacer con la plata");
    // El botón peligroso no se llama «Aceptar»: dice qué hace.
    assert.equal($(dom, "confirmar-si").textContent, "Vender");

    $(dom, "confirmar-no").click();
    await esperar();
  });

  test("si la API rechaza, avisa con un toast de error y no cierra la hoja", async () => {
    const { dom, llamadas } = await montar({
      apiDel: async () => {
        throw new ApiError({
          code: "NOT_FOUND",
          message: "No se encontró la posición.",
        });
      },
    });
    await entrarYEsperar(dom);
    await abrirDetalle(dom);

    $(dom, "inversion-detalle-vender").click();
    await responder(dom, true);

    assert.equal(
      $(dom, "hoja-inversion-detalle").classList.contains("abierta"),
      true,
    );
    assert.deepEqual(llamadas.toasts[0][1], { severidad: "crit" });
  });
});
