/* Las vistas del administrador · F22-T05
   Referencia: `documentacion/03_Roadmap.md` · Fase 22

   Son funciones puras —entran datos, sale una cadena— así que se
   prueban sin navegador.

   Lo que se prueba es lo que mirar la pantalla NO muestra:

   - que ningún dato del servidor entre sin pasar por `esc()`, que es
     la regla 5 de la skill y la única forma de que un correo con un
     `<` no se convierta en etiqueta;
   - que la pantalla no escriba ningún color a mano;
   - que las cifras que se ven coincidan con las que llegaron.

   Lo demás —que quede lindo, que entre en 390 px— se verifica
   mirando el teléfono, y por eso no hay un test. */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { readFileSync } from "node:fs";

// `fileURLToPath` y no `.pathname`: en Windows el pathname trae
// barra de más y los espacios en %20, y `join` arma una ruta que no
// existe. Es la misma trampa que ya anotó `tests/js/guia.test.mjs`.
const RAIZ = fileURLToPath(new URL("../../", import.meta.url));

const { resumen, cola, fila, filas, grafico, detalle, enlace } = await import(
  new URL("../../web-admin/src/js/vistas.js", import.meta.url).href
);

/* ---------- datos de mentira, con la forma de los de verdad ---------- */

const CUENTA = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "alguien@example.com",
  username: "alguien",
  display_name: null,
  activa: true,
  es_admin: false,
  alta: "2026-10-11T12:00:00Z",
  ultimo_ingreso: "2026-12-06T09:14:00Z",
  ultimo_movimiento: "2026-12-05",
  movimientos: 86,
  meses: 2,
  categorias: 21,
  pide_clave: false,
};

const RESUMEN = {
  cuentas: 6,
  activas: 6,
  con_datos: 3,
  movieron_7: 2,
  movieron_30: 3,
  movimientos: 243,
  pedidos: 1,
  altas: [
    { mes: "2026-10", cuantas: 2 },
    { mes: "2026-11", cuantas: 4 },
    { mes: "2026-12", cuantas: 0 },
  ],
  respaldo_horas: 2.1,
  respaldo_verificado: true,
};

const con = (cambios) => ({ ...CUENTA, ...cambios });

/* ===================================================================
   Lo que no se puede romper
   =================================================================== */

test("ningún dato del servidor entra sin escapar", () => {
  const malicioso = con({
    email: '<img src=x onerror="alert(1)">',
    id: '"><script>alert(1)</script>',
  });
  const todo = [
    fila(malicioso),
    filas([malicioso]),
    cola([{ ...malicioso, pide_clave: true }]),
    detalle(malicioso),
  ].join("\n");

  assert.ok(!todo.includes("<img src=x"), "un correo con HTML entró crudo");
  assert.ok(!todo.includes("<script>"), "un id con HTML entró crudo");
  assert.ok(todo.includes("&lt;img"), "debería haberse escapado a entidades");
});

test("el enlace de contraseña también se escapa", () => {
  const html = enlace({
    enlace: 'https://x/?t=<script>"',
    minutos: 30,
    email: "a@b.com",
  });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("ninguna vista escribe un color a mano", () => {
  const todo = [
    resumen(RESUMEN),
    cola([con({ pide_clave: true })]),
    filas([CUENTA]),
    grafico(RESUMEN.altas),
    detalle(CUENTA),
    enlace({ enlace: "https://x", minutos: 30, email: "a@b.com" }),
  ].join("\n");

  // Un `#rrggbb`, un `rgb(`, un `hsl(`: todos salen de tokens.css o
  // no van. La única excepción son los `var(--...)`, que son el token.
  for (const prohibido of [/#[0-9a-f]{3,8}\b/i, /\brgba?\(/, /\bhsla?\(/]) {
    const encontrado = todo.match(prohibido);
    assert.equal(encontrado, null, `color escrito a mano: ${encontrado?.[0]}`);
  }
});

/* ===================================================================
   Que lo que se ve sea lo que llegó
   =================================================================== */

test("el resumen muestra las cuatro cifras que llegaron", () => {
  const html = resumen(RESUMEN);
  assert.ok(html.includes(">6<"), "la cantidad de cuentas");
  assert.ok(html.includes(">243<"), "los movimientos");
  assert.ok(html.includes("hace 2 h"), "el respaldo");
  assert.ok(html.includes("3 cuentas sin estrenar"));
});

test("la cola sólo muestra a quien pidió, y no aparece si no pidió nadie", () => {
  assert.equal(cola([CUENTA, con({ id: "2", email: "b@c.com" })]), "");

  const html = cola([CUENTA, con({ id: "2", email: "pide@c.com", pide_clave: true })]);
  assert.ok(html.includes("pide@c.com"));
  assert.ok(!html.includes("alguien@example.com"));
  assert.ok(html.includes('class="pill t-pend">1<'));
});

test("una cuenta sin movimientos lo dice en vez de poner una fecha", () => {
  const html = fila(con({ movimientos: 0, ultimo_movimiento: null, meses: 0 }));
  assert.ok(html.includes("nunca cargó nada"));
  assert.ok(html.includes(">0</b>"));
  assert.ok(html.includes("row-ico--tinta"), "el icono de la cuenta sin estrenar");
});

test("la fila de quien pide contraseña se marca", () => {
  assert.ok(fila(con({ pide_clave: true })).includes("row--pide"));
  assert.ok(!fila(CUENTA).includes("row--pide"));
});

test("la fila dice si la cuenta está desactivada", () => {
  assert.ok(fila(con({ activa: false })).includes("desactivada"));
  assert.ok(!fila(CUENTA).includes("desactivada"));
});

test("cada fila lleva el id con el que se abre su detalle", () => {
  const html = filas([CUENTA, con({ id: "otro", email: "b@c.com" })]);
  assert.ok(html.includes(`data-abrir="${CUENTA.id}"`));
  assert.ok(html.includes('data-abrir="otro"'));
});

/* ===================================================================
   El gráfico
   =================================================================== */

test("el gráfico dibuja una barra por mes y la más alta es la mayor", () => {
  const html = grafico(RESUMEN.altas);
  const barras = [...html.matchAll(/<rect class="bar"[^>]*height="([\d.]+)"/g)].map((m) =>
    Number(m[1]),
  );
  assert.equal(barras.length, 3);
  assert.ok(barras[1] > barras[0], "noviembre tuvo más altas que octubre");
  // El mes sin altas no desaparece: deja su hueco, que es el dato.
  assert.ok(barras[2] < 3);
  assert.ok(html.includes(">nov<"));
});

test("sin altas no hay gráfico", () => {
  assert.equal(grafico([]), "");
});

/* ===================================================================
   El detalle
   =================================================================== */

test("el detalle de la propia cuenta avisa que no se puede desactivar", () => {
  const html = detalle(con({ es_admin: true }));
  assert.ok(html.includes("no se puede desactivar desde acá"));
});

test("una cuenta desactivada ofrece volver a activarla, no desactivarla", () => {
  const html = detalle(con({ activa: false }));
  assert.ok(html.includes("Volver a activar"));
  assert.ok(!html.includes("btn--peligro"));
});

test("sólo quien pidió contraseña tiene el botón de sacarlo de la cola", () => {
  assert.ok(detalle(con({ pide_clave: true })).includes("btn-descartar"));
  assert.ok(!detalle(CUENTA).includes("btn-descartar"));
});

test("el detalle no muestra ningún importe ni descripción", () => {
  // La contracara de `tests/api/test_admin.py`: allá se comprueba que
  // el servidor no los mande, acá que la pantalla no los pida.
  const fuente = readFileSync(join(RAIZ, "web-admin/src/js/vistas.js"), "utf8");
  for (const campo of ["amount", "description", "total_amount", "opening_balance"]) {
    assert.ok(!fuente.includes(campo), `vistas.js nombra ${campo}`);
  }
});
