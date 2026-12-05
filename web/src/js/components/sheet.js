/* Hoja inferior y cajón lateral · F01-T11
   Referencia: 02_Documento_Tecnico.md §13.5 y §13.6 · mockup 01

   Una hoja es cualquier panel que se abre encima de la aplicación. En
   el teléfono sube desde abajo; desde 900 px, según su variante, pasa
   a cajón lateral derecho (`.hoja--cajon`, para ver un detalle) o a
   modal centrado (`.hoja--modal`, para un formulario).

   Esto reemplaza la versión mínima que F01-T06 tenía dentro de
   barra-inferior.js. Lo que agrega es lo que convierte una hoja en algo
   usable de verdad: el fondo no hace scroll, el foco no se escapa y lo
   de atrás no se puede tocar ni leer.

       const hoja = crearHoja(document.getElementById("hoja-mas"), {
         disparador: boton,
       });
       hoja.abrir();
*/

/* Lo que puede recibir foco dentro de una hoja. `:not([disabled])` y el
   tabindex negativo importan: un botón apagado o sacado del orden de
   tabulación no puede ser el borde del ciclo, o el foco se queda
   trabado ahí. */
const ENFOCABLES = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/* Las hojas abiertas, de abajo hacia arriba. Es una PILA y no un
   contador porque hay tres cosas que dependen de cuál está arriba y de
   cuáles siguen abiertas debajo:

   - el scroll del fondo se bloquea con la primera y se suelta con la
     última (si cada hoja lo manejara sola, abrir un detalle desde
     dentro de otra soltaría el scroll al cerrar la de arriba);
   - `inert` tiene que seguir puesto en el fondo mientras quede alguna
     abierta, y sacado de las que están abiertas debajo;
   - Escape cierra SÓLO la de arriba.

   Hasta F21-T03 era un contador y las dos últimas no funcionaban: con
   el selector abierto encima del alta de movimiento, Escape cerraba las
   dos y cerrar el selector dejaba la aplicación de atrás tocable otra
   vez por detrás del formulario. */
const pila = [];
let scrollGuardado = 0;

function bloquearFondo() {
  if (pila.length > 1) return;

  scrollGuardado = window.scrollY;

  // `overflow: hidden` en el body NO alcanza: iOS lo ignora para el
  // scroller del documento y el fondo se sigue moviendo detrás de la
  // hoja. Con `position: fixed` el documento deja de desplazarse en
  // todos lados, pero salta al principio, así que hay que acordarse de
  // dónde estaba y devolverlo al cerrar.
  document.body.style.position = "fixed";
  document.body.style.top = `-${scrollGuardado}px`;
  document.body.style.width = "100%";
}

function soltarFondo() {
  if (pila.length > 0) return;

  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  // `instant`: con desplazamiento suave, al cerrar se ve a la página
  // viajando sola hasta donde estaba.
  window.scrollTo({ top: scrollGuardado, behavior: "instant" });
}

/* El `z-index` de `.hoja` en `components.css`. Está acá escrito porque
   acá se calcula el de las hojas de arriba, y si allá cambia, cambia
   este número y nada más. */
const Z_HOJA = 50;

/** Pone cada hoja de la pila por encima de la anterior, y el velo
    entre las dos de arriba.

    POR QUE HACE FALTA. Todas las `.hoja` comparten el mismo `z-index`,
    así que con dos abiertas gana la que está más abajo en el HTML, no
    la que se abrió última. `#hoja-selector` está antes que
    `#hoja-movimiento` en `index.html`, así que el selector de categoría
    se abría DETRÁS del formulario del alta: se veía el velo oscurecer,
    no se veía la lista, y aparecía recién al cerrar el formulario
    (Gustavo, 2026-12-05).

    La primera hoja no se toca —se queda con el valor del CSS— y el velo
    sólo se levanta cuando hay más de una: así el caso normal, que es
    una sola hoja, sigue siendo exactamente lo que dice el CSS.

    El tope real son tres (alta → selector → categoría nueva), o sea 56,
    y el aviso vive en 60: «Deshacer» sigue quedando por encima. */
function apilarZ(velo) {
  pila.forEach((hoja, i) => {
    hoja.style.zIndex = i === 0 ? "" : String(Z_HOJA + i * 3);
  });
  velo.style.zIndex = pila.length > 1 ? String(Z_HOJA + (pila.length - 1) * 3 - 1) : "";
}

/** Deja fuera del alcance del teclado y del lector todo lo que no sea
    una hoja abierta. Es lo que hace que `aria-modal` no sea una promesa
    vacía. Se recalcula entero en cada apertura y en cada cierre, a
    partir de la pila: así una hoja que se cierra no le saca el `inert`
    al fondo si abajo quedó otra abierta. */
function aislarFondo(fondo) {
  const hay = pila.length > 0;
  for (const nodo of document.body.children) {
    if (nodo === fondo || pila.includes(nodo)) {
      nodo.removeAttribute("inert");
    } else if (hay) {
      nodo.setAttribute("inert", "");
    } else {
      nodo.removeAttribute("inert");
    }
  }
}

/**
 * Convierte un elemento en una hoja.
 *
 * @param {HTMLElement} hoja
 * @param {{disparador?: HTMLElement, fondo?: HTMLElement,
 *          alAbrir?: () => void, alCerrar?: () => void}} opciones
 */
export function crearHoja(hoja, { disparador, fondo, alAbrir, alCerrar } = {}) {
  const velo = fondo ?? document.getElementById("fondo-hoja");
  if (!hoja || !velo) return null;

  let devolverFocoA = null;

  const estaAbierta = () => hoja.classList.contains("abierta");

  function enfocables() {
    return [...hoja.querySelectorAll(ENFOCABLES)].filter(
      // Un elemento escondido no se puede enfocar, y si entra en el
      // ciclo el foco desaparece de la pantalla.
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
  }

  function atraparFoco(ev) {
    // Igual que Escape: con dos hojas abiertas el ciclo del Tab es el
    // de la de arriba, no los dos a la vez.
    if (ev.key !== "Tab" || pila[pila.length - 1] !== hoja) return;

    const lista = enfocables();
    if (!lista.length) {
      // Sin nada que enfocar, el foco se queda en la hoja en lugar de
      // irse al fondo, que está inerte.
      ev.preventDefault();
      hoja.focus();
      return;
    }

    const primero = lista[0];
    const ultimo = lista[lista.length - 1];
    const actual = document.activeElement;

    if (ev.shiftKey && (actual === primero || !hoja.contains(actual))) {
      ev.preventDefault();
      ultimo.focus();
    } else if (!ev.shiftKey && (actual === ultimo || !hoja.contains(actual))) {
      ev.preventDefault();
      primero.focus();
    }
  }

  function abrir() {
    if (estaAbierta()) return;

    devolverFocoA = document.activeElement;
    pila.push(hoja);
    bloquearFondo();

    hoja.classList.add("abierta");
    velo.classList.add("abierto");
    hoja.setAttribute("aria-hidden", "false");
    disparador?.setAttribute("aria-expanded", "true");
    aislarFondo(velo);
    apilarZ(velo);

    // El primer elemento accionable, no la hoja: así quien navega con
    // teclado entra directo en el contenido.
    (enfocables()[0] ?? hoja).focus();
    alAbrir?.();
  }

  function cerrar() {
    if (!estaAbierta()) return;

    const i = pila.lastIndexOf(hoja);
    if (i !== -1) pila.splice(i, 1);
    // Se lo saca al salir, no al entrar: una hoja que vuelve a abrirse
    // en otra posición de la pila no puede arrastrar el de la anterior.
    hoja.style.zIndex = "";

    hoja.classList.remove("abierta");
    // El velo se apaga sólo cuando no queda ninguna: con el selector
    // abierto encima del alta, cerrar el de arriba no destapa la
    // aplicación.
    if (pila.length === 0) velo.classList.remove("abierto");
    hoja.setAttribute("aria-hidden", "true");
    disparador?.setAttribute("aria-expanded", "false");
    aislarFondo(velo);
    apilarZ(velo);
    soltarFondo();

    // Se devuelve el foco ANTES de que termine la transición: si no,
    // queda en un botón que se está escondiendo y el tabulador
    // reaparece al principio de la página.
    devolverFocoA?.focus?.();
    devolverFocoA = null;
    alCerrar?.();
  }

  function alternar() {
    if (estaAbierta()) cerrar();
    else abrir();
  }

  disparador?.addEventListener("click", alternar);
  velo.addEventListener("click", () => {
    // Sólo cierra la de más arriba: con dos hojas abiertas, un toque
    // en el velo no tiene que cerrar las dos.
    if (estaAbierta()) cerrar();
  });
  hoja.querySelector("[data-cerrar]")?.addEventListener("click", cerrar);

  // En `document` y no en la hoja: con el foco devuelto al disparador o
  // perdido, un oyente puesto en la hoja no recibe la tecla.
  document.addEventListener("keydown", (ev) => {
    // Sólo la de arriba: con dos abiertas, Escape cerraba las dos de
    // una tecla, porque cada hoja tiene su propio oyente en `document`.
    if (ev.key === "Escape" && pila[pila.length - 1] === hoja) cerrar();
  });
  document.addEventListener("keydown", atraparFoco);

  return { abrir, cerrar, alternar, estaAbierta };
}

/** Para las pruebas: cuántas hojas se consideran abiertas. */
export function hojasAbiertas() {
  return pila.length;
}
