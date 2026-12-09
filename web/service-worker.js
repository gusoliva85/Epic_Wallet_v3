/* ============================================================
   Service worker de Epic Wallet
   Referencia: 02_Documento_Tecnico.md §15.1

   ESTADO: F00-T11 · mínimo a propósito, corregido en F23-T02.
   TODAVÍA NO CACHEA NADA: las estrategias de caché se implementan en
   la tarea de PWA offline. Lo único que hace además de instalarse es
   FORZAR la red para los módulos de `/src/`, que es lo contrario de
   cachear — ver el manejador de 'fetch'.

   LA NAVEGACIÓN NO SE TOCA. Es la regla que dejó F23-T02 y está
   explicada entera abajo: interceptarla ponía a toda la aplicación
   a un `fetch` fallido de distancia de una pantalla muerta.

   Que no cachee es deliberado: un service worker a medias que
   guarde respuestas sin una estrategia de invalidación deja
   versiones viejas pegadas y es más difícil de depurar que no
   tener ninguno.
   ============================================================ */

const VERSION = "0.3.0";

self.addEventListener("install", () => {
  // Tomar el control sin esperar a que se cierren las pestañas viejas.
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      // Limpieza preventiva: si una versión futura dejó cachés y se
      // vuelve atrás, no quedan colgados.
      const nombres = await caches.keys();
      await Promise.all(
        nombres.filter((n) => !n.endsWith(VERSION)).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

/* ------------------------------------------------------------------
   El único manejador de 'fetch' que hay, y NO es una caché.

   Sigue sin cachear nada (eso es la tarea de PWA offline). Lo que
   hace es lo contrario: obliga a que los módulos de JavaScript se
   pidan a la red, sin pasar por la caché HTTP del navegador.

   Por qué existe. Esos archivos se publican siempre con el mismo
   nombre y, hasta el 2026-11-28, el borde los servía sin ninguna
   cabecera de caché; Chrome entonces aplica su caching heurístico y
   se queda con la versión vieja el tiempo que quiere. El resultado
   fue un teléfono con el CSS nuevo y el JavaScript de la versión
   anterior: tarjetas rotas, bloques negros y la tarjeta héroe sin su
   anillo. El arreglo de fondo es la cabecera `Cache-Control` del
   Caddyfile, que ya está puesta. Esto es lo que rescata a un cliente
   que YA tiene la versión vieja guardada: la cabecera nueva no sirve
   de nada si el navegador no vuelve a preguntar.

   ------------------------------------------------------------------
   LAS NAVEGACIONES NO SE TOCAN, Y ESO ES EL PUNTO (F23-T02)

   Hasta la versión 0.2.0 esto también interceptaba la navegación
   —el HTML, `/` y `/index.html`—. Era un error, y de los caros:

       respondWith(fetch(...).catch(() => fetch(pedido)))

   Si los dos intentos fallaban, `respondWith` quedaba con una promesa
   RECHAZADA. Y una promesa rechazada ahí no le devuelve el control al
   navegador: Chrome no muestra su pantalla de «sin conexión», no
   reintenta y no se recupera. Muestra `ERR_FAILED` pelado, que no se
   entiende y no tiene salida.

   Es decir: interceptábamos la navegación, le quitábamos a Chrome su
   propia red de contención, y no poníamos nada en su lugar. Una
   usuaria se quedó sin poder abrir la aplicación por esto el
   2026-12-09, mientras el servidor respondía 200 a todo el mundo.

   Ahora el manejador NO mira las navegaciones. Las tres consecuencias
   son a favor:

     · Si la red falla, el navegador hace lo suyo: su pantalla
       conocida, con su botón de recargar. Nunca más un callejón.
     · El HTML ya viaja con `Cache-Control: no-cache` desde el borde,
       así que forzar la red desde acá no agregaba nada: la cabecera
       obliga a revalidar igual.
     · El manejador sigue existiendo, que es lo que Chrome mira para
       considerar la aplicación instalable.

   Si algún día esto vuelve a atender navegaciones, va con una
   pantalla propia cacheada en el `install` y NUNCA con una promesa
   que pueda rechazar. Las dos cosas juntas o ninguna.

   Sólo GET, sólo del mismo origen, sólo `/src/`. La API no pasa por
   acá —se sirve con `no-store` desde el borde— y las fuentes y los
   iconos se siguen cacheando como corresponde.

   Si la red falla, se reintenta la petición normal. Y si eso también
   falla, el pedido falla como fallaría sin service worker: es un
   subrecurso, no una navegación, así que no hay pantalla que romper.
   ------------------------------------------------------------------ */
self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;

  // Una navegación NO se intercepta nunca. Ver el comentario de arriba.
  if (pedido.mode === "navigate") return;

  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;

  if (!url.pathname.startsWith("/src/")) return;

  evento.respondWith(
    fetch(url.href, { cache: "reload", credentials: "same-origin" }).catch(() =>
      fetch(pedido),
    ),
  );
});
