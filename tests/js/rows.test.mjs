/* Pruebas de las filas de lista · F01-T10

   Los tres criterios de aceptación son de comportamiento: el signo y
   el color de cada tipo, la barra que se anima al aparecer y que la
   fila sea un botón alcanzable con el tabulador. Con jsdom se verifica
   lo que se pinta de verdad, no lo que dice el código fuente. */

import { test, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");

/** Signo menos tipográfico. */
const MENOS = "−";

function modulo(ruta) {
  return (
    "file:///" +
    resolve(RAIZ, "web", "src", "js", ...ruta).replace(/\\/g, "/") +
    `?t=${Math.random()}`
  );
}

async function montar() {
  const dom = new JSDOM(
    `<!doctype html><html><body><div class="rows" id="lista"></div></body></html>`,
    {
      url: "https://epic-wallet.test/",
      // Para que un <img onerror> inyectado SÍ pueda correr: si jsdom
      // no ejecutara nada, la prueba del escape pasaría sola.
      runScripts: "dangerously",
      pretendToBeVisual: true,
    },
  );

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.requestAnimationFrame = (fn) =>
    dom.window.requestAnimationFrame(fn);

  const rows = await import(modulo(["components", "rows.js"]));
  return { dom, rows, lista: dom.window.document.getElementById("lista") };
}

function esperar(dom, ms = 40) {
  return new Promise((listo) => dom.window.setTimeout(listo, ms));
}

const MOV = {
  id: 7,
  tipo: "egreso",
  categoria: "Supermercado",
  importe: "$48.300",
  fecha: "04/10/2026",
  descripcion: "Compra semanal",
  origen: "manual",
};

describe("filas de lista", () => {
  beforeEach(() => {
    for (const k of ["window", "document", "requestAnimationFrame"])
      delete globalThis[k];
  });

  // ------------------------------------------- el signo y el color

  test("un ingreso va en verde con mas", async () => {
    // Criterio de aceptación.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento({ ...MOV, tipo: "ingreso", importe: "$2.050.000" }),
    ]);
    const importe = lista.querySelector(".row-val b");
    assert.ok(
      importe.classList.contains("amt-in"),
      "le falta la clase de ingreso",
    );
    assert.ok(importe.textContent.startsWith("+"), importe.textContent);
  });

  test("un egreso va en rojo con el menos tipografico", async () => {
    // Criterio de aceptación. El menos es U+2212, no el guión del
    // teclado: el guión es más corto y a otra altura, y al lado de un
    // `+` en una columna de cifras se nota.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [rows.filaMovimiento(MOV)]);
    const importe = lista.querySelector(".row-val b");
    assert.ok(importe.classList.contains("amt-out"));
    assert.ok(importe.textContent.startsWith(MENOS), importe.textContent);
    assert.ok(
      !importe.textContent.includes("-"),
      "usó el guión en vez del menos",
    );
  });

  test("el color no es el unico que dice si entra o sale", async () => {
    /* Regla del sistema: quien no distingue el verde del naranja tiene
       que poder saber igual si la plata entró o salió.

       El portador que no se negocia es EL SIGNO DEL IMPORTE, que
       además es texto y lo lee el lector de pantalla. Desde F20-T11 la
       marca de la fila es el icono de la categoría, así que dos
       movimientos de "Supermercado" —uno que entra y otro que sale—
       llevan el mismo dibujo: la marca dejó de ser un portador cuando
       la categoría tiene icono, y por eso esta prueba mira el signo y
       no el dibujo. */
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento({ ...MOV, tipo: "ingreso" }),
      rows.filaMovimiento({ ...MOV, tipo: "egreso" }),
    ]);
    const [entra, sale] = [...lista.querySelectorAll(".row")];

    const signoEntra = entra.querySelector(".row-val b").textContent[0];
    const signoSale = sale.querySelector(".row-val b").textContent[0];
    assert.notEqual(signoEntra, signoSale);
    assert.equal(signoEntra, "+");
    assert.equal(signoSale, "−");
  });

  test("sin icono de categoria, la flecha vuelve a marcar la direccion", async () => {
    // El respaldo de la marca: una categoría que no está en el
    // diccionario conserva la flecha de siempre, y ahí sí distingue.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento({ ...MOV, categoria: "Zarandeo", tipo: "ingreso" }),
      rows.filaMovimiento({ ...MOV, categoria: "Zarandeo", tipo: "egreso" }),
    ]);
    const [entra, sale] = [...lista.querySelectorAll(".row")];
    assert.notEqual(
      entra.querySelector(".row-ico svg").innerHTML,
      sale.querySelector(".row-ico svg").innerHTML,
      "sin icono, las dos direcciones usan la misma flecha",
    );
  });

  test("la marca del movimiento es el icono de su categoria", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento({ ...MOV, categoria: "Nafta" }),
      rows.filaMovimiento({ ...MOV, categoria: "Zarandeo" }),
    ]);
    const { icono } = await import(modulo(["iconos.js"]));
    const [conIcono, sinIcono] = [...lista.querySelectorAll(".row-ico svg")];
    assert.ok(
      icono("nafta").includes(conIcono.querySelector("path").getAttribute("d")),
      "Nafta tendría que traer el surtidor",
    );
    assert.ok(
      icono("baja").includes(sinIcono.querySelector("path").getAttribute("d")),
      "Zarandeo tendría que quedarse con la flecha",
    );
  });

  test("el tipo decide el signo, no el valor del importe", async () => {
    // El frontend no hace aritmética: el importe llega formateado y
    // sin signo. Si el signo saliera del texto, un importe que ya
    // trajera un menos saldría con dos.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento({ ...MOV, tipo: "ingreso", importe: "$1" }),
    ]);
    assert.equal(lista.querySelector(".row-val b").textContent, "+$1");
  });

  // --------------------------------------------- accesible por teclado

  test("la fila es un boton y se alcanza con el tabulador", async () => {
    // Criterio de aceptación. Un div con onclick no se alcanza ni lo
    // anuncia el lector.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [rows.filaMovimiento(MOV)]);
    const fila = lista.querySelector(".row");
    assert.equal(fila.tagName, "BUTTON");
    assert.equal(fila.getAttribute("type"), "button");
    assert.ok(fila.tabIndex >= 0, "no entra en el orden de tabulación");
    fila.focus();
    assert.equal(lista.ownerDocument.activeElement, fila);
  });

  test("la fila dice de que movimiento es", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [rows.filaMovimiento(MOV)]);
    assert.equal(lista.querySelector(".row").dataset.movimiento, "7");
  });

  test("la flecha y las iniciales no las lee el lector", async () => {
    // La flecha repite el signo del importe y las iniciales repiten el
    // nombre de al lado: sin ocultarlas, el lector dice «AL Alquiler».
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaMovimiento(MOV),
      rows.filaCategoria({ id: "a", nombre: "Alquiler", total: "$1" }),
    ]);
    for (const m of lista.querySelectorAll(".row-ico")) {
      assert.equal(m.getAttribute("aria-hidden"), "true");
    }
  });

  test("la barra de participacion no la lee el lector", async () => {
    // El porcentaje ya está en el detalle de la fila.
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({
        id: "a",
        nombre: "Alquiler",
        total: "$1",
        participacion: 50,
      }),
    ]);
    assert.equal(
      lista.querySelector(".cat-track").getAttribute("aria-hidden"),
      "true",
    );
  });

  // ------------------------------------------------- fila de categoría

  test("la fila de categoria trae marca, nombre, detalle, barra y total", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({
        id: "supermercado",
        nombre: "Supermercado",
        total: "$193.200",
        detalle: "4 movimientos · 23,5% del gasto",
        participacion: 37.2,
        pie: "últ. 04/10",
      }),
    ]);
    const f = lista.querySelector(".row");
    // "Supermercado" está en el diccionario: marca con icono, no con
    // iniciales (F20-T10).
    assert.ok(f.querySelector(".row-ico svg"), "tendría que tener su icono");
    assert.equal(f.querySelector(".row-main b").textContent, "Supermercado");
    assert.match(
      f.querySelector(".row-main > span").textContent,
      /4 movimientos/,
    );
    assert.ok(f.querySelector(".cat-track .cat-fill"));
    assert.equal(f.querySelector(".row-val b").textContent, "$193.200");
    assert.equal(f.dataset.categoria, "supermercado");
  });

  /* ------------------------------------- el icono de la categoría
     F20-T10. Lo que se cuida acá no es el dibujo —ése se mira en la
     pantalla— sino las dos reglas que lo hacen seguro de usar: que una
     categoría sin icono NO quede con un hueco, y que el diccionario no
     pueda nombrar un icono que no existe. */

  test("una categoria conocida muestra su icono, no sus iniciales", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({ id: 1, nombre: "Verdulería", total: "$1" }),
    ]);
    const marca = lista.querySelector(".row-ico");
    assert.ok(marca.querySelector("svg"), "tendría que dibujar el icono");
    assert.equal(marca.textContent.trim(), "", "y no dejar texto suelto");
    assert.ok(marca.classList.contains("row-ico--tinta"));
  });

  test("una categoria que no esta en el diccionario conserva sus iniciales", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({ id: 2, nombre: "Zarandeo", total: "$1" }),
    ]);
    const marca = lista.querySelector(".row-ico");
    assert.equal(marca.textContent, "ZA", "nunca puede quedar un hueco vacío");
    assert.equal(marca.querySelector("svg"), null);
  });

  test("el nombre se reconoce sin acentos y sin mayusculas", async () => {
    const { rows, lista } = await montar();
    for (const nombre of ["VERDULERIA", "verduleria", "Verdulería del barrio"]) {
      rows.pintarFilas(lista, [rows.filaCategoria({ id: 3, nombre, total: "$1" })]);
      assert.ok(
        lista.querySelector(".row-ico svg"),
        `${nombre}: tendría que reconocerse`,
      );
    }
  });

  test("todo icono que nombra el diccionario existe de verdad", async () => {
    // Un nombre mal escrito en el diccionario no rompe nada visible:
    // `icono()` devuelve cadena vacía y la fila queda con un cuadrado
    // en blanco, que es peor que las iniciales porque no se nota.
    const { ICONOS_DEL_DICCIONARIO } = await import(modulo(["categorias-iconos.js"]));
    const { icono } = await import(modulo(["iconos.js"]));
    for (const nombre of ICONOS_DEL_DICCIONARIO) {
      assert.notEqual(icono(nombre), "", `el icono "${nombre}" no existe`);
    }
  });

  test("la marca de la categoria no la lee el lector", async () => {
    const { rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({ id: 4, nombre: "Alquiler", total: "$1" }),
    ]);
    assert.equal(
      lista.querySelector(".row-ico").getAttribute("aria-hidden"),
      "true",
      "el icono repite el nombre de al lado",
    );
  });

  test("la inicial son dos letras en mayuscula", async () => {
    const { rows } = await montar();
    assert.equal(rows.inicial("Supermercado"), "SU");
    assert.equal(rows.inicial("ñandú"), "ÑA");
    assert.equal(rows.inicial("  Ocio  "), "OC");
    assert.equal(rows.inicial("A"), "A");
    assert.equal(rows.inicial(""), "");
    assert.equal(rows.inicial(null), "", "un nombre nulo no escribe null");
  });

  // ------------------------------------------------- la barra se anima

  test("la barra nace en cero y crece al frame siguiente", async () => {
    // Criterio de aceptación: la barra se anima al aparecer. Puesta
    // directo en su ancho, la transición no tiene de dónde partir.
    const { dom, rows, lista } = await montar();
    rows.pintarFilas(lista, [
      rows.filaCategoria({
        id: "a",
        nombre: "Alquiler",
        total: "$1",
        participacion: 63.4,
      }),
    ]);
    const barra = lista.querySelector(".cat-fill");
    assert.equal(
      barra.style.width,
      "",
      "la barra no tiene que nacer con ancho",
    );
    await esperar(dom);
    assert.equal(barra.style.width, "63.4%");
  });

  test("una participacion fuera de rango se recorta", async () => {
    const { dom, rows, lista } = await montar();
    for (const [pedido, esperado] of [
      [-10, "0%"],
      [180, "100%"],
      ["no", "0%"],
    ]) {
      rows.pintarFilas(lista, [
        rows.filaCategoria({
          id: "a",
          nombre: "x",
          total: "$1",
          participacion: pedido,
        }),
      ]);
      await esperar(dom);
      assert.equal(lista.querySelector(".cat-fill").style.width, esperado);
    }
  });

  test("todas las barras de la lista se animan, no solo la primera", async () => {
    const { dom, rows, lista } = await montar();
    rows.pintarFilas(
      lista,
      [40, 70, 100].map((p, i) =>
        rows.filaCategoria({
          id: i,
          nombre: "x",
          total: "$1",
          participacion: p,
        }),
      ),
    );
    await esperar(dom);
    const anchos = [...lista.querySelectorAll(".cat-fill")].map(
      (b) => b.style.width,
    );
    assert.deepEqual(anchos, ["40%", "70%", "100%"]);
  });

  // ----------------------------------------------------------- el escape

  test("la categoria y la descripcion se escapan", async () => {
    const { dom, rows, lista } = await montar();
    dom.window.ejecuto = false;
    rows.pintarFilas(lista, [
      rows.filaMovimiento({
        ...MOV,
        categoria: '<img src=x onerror="window.ejecuto = true">',
        descripcion: '<img src=y onerror="window.ejecuto = true">',
      }),
    ]);
    await esperar(dom);
    assert.equal(dom.window.ejecuto, false);
    assert.equal(lista.querySelectorAll("img").length, 0);
  });

  test("el importe, el origen y la fecha se escapan", async () => {
    const { dom, rows, lista } = await montar();
    dom.window.ejecuto = false;
    rows.pintarFilas(lista, [
      rows.filaMovimiento({
        ...MOV,
        importe: '<img src=x onerror="window.ejecuto = true">',
        fecha: '<img src=y onerror="window.ejecuto = true">',
        origen: '<img src=z onerror="window.ejecuto = true">',
      }),
    ]);
    await esperar(dom);
    assert.equal(dom.window.ejecuto, false);
    assert.equal(lista.querySelectorAll("img").length, 0);
  });

  test("el id se escapa: va dentro de un atributo", async () => {
    // Sin escapar, un id con una comilla cierra el atributo y permite
    // meter otro, como un onclick.
    const { dom, rows, lista } = await montar();
    dom.window.ejecuto = false;
    rows.pintarFilas(lista, [
      rows.filaMovimiento({
        ...MOV,
        id: '1" onmouseover="window.ejecuto=true',
      }),
    ]);
    const fila = lista.querySelector(".row");
    assert.equal(
      fila.getAttribute("onmouseover"),
      null,
      "entró un atributo ajeno",
    );
    assert.equal(dom.window.ejecuto, false);
  });

  test("todos los campos de la fila de categoria se escapan", async () => {
    const { dom, rows, lista } = await montar();
    dom.window.ejecuto = false;
    const veneno = '<img src=x onerror="window.ejecuto = true">';
    rows.pintarFilas(lista, [
      rows.filaCategoria({
        id: veneno,
        nombre: veneno,
        total: veneno,
        detalle: veneno,
        pie: veneno,
      }),
    ]);
    await esperar(dom);
    assert.equal(dom.window.ejecuto, false);
    assert.equal(lista.querySelectorAll("img").length, 0);
  });

  test("el separador de dia se escapa", async () => {
    const { dom, rows, lista } = await montar();
    dom.window.ejecuto = false;
    rows.pintarFilas(lista, [
      rows.separadorDia('<img src=x onerror="window.ejecuto = true">'),
    ]);
    await esperar(dom);
    assert.equal(dom.window.ejecuto, false);
    assert.equal(lista.querySelectorAll("img").length, 0);
  });

  // ------------------------------------------------------- lo de inicio

  test("vistas.js ya no escribe en #categorias-inicio, #pie-seis ni #movimientos-inicio", async () => {
    // Guarda de regresión. #categorias-inicio y #pie-seis son de
    // dashboard.js desde F06-T05, con datos reales. #movimientos-inicio
    // ya no existe ningún contenido para él: la sección "Últimos
    // movimientos" se sacó de Inicio después de F06-T07 porque
    // duplicaba la vista Movimientos sin aportar nada (General §55). Si
    // vistas.js volviera a escribir en cualquiera de los tres, o
    // competiría con datos reales, o resucitaría una sección que ya no
    // existe en el HTML.
    const { dom } = await montar();
    for (const id of ["categorias-inicio", "pie-seis", "movimientos-inicio"]) {
      const caja = dom.window.document.createElement("div");
      caja.id = id;
      dom.window.document.body.append(caja);
    }

    const vistas = await import(modulo(["views", "vistas.js"]));
    vistas.pintarVistas();
    await esperar(dom);

    for (const id of ["categorias-inicio", "pie-seis", "movimientos-inicio"]) {
      assert.equal(dom.window.document.getElementById(id).innerHTML, "", `#${id} tiene que seguir vacío`);
    }
  });
});
