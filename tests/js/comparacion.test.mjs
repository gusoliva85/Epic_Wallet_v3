/* Comparación por ítem · F13-T02
   Se corren con `npm test`.

   Qué se prueba acá, según la política del proyecto (lo que da un
   número o lo que la pantalla no muestra):

   - que **plegada no pida nada**: es el pedido explícito de Gustavo, y
     una llamada de más no se ve mirando el celular;
   - que el **rango lo recorte el servidor** (`?months=`), no el cliente;
   - que un mes **sin dato no se dibuje como cero**;
   - la **geometría** del gráfico: el tope del ancho por mes y el grupo
     centrado, que es la corrección de "muy espaciado de un mes al otro".

   No se prueba cómo se ve: eso se mira en el celular. */

import { test, describe, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { geometria, dibujar } from "../../web/src/js/charts/comparacion.js";

/** Entra (o vuelve de) el modo comparación tocando el conmutador de la
 * vista, que es lo único que la persona puede hacer. */
function tocarModo(dom, modo) {
  dom.window.document
    .querySelector(`#mov-modos [data-modo="${modo}"]`)
    .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
}

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");
const CRLF = new RegExp(String.fromCharCode(13, 10), "g");

function rutaAbsoluta(...partes) {
  return `file:///${resolve(RAIZ, "web", "src", "js", ...partes).replace(/\\/g, "/")}`;
}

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

/** `#hoja-selector`, recortada del `index.html` que se publica: la
 * comparte todo selector propio (F21-T03). */
function hojaDelSelector() {
  const html = readFileSync(resolve(RAIZ, "web", "index.html"), "utf8");
  const ancla = html.indexOf('id="hoja-selector"');
  assert.notEqual(ancla, -1, "no se encuentra #hoja-selector en index.html");
  const desde = html.lastIndexOf("<aside", ancla);
  return html.slice(desde, html.indexOf("</aside>", ancla) + "</aside>".length);
}

const HTML = `<!doctype html><html><body>
  <div class="view-switch view-switch--ancho" role="group" id="mov-modos">
    <button type="button" class="activa" data-modo="lista" aria-controls="mov-panel">Movimientos</button>
    <button type="button" data-modo="comparacion" aria-controls="comp-panel">Comparación</button>
  </div>
  <article class="card shell" id="mov-panel"><div class="rows" id="movimientos-lista"></div></article>
  <article class="card shell" id="comp-panel" hidden>
    <div class="card-head"><div><h2>Comparación por ítem</h2></div></div>
    <div class="comp-controles">
      <button class="combo" type="button" id="comp-item"></button>
      <div class="view-switch view-switch--ancho" role="group" id="comp-rango">
        <button type="button" data-rango="3">3 meses</button>
        <button type="button" class="activa" data-rango="6">6 meses</button>
        <button type="button" data-rango="12">12 meses</button>
      </div>
    </div>
    <div class="legend">
      <i class="dot" id="comp-punto"></i><span id="comp-leyenda-serie"></span>
    </div>
    <div class="chart-wrap chart-wrap--meses" id="comp-grafico"></div>
    <div class="comp-sel cg" id="comp-seleccion" hidden></div>
    <div class="chart-foot" id="comp-pie"></div>
    <div class="rows" id="comp-filas"></div>
  </article>
  ${hojaDelSelector()}
  <div class="fondo-hoja" id="fondo-hoja"></div>
</body></html>`;

/** Respuesta de `GET /api/categories/{id}/history`, con la forma exacta
 * del contrato: los importes son texto y un mes sin dato trae `null`. */
const HISTORIAL = {
  category_id: 7,
  name: "Da Vinci",
  type: "expense",
  months: [
    { year: 2026, month: 6, status: "historical", total: "100000.00" },
    { year: 2026, month: 7, status: "historical", total: null },
    { year: 2026, month: 8, status: "open", total: "120000.00" },
    { year: 2026, month: 9, status: "open", total: "125000.00" },
    { year: 2026, month: 10, status: "open", total: "130000.00" },
    { year: 2026, month: 11, status: "open", total: "60000.00" },
  ],
  average: "118750.00",
  maximum: "130000.00",
  minimum: "100000.00",
  last_closed: "130000.00",
  difference: "-70000.00",
  variation: "-53.85",
};

function montar() {
  const dom = new JSDOM(HTML, {
    url: "https://epic-wallet.test/#/movimientos",
    pretendToBeVisual: true,
  });
  ventanas.push(dom.window);
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.CustomEvent = dom.window.CustomEvent;
  globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(
    dom.window,
  );
  return dom;
}

async function cargarConDobles() {
  let codigo = readFileSync(
    resolve(RAIZ, "web", "src", "js", "comparacion.js"),
    "utf8",
  );
  codigo = codigo.replace(CRLF, String.fromCharCode(10));

  /* LOS IMPORTS SE REESCRIBEN CON EXPRESIONES REGULARES, NO BUSCANDO EL
     TEXTO EXACTO: `prettier` parte un import en varias líneas en cuanto
     crece la lista de nombres, y entonces el reemplazo literal no
     encontraba nada, el import relativo quedaba sin resolver y los doce
     tests de este archivo fallaban por un motivo que no tenía que ver
     con lo que prueban. */
  const doble = (archivo, reemplazo) =>
    (codigo = codigo.replace(
      new RegExp(`import \\{[^}]*\\} from "\\./${archivo}";`, "s"),
      reemplazo,
    ));

  doble(
    "api\\.js",
    "const api = { get: (...a) => globalThis.__espia.apiGet(...a) };",
  );
  doble(
    "cache-categorias\\.js",
    "const categoriasActivas = () => globalThis.__espia.categorias();",
  );
  // La pastilla del conmutador la mueve `switch.js` midiendo el DOM:
  // en jsdom no mide nada y no es lo que se prueba acá.
  doble("components/switch\\.js", "const sincronizar = () => {};");

  // El selector propio va REAL (F21-T03): elegir un ítem es tocar el
  // botón y tocar una fila. Con `?t=` para que cada test lo cargue
  // limpio y no comparta el estado del módulo.
  codigo = codigo.replace(
    'from "./components/selector.js"',
    `from "${rutaAbsoluta("components", "selector.js")}?t=${Math.random()}"`,
  );
  // Y todo lo demás, a su ruta absoluta: en un módulo `data:` no hay
  // base contra la cual resolver una ruta relativa.
  codigo = codigo.replace(
    /from "\.\/([^"]+)"/g,
    (_, rel) => `from "${rutaAbsoluta(...rel.split("/"))}"`,
  );

  const unico = `\n// ${Math.random()}\n`;
  const url = `data:text/javascript;base64,${Buffer.from(codigo + unico, "utf8").toString("base64")}`;
  return import(url);
}

/** Espera a que se vacíe la cola de microtareas: los pedidos de este
 * módulo son `await` sueltos, no devuelven promesa a quien dispara. */
const asentar = () => new Promise((r) => setTimeout(r, 0));

let pedidos = [];

beforeEach(() => {
  pedidos = [];
  globalThis.__espia = {
    apiGet: (ruta) => {
      pedidos.push(ruta);
      return Promise.resolve(structuredClone(HISTORIAL));
    },
    categorias: () =>
      Promise.resolve([
        { id: 7, name: "Da Vinci", type: "expense", active: true },
        { id: 3, name: "Sueldo", type: "income", active: true },
      ]),
  };
});

describe("los dos modos de la vista", () => {
  test("no pide nada a la API hasta que se entra en comparación", async () => {
    montar();
    await cargarConDobles();
    await asentar();

    // El pedido de Gustavo: "no quiero que esté desplegado todo el
    // tiempo". El pliegue se fue en F23-T05 y la regla quedó: si la
    // comparación pidiera igual, abrir Movimientos costaría una
    // llamada más por cada carga, sin que se note en la pantalla.
    assert.deepEqual(pedidos, []);
  });

  test("arranca en la lista: el panel de comparación va con hidden", async () => {
    /* `hidden` y no una clase: el panel que no se mira tiene que salir
       del árbol de accesibilidad, o el lector lee los dos paneles
       seguidos y el tabulador recorre el que no se ve. */
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;
    assert.equal(doc.getElementById("comp-panel").hidden, true);
    assert.equal(doc.getElementById("mov-panel").hidden, false);
  });

  test("al entrar en comparación pide el historial con el rango por defecto", async () => {
    const dom = montar();
    await cargarConDobles();

    tocarModo(dom, "comparacion");
    await asentar();

    const doc = dom.window.document;
    assert.equal(doc.getElementById("comp-panel").hidden, false);
    assert.equal(doc.getElementById("mov-panel").hidden, true);
    assert.deepEqual(pedidos, ["/categories/7/history?months=6"]);
  });

  test("volver a la lista esconde la comparación y no vuelve a pedir", async () => {
    const dom = montar();
    await cargarConDobles();

    tocarModo(dom, "comparacion");
    await asentar();
    tocarModo(dom, "lista");
    await asentar();

    const doc = dom.window.document;
    assert.equal(doc.getElementById("comp-panel").hidden, true);
    assert.equal(doc.getElementById("mov-panel").hidden, false);

    // Y volver a entrar tampoco: los datos ya están en memoria.
    tocarModo(dom, "comparacion");
    await asentar();
    assert.deepEqual(pedidos, ["/categories/7/history?months=6"]);
  });
});

describe("el rango", () => {
  test("lo recorta el servidor: cada una de las tres opciones manda su months", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    for (const [rango, esperado] of [
      ["3", "/categories/7/history?months=3"],
      ["12", "/categories/7/history?months=12"],
      ["6", "/categories/7/history?months=6"],
    ]) {
      doc
        .querySelector(`#comp-rango [data-rango="${rango}"]`)
        .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      await asentar();
      assert.equal(pedidos.at(-1), esperado);
    }
  });

  test("cambiar de ítem vuelve a pedir, con el rango que estaba puesto", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    await elegirItem(dom, "Sueldo");

    assert.equal(pedidos.at(-1), "/categories/3/history?months=6");
  });

  test("el ítem arranca elegido solo: el panel no se abre vacío", async () => {
    /* Al contrario del alta de movimiento, que arranca sin categoría:
       esto es una consulta, y abrirla vacía costaría dos toques para
       ver el primer número. */
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    assert.equal(
      doc.querySelector("#comp-item .combo-txt").textContent,
      "Da Vinci",
    );
  });

  test("el selector trae las categorías activas, egresos e ingresos", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    doc.getElementById("comp-item").click();
    await asentar();

    const filas = [...doc.querySelectorAll("#selector-lista .sel-row")];
    assert.deepEqual(
      filas.map((f) => f.querySelector("b").textContent),
      ["Da Vinci", "Sueldo"],
      "egresos primero, ingresos después",
    );
    // La naturaleza va como segunda línea de la fila, no como título
    // de un grupo: ya no hay `optgroup`.
    assert.deepEqual(
      filas.map((f) => f.querySelector(".row-main span").textContent),
      ["Egreso", "Ingreso"],
    );
  });
});

/** Abre el selector de ítem y elige el que se llama así. */
async function elegirItem(dom, nombre) {
  const doc = dom.window.document;
  doc.getElementById("comp-item").click();
  await asentar();
  const fila = [...doc.querySelectorAll("#selector-lista .sel-row")].find(
    (f) => f.querySelector("b")?.textContent === nombre,
  );
  assert.ok(fila, `no aparece el ítem «${nombre}» en el selector`);
  fila.click();
  await asentar();
}

describe("lo que se pinta", () => {
  test("las cifras del pie son las que mandó la API, no recalculadas", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    const pie = doc.getElementById("comp-pie").textContent;
    assert.match(pie, /\$118\.750/); // promedio
    assert.match(pie, /\$130\.000/); // más caro y último cerrado
    assert.match(pie, /−\$70\.000/); // diferencia, con el menos tipográfico
    assert.match(pie, /−53,9%|−53,8%/); // variación
    // CINCO, no seis: «Más barato» se fue en F23-T07 para que las
    // cuatro de abajo queden en dos filas parejas.
    assert.equal(doc.querySelectorAll("#comp-pie .mini").length, 5);
    assert.ok(!pie.includes("Más barato"));
  });

  test("el promedio es la ficha héroe, y la dirección toma color según el signo", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    const fichas = [...doc.querySelectorAll("#comp-pie .mini")];
    assert.ok(
      fichas[0].classList.contains("mini--hero"),
      "el promedio va de héroe",
    );
    assert.match(fichas[0].textContent, /Promedio/);

    // El doble gasta MENOS que el mes anterior (diferencia negativa) y
    // es una categoría de egreso: menos plata saliendo es lo que suma.
    const dir = fichas.filter((f) => f.classList.contains("mini--maciza"));
    assert.equal(dir.length, 2);
    for (const f of dir)
      assert.ok(f.classList.contains("mini--entra"), f.className);
  });

  test("un mes sin dato aparece como tal en la lista, no como cero", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    const filas = doc.getElementById("comp-filas").textContent;
    assert.match(filas, /Sin movimientos de este ítem/);
    // Y el mes en curso se avisa como parcial: compararlo de frente con
    // un mes cerrado es justamente lo que no hay que hacer.
    assert.match(filas, /Mes en curso/);
  });

  test("tocar una barra muestra ese mes, y volver a tocarla lo saca", async () => {
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    const barra = doc.querySelector("#comp-grafico [data-mes='3']");
    assert.ok(barra, "el gráfico tiene que dibujar barras tocables");

    barra.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    const caja = doc.getElementById("comp-seleccion");
    assert.equal(caja.hidden, false);
    assert.match(caja.textContent, /Septiembre 2026/);

    doc
      .querySelector("#comp-grafico [data-mes='3']")
      .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.equal(doc.getElementById("comp-seleccion").hidden, true);
  });

  test("si la API falla, lo dice y no deja el gráfico vacío", async () => {
    globalThis.__espia.apiGet = () => Promise.reject(new Error("sin red"));
    const dom = montar();
    await cargarConDobles();
    const doc = dom.window.document;

    tocarModo(dom, "comparacion");
    await asentar();

    assert.match(
      doc.getElementById("comp-grafico").textContent,
      /No se pudo cargar/,
    );
  });
});

describe("la geometría del gráfico", () => {
  test("el ancho de cada mes tiene tope: con pocos meses no se separan", async () => {
    // La corrección que pidió Gustavo (2026-11-10): con tres meses y el
    // ancho repartido a secas, cada mes se quedaba con 160 px y las
    // barras terminaban a media pantalla una de la otra.
    for (const n of [1, 2, 3, 6, 12, 18]) {
      const g = geometria(n);
      assert.ok(
        g.slot <= 68,
        `con ${n} meses, el ancho por mes pasó de 68 (dio ${g.slot})`,
      );
      // Lo que de verdad se ve: la barra tiene que ser más ancha que el
      // hueco que la separa de la siguiente. Sin el tope, con tres
      // meses el hueco medía el doble que la barra.
      assert.ok(
        g.barra >= g.slot - g.barra,
        `con ${n} meses la barra (${g.barra}) quedó más angosta que el hueco (${g.slot - g.barra})`,
      );
    }
  });

  test("lo que sobra queda como margen a los costados: el grupo va centrado", () => {
    const g = geometria(3);
    const sobra = g.interior - g.slot * 3;
    // El grupo arranca a la mitad de lo que sobra, no pegado al eje.
    assert.ok(Math.abs(g.inicioX - (96 + sobra / 2)) < 0.01);
  });

  test("hasta siete meses entra en la pantalla; con más, crece", () => {
    assert.equal(geometria(7).cabe, true);
    assert.equal(geometria(7).ancho, 400);
    assert.equal(geometria(12).cabe, false);
    assert.ok(geometria(12).ancho > 400);
    assert.ok(geometria(18).ancho > geometria(12).ancho);
  });

  test("cero meses no rompe ni divide por cero", () => {
    assert.doesNotThrow(() => geometria(0));
    assert.equal(dibujar([]), "");
  });
});

describe("el dibujo", () => {
  const meses = [
    { year: 2026, month: 9, total: "100000.00" },
    { year: 2026, month: 10, total: null },
    { year: 2026, month: 11, total: "60000.00", parcial: true },
  ];

  test("un mes sin dato no dibuja barra: dice «sin dato»", () => {
    const svg = dibujar(meses);
    // Dos barras para tres meses: la del medio no existe. Con un cero
    // habría tres, y la del medio se leería como «ese mes no gasté».
    assert.equal((svg.match(/<rect/g) || []).length, 2);
    assert.match(svg, /sin dato/);
  });

  test("publica la escala del texto, como cualquier gráfico del sistema", () => {
    // F13-T01: es lo que hace que la letra se vea igual en los cuatro
    // gráficos.
    assert.match(dibujar(meses), /--escala-grafico:/);
  });

  test("cada barra queda identificada por su posición, para poder tocarla", () => {
    const svg = dibujar(meses);
    assert.match(svg, /data-mes="0"/);
    assert.match(svg, /data-mes="2"/);
    assert.ok(!svg.includes('data-mes="1"'), "el mes sin dato no es tocable");
  });

  test("la línea del promedio se dibuja punteada y con su valor", () => {
    const svg = dibujar(meses);
    assert.match(svg, /stroke-dasharray/);
    assert.match(svg, /prom\./);
  });
});
