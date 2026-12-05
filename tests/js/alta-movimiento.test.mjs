/* Pruebas del alta rápida de movimiento · F04-T09
   Se corren con `npm test` (`node --test tests/js/*.test.mjs`).

   Mismo técnica que `config-categorias.test.mjs`: el HTML sale del
   `index.html` real, se doblan `api` (get/post), `toast` e
   `invalidarMeses` —lo que hay que controlar para simular el servidor
   sin red de verdad—, y se importan reales `ApiError` (para que
   `e instanceof ApiError` siga siendo la misma clase que usa el
   módulo), `esc` y `crearHoja` (la misma hoja que prueba
   `sheet.test.mjs`).

   Los criterios de aceptación de la tarea, cada uno con su prueba: el
   teclado numérico del importe (el atributo, no el teclado real, que
   jsdom no puede mostrar), un importe vacío o en cero no deja enviar,
   y los indicadores —hoy, la barra de mes vía `invalidarMeses` y el
   toast con los totales— cambian al guardar. */

import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");
const INDEX = resolve(RAIZ, "web", "index.html");

const { ApiError } = await import(
  `file:///${resolve(RAIZ, "web", "src", "js", "api.js").replace(/\\/g, "/")}`
);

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

/** Hoy en América/Argentina/Buenos_Aires, formato AAAA-MM-DD — el
 * mismo cálculo que hace el módulo, para comparar contra lo que puso
 * en el campo de fecha. */
const FORMATO_FECHA_ARG = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const HOY = FORMATO_FECHA_ARG.format(new Date());

function htmlDelBoton() {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf('id="btn-nuevo"');
  assert.notEqual(ancla, -1, "no se encuentra el botón #btn-nuevo en index.html");
  const desde = html.lastIndexOf("<button", ancla);
  const hasta = html.indexOf("</button>", ancla) + "</button>".length;
  return html.slice(desde, hasta);
}

/** Una hoja, recortada del mismo `index.html` que se publica. */
function htmlDeLaHoja(id = "hoja-movimiento") {
  const html = readFileSync(INDEX, "utf8");
  const ancla = html.indexOf(`id="${id}"`);
  assert.notEqual(ancla, -1, `no se encuentra #${id} en index.html`);
  const desde = html.lastIndexOf("<aside", ancla);
  const hasta = html.indexOf("</aside>", ancla) + "</aside>".length;
  return html.slice(desde, hasta);
}

async function cargarConDobles() {
  let codigo = readFileSync(resolve(RAIZ, "web", "src", "js", "alta-movimiento.js"), "utf8");
  codigo = codigo
    .replace(
      'import { api, ApiError } from "./api.js";',
      `import { ApiError } from "file:///${resolve(RAIZ, "web", "src", "js", "api.js").replace(/\\/g, "/")}";\n` +
        "const api = {\n" +
        "  get: (...a) => globalThis.__espia.apiGet(...a),\n" +
        "  post: (...a) => globalThis.__espia.apiPost(...a),\n" +
        "  put: (...a) => globalThis.__espia.apiPut(...a),\n" +
        "  del: (...a) => globalThis.__espia.apiDel(...a),\n" +
        "};",
    )
    .replace(
      'import { esc } from "./format.js";',
      `import { esc } from "file:///${resolve(RAIZ, "web", "src", "js", "format.js").replace(/\\/g, "/")}";`,
    )
    .replace(
      'import { toast } from "./components/toast.js";',
      "const toast = (...a) => globalThis.__espia.toast(...a);",
    )
    .replace(
      'import { activar } from "./components/switch.js";',
      // `?t=` para que cada prueba tenga su propia instancia, atada a
      // su propio `document`.
      `import { activar } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "switch.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    )
    .replace(
      'import { crearHoja } from "./components/sheet.js";',
      `import { crearHoja } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "sheet.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    )
    .replace(
      'import { crearSelector } from "./components/selector.js";',
      `import { crearSelector } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "selector.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    )
    .replace(
      'import { crearFecha } from "./components/fecha.js";',
      `import { crearFecha } from "file:///${resolve(RAIZ, "web", "src", "js", "components", "fecha.js").replace(/\\/g, "/")}?t=${Math.random()}";`,
    )
    .replace(
      'import { iconoDeCategoria } from "./categorias-iconos.js";',
      `import { iconoDeCategoria } from "file:///${resolve(RAIZ, "web", "src", "js", "categorias-iconos.js").replace(/\\/g, "/")}";`,
    )
    .replace(
      // La hoja de categoría es de otro módulo y de otra pantalla: acá
      // sólo se mira QUE SE PIDA abrirla, con qué nombre y qué tipo, y
      // se simula la categoría que vuelve.
      'import { abrirAltaDeCategoria } from "./config-categorias.js";',
      "const abrirAltaDeCategoria = (...a) => globalThis.__espia.abrirAltaDeCategoria(...a);",
    )
    .replace(
      'import { invalidarMeses } from "./cache-meses.js";',
      "const invalidarMeses = (...a) => globalThis.__espia.invalidarMeses(...a);",
    )
    .replace(
      'import { categorias as categoriasCacheadas, activas as activasCacheadas } from "./cache-categorias.js";',
      // Misma forma que la caché de verdad (cache-categorias.js,
      // probada aparte en cache-categorias.test.mjs): un solo pedido a
      // /categories, compartido; "activas" se filtra en el cliente a
      // partir de esa misma lista, sin pedido propio.
      "let __catPromesa = null;\n" +
        "function categoriasCacheadas() {\n" +
        '  if (!__catPromesa) __catPromesa = globalThis.__espia.apiGet("/categories");\n' +
        "  return __catPromesa;\n" +
        "}\n" +
        "async function activasCacheadas() {\n" +
        "  return (await categoriasCacheadas()).filter((c) => c.active);\n" +
        "}",
    );

  const unico = `\n// ${Math.random()}\n`;
  const url = `data:text/javascript;base64,${Buffer.from(codigo + unico, "utf8").toString("base64")}`;
  return import(url);
}

const CATEGORIAS_DE_PRUEBA = [
  { id: 1, name: "Sueldo", type: "income", active: true },
  { id: 2, name: "Alquiler", type: "expense", active: true },
  { id: 3, name: "Gas", type: "expense", active: true },
  { id: 4, name: "Gimnasio viejo", type: "expense", active: false },
];

/**
 * Monta el botón flotante y la hoja, y carga `alta-movimiento.js` con dobles.
 *
 * @param {object} opciones
 * @param {(path:string)=>Promise<object[]>} [opciones.apiGet]
 * @param {(path:string, datos:object)=>Promise<object>} [opciones.apiPost]
 * @param {(path:string, datos:object)=>Promise<object>} [opciones.apiPut]
 * @param {(path:string)=>Promise<null>} [opciones.apiDel]
 */
async function montar({
  // Un solo pedido a /categories, activas e inactivas: el alta
  // filtra las activas en el cliente (cache-categorias.js).
  apiGet = async () => structuredClone(CATEGORIAS_DE_PRUEBA),
  apiPost = async () => ({ transaction: {}, month_totals: {} }),
  apiPut = async () => ({ transaction: {}, month_totals: {} }),
  apiDel = async () => null,
  abrirAltaDeCategoria = null,
} = {}) {
  const dom = new JSDOM(
    // `#hoja-selector` va montada de verdad y no doblada: el selector
    // propio de la categoría (F21-T03) es lo que se está probando
    // cuando se elige una, igual que la hoja del alta.
    `<!doctype html><html><body>${htmlDelBoton()}${htmlDeLaHoja()}` +
      `${htmlDeLaHoja("hoja-selector")}` +
      `<div class="fondo-hoja" id="fondo-hoja"></div></body></html>`,
    { url: "https://epic-wallet.test/#/inicio", pretendToBeVisual: true },
  );
  ventanas.push(dom.window);

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.CustomEvent = dom.window.CustomEvent;

  const llamadas = {
    apiGet: [],
    apiPost: [],
    apiPut: [],
    apiDel: [],
    toasts: [],
    altasDeCategoria: [],
    invalidaciones: 0,
  };
  globalThis.__espia = {
    apiGet: async (...a) => {
      llamadas.apiGet.push(a);
      return apiGet(...a);
    },
    apiPost: async (...a) => {
      llamadas.apiPost.push(a);
      return apiPost(...a);
    },
    apiPut: async (...a) => {
      llamadas.apiPut.push(a);
      return apiPut(...a);
    },
    apiDel: async (...a) => {
      llamadas.apiDel.push(a);
      return apiDel(...a);
    },
    toast: (...a) => llamadas.toasts.push(a),
    // Por defecto no crea nada: la prueba que lo necesita pasa su
    // propia versión por `opciones.abrirAltaDeCategoria`.
    abrirAltaDeCategoria: (...a) => {
      llamadas.altasDeCategoria.push(a);
      return abrirAltaDeCategoria?.(...a) ?? true;
    },
    invalidarMeses: () => {
      llamadas.invalidaciones++;
    },
  };

  const mod = await cargarConDobles();
  return { dom, mod, llamadas };
}

const $ = (dom, id) => dom.window.document.getElementById(id);
const esperar = (ms = 10) => new Promise((listo) => setTimeout(listo, ms));

function enviar(dom) {
  const form = $(dom, "form-movimiento");
  const evento = new dom.window.Event("submit", { bubbles: true, cancelable: true });
  form.dispatchEvent(evento);
  return evento;
}

function abrir(dom) {
  $(dom, "btn-nuevo").click();
}

/* --- los dos controles propios de F21-T03 ---------------------------
   La categoría ya no es un `<select>`: es un botón que abre
   `#hoja-selector` con las opciones como filas. Elegir una es "tocar
   el botón, tocar la fila", y es así como lo prueban estas funciones:
   leyendo el DOM que ve la persona, no un `.value`. */

/** Abre el selector de categoría. */
async function abrirSelector(dom) {
  $(dom, "movimiento-categoria").click();
  await esperar();
}

/** Los nombres que ofrece el selector, en orden y sin la fila «Nueva». */
function opcionesVisibles(dom) {
  return [
    ...dom.window.document.querySelectorAll("#selector-lista .sel-row:not(.sel-nueva) b"),
  ].map((b) => b.textContent);
}

/** Lo que muestra el botón cerrado. */
function categoriaEnPantalla(dom) {
  return $(dom, "movimiento-categoria").querySelector(".combo-txt")?.textContent ?? "";
}

/** Abre el selector y elige la categoría que se llama así. */
async function elegirCategoria(dom, nombre) {
  await abrirSelector(dom);
  const fila = [...dom.window.document.querySelectorAll("#selector-lista .sel-row")].find(
    (f) => f.querySelector("b")?.textContent === nombre,
  );
  assert.ok(fila, `no aparece la categoría «${nombre}» en el selector`);
  fila.click();
  await esperar();
}

/** La rejilla de fecha, con «Otro día» ya desplegado. */
function rejillaDeFecha(dom) {
  const caja = $(dom, "movimiento-fecha");
  if (!caja.querySelector(".dias")) caja.querySelector('[data-f="otro"]').click();
  return caja;
}

// ===================================================================

describe("abrir la hoja", () => {
  test("Egreso elegido y la fecha de hoy, de entrada", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    const hoja = $(dom, "hoja-movimiento");
    assert.equal(hoja.classList.contains("abierta"), true);
    assert.equal(
      hoja.querySelector('[data-tipo="expense"]').classList.contains("activa"),
      true,
    );
    // La fecha ya está en hoy y la rejilla cerrada: el caso normal son
    // cero toques en este control.
    const fecha = $(dom, "movimiento-fecha");
    assert.equal(fecha.querySelector('[data-f="hoy"]').getAttribute("aria-pressed"), "true");
    assert.equal(fecha.querySelector(".dias"), null, "la rejilla arranca cerrada");
  });

  test("la rejilla de fecha no ofrece un día futuro (General §12.1)", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    const caja = rejillaDeFecha(dom);
    const dias = [...caja.querySelectorAll(".dias button")];
    const hoy = Number(HOY.slice(8, 10));

    assert.equal(dias[hoy - 1].disabled, false, "hoy sí se puede elegir");
    for (const b of dias.slice(hoy)) {
      assert.equal(b.disabled, true, `el día ${b.textContent} es futuro y va apagado`);
    }
    assert.equal(
      caja.querySelector('[data-mes="1"]').disabled,
      true,
      "en el mes de hoy no hay mes siguiente",
    );
  });

  test("el importe abre en teclado numérico, sin punto decimal", async () => {
    // `type="text"` y no `type="number"`: es lo que permite mostrar el
    // "." de miles mientras se escribe (un campo numérico nativo no
    // lo deja). `inputmode="numeric"` igual da el teclado numérico, y
    // sin el punto decimal que "decimal" sí ofrecería — acá no hacen
    // falta los centavos.
    const { dom } = await montar();
    await esperar();
    const campo = $(dom, "movimiento-importe");
    assert.equal(campo.getAttribute("type"), "text");
    assert.equal(campo.getAttribute("inputmode"), "numeric");
  });

  test("al escribir, separa los miles con punto y no deja decimales", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    const campo = /** @type {HTMLInputElement} */ ($(dom, "movimiento-importe"));
    campo.value = "1500000";
    campo.dispatchEvent(new dom.window.Event("input", { bubbles: true }));

    assert.equal(campo.value, "1.500.000");
  });

  test("letras y un punto decimal se descartan solos, sólo quedan los dígitos", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    const campo = /** @type {HTMLInputElement} */ ($(dom, "movimiento-importe"));
    campo.value = "1a5b00.50";
    campo.dispatchEvent(new dom.window.Event("input", { bubbles: true }));

    assert.equal(campo.value, "150.050");
  });

  test("pide las categorías la primera vez que se abre, y filtra las activas en el cliente", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    assert.deepEqual(llamadas.apiGet[0], ["/categories"]);

    await abrirSelector(dom);
    assert.deepEqual(
      opcionesVisibles(dom),
      ["Alquiler", "Gas"],
      "por defecto, sólo las activas de egreso",
    );
  });

  test("abrir, cerrar y abrir de nuevo no vuelve a pedir las categorías", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom); // abre
    await esperar();
    abrir(dom); // cierra (el disparador alterna)
    await esperar();
    abrir(dom); // abre otra vez
    await esperar();

    assert.equal(llamadas.apiGet.length, 1);
  });

  test("cambiar a Ingreso filtra la categoría por tipo", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "hoja-movimiento").querySelector('[data-tipo="income"]').click();

    await abrirSelector(dom);
    assert.deepEqual(opcionesVisibles(dom), ["Sueldo"]);
  });
});

// ===================================================================

describe("«Nueva categoría» sin salir del alta", () => {
  /* Pedido textual de Gustavo al elegir el mockup: «me gusta la idea
     de que se pueda crear una categoría ahí mismo». Lo que importa de
     esta prueba es que el importe que ya se escribió NO se pierde. */

  test("la última fila del selector es «Nueva categoría»", async () => {
    const { dom } = await montar();
    await esperar();
    abrir(dom);
    await esperar();
    await abrirSelector(dom);

    const filas = [...dom.window.document.querySelectorAll("#selector-lista .sel-row")];
    assert.equal(filas.at(-1).querySelector("b").textContent, "Nueva categoría");
    assert.ok(filas.at(-1).hasAttribute("data-nueva"));
  });

  test("se lleva lo escrito en el buscador como nombre, y el tipo del alta", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();
    $(dom, "hoja-movimiento").querySelector('[data-tipo="income"]').click();
    await abrirSelector(dom);

    // El buscador aparece desde once opciones; con tres no está, así
    // que se escribe igual a través del control: lo que la prueba
    // verifica es el pasamanos, no si el campo se ve.
    const campo = $(dom, "selector-buscar");
    campo.value = "Aguinaldo";
    campo.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    await esperar();

    // Sin resultados, la fila ofrece crear eso mismo.
    const nueva = dom.window.document.querySelector("#selector-lista [data-nueva] b");
    assert.equal(nueva.textContent, "Crear «Aguinaldo»");
    nueva.closest(".sel-row").click();
    await esperar();

    assert.equal(llamadas.altasDeCategoria.length, 1);
    const [pedido] = llamadas.altasDeCategoria[0];
    assert.equal(pedido.nombre, "Aguinaldo");
    assert.equal(pedido.tipo, "income");
  });

  test("al crearla queda elegida, y el importe escrito sigue ahí", async () => {
    let avisar = null;
    const { dom, llamadas } = await montar({
      // Lo que haría `config-categorias.js`: crear y avisar.
      abrirAltaDeCategoria: ({ alCrear }) => {
        avisar = alCrear;
        return true;
      },
      apiGet: async () => [
        ...structuredClone(CATEGORIAS_DE_PRUEBA),
        { id: 9, name: "Farmacia", type: "expense", active: true },
      ],
    });
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "movimiento-importe").value = "45.000";
    await abrirSelector(dom);
    dom.window.document.querySelector("#selector-lista [data-nueva]").click();
    await esperar();

    await avisar({ id: 9, name: "Farmacia", type: "expense" });
    await esperar();

    assert.equal(categoriaEnPantalla(dom), "Farmacia");
    assert.equal(
      $(dom, "movimiento-importe").value,
      "45.000",
      "el importe no se pierde: la hoja del alta nunca se cerró",
    );
    assert.equal($(dom, "hoja-movimiento").classList.contains("abierta"), true);

    // Y se puede guardar directo, sin volver a elegir nada.
    enviar(dom);
    await esperar();
    assert.equal(llamadas.apiPost[0][1].category_id, 9);
  });
});

// ===================================================================

describe("validación antes de enviar", () => {
  test("un importe vacío no deja enviar", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
    assert.equal($(dom, "movimiento-error").hidden, false);
    assert.match($(dom, "movimiento-error").textContent, /importe/i);
  });

  test("un importe en cero no deja enviar", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "movimiento-importe").value = "0";
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
  });

  test("la categoría NO viene elegida de arranque, y sin ella no envía", async () => {
    /* Con el `<select>` nativo quedaba elegida la primera opción sin
       que nadie la hubiera tocado: un gasto podía terminar en
       «Alquiler» por ser el primero de la lista. El selector propio
       arranca vacío a propósito. */
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    assert.equal(categoriaEnPantalla(dom), "Elegí una categoría");

    $(dom, "movimiento-importe").value = "1000";
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
    assert.match($(dom, "movimiento-error").textContent, /categoría/i);
  });

  test("sin categorías para elegir (la API falló), avisa y no envía", async () => {
    const { dom, llamadas } = await montar({ apiGet: async () => [] });
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "movimiento-importe").value = "1000";
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
    assert.match($(dom, "movimiento-error").textContent, /categoría/i);
  });
});

// ===================================================================

describe("guardar", () => {
  test("manda category_id numérico, la fecha, el tipo y el importe en pesos enteros con .00", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    // Ya con los puntos de miles puestos, como lo deja `enmascararImporte`
    // mientras se escribe: a la API igual le llegan sólo los dígitos.
    $(dom, "movimiento-importe").value = "1.500.000";
    await elegirCategoria(dom, "Gas");
    $(dom, "movimiento-descripcion").value = "  Super  ";
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 1);
    assert.deepEqual(llamadas.apiPost[0], [
      "/transactions",
      {
        category_id: 3,
        transaction_date: HOY,
        transaction_type: "expense",
        amount: "1500000.00",
        description: "Super",
      },
    ]);
  });

  test("con Ingreso elegido, manda transaction_type income", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();
    $(dom, "hoja-movimiento").querySelector('[data-tipo="income"]').click();

    $(dom, "movimiento-importe").value = "500000";
    await elegirCategoria(dom, "Sueldo");
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost[0][1].transaction_type, "income");
  });

  test("después de guardar: cierra la hoja, invalida el caché de meses y avisa con un toast", async () => {
    const { dom, llamadas } = await montar();
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "movimiento-importe").value = "1000";
    await elegirCategoria(dom, "Alquiler");
    enviar(dom);
    await esperar();

    assert.equal($(dom, "hoja-movimiento").classList.contains("abierta"), false);
    assert.equal(llamadas.invalidaciones, 1);
    assert.equal(llamadas.toasts.length, 1);
    assert.match(llamadas.toasts[0][0], /Alquiler.*egreso cargado/i);
  });

  test("no permite envíos dobles", async () => {
    let enCurso = 0;
    let maximo = 0;
    const { dom } = await montar({
      apiPost: async () => {
        enCurso++;
        maximo = Math.max(maximo, enCurso);
        await esperar(30);
        enCurso--;
        return { transaction: {}, month_totals: {} };
      },
    });
    await esperar();
    abrir(dom);
    await esperar();
    $(dom, "movimiento-importe").value = "1000";
    await elegirCategoria(dom, "Alquiler");

    enviar(dom);
    enviar(dom);
    enviar(dom);
    await esperar(80);

    assert.equal(maximo, 1, "dos envíos casi juntos no tienen que llegar los dos a la API");
  });

  test("si la API rechaza, muestra el mensaje, no cierra la hoja y no invalida el caché", async () => {
    const { dom, llamadas } = await montar({
      apiPost: async () => {
        throw new ApiError({ code: "VALIDATION_ERROR", message: "No se puede cargar un movimiento en un mes futuro." });
      },
    });
    await esperar();
    abrir(dom);
    await esperar();

    $(dom, "movimiento-importe").value = "1000";
    await elegirCategoria(dom, "Alquiler");
    enviar(dom);
    await esperar();

    assert.equal($(dom, "hoja-movimiento").classList.contains("abierta"), true);
    assert.equal(
      $(dom, "movimiento-error").textContent,
      "No se puede cargar un movimiento en un mes futuro.",
    );
    assert.equal(llamadas.invalidaciones, 0);
  });
});

// ===================================================================
//  Edición y baja · F04-T12
// ===================================================================

const MOVIMIENTO_DE_PRUEBA = {
  id: 42,
  category_id: 2, // Alquiler
  transaction_date: "2026-10-05",
  transaction_type: "expense",
  amount: "150000.00",
  description: "Alquiler de octubre",
};

async function editar(dom, mod, movimiento = MOVIMIENTO_DE_PRUEBA) {
  await mod.abrirEdicion(movimiento);
  await esperar();
}

describe("abrirEdicion", () => {
  test("abre la hoja con los datos del movimiento ya puestos", async () => {
    const { dom, mod } = await montar();
    await esperar();
    await editar(dom, mod);

    const hoja = $(dom, "hoja-movimiento");
    assert.equal(hoja.classList.contains("abierta"), true);
    assert.equal($(dom, "hoja-movimiento-titulo").textContent, "Editar movimiento");
    assert.equal($(dom, "movimiento-borrar").hidden, false);
    // "150000.00" del servidor se redondea y se separa en miles para
    // mostrarlo: el campo sólo admite pesos enteros.
    assert.equal($(dom, "movimiento-importe").value, "150.000");
    assert.equal($(dom, "movimiento-descripcion").value, "Alquiler de octubre");
    // La fecha vieja no es hoy ni ayer, así que la rejilla se abre sola
    // en el mes del movimiento: es la señal de que se está editando
    // algo viejo.
    const fecha = $(dom, "movimiento-fecha");
    assert.equal(fecha.querySelector('[data-f="otro"]').getAttribute("aria-pressed"), "true");
    assert.match(fecha.querySelector(".fecha-mes b").textContent, /octubre 2026/i);
    assert.equal(fecha.querySelector(".dias button.elegido").textContent, "5");
    assert.equal(categoriaEnPantalla(dom), "Alquiler");
    assert.equal(
      hoja.querySelector('[data-tipo="expense"]').classList.contains("activa"),
      true,
    );
  });

  test("pide TODAS las categorías, no sólo las activas", async () => {
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    assert.ok(
      llamadas.apiGet.some((a) => a[0] === "/categories"),
      "tiene que pedir /categories sin filtro para la edición",
    );
  });

  test("una categoría ya archivada sigue apareciendo seleccionada", async () => {
    const { dom, mod } = await montar();
    await esperar();
    await editar(dom, mod, { ...MOVIMIENTO_DE_PRUEBA, category_id: 4 });

    assert.equal(categoriaEnPantalla(dom), "Gimnasio viejo");
    await abrirSelector(dom);
    assert.ok(
      opcionesVisibles(dom).includes("Gimnasio viejo"),
      "la categoría archivada tiene que estar entre las opciones",
    );
  });

  test("cerrar sin guardar y volver a abrir con + arranca en modo alta limpio", async () => {
    const { dom, mod } = await montar();
    await esperar();
    await editar(dom, mod);

    $(dom, "hoja-movimiento").querySelector("[data-cerrar]").click();
    await esperar();

    abrir(dom);
    await esperar();

    assert.equal($(dom, "hoja-movimiento-titulo").textContent, "Nuevo movimiento");
    assert.equal($(dom, "movimiento-borrar").hidden, true);
    assert.equal($(dom, "movimiento-importe").value, "");
    assert.equal(categoriaEnPantalla(dom), "Elegí una categoría");
    assert.equal(
      $(dom, "movimiento-fecha").querySelector('[data-f="hoy"]').getAttribute("aria-pressed"),
      "true",
      "la fecha vuelve a hoy: no se queda en la del movimiento que se estaba editando",
    );
  });
});

describe("guardar una edición", () => {
  test("manda PUT a /transactions/{id}, no POST", async () => {
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-importe").value = "160000";
    enviar(dom);
    await esperar();

    assert.equal(llamadas.apiPost.length, 0);
    assert.equal(llamadas.apiPut.length, 1);
    assert.equal(llamadas.apiPut[0][0], "/transactions/42");
    assert.equal(llamadas.apiPut[0][1].amount, "160000.00");
  });

  test("el toast dice actualizado, no cargado", async () => {
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    enviar(dom);
    await esperar();

    assert.match(llamadas.toasts[0][0], /actualizado/i);
    assert.equal(llamadas.invalidaciones, 1);
  });
});

describe("borrar un movimiento (Regla 11: se avisa, y se puede deshacer)", () => {
  /* F21-T03 · antes preguntaba con `window.confirm()` y después
     borraba. Ahora borra y ofrece deshacerlo seis segundos: el caso
     normal pasó de dos toques a uno, y el error se arregla después en
     vez de depender de leer un cartel a tiempo. */

  test("borra sin preguntar nada, cierra la hoja, invalida el caché y avisa", async () => {
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-borrar").click();
    await esperar();

    assert.deepEqual(llamadas.apiDel[0], ["/transactions/42"]);
    assert.equal($(dom, "hoja-movimiento").classList.contains("abierta"), false);
    assert.equal(llamadas.invalidaciones, 1);
    assert.match(llamadas.toasts[0][0], /borrado/i);
  });

  test("el aviso trae «Deshacer», y deshacer lo vuelve a cargar igual", async () => {
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-borrar").click();
    await esperar();

    const [, opciones] = llamadas.toasts[0];
    assert.equal(opciones.accion.texto, "Deshacer");

    opciones.accion.alTocar();
    await esperar();

    // Los mismos datos que tenía: la categoría, la fecha, el tipo y el
    // importe con sus dos decimales, tal como vinieron del servidor.
    assert.deepEqual(llamadas.apiPost[0], [
      "/transactions",
      {
        category_id: 2,
        transaction_date: "2026-10-05",
        transaction_type: "expense",
        amount: "150000.00",
        description: "Alquiler de octubre",
      },
    ]);
    assert.equal(llamadas.invalidaciones, 2, "la lista se vuelve a pedir");
    assert.match(llamadas.toasts.at(-1)[0], /restaurado/i);
  });

  test("deshacer después de cerrar la hoja igual funciona", async () => {
    // `editando` se limpia al cerrar; los datos del movimiento se
    // copian ANTES de borrar justo para esto.
    const { dom, mod, llamadas } = await montar();
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-borrar").click();
    await esperar();
    abrir(dom); // se abre el alta de un movimiento nuevo encima
    await esperar();

    llamadas.toasts[0][1].accion.alTocar();
    await esperar();

    assert.equal(llamadas.apiPost.length, 1);
    assert.equal(llamadas.apiPost[0][1].category_id, 2);
  });

  test("si deshacer falla, lo dice y no se queda callado", async () => {
    const { dom, mod, llamadas } = await montar({
      apiPost: async () => {
        throw new ApiError({ code: "VALIDATION_ERROR", message: "No se pudo." });
      },
    });
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-borrar").click();
    await esperar();
    llamadas.toasts[0][1].accion.alTocar();
    await esperar();

    assert.deepEqual(llamadas.toasts.at(-1), [
      "No se pudo restaurar el movimiento.",
      { severidad: "crit" },
    ]);
  });

  test("si la API rechaza la baja, muestra el error y no cierra la hoja", async () => {
    const { dom, mod, llamadas } = await montar({
      apiDel: async () => {
        throw new ApiError({ code: "CONFLICT", message: "No se pudo borrar." });
      },
    });
    await esperar();
    await editar(dom, mod);

    $(dom, "movimiento-borrar").click();
    await esperar();

    assert.equal($(dom, "hoja-movimiento").classList.contains("abierta"), true);
    assert.equal($(dom, "movimiento-error").textContent, "No se pudo borrar.");
    assert.equal(llamadas.invalidaciones, 0);
    assert.equal(llamadas.toasts.length, 0, "no ofrece deshacer algo que no pasó");
  });
});
