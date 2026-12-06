/* El administrador · F22-T05
   Referencia: `documentacion/03_Roadmap.md` · Fase 22

   DOS PANTALLAS Y UNA HOJA. Entrar, el tablero, y el detalle de una
   cuenta. No hay enrutador: no hay a dónde ir.

   ES SÓLO LECTURA salvo tres botones —generar un enlace de
   contraseña, sacar un pedido de la cola, activar o desactivar una
   cuenta—, y ninguno de los tres toca un dato de contabilidad de
   nadie. Lo que esta pantalla no sabe hacer es cargar, editar o
   borrar un movimiento: no hay endpoint para eso del lado del
   administrador, así que no es una omisión de la interfaz. */

import { esc } from "./compartido/format.js";
import { crearHoja } from "./compartido/sheet.js";
import * as api from "./api.js";
import * as v from "./vistas.js";

const $ = (sel) => document.querySelector(sel);

const PANTALLAS = {
  entrar: $("#pantalla-entrar"),
  tablero: $("#pantalla-tablero"),
};

/** Lo último que trajo `/api/admin/tablero`. Se guarda para no tener
 *  que volver a pedirlo al abrir el detalle de una fila. */
let datos = null;
let hoja = null;
let abierta = null; // el id de la cuenta que se está mirando

/* ===================================================================
   Pasar de una pantalla a la otra
   =================================================================== */

function mostrar(cual) {
  for (const [nombre, el] of Object.entries(PANTALLAS)) {
    const activa = nombre === cual;
    el.hidden = !activa;
    el.classList.toggle("activa", activa);
  }
  // Reiniciar la animación: sin esto, volver a la misma pantalla no
  // vuelve a animarla porque la clase ya estaba puesta.
  const el = PANTALLAS[cual];
  el.classList.remove("activa");
  void el.offsetWidth;
  el.classList.add("activa");
}

/* ===================================================================
   Avisos de una línea
   =================================================================== */

function decir(sel, texto, tono = "bien") {
  const el = typeof sel === "string" ? $(sel) : sel;
  if (!el) return;
  el.textContent = texto;
  el.dataset.tono = tono;
  el.classList.toggle("visible", Boolean(texto));
}

/* ===================================================================
   Entrar
   =================================================================== */

/* Ver y no ver la contraseña.
 *
 * `aria-pressed` no es decoración: es lo que hace que un lector de
 * pantalla diga «mostrar la contraseña, activado» en vez de leer un
 * botón sin estado. El CSS también se cuelga de ese atributo, así que
 * acá no hay ninguna clase que mantener en sincronía. */
$("#btn-ojo").addEventListener("click", () => {
  const campo = $("#clave");
  const boton = $("#btn-ojo");
  const viendo = campo.type === "text";

  campo.type = viendo ? "password" : "text";
  boton.setAttribute("aria-pressed", String(!viendo));
  boton.setAttribute(
    "aria-label",
    viendo ? "Mostrar la contraseña" : "Ocultar la contraseña",
  );
  // El foco vuelve al campo, y al final de lo escrito: tocar el ojo
  // es para seguir escribiendo, no para irse a otro lado.
  campo.focus();
  campo.setSelectionRange(campo.value.length, campo.value.length);
});

$("#form-entrar").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const boton = $("#btn-entrar");
  const correo = $("#correo").value.trim();
  const clave = $("#clave").value;

  decir("#error-entrar", "");
  boton.disabled = true;
  boton.textContent = "Entrando…";

  try {
    await api.entrar(correo, clave);
    $("#clave").value = "";
    await abrirTablero();
  } catch (err) {
    decir("#error-entrar", err.message, "mal");
    $("#clave").select();
  } finally {
    boton.disabled = false;
    boton.textContent = "Entrar";
  }
});

$("#btn-salir").addEventListener("click", async () => {
  await api.salir();
  datos = null;
  mostrar("entrar");
  $("#correo").focus();
});

$("#btn-tema").addEventListener("click", () => {
  globalThis.EpicTema?.alternar();
});

/* ===================================================================
   El tablero
   =================================================================== */

async function abrirTablero() {
  mostrar("tablero");
  await refrescar();
}

async function refrescar() {
  try {
    datos = await api.tablero();
  } catch (err) {
    // Si la sesión se cayó, volver al login es lo único sensato.
    if (err.estado === 401 || err.estado === 404) {
      await api.salir();
      mostrar("entrar");
      decir("#error-entrar", "La sesión venció. Entrá de nuevo.", "mal");
      return;
    }
    $("#cuentas").innerHTML =
      `<p class="campo-nota campo-nota--crit">${esc(err.message)}</p>`;
    return;
  }
  pintar();
}

function pintar() {
  $("#resumen").innerHTML = v.resumen(datos.resumen);
  $("#cola").innerHTML = v.cola(datos.cuentas) + v.grafico(datos.resumen.altas);
  $("#cuentas").innerHTML = v.filas(datos.cuentas);
}

/* Una sola escucha para toda la pantalla: las filas y los botones de
   la cola se vuelven a dibujar enteros en cada refresco, y
   reconectar escuchas después de cada uno es de donde salen los
   botones que dejan de responder. */
PANTALLAS.tablero.addEventListener("click", (ev) => {
  const boton = ev.target.closest("[data-abrir]");
  if (boton) abrirDetalle(boton.dataset.abrir);
});

/* ===================================================================
   El detalle de una cuenta
   =================================================================== */

function cuentaPorId(id) {
  return datos?.cuentas.find((c) => c.id === id) ?? null;
}

function abrirDetalle(id) {
  const c = cuentaPorId(id);
  if (!c) return;
  abierta = id;
  $("#hoja-titulo").textContent = c.email;
  $("#hoja-cuerpo").innerHTML = v.detalle(c);
  conectarDetalle(c);
  hoja.abrir();
}

function conectarDetalle(c) {
  $("#btn-clave").addEventListener("click", () => generarEnlace(c));

  const descartar = $("#btn-descartar");
  if (descartar) descartar.addEventListener("click", () => sacarDeLaCola(c));

  const estado = $("#btn-estado");
  // La propia cuenta no se puede desactivar: el backend devuelve 409 y
  // acá el botón ni siquiera se ofrece. Las dos cosas, porque la de
  // acá es comodidad y la del backend es la que protege.
  if (c.es_admin && c.activa) estado.disabled = true;
  else estado.addEventListener("click", () => cambiarEstado(c));
}

async function generarEnlace(c) {
  const boton = $("#btn-clave");
  boton.disabled = true;
  boton.textContent = "Generando…";
  decir("#dicho-clave", "");

  try {
    const datosDelEnlace = await api.claveNueva(c.id);
    $("#caja-enlace").innerHTML = v.enlace(datosDelEnlace);
    $("#btn-copiar").addEventListener("click", () => copiar(datosDelEnlace.enlace));
    boton.textContent = "Generar otro";
    await refrescarSinCerrar();
  } catch (err) {
    decir("#dicho-clave", err.message, "mal");
    boton.textContent = "Generar enlace de contraseña nueva";
  } finally {
    boton.disabled = false;
  }
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    decir("#dicho-clave", "Copiado.");
  } catch {
    // Sin permiso de portapapeles —pasa en algunos navegadores sin
    // HTTPS— queda el camino de siempre: seleccionarlo a mano.
    decir("#dicho-clave", "No se pudo copiar solo: seleccionalo y copialo.", "mal");
  }
}

async function sacarDeLaCola(c) {
  const boton = $("#btn-descartar");
  boton.disabled = true;
  try {
    await api.descartar(c.id);
    boton.remove();
    decir("#dicho-clave", "Sacado de la cola.");
    await refrescarSinCerrar();
  } catch (err) {
    decir("#dicho-clave", err.message, "mal");
    boton.disabled = false;
  }
}

async function cambiarEstado(c) {
  const boton = $("#btn-estado");
  boton.disabled = true;
  try {
    const vuelta = await api.cambiarEstado(c.id, !c.activa);
    decir("#dicho-estado", vuelta.activa ? "Activada." : "Desactivada.");
    await refrescarSinCerrar();
    // Se vuelve a dibujar la hoja con el estado nuevo: el botón tiene
    // que decir lo contrario de lo que decía.
    const fresca = cuentaPorId(c.id);
    if (fresca) {
      $("#hoja-cuerpo").innerHTML = v.detalle(fresca);
      conectarDetalle(fresca);
      decir("#dicho-estado", fresca.activa ? "Activada." : "Desactivada.");
    }
  } catch (err) {
    decir("#dicho-estado", err.message, "mal");
    boton.disabled = false;
  }
}

/** Vuelve a pedir el tablero y repinta lo de atrás, sin tocar la hoja
 *  abierta. Así la fila y los contadores quedan al día en cuanto se
 *  hace algo, sin que la hoja parpadee. */
async function refrescarSinCerrar() {
  try {
    datos = await api.tablero();
    pintar();
  } catch {
    /* lo de atrás queda como estaba; la hoja ya mostró lo suyo */
  }
}

/* ===================================================================
   Arranque
   =================================================================== */

hoja = crearHoja($("#hoja"), {
  fondo: $("#fondo-hoja"),
  alCerrar: () => {
    abierta = null;
  },
});
// El botón de cerrar lo conecta `sheet.js` por su `[data-cerrar]`.

(async function arrancar() {
  if (await api.sigueValiendo()) await abrirTablero();
  else mostrar("entrar");
})();
