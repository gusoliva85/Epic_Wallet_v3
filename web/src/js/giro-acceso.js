/* El giro de las pantallas de cuenta · F20-T18
   Referencia: skill §8 «Pantallas de cuenta» · 02_Documento_Tecnico.md §13
   · mockup `documentacion/mockups/10_Mockup_Login_Giro.html`

   Las cuatro pantallas sin sesión —entrar, crear cuenta, recuperar y
   contraseña nueva— dejan de reemplazarse y pasan a ser caras de la
   misma pieza: se gira media vuelta sobre el eje Y y la que se pidió
   aparece. Elegido por Gustavo entre tres movimientos, el 2026-11-29.

   LO QUE ESTE MÓDULO NO HACE, Y ES A PROPÓSITO

   * **No decide qué pantalla se ve.** Eso sigue siendo del enrutador,
     que pone `hidden` en las que no van, exactamente como antes de que
     existiera el giro. Acá sólo se escucha el evento `epic:ruta` y se
     anima lo que ya pasó. Si este archivo no cargara, las pantallas
     cambiarían de golpe y todo lo demás seguiría funcionando.
   * **No toca ningún formulario, ni un campo, ni un mensaje de error.**
     `acceso.js`, `registro.js`, `recuperar.js` y `nueva-clave.js` no se
     enteran de que esto existe.

   LA CARA DE ATRÁS ES UN CLON, Y ESA ES LA DECISIÓN QUE IMPORTA

   Para girar hacen falta dos caras, pero el contrato del enrutador es
   que haya UNA sola tarjeta visible, desde el primer cuadro. Las dos
   cosas se cumplen porque la cara de atrás no es la tarjeta que se va:
   es un clon suyo que vive sólo mientras dura el giro.

   Eso además arregla un bug que tuvo el mockup: `backface-visibility:
   hidden` deja de respetarse cada tanto en Chrome cuando la pieza está
   dentro de un ancestro con una animación compuesta, y como las cuatro
   pantallas no miden lo mismo, asomaba por abajo el pedazo que sobra de
   la más alta, con el texto espejado. En reposo no hay nada que
   adivinar: dentro del mazo hay una sola cara. */

import { EVENTO } from "./router.js";

/** El orden decide para qué lado gira la pieza: ir a algo que está más
 *  adelante gira para un lado y volver gira para el otro. Si girara
 *  siempre igual, el movimiento no diría nada. */
const ORDEN = ["login", "registro", "recuperar", "nueva-clave"];

const premium = document.getElementById("acceso-premium");
const escena = document.getElementById("acceso-escena");
const mazo = document.getElementById("acceso-mazo");

/** La pantalla de cuenta que se está mirando, o `null` si la ruta
 *  activa es de la aplicación. */
let actual = null;

/** El giro en curso, para poder cortarlo si llega otro antes de que
 *  termine. */
let enCurso = null;

/**
 * La duración sale del token, no de un número escrito acá: el CSS y el
 * JavaScript tienen que terminar juntos o el mazo vuelve a cero con el
 * giro todavía a mitad de camino.
 * @returns {number} milisegundos
 */
function duracion() {
  const valor = getComputedStyle(document.documentElement)
    .getPropertyValue("--giro-ms")
    .trim();
  const ms = valor.endsWith("ms")
    ? parseFloat(valor)
    : valor.endsWith("s")
      ? parseFloat(valor) * 1000
      : NaN;
  return Number.isFinite(ms) && ms > 0 ? ms : 820;
}

function sinMovimiento() {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false
  );
}

/**
 * Le agrega a cada tarjeta la banda de luz del giro, y a cada botón
 * principal la capa del pulso. Van por JavaScript y no en el HTML
 * porque son piezas del movimiento: sin este módulo no tienen sentido,
 * y así no queda un `span` suelto en la plantilla que nadie entiende.
 */
function prepararCaras() {
  if (!mazo) return;
  mazo.querySelectorAll("[data-cuenta]").forEach((cara) => {
    if (!cara.querySelector(":scope > .acceso-lustre")) {
      const lustre = document.createElement("span");
      lustre.className = "acceso-lustre";
      lustre.setAttribute("aria-hidden", "true");
      cara.append(lustre);
    }
    cara.querySelectorAll(".btn--principal").forEach((boton) => {
      if (boton.querySelector(".pulso-capa")) return;
      const capa = document.createElement("span");
      capa.className = "pulso-capa";
      capa.setAttribute("aria-hidden", "true");
      boton.append(capa);
    });
  });
}

/**
 * El clon de la cara que se está yendo.
 *
 * Se le sacan TODOS los `id` —si no, quedarían duplicados mientras dura
 * el giro y `getElementById` podría devolver el del clon— y se le
 * copian los valores escritos a mano: `cloneNode` copia el atributo
 * `value`, no lo que la persona tipeó, y ver el correo que uno acaba de
 * escribir desaparecer justo al girar se nota.
 *
 * @param {HTMLElement} cara
 * @returns {HTMLElement}
 */
function clonar(cara) {
  const clon = /** @type {HTMLElement} */ (cara.cloneNode(true));
  clon.removeAttribute("id");
  clon.removeAttribute("data-cuenta");
  clon.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  clon.classList.add("acceso-fantasma");
  clon.hidden = false;
  clon.inert = true;
  clon.setAttribute("aria-hidden", "true");

  const campos = cara.querySelectorAll("input, textarea, select");
  const copias = clon.querySelectorAll("input, textarea, select");
  campos.forEach((campo, i) => {
    const copia = copias[i];
    if (copia) copia.value = campo.value;
  });

  return clon;
}

/** Deja todo como en reposo: sin clon, sin transición y sin ángulos. */
function cerrar() {
  if (!enCurso) return;
  const { fantasma, entrante, reloj } = enCurso;
  enCurso = null;

  clearTimeout(reloj);
  fantasma.remove();

  // La clase primero: es la que lleva la transición, y sin sacarla la
  // vuelta del mazo a cero se animaría también — se vería girar de
  // nuevo, al revés.
  mazo.classList.remove("girando");
  escena.classList.remove("girando");
  mazo.style.transform = "";
  mazo.style.height = "";
  entrante.style.removeProperty("--cara");
}

/**
 * @param {string} desde pantalla que se va
 * @param {string} hacia pantalla que llega
 */
function girar(desde, hacia) {
  if (!mazo || !escena) return;

  const saliente = mazo.querySelector(`[data-cuenta="${desde}"]`);
  const entrante = mazo.querySelector(`[data-cuenta="${hacia}"]`);
  if (!saliente || !entrante) return;

  // Un giro nuevo cancela el anterior antes de empezar: si no, el clon
  // viejo se quedaría pegado y el mazo arrancaría desde un ángulo que
  // nadie sabe cuál es.
  cerrar();

  const sentido = ORDEN.indexOf(hacia) > ORDEN.indexOf(desde) ? 1 : -1;

  const fantasma = clonar(saliente);
  mazo.append(fantasma);

  // El alto se mide con las dos caras puestas y se anima; en reposo el
  // mazo vuelve a medir lo que mide su tarjeta, sin ayuda de nadie.
  const alto = fantasma.offsetHeight;
  mazo.style.height = `${alto}px`;

  // La que llega se planta de espaldas ANTES de que el mazo se mueva.
  entrante.style.setProperty("--cara", "180deg");
  mazo.classList.add("girando");
  escena.classList.add("girando");

  // Un reflow entre el estado inicial y el final: sin esto el navegador
  // ve un solo cambio de estilo y no hay nada que interpolar.
  void mazo.offsetWidth;

  mazo.style.transform = `rotateY(${sentido * 180}deg)`;
  mazo.style.height = `${entrante.offsetHeight}px`;

  const reloj = setTimeout(cerrar, duracion() + 60);
  enCurso = { fantasma, entrante, reloj };
}

/* ===================================================================
   El pulso del botón principal
   =================================================================== */

document.addEventListener("pointerdown", (evento) => {
  const boton = evento.target instanceof Element
    ? evento.target.closest(".acceso .btn--principal")
    : null;
  if (!boton || sinMovimiento()) return;
  // Se saca y se vuelve a poner con un reflow en el medio: sin eso, la
  // segunda vez que se aprieta la clase ya está y la animación no
  // reinicia.
  boton.classList.remove("pulso");
  void boton.offsetWidth;
  boton.classList.add("pulso");
});

/* ===================================================================
   El enganche con el enrutador
   =================================================================== */

document.addEventListener(EVENTO, (evento) => {
  const id = evento.detail?.id;
  const esCuenta = ORDEN.includes(id);
  const desde = actual;
  actual = esCuenta ? id : null;

  if (premium && esCuenta) premium.dataset.pantalla = id;

  // Sin pantalla anterior no hay nada que girar: es la primera carga, o
  // se viene de la aplicación. Ahí el cambio es el de siempre.
  if (!esCuenta || !desde || desde === id) {
    cerrar();
    return;
  }
  if (sinMovimiento()) return;

  girar(desde, id);
});

prepararCaras();
