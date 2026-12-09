/* Pruebas del service worker · F23-T02
   Se corren con `npm test` (`node --test tests/js/*.test.mjs`).

   POR QUÉ EXISTE ESTA PRUEBA, SI NO SE TESTEA LA INTERFAZ

   Porque esto no se ve en la pantalla hasta que es tarde. El
   2026-12-09 una usuaria no pudo abrir la aplicacion: le aparecía
   `ERR_FAILED` y nada más, mientras el servidor respondia 200 a todo
   el mundo. La causa era este archivo: interceptaba la navegación y,
   si la red fallaba, dejaba `respondWith` con una promesa RECHAZADA.
   Chrome entonces no muestra su pantalla de «sin conexión» ni
   reintenta — muestra un error pelado y sin salida.

   El criterio del proyecto es «si el test falla, ¿me enteré de algo que
   la pantalla no me hubiera mostrado?». Acá la respuesta es que sí:
   para verlo en la pantalla hay que estar en el teléfono equivocado,
   en la red equivocada, en el momento equivocado. La regla, en cambio,
   se comprueba en un milisegundo.

   LO QUE SE PRUEBA ES UNA SOLA REGLA: una navegación NO se intercepta
   nunca. Todo lo demás de abajo son los bordes de esa misma regla. */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..", "..");
const ORIGEN = "https://13-140-36-93.sslip.io";

/* Monta el service worker en un ámbito falso y devuelve sus oyentes.
   No hace falta jsdom: el worker no toca el DOM, sólo `self`. */
function montar() {
  const codigo = readFileSync(resolve(RAIZ, "web", "service-worker.js"), "utf8");
  const oyentes = {};
  const self = {
    addEventListener: (tipo, fn) => {
      oyentes[tipo] = fn;
    },
    skipWaiting: () => {},
    clients: { claim: async () => {} },
    location: { origin: ORIGEN },
  };
  const caches = { keys: async () => [], delete: async () => true };
  // El worker se evalúa con su propio `self`, como en el navegador.
  new Function("self", "caches", "fetch", codigo)(self, caches, async () => ({}));
  return oyentes;
}

/* Un evento de fetch falso: anota si alguien llamó a respondWith. */
function eventoFetch({ url, metodo = "GET", modo = "cors" }) {
  const ev = {
    request: { method: metodo, mode: modo, url },
    respondido: false,
    respondWith(p) {
      ev.respondido = true;
      ev.respuesta = p;
      // Que una promesa rechazada no tumbe el proceso de pruebas.
      if (p && typeof p.catch === "function") p.catch(() => {});
    },
  };
  return ev;
}

describe("service worker · la navegación no se intercepta", () => {
  const { fetch: alPedir } = montar();

  test("existe un manejador de fetch (Chrome lo mira para instalar)", () => {
    assert.equal(typeof alPedir, "function");
  });

  /* LA REGLA. Si esta prueba se pone en rojo, no se 'arregla' la
     prueba: se saca la intercepción de la navegación. */
  test("una navegación NUNCA se intercepta", () => {
    for (const url of [
      `${ORIGEN}/`,
      `${ORIGEN}/?source=pwa`, // el start_url de la PWA: el caso real
      `${ORIGEN}/index.html`,
      `${ORIGEN}/#/inicio`,
    ]) {
      const ev = eventoFetch({ url, modo: "navigate" });
      alPedir(ev);
      assert.equal(ev.respondido, false, `interceptó la navegación a ${url}`);
    }
  });

  test("un módulo de /src/ sí se pide a la red a propósito", () => {
    const ev = eventoFetch({ url: `${ORIGEN}/src/js/router.js` });
    alPedir(ev);
    assert.equal(ev.respondido, true);
  });

  test("la API no pasa por el worker", () => {
    const ev = eventoFetch({ url: `${ORIGEN}/api/dashboard` });
    alPedir(ev);
    assert.equal(ev.respondido, false);
  });

  test("lo que no es GET no pasa", () => {
    const ev = eventoFetch({ url: `${ORIGEN}/src/js/router.js`, metodo: "POST" });
    alPedir(ev);
    assert.equal(ev.respondido, false);
  });

  test("otro origen no pasa (las fuentes de Google se cachean solas)", () => {
    const ev = eventoFetch({ url: "https://fonts.gstatic.com/src/x.woff2" });
    alPedir(ev);
    assert.equal(ev.respondido, false);
  });
});
