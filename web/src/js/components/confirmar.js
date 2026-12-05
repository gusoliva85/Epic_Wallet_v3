/* Hoja de confirmación propia · F21-T03
   Referencia: `epic-wallet-ux` §7 · mockup
   `11_Mockup_Selector_Propio.html`, sección 4 — Gustavo eligió «las
   dos, cada una donde va» el 2026-12-05.

   LAS DOS COSAS, Y CUÁL VA DÓNDE. Para una acción que se puede
   deshacer, lo correcto es hacerla y ofrecer «Deshacer» en el aviso:
   no interrumpe, y el caso normal —que sí se quería— cuesta cero
   toques. Es lo que hace la baja de un movimiento.

   Esta hoja es para la otra mitad: lo que NO se puede deshacer de
   verdad. Vender una posición cierra la posición y escribe un ingreso;
   reemplazar un mes histórico borra las líneas manuales que tenía. Ahí
   hace falta parar antes, no ofrecer un botón después.

   POR QUÉ NO `window.confirm()`. Era lo que había. En un teléfono es
   un cartel del sistema operativo encima de la aplicación: su
   tipografía, sus colores, y dos botones que dicen «Aceptar» y
   «Cancelar» sin decir qué se acepta. Además bloquea el hilo, así que
   nada de lo que hay detrás se puede seguir pintando. Y lo peor: el
   navegador lo puede suprimir —Chrome lo hace en un iframe y después
   de varios seguidos—, y entonces `confirm()` devuelve `false` y la
   acción no pasa nunca, sin que nadie se entere.

       if (await confirmar({ titulo: "¿Vender AL30?", ... })) { ... }

   Devuelve una promesa: `true` si se confirmó, `false` si se cerró de
   cualquier otra forma —el botón de cancelar, la X, el velo, Escape—.
   Nunca queda colgada.
*/

import { esc } from "../format.js";
import { crearHoja } from "./sheet.js";

const $ = (id) => document.getElementById(id);

/* Una sola hoja para todas las confirmaciones, igual que
   `#hoja-selector`: `crearHoja` se llama una vez, sin `disparador`
   —quien confirma no es siempre el mismo botón—. */
let control = null;
/** El `resolve` de la confirmación en curso. */
let pendiente = null;

function responder(valor) {
  const resolver = pendiente;
  pendiente = null;
  resolver?.(valor);
}

function conectar() {
  if (control) return control;
  const hoja = $("hoja-confirmar");
  if (!hoja) return null;

  control = crearHoja(hoja, {
    // Cerrar por la X, el velo o Escape es NO. Que el `alCerrar` sea
    // el único lugar donde se responde `false` es lo que garantiza que
    // la promesa no quede colgada por ningún camino.
    alCerrar: () => responder(false),
  });
  if (!control) return null;

  $("confirmar-si")?.addEventListener("click", () => {
    // Se responde antes de cerrar, y `alCerrar` ya no encuentra nada
    // pendiente que contestar.
    responder(true);
    control.cerrar();
  });
  $("confirmar-no")?.addEventListener("click", () => control.cerrar());

  return control;
}

/**
 * Pregunta y espera.
 *
 * @param {{titulo: string, cuerpo?: string, detalle?: string[],
 *          si?: string, no?: string, peligro?: boolean}} opciones
 *        `detalle` son renglones de «qué va a pasar», que es lo que
 *        `window.confirm()` no tenía dónde poner. `peligro` pinta el
 *        botón con el color de la señal: borrar y vender, nada más.
 * @returns {Promise<boolean>}
 */
export function confirmar({
  titulo,
  cuerpo = "",
  detalle = [],
  si = "Confirmar",
  no = "Cancelar",
  peligro = false,
} = {}) {
  const ctrl = conectar();
  // Sin la hoja en la página no se inventa un sí: la acción no pasa.
  if (!ctrl) return Promise.resolve(false);
  // Una segunda pregunta mientras hay una abierta: la primera se
  // responde que no y la nueva ocupa la hoja.
  responder(false);

  $("hoja-confirmar-titulo").textContent = titulo;
  const parrafo = $("confirmar-cuerpo");
  if (parrafo) {
    parrafo.textContent = cuerpo;
    parrafo.hidden = !cuerpo;
  }
  const lista = $("confirmar-detalle");
  if (lista) {
    lista.innerHTML = detalle.map((d) => `<li>${esc(d)}</li>`).join("");
    lista.hidden = detalle.length === 0;
  }
  const botonSi = $("confirmar-si");
  if (botonSi) {
    botonSi.textContent = si;
    botonSi.classList.toggle("btn--peligro", peligro);
    botonSi.classList.toggle("btn--principal", !peligro);
  }
  const botonNo = $("confirmar-no");
  if (botonNo) botonNo.textContent = no;

  return new Promise((resolver) => {
    pendiente = resolver;
    ctrl.abrir();
    // El foco arranca en «Cancelar» y no en el botón peligroso: un
    // Enter de reflejo no tiene que borrar nada.
    botonNo?.focus();
  });
}

/** Para las pruebas: ¿hay una confirmación esperando respuesta? */
export function hayConfirmacionAbierta() {
  return pendiente !== null;
}
