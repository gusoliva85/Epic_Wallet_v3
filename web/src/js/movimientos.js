/* Lista de movimientos del mes · F04-T12
   Referencia: 01_Documento_General.md §11 · 02_Documento_Tecnico.md §9.1, §6.6

   Reemplaza los datos de muestra que pintaba `views/vistas.js` desde
   F01-T13. Pide `GET /api/transactions?year&month` del mes que esté
   mostrando la barra de mes — nunca navega sola: escucha
   `barra-mes.EVENTO_CAMBIO`, que se dispara al arrancar, al moverse
   de mes y después de cada invalidación del caché (alta, edición o
   baja de un movimiento), así que un solo oyente cubre los tres
   casos.

   Un mes histórico no tiene movimientos individuales (Regla 4): ni
   siquiera se pide la lista, se muestra el estado de
   `components/estados.js::consolidado()` directo.

   Tocar una fila abre `#hoja-movimiento` en modo edición
   (`alta-movimiento.js::abrirEdicion`), no `#hoja-detalle` —esa hoja
   es de `categoria-detalle.js` desde F07-T05, para las filas de
   `#categorias-inicio`—. Por eso el oyente de acá va en el contenedor
   de la lista real y no en `document`: así no compite con el otro. */

import { api } from "./api.js";
import { esc } from "./format.js";
import { filaMovimiento, separadorDia, pintarFilas, destacarFilaNueva } from "./components/rows.js";
import { bloqueCargando, error as estadoError, vacio, consolidado } from "./components/estados.js";
import { EVENTO_CAMBIO, mesVigente } from "./barra-mes.js";
import { categorias as categoriasCacheadas } from "./cache-categorias.js";
import { abrirEdicion, EVENTO_CREADO } from "./alta-movimiento.js";
import { crearSelector } from "./components/selector.js";
import { iconoDeCategoria } from "./categorias-iconos.js";

const $ = (id) => document.getElementById(id);

const ETIQUETA_TIPO = { income: "ingreso", expense: "egreso" };

/* "04 de octubre 2026", en América/Argentina/Buenos_Aires. */
const FORMATO_DIA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** `transaction_date` es "AAAA-MM-DD", sin hora. Parsearlo con `new
 * Date(iso)` lo toma como medianoche UTC, y la zona Argentina lo
 * corre al día anterior al formatear — mismo motivo que ya resuelve
 * `barra-mes.js` con el mediodía UTC. */
function fechaSegura(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function tituloDeDia(iso) {
  const texto = FORMATO_DIA.format(fechaSegura(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function fechaCorta(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Formato de pesos sin decimales, mientras no exista `fmt()`
 * (`format.js`, F05-T10). Local a este módulo a propósito: no se
 * exporta, para no competir con la función que F05-T10 va a definir
 * para toda la aplicación. */
function pesos(importeDecimal) {
  const n = Math.round(Number(importeDecimal));
  return `$${n.toLocaleString("es-AR")}`;
}

// ===================================================================
//  Categorías, para mostrar el nombre en cada fila
// ===================================================================

/** La misma caché que usan `config-categorias.js` y
 * `alta-movimiento.js` (`cache-categorias.js`): comparten un sólo
 * `GET /api/categories` por sesión en vez de pedirlo cada una por su
 * cuenta. Si el pedido falla (típico al registrarse: `arrancar()`
 * corre antes de que la sesión nueva exista todavía), la caché se
 * limpia sola y el próximo `mes:cambiado` lo reintenta — no hace
 * falta un botón de "reintentar". */
let categorias = [];

async function pedirCategorias() {
  try {
    categorias = await categoriasCacheadas();
  } catch (e) {
    categorias = [];
    console.error("movimientos: no se pudieron pedir las categorías", e);
  }
}

function nombreCategoria(id) {
  return categorias.find((c) => c.id === id)?.name ?? "Categoría";
}

// ===================================================================
//  Estado y pintado
// ===================================================================

let periodo = null; // { id, year, month, status, ... } de barra-mes.js
let lista = [];
let cargando = true;
let fallo = false;

/** El id del movimiento recién cargado, hasta que la lista lo pinte.
 * Se guarda y no se usa en el momento porque entre el alta y la lista
 * pintada hay un viaje: el alta avisa, se invalida el caché de meses,
 * la barra de mes vuelve a emitir y recién ahí se pide la lista. */
let idNuevo = null;

let filtroTipo = "";
let filtroCategoria = "";
let filtroTexto = "";

function filaDe(m) {
  return filaMovimiento({
    id: m.id,
    tipo: m.transaction_type === "income" ? "ingreso" : "egreso",
    categoria: nombreCategoria(m.category_id),
    importe: pesos(m.amount),
    fecha: fechaCorta(m.transaction_date),
    descripcion: m.description ?? "",
    origen: m.source,
  });
}

/** La API ya entrega los movimientos del más nuevo al más viejo
 * (`transactions_month_idx`, Técnico §6.2): alcanza con agrupar en
 * ese mismo orden, sin reordenar acá — así la lista "ordena por fecha
 * descendente", el criterio de aceptación de la tarea. */
function filasAgrupadas() {
  const salida = [];
  let dia = null;
  for (const m of lista) {
    if (m.transaction_date !== dia) {
      dia = m.transaction_date;
      salida.push(separadorDia(tituloDeDia(dia)));
    }
    salida.push(filaDe(m));
  }
  return salida;
}

function pintar() {
  const caja = $("movimientos-lista");
  if (!caja) return;

  if (!periodo || cargando) {
    caja.innerHTML = bloqueCargando("fila", 4);
    return;
  }
  if (periodo.status !== "open") {
    // Regla 4: un mes consolidado no tiene movimientos que listar, y
    // no se inventan — ni siquiera se pidieron.
    caja.innerHTML = consolidado();
    return;
  }
  if (fallo) {
    caja.innerHTML = estadoError("No se pudieron cargar los movimientos.");
    return;
  }
  if (lista.length === 0) {
    caja.innerHTML = vacio(
      "Todavía no hay movimientos",
      "Usá el botón + para cargar el primero de este mes.",
    );
    return;
  }
  pintarFilas(caja, filasAgrupadas());

  // Se consume siempre, aunque la fila no esté: con un filtro puesto
  // o después de cambiar de mes, el movimiento nuevo puede no estar
  // en esta lista, y guardado para "la próxima vez" haría entrar una
  // fila vieja en una pantalla que no tiene nada que ver.
  if (idNuevo != null) {
    destacarFilaNueva(caja, idNuevo);
    idNuevo = null;
  }
}

async function cargar() {
  if (!periodo || periodo.status !== "open") {
    cargando = false;
    pintar();
    return;
  }

  cargando = true;
  fallo = false;
  pintar();

  const params = new URLSearchParams({
    year: String(periodo.year),
    month: String(periodo.month),
  });
  if (filtroTipo) params.set("type", filtroTipo);
  if (filtroCategoria) params.set("category_id", filtroCategoria);
  if (filtroTexto.trim()) params.set("q", filtroTexto.trim());

  try {
    lista = await api.get(`/transactions?${params.toString()}`);
    cargando = false;
  } catch (e) {
    lista = [];
    cargando = false;
    fallo = true;
    console.error("movimientos: no se pudieron pedir los movimientos", e);
  }
  pintar();
}

// ===================================================================
//  Filtros: tipo (view-switch), categoría (selector propio) y texto
// ===================================================================

/* F21-T03 · el filtro de categoría era un `<select>`. Ahora es el
   selector propio, y «Todas las categorías» es la primera FILA de la
   lista en vez de una opción vacía: con el filtro puesto, el botón
   dice el nombre de la categoría, y es ahí mismo donde se lo saca. */
let selectorFiltro = null;

function opcionesDelFiltro() {
  return [
    { valor: "", texto: "Todas las categorías" },
    ...categorias
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map((c) => ({ valor: c.id, texto: c.name, icono: iconoDeCategoria(c.name) })),
  ];
}

function pintarFiltroCategoria() {
  selectorFiltro?.recargar();
}

function conectarFiltros() {
  const tipoSwitch = $("mov-filtro-tipo");
  tipoSwitch?.addEventListener("click", (ev) => {
    const boton = /** @type {HTMLElement} */ (ev.target).closest("button[data-tipo]");
    if (!boton || !tipoSwitch.contains(boton)) return;
    // La clase `activa` la pone `components/switch.js` con el mismo
    // click; acá sólo queda el filtro.
    filtroTipo = boton.dataset.tipo ?? "";
    cargar();
  });

  selectorFiltro = crearSelector($("mov-categoria"), {
    titulo: "Filtrar por categoría",
    // El valor vacío es una opción de verdad, así que el botón nunca
    // está "sin elegir": arranca diciendo «Todas las categorías».
    placeholder: "Todas las categorías",
    opciones: opcionesDelFiltro,
    valor: () => filtroCategoria,
    alElegir: (valor) => {
      filtroCategoria = valor;
      cargar();
    },
  });

  let temporizador = null;
  $("mov-buscar")?.addEventListener("input", (ev) => {
    filtroTexto = /** @type {HTMLInputElement} */ (ev.target).value;
    clearTimeout(temporizador);
    // Sin esperar a que se deje de escribir, cada tecla dispararía un
    // pedido — con 390 px de teclado tapando la pantalla, además.
    temporizador = setTimeout(cargar, 300);
  });
}

// ===================================================================
//  Abrir una fila: edición (alta-movimiento.js)
// ===================================================================

function conectarFilas() {
  const caja = $("movimientos-lista");
  caja?.addEventListener("click", (ev) => {
    const fila = /** @type {HTMLElement} */ (ev.target).closest("[data-movimiento]");
    if (!fila) return;
    const id = Number(fila.getAttribute("data-movimiento"));
    const movimiento = lista.find((m) => m.id === id);
    if (movimiento) abrirEdicion(movimiento);
  });
}

// ===================================================================

export async function arrancar() {
  const caja = $("movimientos-lista");
  if (!caja) return;
  if (caja.dataset.conectado === "si") return;
  caja.dataset.conectado = "si";

  conectarFiltros();
  conectarFilas();

  // Todo el trabajo de verdad —pedir categorías, pintar el filtro,
  // pedir movimientos— vive acá adentro y sólo acá: antes también se
  // repetía al final de `arrancar()` "por si acaso", y las dos copias
  // podían disparar el mismo `GET /api/transactions` dos veces cuando
  // el evento llegaba mientras `arrancar()` todavía esperaba el
  // primer pedido de categorías. `pedirCategorias()` reintenta sola
  // si el primer pedido falló, así que alcanza con llamarla acá.
  // El alta avisa con el id del movimiento recién creado; la lista se
  // vuelve a pedir por el camino de siempre (caché de meses → barra de
  // mes → `cargar()`), y cuando se pinta, esa fila entra animada.
  document.addEventListener(EVENTO_CREADO, (ev) => {
    idNuevo = /** @type {CustomEvent} */ (ev).detail?.id ?? null;
  });

  document.addEventListener(EVENTO_CAMBIO, async (ev) => {
    periodo = /** @type {CustomEvent} */ (ev).detail;
    await pedirCategorias();
    pintarFiltroCategoria();
    cargar();
  });

  await pedirCategorias();
  pintarFiltroCategoria();

  // Mismo caso que el tablero: si el mes ya se anunció antes de que
  // este módulo se suscribiera, se arranca con el valor vigente en
  // lugar de esperar un evento que ya pasó (F20-T08).
  const yaHayMes = mesVigente();
  if (yaHayMes && !periodo) {
    periodo = yaHayMes;
    cargar();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", arrancar);
} else {
  arrancar();
}
