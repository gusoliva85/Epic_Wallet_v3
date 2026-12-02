/**
 * Genera los PNG de la aplicacion instalada y del tab, a partir del
 * logotipo que dibujo Gustavo en `documentacion/ejemplos/` (F20-T23).
 *
 *   node scripts/generar-iconos.mjs
 *
 * Se corre a mano y casi nunca: solo cuando la marca cambia. No esta en
 * el `npm run build` a proposito — el build del servidor no tiene por
 * que levantar un navegador para rasterizar un icono, y los PNG viajan
 * versionados en el repositorio como cualquier otro recurso.
 *
 * Por que rasterizar y no poner el SVG en el manifiesto: Chrome en
 * Android instala el icono desde los PNG; con un SVG cae en el de
 * respaldo del navegador y en el escritorio aparece una hoja en blanco.
 *
 * ES LA BILLETERA SOLA EN TODOS LADOS, y es una decision de Gustavo
 * (2026-12-02, despues de ver las dos en el telefono): el icono del
 * escritorio es el mismo que el de la barra superior y el del login,
 * "la billetera sola con esa estetica, la que no tiene el nombre".
 * `Icono_Desktop.svg` —el que lleva "EPIC WALLET" escrito— queda en
 * `documentacion/ejemplos/` y hoy no lo usa nadie. Volver a ponerlo es
 * cambiar de que archivo sale cada salida de `SALIDAS`.
 *
 *   icon-192 / icon-512     el logotipo tal cual, con su esquina
 *   apple-touch-icon        redonda: `purpose: any` no se enmascara.
 *   maskable-512            el dibujo sobre el fondo A SANGRE, porque
 *                           el sistema pone la forma y recorta.
 *   favicon.svg / -32       lo mismo que el cuadrado, para el tab.
 */
import { chromium } from "playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ejemplos = resolve(raiz, "documentacion/ejemplos");
const destino = resolve(raiz, "web/icons");

/* La zona segura de un icono maskable.
 *
 * Android recorta con la forma que elija el fabricante y lo unico que
 * garantiza es el circulo del 80% del lado. Se encoge un poco mas que
 * eso para que el dibujo no quede lamiendo el borde del circulo. */
const ZONA_SEGURA = 0.76;

/* El maskable: fondo a sangre, sin esquinas redondas —las pone el
   sistema— y el dibujo centrado adentro de la zona segura. El `id` es
   lo que `encuadrarEnZonaSegura` busca para medirlo. */
function maskable(svg) {
  const defs = svg.slice(svg.indexOf("<defs>"), svg.indexOf("</defs>") + 7);
  const cuerpo = svg.slice(svg.indexOf("</defs>") + 7, svg.lastIndexOf("</svg>"));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
  ${defs}
  ${/* el fondo del logotipo, pero cuadrado */ ""}
  <rect width="88" height="88" fill="url(#bgGrad)"/>
  <g id="contenido">${cuerpo.replace(/<rect width="88"[^>]*\/>/, "").trim()}</g>
</svg>`;
}

async function main() {
  const inicio = await readFile(resolve(ejemplos, "Icono_Inicio.svg"), "utf8");

  const SALIDAS = [
    { archivo: "icon-192.png", svg: inicio, px: 192 },
    { archivo: "icon-512.png", svg: inicio, px: 512 },
    { archivo: "apple-touch-icon.png", svg: inicio, px: 180 },
    { archivo: "maskable-512.png", svg: maskable(inicio), px: 512, encuadrar: true },
    { archivo: "favicon-32.png", svg: inicio, px: 32 },
  ];

  await mkdir(destino, { recursive: true });

  /* El favicon vectorial: el navegador de escritorio que lo soporta lo
     usa en cualquier tamaño sin interpolar. Es el logotipo tal cual, asi
     que se copia; no hay nada que rasterizar. */
  await writeFile(resolve(destino, "favicon.svg"), inicio.trim() + "\n", "utf8");
  console.log("favicon.svg");

  const navegador = await chromium.launch();
  try {
    for (const { archivo, svg, px, encuadrar } of SALIDAS) {
      const pagina = await navegador.newPage({
        viewport: { width: px, height: px },
        deviceScaleFactor: 1,
      });

      // El SVG se incrusta a tamaño exacto: nada de margenes del body ni
      // de la linea base de un `<img>`, que dejan un pixel transparente
      // en el borde de abajo.
      await pagina.setContent(
        `<!doctype html><html><head><meta charset="utf-8"><style>
           html,body{margin:0;padding:0;background:transparent}
           svg{display:block;width:${px}px;height:${px}px}
         </style></head><body>${svg}</body></html>`,
        { waitUntil: "load" },
      );

      // El encuadre de la zona segura se MIDE sobre el dibujo ya
      // renderizado; nunca es un numero escrito a mano. Se compara la
      // DIAGONAL de la caja y no su ancho, porque lo que tiene que
      // entrar en el circulo son sus esquinas.
      if (encuadrar) {
        const m = await pagina.evaluate((zona) => {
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
          `  zona segura: caja de diagonal ${m.diagonal.toFixed(1)} centrada ` +
            `en (${m.cx.toFixed(1)} \u00b7 ${m.cy.toFixed(1)}), encogida al ` +
            `${(m.escala * 100).toFixed(1)}%`,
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
