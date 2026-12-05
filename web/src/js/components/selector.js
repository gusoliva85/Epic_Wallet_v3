/* Selector propio · F21-T03
   Referencia: `epic-wallet-ux` §5 · `epic-wallet-ui` §8 (hoja inferior,
   filas de lista) · mockup `documentacion/mockups/11_Mockup_Selector_Propio.html`,
   sección 1, versión 1 — elegida por Gustavo el 2026-12-05.

   QUÉ REEMPLAZA. Siete `<select>` nativos. En un teléfono, un `select`
   abierto es una rueda del sistema operativo encima de la aplicación:
   su tipografía, sus colores, sus botones. Y cerrado tampoco era
   nuestro, porque `.inp` no llevaba `appearance: none` y conservaba la
   flecha del sistema dentro de una pieza con relieve.

   QUÉ ES. El campo pasa a ser un `<button class="combo">` —hundido,
   como todo lo que se elige— que abre la **hoja inferior que ya
   existe**, con las opciones como **filas** (`components/rows.js`), su
   icono y su tilde. Ni una pieza nueva: la hoja, la fila, la pastilla
   de icono y el buscador son los del sistema.

   UNA SOLA HOJA PARA TODOS. `#hoja-selector` vive en el HTML y la
   comparten los siete lugares, uno por vez. Crear y destruir el
   elemento en cada apertura sería más código y además perdería el
   contrato de `crearHoja` —el velo, el foco atrapado, lo de atrás
   inerte—, que ya está resuelto. Por eso `crearHoja` se llama UNA vez
   para ese elemento (`control()`, abajo) y NO se le pasa `disparador`:
   con siete botones distintos, un disparador fijo ataría la hoja al
   primero que la haya creado.

   SE PUEDE ABRIR DESDE ADENTRO DE OTRA HOJA. Es el caso del alta de
   movimiento: la hoja del formulario está abierta y encima se abre
   ésta. `components/sheet.js` cuenta las hojas abiertas en vez de
   alternar un booleano, justamente para esto: el scroll del fondo se
   suelta con la última que se cierra, no con la primera.

   EL TECLADO NO ES OPCIONAL. Un desplegable propio sin teclado es peor
   que el nativo, que al menos lo trae. La lista es un `listbox` de
   verdad: flechas para recorrer, Inicio y Fin, Enter para elegir,
   Escape para cerrar (lo hace la hoja), y al abrir el foco cae en la
   opción elegida y no en la primera.

       const sel = crearSelector(boton, {
         titulo: "Categoría",
         opciones: () => [{ valor, texto, icono, sub }],
         valor: () => idActual,
         alElegir: (valor) => { ... },
         nuevo: { texto: "Nueva categoría", alTocar: () => {...} },
       });
*/

import { esc } from "../format.js";
import { icono as trazo } from "../iconos.js";
import { crearHoja } from "./sheet.js";

/* A partir de cuántas opciones aparece el buscador. Con diez o menos
   entran casi en una pantalla y el campo de búsqueda sólo le roba
   lugar a la lista; con veintiuna categorías, escribir dos letras es
   más rápido que recorrerlas. */
const BUSCADOR_DESDE = 11;

const $ = (id) => document.getElementById(id);

/* La hoja compartida y su control, creados una sola vez. `null` hasta
   que alguien abre el primer selector: si no hay ningún selector en la
   página —las pruebas de otras pantallas— no se conecta nada. */
let hojaControl = null;
/** El selector que tiene la hoja en este momento. */
let activo = null;

function control() {
  if (hojaControl) return hojaControl;
  const hoja = $("hoja-selector");
  if (!hoja) return null;

  hojaControl = crearHoja(hoja, {
    // Sin `disparador`: lo ponen y lo sacan los selectores, que son
    // siete y comparten esta hoja.
    alCerrar: () => {
      activo?.alCerrarHoja();
      activo = null;
    },
  });
  return hojaControl;
}

/** Sin acentos y en minúsculas, para que «Télefono» encuentre «telefono». */
function plano(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Una opción del selector.
 *
 * @typedef {{valor: string|number, texto: string, sub?: string,
 *            icono?: string, iniciales?: string}} Opcion
 */

/**
 * La marca de la fila: el icono si lo trae, las iniciales si no.
 * Mismo criterio que `components/rows.js` — nunca queda un hueco.
 *
 * @param {Opcion} o
 */
function marca(o) {
  const dibujo = o.icono ? trazo(o.icono) : "";
  if (dibujo) return `<svg viewBox="0 0 24 24" aria-hidden="true">${dibujo}</svg>`;
  const iniciales = (o.iniciales ?? o.texto ?? "?").trim().slice(0, 2).toUpperCase();
  return `<span aria-hidden="true">${esc(iniciales)}</span>`;
}

/**
 * Convierte un botón en el disparador de un selector propio.
 *
 * @param {HTMLElement|null} disparador el `<button class="combo">`
 * @param {{
 *   titulo: string,
 *   bajada?: string,
 *   opciones: () => Opcion[],
 *   valor: () => string|number|null|undefined,
 *   alElegir: (valor: string) => void,
 *   nuevo?: {texto: string, alTocar: (escrito: string) => void},
 *   vacio?: string,
 *   placeholder?: string,
 * }} config
 */
export function crearSelector(disparador, config) {
  if (!disparador) return null;

  let filtro = "";
  /** Las opciones tal como se pintaron, para resolver un clic por índice. */
  let visibles = [];

  const lista = () => config.opciones() ?? [];

  function opcionElegida() {
    const v = config.valor();
    if (v == null || v === "") return null;
    return lista().find((o) => String(o.valor) === String(v)) ?? null;
  }

  // =================================================================
  //  El campo cerrado
  // =================================================================

  /** Repinta el botón con lo que hay elegido ahora. */
  function refrescar() {
    const o = opcionElegida();
    const texto = o ? o.texto : (config.placeholder ?? "Elegí una opción");
    disparador.innerHTML =
      `<span class="combo-marca" aria-hidden="true">${o ? marca(o) : ""}</span>` +
      `<span class="combo-txt${o ? "" : " vacio"}">${esc(texto)}</span>` +
      '<svg class="combo-flecha" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M6 9.5l6 6 6-6"/></svg>';
    // La marca vacía no ocupa lugar: sin opción elegida el texto arranca
    // contra el borde, como un campo de texto en blanco.
    disparador.classList.toggle("sin-marca", !o);
  }

  // =================================================================
  //  La hoja abierta
  // =================================================================

  function pintar() {
    const caja = $("selector-lista");
    const cuenta = $("selector-cuenta");
    const buscador = $("selector-buscador");
    if (!caja) return;

    const todas = lista();
    const q = plano(filtro);
    visibles = q ? todas.filter((o) => plano(o.texto).includes(q)) : todas;

    // El buscador aparece por la cantidad TOTAL, no por las visibles:
    // si se escondiera al filtrar hasta dos resultados, desaparecería
    // justo el campo donde se está escribiendo.
    const conBuscador = todas.length >= BUSCADOR_DESDE;
    if (buscador) buscador.hidden = !conBuscador;

    if (cuenta) {
      cuenta.textContent = q
        ? `${visibles.length} de ${todas.length}`
        : `${todas.length} ${todas.length === 1 ? "opción" : "opciones"}`;
      cuenta.hidden = !conBuscador && !q;
    }

    const elegido = config.valor();
    let html = visibles
      .map((o, i) => {
        const esta = elegido != null && String(o.valor) === String(elegido);
        return (
          `<button class="row sel-row${esta ? " elegida" : ""}" type="button" ` +
          `role="option" aria-selected="${esta}" data-i="${i}" tabindex="-1">` +
          `<span class="row-ico row-ico--tinta">${marca(o)}</span>` +
          `<span class="row-main"><b>${esc(o.texto)}</b>` +
          (o.sub ? `<span>${esc(o.sub)}</span>` : "") +
          "</span>" +
          (esta ? '<span class="sel-tilde" aria-hidden="true">✓</span>' : "") +
          "</button>"
        );
      })
      .join("");

    // «Nueva…» va ÚLTIMA y fuera del filtro: es lo que hace que no haya
    // que salir del alta cuando la categoría no existe todavía. Cuando
    // hay texto escrito y no encontró nada, ofrece crear eso mismo.
    if (config.nuevo) {
      const escrito = filtro.trim();
      const etiqueta =
        escrito && visibles.length === 0
          ? `Crear «${esc(escrito)}»`
          : esc(config.nuevo.texto);
      html +=
        '<button class="row sel-row sel-nueva" type="button" data-nueva tabindex="-1">' +
        '<span class="row-ico"><svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 5.5v13M5.5 12h13"/></svg></span>' +
        `<span class="row-main"><b>${etiqueta}</b></span>` +
        "</button>";
    }

    if (!html) {
      html = `<p class="sel-vacio">${esc(config.vacio ?? "No hay opciones para elegir.")}</p>`;
    }

    caja.innerHTML = html;
  }

  /** El foco arranca en la opción elegida, no en la primera: si no, con
   * veintiuna categorías hay que recorrerlas todas para llegar a la que
   * ya estaba puesta. */
  function enfocarElegida() {
    const caja = $("selector-lista");
    const fila = caja?.querySelector(".sel-row.elegida") ?? caja?.querySelector(".sel-row");
    fila?.focus();
    fila?.scrollIntoView({ block: "nearest" });
  }

  function elegir(opcion) {
    hojaControl?.cerrar();
    config.alElegir(String(opcion.valor));
    refrescar();
  }

  function abrir() {
    const ctrl = control();
    if (!ctrl) return;

    activo = api;
    filtro = "";

    const titulo = $("hoja-selector-titulo");
    const bajada = $("hoja-selector-bajada");
    const campo = /** @type {HTMLInputElement|null} */ ($("selector-buscar"));
    if (titulo) titulo.textContent = config.titulo;
    if (bajada) {
      bajada.textContent = config.bajada ?? "";
      bajada.hidden = !config.bajada;
    }
    if (campo) campo.value = "";

    pintar();
    disparador.setAttribute("aria-expanded", "true");
    ctrl.abrir();

    // Después de `abrir()`, que ya movió el foco al primer accionable
    // (el buscador, si está). Con buscador el foco se queda ahí —se
    // viene a escribir—; sin buscador, en la elegida.
    const todas = lista();
    if (todas.length < BUSCADOR_DESDE) enfocarElegida();
  }

  function alCerrarHoja() {
    disparador.setAttribute("aria-expanded", "false");
    filtro = "";
  }

  // =================================================================
  //  Cableado
  // =================================================================

  disparador.setAttribute("aria-haspopup", "listbox");
  disparador.setAttribute("aria-expanded", "false");
  disparador.addEventListener("click", abrir);

  const api = {
    abrir,
    refrescar,
    alCerrarHoja,
    /** Vuelve a leer las opciones y repinta lo que esté a la vista. */
    recargar() {
      refrescar();
      if (activo === api) pintar();
    },
    elegirValor(valor) {
      config.alElegir(String(valor));
      refrescar();
    },
    /** Para `pintar()` desde el delegado de abajo. */
    _clic(indice, esNueva) {
      if (esNueva) {
        const escrito = filtro.trim();
        hojaControl?.cerrar();
        config.nuevo?.alTocar(escrito);
        return;
      }
      const o = visibles[indice];
      if (o) elegir(o);
    },
    _filtrar(texto) {
      filtro = texto;
      pintar();
    },
  };

  refrescar();
  return api;
}

/* Los oyentes de la hoja van UNA vez en el documento y le hablan al
   selector activo, no uno por selector: con siete, cada apertura
   agregaría siete oyentes al mismo elemento. */
function conectarHoja() {
  const caja = $("selector-lista");
  const campo = /** @type {HTMLInputElement|null} */ ($("selector-buscar"));
  if (!caja || caja.dataset.conectado === "si") return;
  caja.dataset.conectado = "si";

  caja.addEventListener("click", (ev) => {
    const fila = /** @type {HTMLElement|null} */ (ev.target.closest(".sel-row"));
    if (!fila || !activo) return;
    activo._clic(Number(fila.dataset.i), fila.hasAttribute("data-nueva"));
  });

  campo?.addEventListener("input", () => activo?._filtrar(campo.value));

  /* Flechas, Inicio y Fin recorren la lista; Enter elige. Van en el
     contenedor y no en cada fila, y también escuchan desde el buscador:
     se escribe dos letras y se baja con la flecha sin sacar la mano del
     teclado. El Tab lo sigue atrapando la hoja. */
  const mover = (desde, paso) => {
    const filas = [...caja.querySelectorAll(".sel-row")];
    if (!filas.length) return;
    const i = filas.indexOf(desde);
    const proxima =
      paso === "inicio"
        ? filas[0]
        : paso === "fin"
          ? filas[filas.length - 1]
          : filas[Math.min(filas.length - 1, Math.max(0, (i === -1 ? -1 : i) + paso))];
    proxima?.focus();
    proxima?.scrollIntoView({ block: "nearest" });
  };

  const alTeclado = (ev) => {
    if (!activo) return;
    const dentro = /** @type {HTMLElement|null} */ (ev.target.closest(".sel-row"));
    switch (ev.key) {
      case "ArrowDown":
        ev.preventDefault();
        mover(dentro, 1);
        break;
      case "ArrowUp":
        ev.preventDefault();
        // Desde la primera fila, la flecha para arriba devuelve el foco
        // al buscador: es de donde se vino.
        if (dentro && caja.querySelector(".sel-row") === dentro && campo && !campo.hidden) {
          campo.focus();
        } else {
          mover(dentro, -1);
        }
        break;
      case "Home":
        if (!dentro) return;
        ev.preventDefault();
        mover(dentro, "inicio");
        break;
      case "End":
        if (!dentro) return;
        ev.preventDefault();
        mover(dentro, "fin");
        break;
      default:
    }
  };

  caja.addEventListener("keydown", alTeclado);
  campo?.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      mover(null, 1);
    } else if (ev.key === "Enter") {
      // Enter en el buscador elige la primera de la lista: con un
      // resultado único, escribir y confirmar no debería pedir una
      // flecha de más.
      ev.preventDefault();
      const primera = /** @type {HTMLElement|null} */ (caja.querySelector(".sel-row"));
      if (primera && !primera.hasAttribute("data-nueva")) primera.click();
    }
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectarHoja);
  } else {
    conectarHoja();
  }
}

/** Para las pruebas. */
export { conectarHoja, BUSCADOR_DESDE };
