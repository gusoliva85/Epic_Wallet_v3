/* Lo que se rompió mirándolo en el celular · F22-T05

   Estas pruebas existen porque la primera versión salió mal en tres
   cosas que el ojo ve enseguida y ningún test veía: el sello de la
   marca era un cuadrado negro, los bloques del tablero estaban
   pegados uno contra otro, y el ojo de la contraseña era una mancha.

   NO SE TESTEA QUE QUEDE LINDO. Se testea una sola cosa, y es la que
   causó las tres: **todo `<svg>` de trazo que el administrador agrega
   tiene que declarar `fill: none`**, porque un `<path>` sin reglas se
   pinta relleno de negro. En la billetera eso nunca pasó porque cada
   componente suyo ya las trae; las piezas nuevas de acá no las
   heredan de ningún lado.

   El resto —el aire entre bloques— se mira en el teléfono. Lo único
   que se fija acá es que la regla que lo da no desaparezca. */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const leer = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");

const CSS = leer("../../web-admin/src/styles/admin.css");
const HTML = leer("../../web-admin/index.html");

/** Las reglas de `admin.css`, como pares selector → cuerpo. */
function reglas() {
  const fuera = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...fuera.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    sel: m[1].trim().replace(/\s+/g, " "),
    cuerpo: m[2],
  }));
}

test("toda pieza de SVG propia declara fill:none", () => {
  // Si no lo declara, el navegador rellena el trazo de negro. Es
  // exactamente lo que dejó el sello como un cuadrado oscuro y vacío.
  const deSvg = reglas().filter((r) => / svg$/.test(r.sel) || r.sel.endsWith("svg"));
  assert.ok(deSvg.length >= 3, "deberían ser al menos el sello, el ojo y la flecha");

  for (const r of deSvg) {
    // Las reglas que sólo cambian el color no necesitan repetirlo:
    // lo que se exige es que ninguna DEFINA el dibujo sin apagar el
    // relleno. Se mira sólo a las que fijan el tamaño, que son las
    // que montan la pieza.
    if (!/width:/.test(r.cuerpo)) continue;
    assert.match(r.cuerpo, /fill:\s*none/, `${r.sel} dibuja sin apagar el relleno`);
    assert.match(r.cuerpo, /stroke:/, `${r.sel} no dice de qué color va el trazo`);
  }
});

test("los bloques del tablero tienen separación en cualquier ancho", () => {
  // La regla vivía sólo dentro de `@media (min-width: 960px)`, así
  // que en el teléfono el resumen, la cola, el gráfico y las cuentas
  // se apilaban pegados. Lo que se fija es que la declaración esté
  // FUERA de cualquier media query.
  const sinMedias = CSS.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\}\s*)*\}/g, "");
  const bloque = sinMedias.match(/\.admin-columnas[^{]*\{[^}]*\}/);
  assert.ok(bloque, "`.admin-columnas` no tiene reglas fuera de un @media");
  assert.match(bloque[0], /gap:/, "las columnas se apilan sin separación");
  assert.match(bloque[0], /> div/, "la separación tiene que valer también adentro de cada columna");
});

test("el campo de contraseña trae su botón de ver y no ver", () => {
  assert.match(HTML, /id="btn-ojo"/);
  // `aria-pressed` y no una clase: es lo que hace que un lector de
  // pantalla diga si está activado.
  assert.match(HTML, /aria-pressed="false"/);
  assert.match(HTML, /aria-label="Mostrar la contraseña"/);
  // Y el campo arranca oculto, que es lo mínimo.
  assert.match(HTML, /id="clave"[\s\S]{0,200}type="password"/);
});

test("ningún color escrito a mano en el CSS propio", () => {
  const fuera = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const prohibido of [/#[0-9a-f]{3,8}\b/i, /\brgba?\(/, /\bhsla?\(/]) {
    const hay = fuera.match(prohibido);
    assert.equal(hay, null, `color a mano en admin.css: ${hay?.[0]}`);
  }
});
