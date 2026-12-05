/* Alta y edición de movimiento · F04-T09 (alta) y F04-T12 (edición y baja)
   Referencia: 01_Documento_General.md §9, §10, Regla 11 ·
   02_Documento_Tecnico.md §9.1 · skill §8 (hoja inferior), §10 (importes)

   Una sola hoja (#hoja-movimiento) para las dos cosas, mismo criterio
   que `config-categorias.js` con alta y edición de categoría:
   comparten todos los campos, así que separarlas en dos hojas sería
   duplicar el formulario entero para diferenciar un título y un
   botón de borrar.

   La abre el botón flotante #btn-nuevo (alta) o `abrirEdicion()`,
   que llama `movimientos.js` al tocar una fila (edición) — exportada
   para eso, no la usa nadie más. `editando` es `null` en modo alta y
   el movimiento completo en modo edición; se limpia en `alCerrar`,
   nunca en `alAbrir`, porque `alAbrir` también dispara cuando
   `abrirEdicion()` llama a `control.abrir()` después de haber
   preparado todo — si el alta reseteara ahí, pisaría lo que la
   edición acababa de dejar listo.

   Tipo "Egreso" y fecha de hoy quedan puestos de entrada en el alta
   —son los valores más frecuentes—, así que cargar un gasto común es:
   tocar el botón, tocar el importe y escribirlo, elegir la categoría,
   Guardar. Menos de cinco toques, que es el criterio de aceptación de
   F04-T09.

   F21-T03 · NI LA CATEGORIA NI LA FECHA SON DEL SISTEMA. El `<select>`
   y el `<input type="date">` se fueron: ahora son
   `components/selector.js` y `components/fecha.js`. Dos cosas que eso
   cambia acá y que no son estéticas:

   - El valor ya no vive en el DOM. `categoriaElegida` y el control de
     fecha son el estado, y el `<form>` no lleva esos campos: `name=` y
     `required` salieron del HTML a propósito.
   - «Nueva categoría» es la última fila del selector y abre
     `#hoja-categoria` encima de esta hoja (`abrirAltaDeCategoria`), con
     lo que se haya escrito en el buscador ya puesto como nombre. El
     importe no se pierde: esta hoja no se cierra en ningún momento.
     Era el pedido textual de Gustavo al elegir el mockup.

   Dos listas de categorías, no una: el alta sólo ofrece las activas
   (Técnico F04-T06); la edición pide todas, porque un movimiento
   viejo puede tener una categoría ya archivada y el selector tiene
   que poder seguir mostrándola en vez de vaciarse sola. Las dos salen
   de `cache-categorias.js` —la misma caché que usan
   `config-categorias.js` y `movimientos.js`—, así que entre los tres
   módulos arman a lo sumo un solo `GET /api/categories` por sesión en
   vez de uno cada uno.

   Al guardar o borrar, se invalida el caché de meses
   (`cache-meses.js`): es el mismo mecanismo que ya usa la barra de
   mes para refrescarse sola, y que `movimientos.js` escucha (vía
   `barra-mes.EVENTO_CAMBIO`) para volver a pedir la lista — ninguno
   de los dos necesita saber que este módulo existe. */

import { api, ApiError } from "./api.js";
import { toast } from "./components/toast.js";
import { crearHoja } from "./components/sheet.js";
import { invalidarMeses } from "./cache-meses.js";
import { categorias as categoriasCacheadas, activas as activasCacheadas } from "./cache-categorias.js";
import { crearSelector } from "./components/selector.js";
import { crearFecha } from "./components/fecha.js";
import { iconoDeCategoria } from "./categorias-iconos.js";
import { abrirAltaDeCategoria } from "./config-categorias.js";

const $ = (id) => document.getElementById(id);

/** Se emite con el id del movimiento recién creado (nunca al editar
 * uno que ya existía). Lo escucha `movimientos.js` para hacer entrar
 * esa fila con su animación cuando vuelva a pintar la lista. Evento
 * de `document` y no una llamada directa, por lo mismo que
 * `cache-meses.js`: el alta no tiene por qué saber qué pantallas
 * están mirando. */
export const EVENTO_CREADO = "movimiento:creado";

const ETIQUETA_TIPO = { income: "Ingreso", expense: "Egreso" };

/* Fecha de hoy en América/Argentina/Buenos_Aires, no la del
   dispositivo: viajando con el teléfono en otra zona, "hoy" tiene que
   seguir siendo el día de la aplicación, el mismo que decide
   `services.months.mes_actual` del lado del servidor. `en-CA` da
   directo el formato AAAA-MM-DD que pide `<input type="date">`. */
const FORMATO_FECHA_ARG = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
function hoyArgentina() {
  return FORMATO_FECHA_ARG.format(new Date());
}

/* Importe en pesos enteros, sin decimales (pedido de Gustavo): el
   campo es `type="text"` justo para poder mostrar el "." de miles
   mientras se escribe, algo que un `type="number"` nativo no permite.
   Lo que se manda a la API sale siempre de los dígitos solos. */
function soloDigitos(texto) {
  return texto.replace(/\D/g, "");
}

function formatearImporte(digitos) {
  return digitos ? Number(digitos).toLocaleString("es-AR") : "";
}

/** Reescribe el campo con el importe ya separado por miles, a partir
 * de lo que haya escrito — se usa en cada tecla. */
function enmascararImporte(campo) {
  campo.value = formatearImporte(soloDigitos(campo.value));
}

/** Categorías activas, para el alta — derivadas de la misma caché que
 * `movimientos.js` y `config-categorias.js`, sin pedido propio. */
let categoriasActivasCache = null;

async function categoriasActivas() {
  try {
    categoriasActivasCache = await activasCacheadas();
  } catch (e) {
    categoriasActivasCache = [];
    console.error("alta-movimiento: no se pudieron pedir las categorías", e);
  }
  return categoriasActivasCache;
}

/** Todas las categorías (activas e inactivas), para la edición — un
 * movimiento viejo puede referenciar una ya archivada. */
let categoriasTodasCache = null;

async function categoriasTodas() {
  try {
    categoriasTodasCache = await categoriasCacheadas();
  } catch (e) {
    categoriasTodasCache = [];
    console.error("alta-movimiento: no se pudieron pedir las categorías (edición)", e);
  }
  return categoriasTodasCache;
}

/** `editando` es `null` en modo alta: la lista que corresponde según
 * el modo. */
let editando = null;
function listaDeCategorias() {
  return editando ? categoriasTodasCache : categoriasActivasCache;
}

/* El estado de los dos controles propios. `categoriaElegida` es el id
   como string —lo mismo que devolvía `select.value`— o cadena vacía si
   todavía no se eligió nada. */
let categoriaElegida = "";
let selectorCategoria = null;
let controlFecha = null;

/** Las opciones del selector, según el tipo que esté elegido ahora. */
function opcionesDeCategoria() {
  const tipo = tipoElegido();
  return (listaDeCategorias() ?? [])
    .filter((c) => c.type === tipo)
    .map((c) => ({ valor: c.id, texto: c.name, icono: iconoDeCategoria(c.name) }));
}

function pintarCategorias(tipo) {
  // Al cambiar de naturaleza, la categoría elegida puede no existir en
  // la lista nueva: se suelta en vez de quedar mostrando el nombre de
  // una categoría de ingreso en un egreso.
  const sigue = (listaDeCategorias() ?? []).some(
    (c) => String(c.id) === categoriaElegida && c.type === tipo,
  );
  if (!sigue) categoriaElegida = "";
  selectorCategoria?.recargar();
}

/* El tipo NO es un `.view-switch` desde F21-T04a: son dos piezas de
   media hoja y no hay pastilla que viaje, así que `components/switch.js`
   —que es el dueño de todos los conmutadores— no entra acá. La clase
   `activa` de este grupo la escribe esta función y nadie más. */
function marcarTipoActivo(tipo) {
  const grupo = $("hoja-movimiento")?.querySelector(".tipo-mov");
  if (!grupo) return;
  for (const boton of grupo.querySelectorAll("button[data-tipo]")) {
    const esta = boton.dataset.tipo === tipo;
    boton.classList.toggle("activa", esta);
    boton.setAttribute("aria-pressed", String(esta));
  }
}

function elegirTipo(tipo) {
  marcarTipoActivo(tipo);
  pintarCategorias(tipo);
}

function tipoElegido() {
  const activo = $("hoja-movimiento")?.querySelector(".tipo-mov button.activa");
  return activo?.dataset.tipo ?? "expense";
}

function mostrarError(mensaje) {
  const caja = $("movimiento-error");
  if (!caja) return;
  caja.textContent = mensaje ?? "";
  caja.hidden = !mensaje;
}

function marcarCargando(cargando) {
  const guardar = /** @type {HTMLButtonElement | null} */ ($("movimiento-guardar"));
  if (guardar) {
    guardar.disabled = cargando;
    guardar.classList.toggle("cargando", cargando);
    guardar.setAttribute("aria-busy", String(cargando));
  }
  // El de borrar no tiene girador propio: alcanza con que no se pueda
  // tocar mientras hay algo en curso, para no mandar dos pedidos a la
  // vez (uno guardando, el otro borrando el mismo movimiento).
  const borrar = /** @type {HTMLButtonElement | null} */ ($("movimiento-borrar"));
  if (borrar) borrar.disabled = cargando;
}

/** Modo alta: título, campos en blanco, Egreso y hoy por defecto.
 * Es el `alAbrir` de la hoja cuando se abre por el botón flotante —
 * nunca cuando la abre `abrirEdicion`, que ya la deja lista antes de
 * llamar a `control.abrir()` (ver la nota del encabezado). */
async function prepararAlta() {
  $("hoja-movimiento-titulo").textContent = "Nuevo movimiento";
  $("movimiento-borrar").hidden = true;
  mostrarError(null);
  /** @type {HTMLInputElement} */ ($("movimiento-importe")).value = "";
  /** @type {HTMLInputElement} */ ($("movimiento-descripcion")).value = "";
  // La fecha vuelve a hoy y la rejilla cerrada: el caso normal son
  // cero toques en este control.
  controlFecha?.reiniciar();
  marcarTipoActivo("expense");

  categoriaElegida = "";
  const combo = /** @type {HTMLButtonElement} */ ($("movimiento-categoria"));
  combo.disabled = true;
  await categoriasActivas();
  combo.disabled = false;
  pintarCategorias("expense");
}

async function alAbrirHoja() {
  if (editando) return; // ya preparado por abrirEdicion()
  await prepararAlta();
}

let control = null;
let guardando = false;

/**
 * Abre la hoja en modo edición, con los datos de `movimiento` ya
 * puestos. La llama `movimientos.js` al tocar una fila.
 *
 * @param {{id:number, category_id:number, transaction_date:string,
 *          transaction_type:string, amount:string, description:?string}} movimiento
 */
export async function abrirEdicion(movimiento) {
  if (!control) return;
  editando = movimiento;
  mostrarError(null);

  $("hoja-movimiento-titulo").textContent = "Editar movimiento";
  $("movimiento-borrar").hidden = false;

  // `movimiento.amount` llega con dos decimales ("150000.00"); el
  // campo sólo admite pesos enteros, así que se redondea al mostrar.
  /** @type {HTMLInputElement} */ ($("movimiento-importe")).value = formatearImporte(
    String(Math.round(Number(movimiento.amount))),
  );
  /** @type {HTMLInputElement} */ ($("movimiento-descripcion")).value = movimiento.description ?? "";
  controlFecha?.poner(movimiento.transaction_date);
  marcarTipoActivo(movimiento.transaction_type);

  // Se pone ANTES de pedir las categorías: así el botón ya muestra algo
  // —el nombre aparece cuando la lista llega— y `pintarCategorias` no
  // la suelta por no encontrarla todavía.
  categoriaElegida = String(movimiento.category_id);
  const combo = /** @type {HTMLButtonElement} */ ($("movimiento-categoria"));
  combo.disabled = true;
  await categoriasTodas();
  combo.disabled = false;
  pintarCategorias(movimiento.transaction_type);

  control.abrir();
}

async function alGuardar(evento) {
  evento.preventDefault();
  if (guardando) return;

  const campoImporte = /** @type {HTMLInputElement} */ ($("movimiento-importe"));
  const campoCategoria = /** @type {HTMLButtonElement} */ ($("movimiento-categoria"));
  const campoDescripcion = /** @type {HTMLInputElement} */ ($("movimiento-descripcion"));
  const fechaElegida = controlFecha?.valor() ?? "";
  mostrarError(null);

  // `Number("")` da 0, no `NaN`: alcanza con un sólo chequeo para
  // "vacío" y "cero" a la vez. Los dígitos ya vienen limpios de
  // puntos porque `enmascararImporte` los saca en cada tecla.
  const importe = Number(soloDigitos(campoImporte.value));
  if (!Number.isFinite(importe) || importe <= 0) {
    mostrarError("Ingresá un importe mayor a cero.");
    campoImporte.focus();
    return;
  }

  if (!categoriaElegida) {
    mostrarError("Elegí una categoría.");
    campoCategoria.focus();
    return;
  }

  if (!fechaElegida) {
    mostrarError("Elegí una fecha.");
    return;
  }

  const tipo = tipoElegido();
  const categoria = (listaDeCategorias() ?? []).find((c) => String(c.id) === categoriaElegida);
  // Se captura antes de `control.cerrar()`: `alCerrar` limpia
  // `editando`, y para entonces ya hace falta saber qué verbo usar.
  const editandoAhora = editando;

  const datos = {
    category_id: Number(categoriaElegida),
    transaction_date: fechaElegida,
    transaction_type: tipo,
    // El campo sólo junta pesos enteros; el servidor igual espera
    // dos decimales (`numeric(14,2)`), así que se agregan acá.
    amount: `${importe}.00`,
    description: campoDescripcion.value.trim(),
  };

  guardando = true;
  marcarCargando(true);

  try {
    let creado = null;
    if (editandoAhora) {
      await api.put(`/transactions/${editandoAhora.id}`, datos);
    } else {
      creado = await api.post("/transactions", datos);
    }

    control.cerrar();
    // Antes de `invalidarMeses()`, que es lo que termina provocando
    // que la lista se vuelva a pintar: quien la pinta tiene que saber
    // cuál es la fila nueva ANTES de pintarla, no después.
    if (creado?.id != null) {
      document.dispatchEvent(new CustomEvent(EVENTO_CREADO, { detail: { id: creado.id } }));
    }
    invalidarMeses();
    const verbo = editandoAhora ? "actualizado" : "cargado";
    // `toast()` escapa el mensaje al pintarlo (components/toast.js):
    // acá va el nombre tal cual, sin `esc()` propio, o quedaría
    // escapado dos veces.
    toast(
      categoria
        ? `${categoria.name}: ${ETIQUETA_TIPO[tipo].toLowerCase()} ${verbo}.`
        : `Movimiento ${verbo}.`,
    );
  } catch (e) {
    mostrarError(
      e instanceof ApiError ? e.message : "No se pudo guardar. Probá de nuevo en un momento.",
    );
    if (!(e instanceof ApiError)) console.error("alta-movimiento: error al guardar", e);
  } finally {
    guardando = false;
    marcarCargando(false);
  }
}

/** Vuelve a cargar un movimiento que se acaba de borrar. Es lo que
 * hace «Deshacer»: el servidor no tiene una baja reversible, así que
 * se vuelve a crear con los mismos datos. El id es nuevo —no hay forma
 * de que no lo sea— y eso no cambia nada de lo que se ve: la misma
 * categoría, la misma fecha, el mismo importe, en el mismo mes. */
async function restaurar(movimiento) {
  try {
    await api.post("/transactions", {
      category_id: movimiento.category_id,
      transaction_date: movimiento.transaction_date,
      transaction_type: movimiento.transaction_type,
      amount: movimiento.amount,
      description: movimiento.description ?? "",
    });
    invalidarMeses();
    toast("Movimiento restaurado.");
  } catch (e) {
    toast("No se pudo restaurar el movimiento.", { severidad: "crit" });
    if (!(e instanceof ApiError)) console.error("alta-movimiento: error al restaurar", e);
  }
}

/* Regla 11: la baja se avisa. Hasta F21-T03 preguntaba con
   `window.confirm()` —un cartel del sistema operativo, con dos botones
   que no decían qué se aceptaba— y después borraba.

   Ahora borra y ofrece deshacerlo seis segundos. Es el cambio que pide
   `epic-wallet-ux` §7: el caso normal —sí, quería borrarlo— pasó de
   dos toques a uno, y el caso del error, que antes dependía de leer un
   cartel a tiempo, ahora se arregla después. La hoja de confirmación
   propia (`components/confirmar.js`) queda para lo que NO se puede
   deshacer: vender una posición, reemplazar un mes histórico. */
async function alBorrar() {
  if (!editando || guardando) return;

  const idBorrado = editando.id;
  // Se copia antes de borrar: `alCerrar` limpia `editando`, y
  // «Deshacer» necesita los datos para volver a crearlo.
  const copia = { ...editando };
  guardando = true;
  marcarCargando(true);

  try {
    await api.del(`/transactions/${idBorrado}`);
    control.cerrar();
    invalidarMeses();
    toast("Movimiento borrado.", {
      accion: { texto: "Deshacer", alTocar: () => restaurar(copia) },
    });
  } catch (e) {
    mostrarError(
      e instanceof ApiError ? e.message : "No se pudo borrar. Probá de nuevo en un momento.",
    );
    if (!(e instanceof ApiError)) console.error("alta-movimiento: error al borrar", e);
  } finally {
    guardando = false;
    marcarCargando(false);
  }
}

export function arrancar() {
  const hoja = $("hoja-movimiento");
  const disparador = $("btn-nuevo");
  const form = /** @type {HTMLFormElement | null} */ ($("form-movimiento"));
  if (!hoja || !disparador || !form) return;

  if (hoja.dataset.conectado === "si") return;
  hoja.dataset.conectado = "si";

  control = crearHoja(hoja, {
    disparador,
    alAbrir: alAbrirHoja,
    // Nunca en `alAbrir`: ver la nota del encabezado del archivo.
    alCerrar: () => {
      editando = null;
    },
  });
  if (!control) return;

  controlFecha = crearFecha($("movimiento-fecha"), {
    // La zona la decide este módulo, no `fecha.js`: es el mismo "hoy"
    // que ya usaba el `<input type="date">` para su `max`.
    hoy: hoyArgentina(),
    alCambiar: () => mostrarError(null),
  });

  selectorCategoria = crearSelector($("movimiento-categoria"), {
    titulo: "Categoría",
    placeholder: "Elegí una categoría",
    vacio: "Todavía no hay categorías de esta naturaleza.",
    opciones: opcionesDeCategoria,
    valor: () => categoriaElegida,
    alElegir: (valor) => {
      categoriaElegida = valor;
      mostrarError(null);
    },
    nuevo: {
      texto: "Nueva categoría",
      // `escrito` es lo que haya quedado en el buscador del selector:
      // se buscó "Farmacia", no está, se toca crear y el nombre ya
      // viene puesto. El tipo es el que está elegido en el alta, o la
      // categoría nueva no aparecería en esta misma lista.
      alTocar: (escrito) => {
        abrirAltaDeCategoria({
          nombre: escrito,
          tipo: tipoElegido(),
          alCrear: async (creada) => {
            // La caché ya se invalidó del otro lado; esto la vuelve a
            // llenar y deja la categoría nueva elegida.
            await (editando ? categoriasTodas() : categoriasActivas());
            categoriaElegida = String(creada.id);
            selectorCategoria?.recargar();
            mostrarError(null);
          },
        });
      },
    },
  });

  for (const b of hoja.querySelectorAll(".tipo-mov button[data-tipo]")) {
    b.addEventListener("click", () => elegirTipo(b.dataset.tipo));
  }

  $("movimiento-importe")?.addEventListener("input", (ev) => {
    enmascararImporte(/** @type {HTMLInputElement} */ (ev.target));
  });

  form.addEventListener("submit", alGuardar);
  form.addEventListener("input", () => mostrarError(null));
  $("movimiento-borrar")?.addEventListener("click", alBorrar);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", arrancar);
} else {
  arrancar();
}
