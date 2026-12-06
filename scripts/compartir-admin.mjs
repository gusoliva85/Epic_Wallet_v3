/* Lleva al administrador las piezas que ya existen en la billetera.
   F22-T05

   POR QUÉ UNA COPIA DEL BUILD Y NO UN IMPORT. Las dos aplicaciones se
   sirven en dominios distintos y cada una se publica desde su propio
   volumen: un `import "../../web/src/js/..."` da 404 en el navegador,
   porque esa carpeta no existe del lado del administrador.

   La diferencia con copiar a mano es la que importa: **el archivo
   sigue teniendo un solo dueño**. Estas copias se regeneran en cada
   build, están en `.gitignore` y nadie las edita. Si alguien toca
   `web/src/js/components/sheet.js`, el administrador cambia con él en
   el próximo build; si alguien edita la copia, el próximo build se la
   lleva puesta.

   Los tres CSS no pasan por acá: esos sí se importan desde su lugar,
   porque Tailwind resuelve los `@import` al compilar y el resultado
   es un solo archivo. */

import { cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DESTINO = join(RAIZ, "web-admin", "src", "js", "compartido");

/** Qué se comparte, y por qué cada uno. */
const PIEZAS = [
  // El velo, la trampa de foco, el Esc y el bloqueo del scroll de
  // atrás. Son 250 líneas que ya están resueltas y probadas.
  ["web/src/js/components/sheet.js", "sheet.js"],
  // `esc()`. Todo dato del servidor pasa por ahí antes de entrar en
  // una plantilla (skill §1, regla 5).
  ["web/src/js/format.js", "format.js"],
  // El tema claro/oscuro, con su `window.EpicTema`. Va bloqueante en
  // el <head>, igual que en la billetera.
  ["web/src/js/tema.js", "tema.js"],
];

const AVISO = `/* GENERADO POR scripts/compartir-admin.mjs · NO EDITAR.
   El original es %s. Cualquier cambio acá se pierde en el próximo build. */
`;

await mkdir(DESTINO, { recursive: true });

for (const [origen, nombre] of PIEZAS) {
  const destino = join(DESTINO, nombre);
  await cp(join(RAIZ, origen), destino);
  const texto = await (await import("node:fs/promises")).readFile(destino, "utf8");
  await writeFile(destino, AVISO.replace("%s", origen) + texto, "utf8");
}

console.log(`compartidas ${PIEZAS.length} piezas en web-admin/src/js/compartido/`);
