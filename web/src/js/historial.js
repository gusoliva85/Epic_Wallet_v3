/* Vista Historial: evolución del ahorro (F06-T07), últimos seis meses
   (F06-T05, mudado acá el 2026-10-17 a pedido de Gustavo), lista de
   meses y carga de mes histórico (F08-T07).
   Referencia: 01_Documento_General.md §17, §18, §6.3 ·
   02_Documento_Tecnico.md §9.1, §9.4 · skill §8 (hoja), §11.1 (tabla)

   El gráfico de evolución pide `GET /api/months/savings-evolution`
   cada vez que se entra a la vista (evento `epic:ruta` de
   `router.js`), sin cachear: a diferencia del tablero de Inicio, esta
   serie no depende del mes que esté mostrando la barra de mes, así
   que un movimiento cargado en otra vista durante la misma sesión se
   refleja sin recargar la página, al costo de un pedido liviano por
   visita.

   La tabla (`#historial-tabla`) usa la misma caché que la barra de
   mes (`cache-meses.js`, F03-T10): `GET /api/months` ya trae todos
   los meses en una sola llamada, así que no hace falta un pedido
   propio, y cargar un mes histórico invalida esa caché exactamente
   como ya hace un alta de movimiento — las dos pantallas quedan al
   día solas.

   El gráfico de "últimos seis meses" reusa esa misma lista (sin
   pedido propio): toma los seis primeros —`GET /api/months` ya viene
   del más nuevo al más viejo— y los da vuelta para que el gráfico los
   lea en el tiempo. Es el mismo criterio que usaba el tablero de
   Inicio (`services/dashboard.py::_ultimos_seis`) pero anclado a
   "ahora" en vez de al mes que esté mirando la barra de mes: Historial
   no tiene esa barra, así que "los últimos seis" son, sin ambigüedad,
   los seis más recientes de la cuenta. Siempre en barras —los modos
   "ahorro" y "tasa" que tenía en el tablero se sacaron, no se
   ocultaron (pedido de Gustavo).

   La carga de un mes histórico (F08-T07) ofrece todas las categorías
   de egreso activas, con un importe opcional cada una (General §18).
   El ahorro no se escribe a mano: es ingresos menos egresos, mismo
   criterio que las Reglas 5 y 6 del documento general — acá es una
   resta trivial sobre los dos números que la persona ya está
   escribiendo en esta misma pantalla, no una decisión financiera que
   tenga que venir del backend. */

import { api, ApiError } from "./api.js";
import { esc, fmtK, fmtS, pctPlano } from "./format.js";
import { bloqueCargando, error as estadoError } from "./components/estados.js";
import { pildora } from "./components/avisos.js";
import { crearHoja } from "./components/sheet.js";
import { toast } from "./components/toast.js";
import { activar } from "./components/switch.js";
import { EVENTO as EVENTO_RUTA } from "./router.js";
import { dibujar as dibujarGraficoAhorro } from "./charts/ahorro.js";
import { dibujar as dibujarGraficoSeis, etiquetaDeMes } from "./charts/seis.js";
import { meses as mesesCacheados, invalidarMeses } from "./cache-meses.js";
import { activas as categoriasActivas, invalidarCategorias } from "./cache-categorias.js";
import { crearSelector } from "./components/selector.js";
import { confirmar } from "./components/confirmar.js";
import { iconoDeCategoria } from "./categorias-iconos.js";

const $ = (id) => document.getElementById(id);

/* ===================================================================
   Evolución del ahorro acumulado · F06-T07
   =================================================================== */

let serie = null;
let cargando = true;
let fallo = false;

function pintarPie(contenedor, datos) {
  const ultimo = datos.at(-1);
  contenedor.innerHTML =
    `<div class="mini cg"><span>Saldo actual</span><b class="num">${esc(fmtK(ultimo ? ultimo.balance : 0))}</b></div>` +
    `<div class="mini cg"><span>Meses registrados</span><b class="num">${esc(datos.length)}</b></div>`;
}

function pintar() {
  const caja = $("grafico-ahorro");
  const pie = $("ahorro-pie");
  if (!caja) return;

  if (cargando) {
    caja.innerHTML = bloqueCargando("grafico", 1);
    if (pie) pie.innerHTML = "";
    return;
  }
  if (fallo || !serie) {
    caja.innerHTML = estadoError("No se pudo cargar la evolución del ahorro.");
    if (pie) pie.innerHTML = "";
    return;
  }

  caja.innerHTML = dibujarGraficoAhorro(serie);
  if (pie) pintarPie(pie, serie);
}

async function cargar() {
  cargando = true;
  fallo = false;
  pintar();

  try {
    serie = await api.get("/months/savings-evolution");
    cargando = false;
  } catch (e) {
    serie = null;
    cargando = false;
    fallo = true;
    console.error("historial: no se pudo pedir la evolución del ahorro", e);
  }
  pintar();
}

function conectarReintentarGrafico() {
  $("grafico-ahorro")?.addEventListener("click", (ev) => {
    if (!/** @type {HTMLElement} */ (ev.target).closest("[data-reintentar]")) return;
    cargar();
  });
}

/* ===================================================================
   Últimos seis meses · F06-T05, mudado acá el 2026-10-17
   =================================================================== */

let seisMeses = [];
let cargandoSeis = true;
let fallaSeis = false;

/** `GET /api/months` viene del más nuevo al más viejo (mismo orden
 * que la tabla); el gráfico necesita lo opuesto, de más viejo a más
 * nuevo, y sólo los seis más recientes. */
function ultimosSeisDesdeLista(lista) {
  // `.slice(0, 6).reverse()` y no `.toReversed()`: ES2022 (CLAUDE.md),
  // `toReversed` es ES2023.
  return lista
    .slice(0, 6)
    .reverse()
    .map((m) => ({
      year: m.year,
      month: m.month,
      income: m.income_total,
      expense: m.expense_total,
      saving: m.saving_total,
      saving_rate: m.saving_rate,
    }));
}

/** Sólo los últimos dos meses — no los seis del gráfico. Gustavo
 * (F06-T05, corrección, se mantiene en la mudanza): seis tarjetitas
 * repetían en texto lo que las barras ya muestran de un vistazo. */
function pintarPieSeis(contenedor, meses) {
  contenedor.innerHTML = meses
    .slice(-2)
    .map(
      (m) =>
        `<div class="mini cg"><span>${esc(etiquetaDeMes(m))}</span>` +
        `<b class="num">${esc(fmtK(m.saving))}</b>` +
        `<span>${esc(fmtK(m.income))} / ${esc(fmtK(m.expense))}</span></div>`,
    )
    .join("");
}

function pintarGraficoSeis() {
  const caja = $("grafico-seis");
  const pie = $("pie-seis");
  if (!caja) return;

  if (cargandoSeis) {
    caja.innerHTML = bloqueCargando("grafico", 1);
    if (pie) pie.innerHTML = "";
    return;
  }
  if (fallaSeis) {
    caja.innerHTML = estadoError("No se pudo cargar el gráfico de los últimos seis meses.");
    if (pie) pie.innerHTML = "";
    return;
  }

  caja.innerHTML = dibujarGraficoSeis(seisMeses);
  if (pie) pintarPieSeis(pie, seisMeses);
}

async function cargarGraficoSeis() {
  cargandoSeis = true;
  fallaSeis = false;
  pintarGraficoSeis();

  try {
    seisMeses = ultimosSeisDesdeLista(await mesesCacheados());
    cargandoSeis = false;
  } catch (e) {
    seisMeses = [];
    cargandoSeis = false;
    fallaSeis = true;
    console.error("historial: no se pudieron pedir los últimos seis meses", e);
  }
  pintarGraficoSeis();
}

function conectarReintentarGraficoSeis() {
  $("grafico-seis")?.addEventListener("click", (ev) => {
    if (!/** @type {HTMLElement} */ (ev.target).closest("[data-reintentar]")) return;
    cargarGraficoSeis();
  });
}

/* ===================================================================
   Tabla de meses · F08-T07
   =================================================================== */

/* Sólo el mes. Mismo criterio que `barra-mes.js`: pidiendo mes y año
   juntos, `es-AR` devuelve «octubre de 2026», y el «de» no aporta
   nada en una columna angosta. */
const NOMBRES_MES = new Intl.DateTimeFormat("es-AR", {
  month: "long",
  timeZone: "America/Argentina/Buenos_Aires",
});

function nombreDeMes({ year, month }) {
  // Mediodía UTC: con las 00:00 de un día 1, el corrimiento de la
  // zona argentina lo pasa al mes anterior y el título sale mal.
  const texto = NOMBRES_MES.format(new Date(Date.UTC(year, month - 1, 1, 12)));
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)} ${year}`;
}

const ESTADO_MES = {
  open: { texto: "Abierto", tipo: "info" },
  historical: { texto: "Consolidado", tipo: "neutral" },
};

let cargandoTabla = true;
let fallaTabla = false;

function filaAncha(html) {
  return `<tr><td colspan="6">${html}</td></tr>`;
}

async function pintarTabla() {
  const cuerpo = $("historial-tabla");
  if (!cuerpo) return;

  if (cargandoTabla) {
    cuerpo.innerHTML = filaAncha(bloqueCargando("fila", 4));
    return;
  }
  if (fallaTabla) {
    cuerpo.innerHTML = filaAncha(estadoError("No se pudo cargar el historial."));
    return;
  }

  const lista = await mesesCacheados().catch(() => []);
  if (!lista.length) {
    cuerpo.innerHTML = filaAncha('<p class="ghost-note">Todavía no hay meses cargados.</p>');
    return;
  }

  cuerpo.innerHTML = lista
    .map((m) => {
      const e = ESTADO_MES[m.status] ?? ESTADO_MES.historical;
      return (
        "<tr>" +
        `<td>${esc(nombreDeMes(m))}</td>` +
        `<td class="num">${esc(fmtS(m.income_total))}</td>` +
        `<td class="num">${esc(fmtS(m.expense_total))}</td>` +
        `<td class="num">${esc(fmtS(m.saving_total))}</td>` +
        `<td class="num">${esc(pctPlano(m.saving_rate))}</td>` +
        `<td>${pildora({ texto: e.texto, tipo: e.tipo })}</td>` +
        "</tr>"
      );
    })
    .join("");
}

async function cargarTabla() {
  cargandoTabla = true;
  fallaTabla = false;
  await pintarTabla();

  try {
    await mesesCacheados();
    cargandoTabla = false;
  } catch (e) {
    cargandoTabla = false;
    fallaTabla = true;
    console.error("historial: no se pudo pedir la lista de meses", e);
  }
  await pintarTabla();
}

function conectarReintentarTabla() {
  $("historial-tabla")?.addEventListener("click", (ev) => {
    if (!/** @type {HTMLElement} */ (ev.target).closest("[data-reintentar]")) return;
    cargarTabla();
  });
}

/* ===================================================================
   Carga de mes histórico · F08-T07

   Rediseño a pedido de Gustavo (versión original: totales escritos a
   mano, con un panel fijo de categorías de egreso que no incluía
   ingresos ni dejaba crear una categoría nueva — "no tiene forma de
   agregar el sueldo", "esto no sirve para nada"). Ahora cada línea es
   una categoría (de ingreso o egreso, Sueldo incluido) con su
   importe; ingresos, egresos y ahorro son de sólo lectura, sumados a
   partir de las líneas — mismo criterio que ya usa `recalcular_mes`
   del lado del servidor para un mes en curso (suma todo por
   category_id, sin distinguir tipo). Si la categoría no existe, se
   crea sin salir de la hoja.
   =================================================================== */

/* Mismo truco de `alta-movimiento.js`: el campo es `type="text"` para
   poder mostrar el "." de miles mientras se escribe. */
function soloDigitos(texto) {
  return texto.replace(/\D/g, "");
}
function formatearImporte(digitos) {
  return digitos ? Number(digitos).toLocaleString("es-AR") : "";
}
function enmascarar(campo) {
  campo.value = formatearImporte(soloDigitos(campo.value));
}
function numeroDe(campo) {
  return Number(soloDigitos(campo?.value ?? "")) || 0;
}

/* AAAA-MM de hoy en América/Argentina/Buenos_Aires, para que el campo
   «Mes» no deje elegir uno que todavía no existió (General §12.1). */
const FORMATO_MES_ARG = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
});
function mesActualArgentina() {
  return FORMATO_MES_ARG.format(new Date()).slice(0, 7);
}

/* EL MES · F21-T03 ------------------------------------------------
   Era un `<input type="month">`: en el teléfono, la rueda de meses del
   sistema. Ahora el selector propio, con una lista de meses de verdad.

   Dos cosas que la rueda del sistema no podía hacer y acá salen
   gratis: no hay meses futuros (General §12.1), porque la lista
   arranca en el mes actual y va para atrás; y un mes que YA está
   cargado lo dice en la fila, antes de elegirlo, en vez de enterarse
   al guardar.

   Diez años para atrás: es más de lo que cubre el Excel que esto
   reemplaza, y con el buscador —aparece solo desde once opciones—
   escribir «marzo» llega más rápido que cualquier rueda. */
const MESES_PARA_ATRAS = 120;
const NOMBRE_DE_MES = new Intl.DateTimeFormat("es-AR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** `AAAA-MM` elegido, o cadena vacía. Es lo que antes era `.value`. */
let periodoElegido = "";
let selectorPeriodo = null;
/** Los meses que ya existen, para marcarlos en la lista. `null` hasta
 * que se pidan: así la lista no miente diciendo que ninguno existe. */
let mesesExistentes = null;

function opcionesDePeriodo() {
  const [a, m] = mesActualArgentina().split("-").map(Number);
  const salida = [];
  for (let i = 0; i < MESES_PARA_ATRAS; i++) {
    const fecha = new Date(Date.UTC(a, m - 1 - i, 1));
    const anio = fecha.getUTCFullYear();
    const mes = fecha.getUTCMonth() + 1;
    const texto = NOMBRE_DE_MES.format(fecha);
    const existe = mesesExistentes?.some((x) => x.year === anio && x.month === mes);
    salida.push({
      valor: `${anio}-${String(mes).padStart(2, "0")}`,
      texto: texto.charAt(0).toUpperCase() + texto.slice(1),
      sub: existe ? "Ya cargado" : undefined,
    });
  }
  return salida;
}

/** Todas las categorías activas (ingreso y egreso), pedidas al abrir
 * la hoja. Cada línea elige una de acá; crear una nueva la agrega a
 * esta misma lista para que la próxima línea ya pueda ofrecerla. */
let categoriasDelFormulario = [];
let proximoIdDeLinea = 0;

/* LA CATEGORIA DE CADA LINEA · F21-T03 ----------------------------
   Era un `<select>` por línea, con dos `<optgroup>` y una opción
   `__nueva__` al final que ponía la línea en modo "crear". Ahora es el
   selector propio, y la fila «Nueva categoría» —que el componente pone
   siempre última— hace exactamente lo mismo, pero llevándose escrito
   lo que se haya tipeado en el buscador.

   El valor ya no vive en el DOM: vive acá, en `categoriaDeLinea`, con
   el id de la línea como clave. Un `<select>` guardaba su valor solo;
   un botón no. */
/** idLinea → id de categoría, como string. */
const categoriaDeLinea = new Map();
/** idLinea → el control del selector de esa línea. */
const selectorDeLinea = new Map();

function opcionesDeCategoria() {
  const deTipo = (tipo) =>
    categoriasDelFormulario
      .filter((c) => c.type === tipo)
      .map((c) => ({
        valor: c.id,
        texto: c.name,
        sub: tipo === "income" ? "Ingreso" : "Egreso",
        icono: iconoDeCategoria(c.name),
      }));
  // Ingresos primero, igual que los `optgroup` que había antes.
  return [...deTipo("income"), ...deTipo("expense")];
}

/** Borra las líneas y su estado. Los dos mapas tienen que vaciarse
 * junto con el HTML: `proximoIdDeLinea` vuelve a cero en cada apertura,
 * así que una entrada vieja con el id 0 se leería como la categoría de
 * la primera línea nueva. */
function limpiarLineas() {
  const caja = $("historico-lineas");
  if (caja) caja.innerHTML = "";
  categoriaDeLinea.clear();
  selectorDeLinea.clear();
  proximoIdDeLinea = 0;
}

/** El id de categoría elegido en esa línea, o cadena vacía. */
function categoriaElegidaDe(fila) {
  return categoriaDeLinea.get(fila?.dataset.linea) ?? "";
}

/** Le pone su selector propio al botón de una línea recién insertada. */
function conectarSelectorDeLinea(fila) {
  const idLinea = fila.dataset.linea;
  const boton = fila.querySelector("[data-cat-combo]");
  if (!boton) return;
  const control = crearSelector(boton, {
    titulo: "Categoría",
    placeholder: "Elegí una categoría",
    vacio: "Todavía no hay categorías activas.",
    opciones: opcionesDeCategoria,
    valor: () => categoriaDeLinea.get(idLinea) ?? "",
    alElegir: (valor) => {
      categoriaDeLinea.set(idLinea, valor);
      recalcularTotalesFormulario();
      actualizarBotonAgregar();
      mostrarErrorFormulario(null);
    },
    nuevo: {
      texto: "Nueva categoría",
      // Lo escrito en el buscador llega al campo de nombre: se buscó
      // «Expensas», no estaba, y el nombre ya viene puesto.
      alTocar: (escrito) => activarModoCrear(fila, escrito),
    },
  });
  selectorDeLinea.set(idLinea, control);
}

function htmlDeLinea(idLinea, idCategoriaPreseleccionada) {
  return (
    `<div class="hist-linea-wrap" data-linea="${idLinea}">` +
    `<div class="hist-linea cg" data-modo="elegir">` +
    '<button class="combo" type="button" data-cat-combo aria-label="Categoría"></button>' +
    `<input class="inp num hist-linea-importe" type="text" inputmode="numeric" ` +
    `placeholder="0" autocomplete="off" aria-label="Importe" data-cat-importe>` +
    `<button class="hist-linea-quitar" type="button" data-quitar aria-label="Quitar categoría">` +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
    "</button>" +
    "</div>" +
    `<div class="hist-linea-nueva cg" data-modo="crear" hidden>` +
    `<input class="inp" type="text" maxlength="60" placeholder="Nombre de la categoría" data-nueva-nombre>` +
    '<div class="view-switch" role="group" aria-label="Tipo de categoría">' +
    '<button type="button" data-nueva-tipo="expense" class="activa">Egreso</button>' +
    '<button type="button" data-nueva-tipo="income">Ingreso</button>' +
    "</div>" +
    '<div class="hist-linea-nueva-botones">' +
    '<button class="chip" type="button" data-nueva-cancelar>Cancelar</button>' +
    '<button class="chip solid" type="button" data-nueva-crear>Crear</button>' +
    "</div>" +
    "</div>" +
    "</div>"
  );
}

function agregarLinea(idCategoriaPreseleccionada, montoPreseleccionado) {
  const caja = $("historico-lineas");
  if (!caja) return;
  const idLinea = proximoIdDeLinea++;
  if (idCategoriaPreseleccionada != null) {
    categoriaDeLinea.set(String(idLinea), String(idCategoriaPreseleccionada));
  }
  caja.insertAdjacentHTML("beforeend", htmlDeLinea(idLinea, idCategoriaPreseleccionada));
  conectarSelectorDeLinea(/** @type {HTMLElement} */ (caja.lastElementChild));
  if (montoPreseleccionado != null) {
    const importe = /** @type {HTMLInputElement} */ (caja.lastElementChild.querySelector("[data-cat-importe]"));
    importe.value = formatearImporte(String(Math.round(Number(montoPreseleccionado))));
  }
}

/** Para que "+ Agregar categoría" no deje acumular líneas vacías ni a
 * medio crear (pedido de Gustavo: "si ya existe un 'elegí categoría'
 * que no se eligió, no me tendría que dejar agregar una nueva"). */
function hayLineaIncompleta() {
  for (const fila of document.querySelectorAll("#historico-lineas .hist-linea-wrap")) {
    if (!fila.querySelector("[data-modo='crear']").hidden) return true;
    const elegir = fila.querySelector("[data-modo='elegir']");
    if (!elegir.hidden && !categoriaElegidaDe(fila)) return true;
  }
  return false;
}

function actualizarBotonAgregar() {
  const boton = /** @type {HTMLButtonElement | null} */ ($("historico-agregar-linea"));
  if (boton) boton.disabled = hayLineaIncompleta();
}

/** Ingresos, egresos y ahorro son siempre la suma de las líneas — no
 * hay ningún campo donde se escriban directo (pedido de Gustavo:
 * "que no se pueda editar, que se vaya cargando automáticamente"). */
function recalcularTotalesFormulario() {
  let ingresos = 0;
  let egresos = 0;

  for (const fila of document.querySelectorAll("#historico-lineas [data-modo='elegir']:not([hidden])")) {
    const elegida = categoriaElegidaDe(fila.closest("[data-linea]"));
    const categoria = categoriasDelFormulario.find((c) => String(c.id) === elegida);
    if (!categoria) continue;
    const monto = numeroDe(fila.querySelector("[data-cat-importe]"));
    if (categoria.type === "income") ingresos += monto;
    else egresos += monto;
  }

  $("historico-total-ingresos").textContent = fmtS(ingresos);
  $("historico-total-egresos").textContent = fmtS(egresos);
  $("historico-total-ahorro").textContent = fmtS(ingresos - egresos);
}

function mostrarErrorFormulario(mensaje) {
  const caja = $("historico-error");
  if (!caja) return;
  caja.textContent = mensaje ?? "";
  caja.hidden = !mensaje;
}

function marcarCargandoFormulario(cargandoAhora) {
  const boton = /** @type {HTMLButtonElement | null} */ ($("historico-guardar"));
  if (!boton) return;
  boton.disabled = cargandoAhora;
  boton.classList.toggle("cargando", cargandoAhora);
  boton.setAttribute("aria-busy", String(cargandoAhora));
}

async function alAbrirFormulario() {
  mostrarErrorFormulario(null);
  periodoElegido = "";
  selectorPeriodo?.refrescar();
  // Qué meses ya existen, para marcarlos en la lista. Si el pedido
  // falla no se avisa acá: la lista sale sin la marca y guardar sigue
  // dando el 409 del servidor, que es la verdad igual.
  mesesCacheados()
    .then((lista) => {
      mesesExistentes = lista;
      selectorPeriodo?.recargar();
    })
    .catch(() => {});

  const caja = $("historico-lineas");
  if (caja) caja.innerHTML = bloqueCargando("fila", 2);
  try {
    categoriasDelFormulario = await categoriasActivas();
  } catch (e) {
    categoriasDelFormulario = [];
    console.error("historial: no se pudieron pedir las categorías", e);
  }
  limpiarLineas();
  agregarLinea(); // una línea en blanco de entrada, para no abrir a una lista vacía
  recalcularTotalesFormulario();
  actualizarBotonAgregar();
}

/**
 * Al elegir un mes que ya existe, trae lo que ya tiene cargado por
 * categoría y reemplaza las líneas en blanco por esas — bug real
 * (Gustavo): sin esto, volver a guardar ese mes sin repetir todas las
 * líneas de antes las pisa en silencio (`reemplazar_manuales` borra
 * y vuelve a insertar). Un mes que todavía no existe no toca nada de
 * lo que ya se haya empezado a escribir.
 */
async function alCambiarPeriodo() {
  const valor = periodoElegido;
  if (!valor) return;
  const [year, month] = valor.split("-").map(Number);

  let lista = [];
  try {
    lista = await mesesCacheados();
  } catch {
    return;
  }
  const existente = lista.find((m) => m.year === year && m.month === month);
  if (!existente) return;

  const caja = $("historico-lineas");
  if (caja) caja.innerHTML = bloqueCargando("fila", 2);
  try {
    const detalle = await api.get(`/months/${existente.id}`);
    limpiarLineas();
    if (detalle.categories?.length) {
      for (const c of detalle.categories) agregarLinea(c.category_id, c.total_amount);
    } else {
      agregarLinea();
    }
  } catch (e) {
    if (caja) caja.innerHTML = "";
    agregarLinea();
    mostrarErrorFormulario("Ese mes ya existe, pero no se pudo traer lo que tiene cargado.");
    console.error("historial: no se pudo precargar el mes existente", e);
  }
  recalcularTotalesFormulario();
  actualizarBotonAgregar();
}

/* ------------------------------------------------- crear categoría */

function filaDe(elemento) {
  return elemento.closest("[data-linea]");
}

function activarModoCrear(fila, nombreEscrito = "") {
  fila.querySelector("[data-modo='elegir']").hidden = true;
  const nueva = fila.querySelector("[data-modo='crear']");
  nueva.hidden = false;
  /** @type {HTMLInputElement} */ (nueva.querySelector("[data-nueva-nombre]")).value = nombreEscrito;
  activar(nueva.querySelector("[data-nueva-tipo='expense']"));
  nueva.querySelector("[data-nueva-nombre]").focus();
  actualizarBotonAgregar();
}

function volverAModoElegir(fila, idCategoriaSeleccionada) {
  const elegir = fila.querySelector("[data-modo='elegir']");
  if (idCategoriaSeleccionada != null) {
    categoriaDeLinea.set(fila.dataset.linea, String(idCategoriaSeleccionada));
  }
  selectorDeLinea.get(fila.dataset.linea)?.refrescar();
  elegir.hidden = false;
  fila.querySelector("[data-modo='crear']").hidden = true;
  actualizarBotonAgregar();
}

async function crearCategoriaDeLinea(fila) {
  const campoNombre = /** @type {HTMLInputElement} */ (fila.querySelector("[data-nueva-nombre]"));
  const nombre = campoNombre.value.trim();
  if (!nombre) {
    mostrarErrorFormulario("Escribí un nombre para la categoría nueva.");
    campoNombre.focus();
    return;
  }
  const tipo = fila.querySelector("[data-nueva-tipo].activa")?.dataset.nuevaTipo ?? "expense";
  mostrarErrorFormulario(null);

  const boton = /** @type {HTMLButtonElement} */ (fila.querySelector("[data-nueva-crear]"));
  boton.disabled = true;
  try {
    const categoria = await api.post("/categories", { name: nombre, type: tipo });
    categoriasDelFormulario.push(categoria);
    invalidarCategorias();
    volverAModoElegir(fila, categoria.id);
    recalcularTotalesFormulario();
    fila.querySelector("[data-cat-importe]")?.focus();
  } catch (e) {
    mostrarErrorFormulario(
      e instanceof ApiError ? e.message : "No se pudo crear la categoría. Probá de nuevo.",
    );
    if (!(e instanceof ApiError)) console.error("historial: error al crear categoría", e);
  } finally {
    boton.disabled = false;
  }
}

/* ---------------------------------------------------- guardar todo */

let control = null;
let guardando = false;

/**
 * Manda la carga a la API. Si el mes ya existe `open` con movimientos,
 * el servidor responde 409 (F08-T01,
 * `requiere_confirmacion_para_historico`): se pregunta y, si acepta, se
 * reintenta una sola vez con `confirm: true`.
 *
 * F21-T03 · la pregunta era un `window.confirm()` con el mensaje del
 * servidor pegado arriba de un «¿Confirmás?». Ahora es la hoja propia,
 * y los renglones de «qué va a pasar» dicen lo que de verdad pasa:
 * **los movimientos del mes no se borran, dejan de leerse** (Técnico
 * §6.6), y los totales pasan a salir de estas líneas. No se inventa
 * ningún número: cuántos movimientos tiene ese mes no lo sabemos acá,
 * y el mensaje del servidor es el que lo cuenta.
 */
async function enviarCarga(cuerpo, reintentarConConfirmacion = true) {
  try {
    await api.post("/months/historical", cuerpo);
  } catch (e) {
    if (reintentarConConfirmacion && e instanceof ApiError && e.code === "CONFLICT") {
      const seguir = await confirmar({
        titulo: "Este mes ya tiene datos",
        cuerpo: e.message,
        detalle: [
          "Los totales del mes van a salir de estas líneas.",
          "Los movimientos cargados no se borran: dejan de usarse para el total.",
          "El mes queda consolidado y no se puede seguir cargando movimientos.",
        ],
        si: "Reemplazar",
        no: "Dejarlo como está",
        peligro: true,
      });
      if (seguir) return enviarCarga({ ...cuerpo, confirm: true }, false);
    }
    throw e;
  }
}

async function alGuardarHistorico(evento) {
  evento.preventDefault();
  if (guardando) return;
  mostrarErrorFormulario(null);

  if (!periodoElegido) {
    mostrarErrorFormulario("Elegí el mes.");
    $("historico-periodo")?.focus();
    return;
  }
  const [year, month] = periodoElegido.split("-").map(Number);

  // Por categoría: si la misma categoría aparece en más de una línea
  // (por accidente), se suman en vez de que la segunda pise a la
  // primera — mismo criterio que `recalcular_mes` del servidor.
  let ingresos = 0;
  let egresos = 0;
  const porCategoria = new Map();
  for (const fila of document.querySelectorAll("#historico-lineas [data-modo='elegir']:not([hidden])")) {
    const elegida = categoriaElegidaDe(fila.closest("[data-linea]"));
    const categoria = categoriasDelFormulario.find((c) => String(c.id) === elegida);
    if (!categoria) continue;
    const monto = numeroDe(fila.querySelector("[data-cat-importe]"));
    if (monto <= 0) continue;
    if (categoria.type === "income") ingresos += monto;
    else egresos += monto;
    porCategoria.set(categoria.id, (porCategoria.get(categoria.id) ?? 0) + monto);
  }

  const categories = [...porCategoria].map(([category_id, monto]) => ({
    category_id,
    total_amount: `${monto}.00`,
  }));

  guardando = true;
  marcarCargandoFormulario(true);

  try {
    await enviarCarga({
      year,
      month,
      income_total: `${ingresos}.00`,
      expense_total: `${egresos}.00`,
      saving_total: `${ingresos - egresos}.00`,
      categories,
    });

    control.cerrar();
    invalidarMeses();
    await cargarTabla();
    toast(`${nombreDeMes({ year, month })}: mes histórico cargado.`);
  } catch (e) {
    mostrarErrorFormulario(
      e instanceof ApiError ? e.message : "No se pudo guardar. Probá de nuevo en un momento.",
    );
    if (!(e instanceof ApiError)) console.error("historial: error al cargar el mes histórico", e);
  } finally {
    guardando = false;
    marcarCargandoFormulario(false);
  }
}

function conectarFormulario() {
  const hoja = $("hoja-historico");
  const disparador = $("btn-cargar-historico");
  const form = /** @type {HTMLFormElement | null} */ ($("form-historico"));
  if (!hoja || !disparador || !form) return;

  control = crearHoja(hoja, { disparador, alAbrir: alAbrirFormulario });
  if (!control) return;

  selectorPeriodo = crearSelector($("historico-periodo"), {
    titulo: "Mes a cargar",
    bajada: "Hasta el mes actual: no hay meses futuros.",
    placeholder: "Elegí el mes",
    opciones: opcionesDePeriodo,
    valor: () => periodoElegido,
    alElegir: (valor) => {
      periodoElegido = valor;
      mostrarErrorFormulario(null);
      alCambiarPeriodo();
    },
  });

  $("historico-agregar-linea")?.addEventListener("click", () => {
    agregarLinea();
    actualizarBotonAgregar();
  });

  /* El delegado de `change` de las líneas se fue con el `<select>`:
     elegir una categoría y pasar a modo "crear" ahora los avisa el
     selector propio de cada línea (`conectarSelectorDeLinea`). */

  $("historico-lineas")?.addEventListener("input", (ev) => {
    const campo = /** @type {HTMLElement} */ (ev.target);
    if (!campo.matches("[data-cat-importe]")) return;
    enmascarar(/** @type {HTMLInputElement} */ (campo));
    recalcularTotalesFormulario();
  });

  $("historico-lineas")?.addEventListener("click", (ev) => {
    const el = /** @type {HTMLElement} */ (ev.target);

    const quitar = el.closest("[data-quitar]");
    if (quitar) {
      const fila = filaDe(quitar);
      // El estado de la línea se va con ella: si no, su categoría
      // seguiría sumando en los totales desde el mapa.
      categoriaDeLinea.delete(fila.dataset.linea);
      selectorDeLinea.delete(fila.dataset.linea);
      fila.remove();
      recalcularTotalesFormulario();
      actualizarBotonAgregar();
      return;
    }

    const tipoBoton = el.closest("[data-nueva-tipo]");
    if (tipoBoton) {
      for (const b of filaDe(tipoBoton).querySelectorAll("[data-nueva-tipo]")) {
        b.classList.toggle("activa", b === tipoBoton);
      }
      return;
    }

    if (el.closest("[data-nueva-cancelar]")) {
      volverAModoElegir(filaDe(el), "");
      return;
    }

    const crear = el.closest("[data-nueva-crear]");
    if (crear) crearCategoriaDeLinea(filaDe(crear));
  });

  form.addEventListener("submit", alGuardarHistorico);
  form.addEventListener("input", () => mostrarErrorFormulario(null));
}

/* ===================================================================
   Arranque
   =================================================================== */

export function arrancar() {
  const caja = $("grafico-ahorro");
  if (!caja) return;
  if (caja.dataset.conectado === "si") return;
  caja.dataset.conectado = "si";

  conectarReintentarGrafico();
  conectarReintentarGraficoSeis();
  conectarReintentarTabla();
  conectarFormulario();

  document.addEventListener(EVENTO_RUTA, (ev) => {
    if (/** @type {CustomEvent} */ (ev).detail.id === "historial") {
      cargar();
      cargarGraficoSeis();
      cargarTabla();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", arrancar);
} else {
  arrancar();
}
