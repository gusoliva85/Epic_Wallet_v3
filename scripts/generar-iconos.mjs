/**
 * Genera los PNG de la aplicacion instalada y del tab, a partir de los
 * dos SVG que dibujo Gustavo en `documentacion/ejemplos/` (F20-T23).
 *
 *   node scripts/generar-iconos.mjs
 *
 * Se corre a mano y casi nunca: solo cuando la marca cambia. No esta en
 * el `npm run build` a proposito — el build del servidor no tiene por
 * que bajar una tipografia de Google para rasterizar un icono, y los
 * PNG viajan versionados en el repositorio como cualquier otro recurso.
 *
 * Por que rasterizar y no poner el SVG en el manifiesto: Chrome en
 * Android instala el icono desde los PNG del manifiesto; con un SVG
 * cae en el de respaldo del navegador y en el escritorio aparece una
 * hoja en blanco.
 *
 * Que archivo sale de cual, y por que:
 *
 *   icon-192 / icon-512     Icono_Desktop  — el icono de la aplicacion
 *                           instalada, con "EPIC WALLET" escrito. Es el
 *                           que se ve grande, donde el texto se lee.
 *   apple-touch-icon        Icono_Desktop  — lo mismo en iOS.
 *   maskable-512            Icono_Desktop  — el que termina en el
 *                           escritorio: el lanzador de Android usa el
 *                           maskable y no el cuadrado cuando hay uno.
 *                           Es el mismo dibujo con texto, a sangre y
 *                           encogido hasta entrar entero en el circulo
 *                           de zona segura. Lo que se pierde es el
 *                           filete naranja del borde, que vive justo
 *                           donde el sistema recorta.
 *   favicon-32 / favicon.svg
 *                           Icono_Inicio   — a 16 px el texto es una
 *                           mancha. La billetera sola si se reconoce.
 */
import { chromium } from "playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ejemplos = resolve(raiz, "documentacion/ejemplos");
const destino = resolve(raiz, "web/icons");

/* La tipografia del "EPIC WALLET" del icono de escritorio. No esta en la
   aplicacion —ahi mandan Outfit e Inter—, asi que se baja solo para
   rasterizar y queda horneada en el PNG: cero costo en el navegador. Sin
   esto el texto cae en la fuente del sistema y las letras cambian. */
const FUENTE =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800&display=swap";

/* El dibujo de la billetera, en el espacio de 88 del logotipo y sin su
   fondo: lo comparten el maskable y el favicon, que lo encuadran
   distinto. Es el mismo trazo que el `<symbol>` de `index.html`, con los
   colores escritos porque aca no hay tokens que leer. */
const BILLETERA = `
  <defs>
    <linearGradient id="t" x1="12" y1="8" x2="52" y2="34" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F07846"/><stop offset="100%" stop-color="#C24718"/>
    </linearGradient>
    <linearGradient id="c" x1="8" y1="22" x2="54" y2="56" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#EAE5DC"/>
    </linearGradient>
  </defs>
  <g transform="translate(11, 11) scale(1.03125)">
    <rect x="18" y="8" width="35" height="24" rx="5.5" transform="rotate(7 36 20)" fill="#9BA1AE" fill-opacity="0.55"/>
    <rect x="12" y="10" width="38" height="25" rx="6" transform="rotate(-10 31 22)" fill="url(#t)"/>
    <path d="M7 29C7 24.5817 10.5817 21 15 21H21.5C23.5 21 25 22.3 26.4 23.8C27.8 25.3 29.7 26.2 32 26.2C34.3 26.2 36.2 25.3 37.6 23.8C39 22.3 40.5 21 42.5 21H48C52.4183 21 56 24.5817 56 29V48C56 52.4183 52.4183 56 48 56H15C10.5817 56 7 52.4183 7 48V29Z" fill="url(#c)"/>
    <rect x="37" y="32.5" width="21" height="13" rx="5.5" fill="#161920"/>
    <circle cx="44.5" cy="39" r="3.4" fill="#F07846"/>
  </g>`;

const FONDO = `
  <defs>
    <radialGradient id="f" cx="22%" cy="18%" r="90%">
      <stop offset="0%" stop-color="#2F3542"/><stop offset="100%" stop-color="#14171D"/>
    </radialGradient>
  </defs>`;

/* El maskable: el icono que de verdad se ve en el escritorio.
 *
 * Cuando el manifiesto declara un `maskable`, el lanzador de Android usa
 * ESE y no el cuadrado: por eso lleva el dibujo con el texto, el mismo
 * que el icono de instalar. Se comprobo mirando el telefono de Gustavo
 * (2026-12-02): lo que tenia en el escritorio era el maskable anterior.
 *
 * Android recorta con la forma que elija el fabricante y lo unico que
 * garantiza es el circulo del 80% del lado. Entonces:
 *
 *   - el fondo va A SANGRE, sin esquinas redondas: las pone el sistema;
 *   - el filete naranja del borde NO va, porque vive justo donde se
 *     recorta y saldria a pedazos;
 *   - el dibujo entero —billetera y texto— se encoge hasta que su caja
 *     entra en el circulo, y se centra en el.
 *
 * El factor no se elige a ojo: `encuadrarEnZonaSegura()` mide la caja
 * del dibujo ya renderizado y calcula cuanto hay que encogerlo para que
 * su DIAGONAL quede en el 76% del lado. La diagonal y no el ancho,
 * porque lo que tiene que entrar en el circulo son las esquinas de la
 * caja. Si el dibujo cambia, el numero se recalcula solo.
 */
const ZONA_SEGURA = 0.76;

/* El contenido del icono de escritorio sin su fondo ni su filete: lo que
   se encuadra. Sale del propio `Icono_Desktop.svg` para no tener el
   dibujo escrito dos veces — se le quitan los dos `<rect>` del fondo y
   los `<line>` del filete no, que esos son parte del texto. */
function contenidoDesktop(svg) {
  const cuerpo = svg.slice(svg.indexOf("</defs>") + 7, svg.lastIndexOf("</svg>"));
  return cuerpo
    .replace(/<rect width="88"[^>]*\/>/, "")           // el fondo
    .replace(/<rect x="2\.5"[^>]*\/>/, "")             // el filete del borde
    .trim();
}

function maskableDesktop(svg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
  ${svg.slice(svg.indexOf("<defs>"), svg.indexOf("</defs>") + 7)}
  <rect width="88" height="88" fill="url(#bgGradV2)"/>
  <g id="contenido">${contenidoDesktop(svg)}</g>
</svg>`;
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
  ${FONDO}
  <rect width="88" height="88" rx="24" fill="url(#f)"/>
  ${BILLETERA}
</svg>`;

async function main() {
  const inicio = await readFile(resolve(ejemplos, "Icono_Inicio.svg"), "utf8");
  const desktop = await readFile(resolve(ejemplos, "Icono_Desktop.svg"), "utf8");

  const salidas = [
    { archivo: "icon-192.png", svg: desktop, px: 192 },
    { archivo: "icon-512.png", svg: desktop, px: 512 },
    { archivo: "apple-touch-icon.png", svg: desktop, px: 180 },
    { archivo: "maskable-512.png", svg: maskableDesktop(desktop), px: 512, encuadrar: true },
    { archivo: "favicon-32.png", svg: FAVICON, px: 32 },
  ];

  await mkdir(destino, { recursive: true });

  /* El favicon vectorial: el navegador de escritorio que lo soporta lo
     usa en cualquier tamaño sin interpolar. Es el dibujo con su fondo
     redondeado, igual que el PNG de 32. */
  await writeFile(resolve(destino, "favicon.svg"), FAVICON.trim() + "\n", "utf8");
  console.log("favicon.svg");

  const navegador = await chromium.launch();
  try {
    for (const { archivo, svg, px, encuadrar } of salidas) {
      const pagina = await navegador.newPage({
        viewport: { width: px, height: px },
        deviceScaleFactor: 1,
      });

      // El SVG se incrusta a tamaño exacto: nada de margenes del body ni
      // de la linea base de un `<img>`, que dejan un pixel transparente
      // en el borde de abajo.
      await pagina.setContent(
        `<!doctype html><html><head><meta charset="utf-8">
         <link rel="stylesheet" href="${FUENTE}">
         <style>
           html,body{margin:0;padding:0;background:transparent}
           svg{display:block;width:${px}px;height:${px}px}
         </style></head><body>${svg}</body></html>`,
        { waitUntil: "load" },
      );
      await pagina.evaluate(() => document.fonts.ready);

      // El encuadre de la zona segura, medido sobre el dibujo ya
      // renderizado: nunca un numero escrito a mano. Va despues de las
      // fuentes a proposito — el ancho del texto es parte de la caja, y
      // medido antes de que la tipografia cargue da otro resultado.
      if (encuadrar) {
        const medida = await pagina.evaluate((zona) => {
          const g = document.getElementById("contenido");
          const b = g.getBBox();
          const diagonal = Math.hypot(b.width, b.height);
          const escala = (88 * zona) / diagonal;
          const cx = b.x + b.width / 2;
          const cy = b.y + b.height / 2;
          g.setAttribute(
            "transform",
            `translate(44 44) scale(${escala.toFixed(4)}) translate(${-cx.toFixed(2)} ${-cy.toFixed(2)})`,
          );
          return { diagonal, escala, cx, cy };
        }, ZONA_SEGURA);
        console.log(
          `  zona segura: caja de diagonal ${medida.diagonal.toFixed(1)} ` +
            `centrada en (${medida.cx.toFixed(1)} · ${medida.cy.toFixed(1)}), ` +
            `encogida al ${(medida.escala * 100).toFixed(1)}%`,
        );
      }

      const buffer = await pagina.screenshot({
        type: "png",
        omitBackground: true,
        clip: { x: 0, y: 0, width: px, height: px },
      });
      await writeFile(resolve(destino, archivo), buffer);
      console.log(`${archivo}  ${px}x${px}  ${buffer.length} bytes`);
      await pagina.close();
    }
  } finally {
    await navegador.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
