/* Comparación por ítem · F13-T02
   Referencia: 01_Documento_General.md §14 · 02_Documento_Tecnico.md §9.1
   Mockup aprobado por Gustavo el 2026-11-10.

   La tarjeta plegable de la vista Movimientos: se elige un ítem y un
   rango (3, 6, 12 meses o todo el histórico) y se ve cómo se movió mes
   a mes — gráfico, seis cifras y la lista con la variación de cada mes
   contra el anterior.

   DESDE F23-T05 ES EL SEGUNDO MODO DE LA VISTA, no una tarjeta
   plegable al final de la lista. Abajo de todo nadie la encontraba:
   con el mes cargado su cabecera arrancaba a 955 px del borde de
   arriba (Gustavo, 2026-12-23). El conmutador de modos vive en el
   HTML y el dueño de su comportamiento es este módulo.

   CUATRO DECISIONES

   1. **No pide nada hasta que se entra al modo comparación.** Es una
      consulta puntual, no algo que tenga que estar cargado todo el
      tiempo (pedido expreso de Gustavo). Mientras se mira la lista no
      hay ni una llamada a la API: la vista Movimientos sigue costando
      lo mismo que antes de que esto existiera. El pliegue se fue; la
      regla no.

   2. **El rango lo recorta el servidor** (`?months=`), no el cliente.
      Son tres opciones —3, 6 y 12 meses— desde F23-T05: eran cuatro
      abreviadas y la cuarta era «Todo» (`months=0`), que se fue al
      repartir el ancho en partes iguales. El endpoint sigue
      aceptando el cero; es la pantalla la que ya no lo pide.

   3. **El frontend no calcula nada.** Las seis cifras del pie y la
      variación de cada mes vienen de `services/calc.py`; acá sólo se
      formatean. Es la regla del proyecto, y acá importa especialmente:
      un promedio calculado en dos lugares son dos promedios distintos
      el día que uno de los dos cambie.

   4. **El último mes de la serie es el mes en curso.** La API devuelve
      los meses del usuario del más viejo al más nuevo, y el más nuevo
      es siempre el mes actual (se abre solo). Va más tenue en el
      gráfico y la lista aclara que es parcial. */

import { api } from "./api.js";
import { esc, fmt, fmtS } from "./format.js";
import { activas as categoriasActivas } from "./cache-categorias.js";
import {
  bloqueCargando,
  error as estadoError,
  vacio,
} from "./components/estados.js";
import { dibujar, etiquetaDeMes, geometria } from "./charts/comparacion.js";
import { sincronizar } from "./components/switch.js";
import { crearSelector } from "./components/selector.js";
import { iconoDeCategoria } from "./categorias-iconos.js";

const $ = (id) => document.getElementById(id);

const MESES_LARGOS = new Intl.DateTimeFormat("es-AR", {
  month: "long",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** «Octubre 2026», con el año pegado aparte — mismo criterio que
 * `barra-mes.js`: pidiendo mes y año juntos, `es-AR` mete un «de» que
 * no entra en una pantalla angosta. */
function mesLargo({ year, month }) {
  const texto = MESES_LARGOS.format(new Date(Date.UTC(year, month - 1, 1, 12)));
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)} ${year}`;
}

/* ------------------------------------------------------------ estado */

let enComparacion = false;
let itemElegido = null;
let rango = 6;
let seleccion = null;
let datos = null;
let cargando = false;
let fallo = false;

/* ------------------------------------------------------------- piezas */

/** Una celda del pie. `null` se muestra como «—» y nunca como cero: un
 * cero ahí diría «no gastó nada», y lo que pasa es que no hay con qué
 * calcularla todavía. */
function celda(etiqueta, cifra, pie = "", clases = "") {
  return (
    `<div class="mini cg${clases ? " " + clases : ""}">` +
    `<span>${esc(etiqueta)}</span>` +
    `<b class="num">${esc(cifra)}</b>` +
    (pie
      ? `<span style="text-transform: none; letter-spacing: 0">${esc(pie)}</span>`
      : "") +
    "</div>"
  );
}

/* DE QUÉ LADO CAE LA DIRECCIÓN · F23-T07.

   Las dos fichas de dirección —diferencia y variación— toman la
   superficie maciza que le corresponde al dato, con la misma regla de
   Inicio: carbón lo que suma, naranja lo que resta.

   Y depende del TIPO de la categoría, no sólo del signo: en un gasto
   que sube sale más plata (naranja), pero en un ingreso que sube entra
   más (carbón). Es la misma cuenta que hace Cartera con el
   rendimiento.

   Sin diferencia —un solo mes cargado— no hay dirección que mostrar y
   la ficha se queda de material: una maciza diciendo «—» sería color
   sin dato detrás. */
function direccion(datos) {
  if (datos.difference === null || datos.difference === undefined) return "";
  const subio = Number(datos.difference) > 0;
  const suma = datos.type === "income" ? subio : !subio;
  return `mini--maciza ${suma ? "mini--entra" : "mini--sale"}`;
}

function porcentaje(valor) {
  if (valor === null || valor === undefined) return "—";
  const n = Number(valor);
  const signo = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${signo}${Math.abs(n).toFixed(1).replace(".", ",")}%`;
}

/** Los dos meses que comparan la diferencia y la variación: los dos
 * últimos con dato. Se arma acá sólo para el texto del pie — las dos
 * cifras ya vienen calculadas del servidor. */
function parDeMeses(meses) {
  const conDato = meses.filter((m) => m.total !== null);
  if (conDato.length < 2) return "hace falta un mes más";
  const actual = conDato.at(-1);
  const previo = conDato.at(-2);
  return `${mesLargo(actual)} vs ${mesLargo(previo)}${actual.parcial ? " · parcial" : ""}`;
}

function pie(d) {
  const meses = d.months;
  const cerrados = meses.filter((m) => m.total !== null && !m.parcial);
  const ultimoCerrado = cerrados.at(-1);
  const mesDe = (valor) => {
    const m = cerrados.find((c) => c.total === valor);
    return m ? mesLargo(m) : "";
  };
  const par = parDeMeses(meses);

  /* CINCO FICHAS, NO SEIS. «Más barato» se fue el 2026-12-23, con la
     V3 del mockup 22: debajo de la héroe quedaban cinco y una siempre
     caía sola; con cuatro son dos filas parejas. El mes más barato
     sigue a la vista —es la barra más baja del gráfico y está en la
     lista—, lo que deja de tener es su cifra escrita. */
  const dir = direccion(d);

  return [
    celda(
      "Promedio",
      d.average === null ? "—" : fmt(d.average),
      `Contra ${cerrados.length === 1 ? "el mes cerrado" : `los ${cerrados.length} meses cerrados`}`,
      "mini--hero",
    ),
    celda(
      "Diferencia en pesos",
      d.difference === null ? "—" : fmtS(d.difference),
      par,
      dir,
    ),
    celda("Variación", porcentaje(d.variation), par, dir),
    celda(
      "Último cerrado",
      d.last_closed === null ? "—" : fmt(d.last_closed),
      ultimoCerrado ? mesLargo(ultimoCerrado) : "",
    ),
    celda(
      "Más caro",
      d.maximum === null ? "—" : fmt(d.maximum),
      mesDe(d.maximum),
    ),
  ].join("");
}

/** Una fila por mes, del más nuevo al más viejo, con su variación
 * contra el mes anterior. La variación de la fila se calcula con los
 * dos valores que ya están en pantalla —no es un dato financiero
 * nuevo, es la misma resta que el pie ya trae del servidor para el
 * último par—; el resto de las cifras no se toca. */
function filas(meses) {
  const alReves = [...meses].reverse();

  return alReves
    .map((m, i) => {
      const anterior = alReves[i + 1];
      const titulo = mesLargo(m);

      if (m.total === null) {
        return (
          '<div class="row" style="--c: var(--color-ink-4)">' +
          '<span class="row-ico" aria-hidden="true">—</span>' +
          `<span class="row-main"><b>${esc(titulo)}</b>` +
          "<span>Sin movimientos de este ítem</span></span>" +
          '<span class="row-val"><b class="num">—</b></span>' +
          "</div>"
        );
      }

      const actual = Number(m.total);
      const previo =
        anterior && anterior.total !== null ? Number(anterior.total) : null;
      const delta = previo
        ? ((actual - previo) / Math.abs(previo)) * 100
        : null;

      const detalle = m.parcial
        ? "Mes en curso · todavía parcial"
        : delta === null
          ? "Sin mes anterior con qué comparar"
          : `${porcentaje(delta)} contra ${mesLargo(anterior)}`;

      const tipo =
        delta === null
          ? "neutral"
          : delta > 0.5
            ? "crit"
            : delta < -0.5
              ? "ok"
              : "neutral";

      return (
        '<div class="row" style="--c: var(--color-egr)">' +
        `<span class="row-ico" aria-hidden="true">${esc(etiquetaDeMes(m).slice(0, 3))}</span>` +
        `<span class="row-main"><b>${esc(titulo)}</b><span>${esc(detalle)}</span></span>` +
        '<span class="row-val">' +
        `<b class="num">${esc(fmt(m.total))}</b>` +
        (delta === null
          ? ""
          : `<span><span class="pill ${tipo}">${porcentaje(delta)}</span></span>`) +
        "</span></div>"
      );
    })
    .join("");
}

/* ------------------------------------------------------------ pintado */

/** Muestra el panel del modo elegido y esconde el otro.
 *
 * `hidden` y no una clase: el panel que no se mira tiene que salir del
 * árbol de accesibilidad, o el lector lee los dos seguidos y el
 * tabulador recorre el que no se ve (misma regla que las vistas del
 * enrutador). */
function pintarModo() {
  const lista = $("mov-panel");
  const comp = $("comp-panel");
  if (lista) lista.hidden = enComparacion;
  if (comp) comp.hidden = !enComparacion;
}

function pintar() {
  if (!enComparacion) return;

  const grafico = $("comp-grafico");
  const pieCaja = $("comp-pie");
  const filasCaja = $("comp-filas");
  const sel = $("comp-seleccion");
  if (!grafico || !pieCaja || !filasCaja) return;

  if (cargando) {
    grafico.innerHTML = bloqueCargando("grafico", 1);
    pieCaja.innerHTML = "";
    filasCaja.innerHTML = "";
    if (sel) sel.hidden = true;
    return;
  }
  if (fallo || !datos) {
    grafico.innerHTML = estadoError(
      "No se pudo cargar la comparación de este ítem.",
    );
    pieCaja.innerHTML = "";
    filasCaja.innerHTML = "";
    if (sel) sel.hidden = true;
    return;
  }

  const meses = datos.months;
  const conDato = meses.filter((m) => m.total !== null);

  if (!conDato.length) {
    grafico.innerHTML = vacio(
      "Todavía no hay nada para comparar",
      "Este ítem no tiene movimientos en el rango elegido.",
    );
    pieCaja.innerHTML = "";
    filasCaja.innerHTML = "";
    if (sel) sel.hidden = true;
    return;
  }

  const color =
    datos.type === "income" ? "var(--color-inc)" : "var(--color-egr)";

  /* LA FORMA DEL GRAFICO · F23-T05, elegida por Gustavo el 2026-12-23
     entre dos salidas probadas en `21_Mockup_Comparacion_Arriba.html`.

     Sin eje de valores: el margen izquierdo del dibujo ERA el eje —96
     de las 400 unidades, 86 px de aire contra 39 del otro lado— y la
     mitad del texto era el mismo número dicho dos veces, la cifra
     sobre la barra y la escala del eje. Queda la cifra sobre cada
     barra, que es el número que se busca, y el dibujo centrado entre
     sus dos bordes (28 a cada lado).

     `slotMax: 56` en lugar de 68: la barra mide lo mismo con 6 y con
     12 meses, que es el modelo —el ancho de una barra no depende de
     cuántas haya—. **Tres meses es la excepción, y la pidió Gustavo**
     (2026-12-23): con la barra de siempre «queda muy solo», medio
     dibujo vacío. Ahí el mes vale 70 y la barra llega a 48.

     SIN LINEA DE PROMEDIO. La punteada se fue el 2026-12-23 —«no me
     gusta cómo quedó»—: cruzaba por encima de las cifras cuando una
     barra quedaba cerca del promedio, y el promedio ya está en el pie
     con todas sus letras. Por eso va `promedio: null`, que es lo que
     le dice a la función que no la dibuje. */
  const POCOS = meses.length <= 3;
  const FORMA = {
    margenIzq: 28,
    conEje: false,
    rotuloPromedio: "ninguno",
    slotMax: POCOS ? 70 : 56,
    barraMax: POCOS ? 48 : 44,
  };

  const g = geometria(meses.length, FORMA);

  grafico.innerHTML = dibujar(meses, {
    seleccion,
    color,
    ...FORMA,
    promedio: null,
    // Con el dibujo desplazándose, cada mes conserva su ancho: entran
    // los doce meses en el eje y la cifra sobre cada barra.
    cifraSobreBarra: true,
    salteoEje: false,
  });

  /* EL BLOQUE SE DESPLAZA SOLO CUANDO EL DIBUJO NO ENTRA (más de siete
     meses). Comprimido al ancho de la tarjeta, el `<svg>` de doce
     meses quedaba en 278 × 108 px: barras de nada, el eje salteando un
     mes de cada dos y ninguna cifra legible. Desplazándose, cada mes
     conserva los mismos 56 px que tiene con seis.

     El ancho va en línea y no en el CSS porque depende de cuántos
     meses haya — es el mismo recurso que usa `charts/diario.js` desde
     F21-T05. */
  grafico.classList.toggle("chart-wrap--scroll", !g.cabe);
  const dibujo = grafico.querySelector("svg");
  if (dibujo) dibujo.style.width = g.cabe ? "" : `${g.ancho}px`;
  // Y arranca mostrando el final: lo último cargado es lo que se
  // quiere ver (skill §9, igual que el gráfico diario).
  if (!g.cabe) grafico.scrollLeft = grafico.scrollWidth;

  pieCaja.innerHTML = pie(datos);
  filasCaja.innerHTML = filas(meses);

  const punto = $("comp-punto");
  if (punto) punto.style.background = color;
  const serie = $("comp-leyenda-serie");
  if (serie)
    serie.textContent =
      datos.type === "income" ? "Ingreso del mes" : "Gasto del mes";
  /* Acá se nombraba el promedio, porque había una línea punteada que
     explicar. Sin línea no hay nada que explicar: el promedio es una
     ficha del pie, con su cifra y con de cuántos meses cerrados sale. */

  if (sel) {
    const m = seleccion === null ? null : meses[seleccion];
    if (!m || m.total === null) {
      sel.hidden = true;
      sel.innerHTML = "";
    } else {
      const anterior = [...meses.slice(0, seleccion)]
        .reverse()
        .find((x) => x.total !== null);
      const previo = anterior ? Number(anterior.total) : null;
      const delta = previo
        ? ((Number(m.total) - previo) / Math.abs(previo)) * 100
        : null;
      sel.hidden = false;
      sel.innerHTML =
        `<b class="num">${esc(mesLargo(m))} · ${esc(fmt(m.total))}</b>` +
        `<span>${esc(
          m.parcial
            ? "mes en curso, parcial"
            : delta === null
              ? "sin mes anterior con qué comparar"
              : `${porcentaje(delta)} contra ${mesLargo(anterior)}`,
        )}</span>`;
    }
  }
}

/* ------------------------------------------------------------- datos */

async function cargar() {
  if (!itemElegido) return;
  cargando = true;
  fallo = false;
  seleccion = null;
  pintar();

  try {
    const d = await api.get(
      `/categories/${itemElegido}/history?months=${rango}`,
    );
    // El más nuevo de la serie es el mes en curso (decisión 4). Se
    // marca acá y no en el servidor: es una cuestión de presentación,
    // y el contrato ya dice qué mes es cada uno.
    d.months = d.months.map((m, i) => ({
      ...m,
      parcial: i === d.months.length - 1,
    }));
    datos = d;
    cargando = false;
  } catch (e) {
    datos = null;
    cargando = false;
    fallo = true;
    console.error("comparación: no se pudo pedir el historial del ítem", e);
  }
  pintar();
}

/* F21-T03 · era un `<select>` con dos `<optgroup>`. Ahora el selector
   propio, y la naturaleza va como segunda línea de cada fila en vez de
   como título de grupo: en una lista de filas se lee mejor al lado del
   nombre que arriba de un bloque.

   Acá SÍ queda elegido el primero solo, al contrario del alta: esto es
   una consulta, no un registro que se guarda. Un panel que se abre
   vacío obligaría a dos toques para ver algo, y el botón dice en todo
   momento de qué categoría son las barras. */
let itemsDisponibles = [];
let selectorItem = null;

function opcionesDeItem() {
  return itemsDisponibles.map((c) => ({
    valor: c.id,
    texto: c.name,
    sub: c.type === "income" ? "Ingreso" : "Egreso",
    icono: iconoDeCategoria(c.name),
  }));
}

/** Pide las categorías activas, egresos primero. Una sola vez: la
 * lista no cambia mientras la pantalla está abierta, y
 * `cache-categorias.js` ya evita el pedido repetido. */
async function llenarSelector() {
  if (itemsDisponibles.length) return;

  let lista = [];
  try {
    lista = await categoriasActivas();
  } catch (e) {
    console.error("comparación: no se pudieron pedir las categorías", e);
    return;
  }

  itemsDisponibles = [
    ...lista.filter((c) => c.type === "expense"),
    ...lista.filter((c) => c.type === "income"),
  ];
  if (!itemElegido && itemsDisponibles.length)
    itemElegido = itemsDisponibles[0].id;
  selectorItem?.recargar();
}

/* ------------------------------------------------------------ armado */

export async function arrancar() {
  const modos = $("mov-modos");
  if (!modos) return;
  if (modos.dataset.conectado === "si") return;
  modos.dataset.conectado = "si";

  pintarModo();

  modos.addEventListener("click", async (ev) => {
    const boton = /** @type {HTMLElement} */ (ev.target).closest("[data-modo]");
    if (!boton) return;
    const quiere = boton.dataset.modo === "comparacion";
    if (quiere === enComparacion) return;

    enComparacion = quiere;
    pintarModo();
    if (!enComparacion) return;

    await llenarSelector();
    // Las dos pastillas se miden recién cuando su grupo es visible:
    // oculto mide 0 y quedarían apoyadas en el borde izquierdo.
    sincronizar($("comp-rango"));
    if (!datos) await cargar();
    else pintar();
  });

  selectorItem = crearSelector($("comp-item"), {
    titulo: "Ítem a comparar",
    bajada: "Cómo se mueve de mes a mes.",
    placeholder: "Elegí un ítem",
    vacio: "Todavía no hay categorías activas.",
    opciones: opcionesDeItem,
    valor: () => itemElegido,
    alElegir: (valor) => {
      itemElegido = Number(valor);
      datos = null;
      cargar();
    },
  });

  $("comp-rango")?.addEventListener("click", (ev) => {
    const boton = /** @type {HTMLElement} */ (ev.target).closest(
      "[data-rango]",
    );
    if (!boton) return;
    rango = Number(boton.dataset.rango);
    datos = null;
    cargar();
  });

  // Tocar una barra muestra ese mes contra el anterior, y volver a
  // tocarla lo saca: es la forma de ver un valor en un teléfono, donde
  // no hay puntero que pueda quedarse encima.
  $("comp-grafico")?.addEventListener("click", (ev) => {
    const barra = /** @type {HTMLElement} */ (ev.target).closest("[data-mes]");
    if (!barra) return;
    const i = Number(barra.dataset.mes);
    seleccion = seleccion === i ? null : i;
    pintar();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
}
