/* Vencimientos · F13-T03
   Referencia: 01_Documento_General.md §29 · 02_Documento_Tecnico.md §9.1
   Mockup aprobado por Gustavo el 2026-11-10.

   Tres lugares, un solo módulo, porque son el mismo tema:

   - la **sección** nueva (lista de ítems, su configuración y las
     alertas de hoy arriba),
   - la **tarjeta del tablero** («Próximos vencimientos»),
   - el **globo de la campanita** de la barra superior.

   DE DÓNDE SALEN LOS DATOS

   La sección pide `GET /api/dues`. El tablero y la campanita NO piden
   nada: usan las alertas que ya vienen dentro de `GET /api/dashboard`
   (`dues_alerts`), que es la única llamada del tablero (CLAUDE.md).
   `dashboard.js` las reemite en `EVENTO_VENCIMIENTOS` y acá se
   escuchan.

   Y cuando se cambia algo en la sección, las alertas globales se
   vuelven a pintar con la respuesta de ese mismo cambio: sin eso, el
   globo seguiría mostrando el número viejo hasta la próxima carga del
   tablero.

   EL ESTADO LO DECIDE EL SERVIDOR. Acá no se calcula ningún día que
   falta: viene en `days_left` y `state`. Con dos dispositivos de
   relojes distintos, calcularlo en el cliente mostraría dos alertas
   diferentes para el mismo vencimiento. */

import { api } from "./api.js";
import { esc, fmt } from "./format.js";
import { aviso, pildora } from "./components/avisos.js";
import { bloqueCargando, error as estadoError } from "./components/estados.js";
import { toast } from "./components/toast.js";
import { EVENTO_VENCIMIENTOS } from "./dashboard.js";
import { EVENTO as EVENTO_RUTA } from "./router.js";

const $ = (id) => document.getElementById(id);

/* Los días que se ofrecen como aviso. No es 1..30 en un selector de
   treinta posiciones: los valores útiles son pocos y un selector corto
   se usa de un toque.

   SON CINCO Y NO SEIS, Y ESO ES UNA MEDIDA, no un gusto: las cinco
   píldoras se reparten el ancho del panel en partes iguales y entran en
   UNA línea en un teléfono de 390 px. Con seis, «10 días» se iba al
   renglón siguiente. «Yo quiero que sea solamente 5 opciones, hasta 7
   días, más de eso no, y que esté hecho en una misma línea» (Gustavo,
   2026-12-05). Si alguna vez se agrega un valor, se saca otro. */
const AVISOS = [1, 2, 3, 5, 7];

/* Qué píldoras se muestran para un vencimiento. Normalmente las cinco;
   si el valor guardado no es ninguna de ellas —la lista tuvo un «10
   días» hasta hoy, y la base acepta de 0 a 30—, ese valor reemplaza a la
   última en lugar de agregarse. Son siempre cinco, así que la línea no
   se parte, y nunca se esconde el valor que la persona tiene puesto. */
function opcionesDeAviso(valor) {
  if (AVISOS.includes(valor)) return AVISOS;
  return [...AVISOS.slice(0, AVISOS.length - 1), valor].sort((a, b) => a - b);
}

/* El texto de cada estado. El color no es lo único que dice la
   gravedad (skill §8): cada estado tiene su frase y su píldora. */
const TEXTOS = {
  paid: { pill: "ok", corto: "Pagado" },
  overdue: { pill: "crit", corto: "Vencido" },
  today: { pill: "crit", corto: "Vence hoy" },
  tomorrow: { pill: "crit", corto: "Falta 1 día" },
  soon: { pill: "warn", corto: "Por vencer" },
  scheduled: { pill: "neutral", corto: "Programado" },
};

/** La severidad del servidor («ok», «warn», «crit») es la misma del
 * sistema de diseño, así que se usa tal cual en `aviso()`. */
function tituloDeAlerta(a) {
  const dias = Math.abs(a.days_left);
  switch (a.state) {
    case "overdue":
      return `${a.name} está vencido`;
    case "today":
      return `${a.name} vence hoy`;
    case "tomorrow":
      return `${a.name} vence mañana`;
    default:
      return `Faltan ${dias} días para ${a.name}`;
  }
}

function textoDeAlerta(a) {
  const estimado = a.estimated ? ` Estimado: ${fmt(a.estimated)}.` : "";
  switch (a.state) {
    case "overdue": {
      const dias = Math.abs(a.days_left);
      return `Venció el día ${a.due_day}, hace ${dias} ${dias === 1 ? "día" : "días"}, y no figura pagado.${estimado}`;
    }
    case "today":
      return `Hoy es el día ${a.due_day} y todavía no figura pagado.${estimado}`;
    case "tomorrow":
      return `Vence el día ${a.due_day}.${estimado}`;
    default:
      return `Vence el día ${a.due_day}.${estimado}`;
  }
}

function tarjetasDeAlerta(alertas) {
  return alertas
    .map((a) =>
      aviso({
        severidad: a.severity === "crit" ? "crit" : "warn",
        titulo: tituloDeAlerta(a),
        texto: textoDeAlerta(a),
      }),
    )
    .join("");
}

/* ==================================================================
   El tablero y la campanita
   ================================================================== */

/** Pinta la tarjeta del tablero y el globo de la campanita.
 *
 * Exportada para las pruebas y para que la propia sección la llame con
 * la respuesta de un cambio: las alertas globales no pueden quedar
 * esperando la próxima carga del tablero.
 *
 * @param {{category_id:number, name:string, state:string, severity:string,
 *          days_left:number, due_day:number, estimated:string|null}[]} alertas
 */
export function pintarAlertasGlobales(alertas) {
  const tarjeta = $("tarjeta-vencimientos");
  const caja = $("vencimientos-inicio");
  if (tarjeta && caja) {
    // Sin nada por vencer la tarjeta entera desaparece: una tarjeta que
    // dice "no hay nada" ocupa el lugar de la que sí importa.
    tarjeta.hidden = alertas.length === 0;
    caja.innerHTML = tarjetasDeAlerta(alertas);
  }

  const contador = $("contador-alertas");
  if (contador) {
    contador.textContent = String(alertas.length);
    // Con cero, el globo se esconde: un cero rojo alarma sin motivo.
    contador.hidden = alertas.length === 0;
  }
  $("btn-alertas")?.setAttribute(
    "aria-label",
    alertas.length === 1 ? "Alertas: 1 vencimiento" : `Alertas: ${alertas.length} vencimientos`,
  );

  // La hoja que abre la campanita muestra las mismas alertas. Si no se
  // escribiera acá, el globo diría "2" y la hoja estaría vacía.
  const hoja = $("alertas-lista");
  if (hoja) {
    hoja.innerHTML = alertas.length
      ? tarjetasDeAlerta(alertas)
      : '<p class="ghost-note" style="margin: 0">No hay vencimientos próximos. Lo que ya cargaste como pagado no cuenta.</p>';
  }
}

/* ==================================================================
   La sección
   ================================================================== */

let items = [];
let filtro = "todos";
let cargando = false;
let fallo = false;
/** Ítems con un cambio en vuelo, para no mandar dos pedidos del mismo
 * interruptor si se lo toca dos veces rápido. */
const enVuelo = new Set();
/** `category_id` de los ítems que tienen la rejilla de días desplegada.
 * Ver el comentario de `filaDeItem`. */
/* Qué panel de ajuste está abierto, y de qué ítem: `category_id` →
   `"dia"` o `"aviso"`. Uno solo en toda la sección (F21-T05a). Vive del
   lado del navegador porque la lista se vuelve a pintar entera y el
   estado se perdería con el HTML. */
let panelAbierto = /** @type {{id: number, campo: string} | null} */ (null);

/** `true` si el ítem `id` tiene abierto el panel de `campo`. */
function estaAbierto(id, campo) {
  return panelAbierto?.id === id && panelAbierto?.campo === campo;
}

/** Abre un panel, o lo cierra si ya estaba: nunca dos a la vez. */
function alternarPanel(id, campo) {
  panelAbierto = estaAbierto(id, campo) ? null : { id, campo };
}

function filaDeItem(item) {
  const texto = TEXTOS[item.state] ?? TEXTOS.scheduled;

  const bajada = item.enabled
    ? `Vence el ${item.due_day} · aviso ${item.notice_days} ${item.notice_days === 1 ? "día" : "días"} antes`
    : "Sin vencimiento";

  /* F21-T05a · DOS FILAS DE AJUSTE, iguales entre sí.

     Acá hubo tres formas en dos días y conviene dejar el recorrido
     escrito, porque las dos primeras se publicaron:

       `<select>` nativos   uno de ellos con 31 opciones: la peor forma
                            de elegir un número que se sabe de memoria.
       rejilla + píldoras   la rejilla de 31 abierta en cada ítem
                            prendido, así que la sección era una pila de
                            calendarios. «Rompiste todo», textual.
       etiqueta + control   dos etiquetas en mayúsculas chiquitas, cada
                            una con su control, más el pie de estado:
                            tres bloques apilados adentro de un ítem de
                            lista. Se leía como un formulario metido
                            donde no va, y las seis píldoras del aviso
                            parecían seis botones de acción en vez de un
                            valor elegido. «No me gusta la estética de
                            cómo lo configurás», Gustavo, 2026-12-05.

     LO QUE HAY AHORA (mockup `14_Mockup_Configurar_Vencimiento.html`,
     versión 2, elegida por Gustavo el 2026-12-05): dos filas de ajuste,
     la etiqueta a la izquierda en texto normal y el valor a la derecha
     como pieza hundida — exactamente la fila que usa Ajustes en toda la
     aplicación. No entra ni una forma nueva al sistema.

     LAS DOS SE ABREN IGUAL, y eso es el punto de la versión elegida: se
     toca el valor y su panel aparece debajo de las dos filas. El día es
     la rejilla de 31; el aviso, sus seis opciones. **Nunca en reposo**,
     **uno solo a la vez** en toda la sección, y los dos se cierran al
     elegir. El aviso pasó de un toque a dos, que es lo que cuesta esta
     versión y estaba dicho en el mockup. */
  const idPanel = `venc-panel-${item.category_id}`;

  function filaDeAjuste(campo, etiqueta, valor) {
    const abierto = estaAbierto(item.category_id, campo);
    return (
      '<div class="venc-fila">' +
      `<p>${etiqueta}</p>` +
      // `data-venc` y no `data-item`: ése ya identifica la tarjeta del
      // ítem, y repetirlo acá adentro haría que
      // `querySelectorAll("[data-item]")` contara tres veces el mismo
      // vencimiento.
      `<button class="venc-valor" type="button" data-abrir="${campo}" ` +
      `data-venc="${item.category_id}" aria-expanded="${abierto}" ` +
      `aria-controls="${idPanel}">${esc(valor)}` +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>' +
      "</button></div>"
    );
  }

  const filas =
    '<div class="venc-filas">' +
    filaDeAjuste("dia", "Día de vencimiento", `Día ${item.due_day}`) +
    filaDeAjuste(
      "aviso",
      "Avisame antes",
      `${item.notice_days} ${item.notice_days === 1 ? "día" : "días"}`,
    ) +
    "</div>";

  let panel = "";
  if (estaAbierto(item.category_id, "dia")) {
    panel =
      `<div class="venc-panel" id="${idPanel}">` +
      `<div class="dias surco" role="group" aria-label="Día de vencimiento de ${esc(item.name)}">` +
      Array.from(
        { length: 31 },
        (_, i) =>
          `<button type="button" data-dia="${item.category_id}" data-valor="${i + 1}"` +
          (i + 1 === item.due_day
            ? ' class="elegido" aria-pressed="true"'
            : ' aria-pressed="false"') +
          `>${i + 1}</button>`,
      ).join("") +
      "</div></div>";
  } else if (estaAbierto(item.category_id, "aviso")) {
    panel =
      `<div class="venc-panel" id="${idPanel}">` +
      `<div class="pildoras" role="group" aria-label="Avisame antes de ${esc(item.name)}">` +
      opcionesDeAviso(item.notice_days).map(
        (d) =>
          `<button class="chip${d === item.notice_days ? " solid" : ""}" type="button" ` +
          `data-aviso="${item.category_id}" data-valor="${d}" ` +
          `aria-pressed="${d === item.notice_days}">${d} ${d === 1 ? "día" : "días"}</button>`,
      ).join("") +
      "</div></div>";
  }

  const detalle = item.enabled
    ? '<div class="venc-detalle">' +
      filas +
      panel +
      '<div class="venc-estado">' +
      pildora({ texto: etiquetaDeEstado(item), tipo: texto.pill }) +
      (item.estimated
        ? `<span class="venc-nota">Estimado ${esc(fmt(item.estimated))} · lo del mes pasado</span>`
        : '<span class="venc-nota">Sin mes anterior para estimar</span>') +
      "</div></div>"
    : "";

  return (
    `<div class="venc-item cg" data-item="${item.category_id}">` +
    '<div class="cfg-row">' +
    `<div><b>${esc(item.name)}</b><span>${esc(bajada)}</span></div>` +
    `<button class="toggle" type="button" role="switch" aria-checked="${item.enabled}" ` +
    `aria-label="Vencimiento de ${esc(item.name)}" data-toggle="${item.category_id}"></button>` +
    "</div>" +
    detalle +
    "</div>"
  );
}

/** El texto de la píldora: con los días que faltan cuando aplica. */
function etiquetaDeEstado(item) {
  const texto = TEXTOS[item.state] ?? TEXTOS.scheduled;
  if (item.state === "soon") return `Faltan ${item.days_left} días`;
  if (item.state === "overdue") {
    const dias = Math.abs(item.days_left);
    return `Vencido hace ${dias} ${dias === 1 ? "día" : "días"}`;
  }
  if (item.state === "scheduled") return `En ${item.days_left} días`;
  return texto.corto;
}

function pintarSeccion() {
  const lista = $("venc-lista");
  if (!lista) return;

  if (cargando) {
    lista.innerHTML = bloqueCargando("fila", 4);
    return;
  }
  if (fallo) {
    lista.innerHTML = estadoError("No se pudieron cargar tus ítems.");
    return;
  }

  const visibles = filtro === "todos" ? items : items.filter((i) => i.enabled);
  lista.innerHTML = visibles.length
    ? visibles.map(filaDeItem).join("")
    : '<p class="ghost-note" style="margin: 0">Todavía no prendiste ningún vencimiento. Cambiá el filtro a «Todos» y elegí el primero.</p>';

  const alertas = $("vencimientos-alertas");
  if (alertas) alertas.innerHTML = tarjetasDeAlerta(items.filter((i) => i.alert));
}

async function cargar() {
  cargando = true;
  fallo = false;
  pintarSeccion();
  try {
    items = await api.get("/dues");
    cargando = false;
  } catch (e) {
    items = [];
    cargando = false;
    fallo = true;
    console.error("vencimientos: no se pudieron pedir los ítems", e);
  }
  pintarSeccion();
  if (!fallo) pintarAlertasGlobales(items.filter((i) => i.alert));
}

/** Guarda la configuración de un ítem y vuelve a pintar con lo que
 * respondió el servidor — no con lo que se tocó: el estado («faltan 3
 * días», «vence hoy») lo decide el servidor, y adivinarlo acá es
 * exactamente la clase de número inventado que el proyecto no permite. */
async function guardar(categoryId, cambios) {
  const item = items.find((i) => i.category_id === categoryId);
  if (!item || enVuelo.has(categoryId)) return;
  enVuelo.add(categoryId);

  try {
    const guardado = await api.put(`/dues/${categoryId}`, {
      enabled: cambios.enabled ?? item.enabled,
      due_day: cambios.due_day ?? item.due_day,
      notice_days: cambios.notice_days ?? item.notice_days,
    });
    items = items.map((i) => (i.category_id === categoryId ? guardado : i));
    pintarSeccion();
    pintarAlertasGlobales(items.filter((i) => i.alert));
  } catch (e) {
    console.error("vencimientos: no se pudo guardar", e);
    toast(e?.message || "No se pudo guardar el vencimiento.", { severidad: "crit" });
    // Vuelve a pintar para que el interruptor no quede mostrando un
    // estado que no se guardó.
    pintarSeccion();
  } finally {
    enVuelo.delete(categoryId);
  }
}

/* ------------------------------------------------------------ armado */

export async function arrancar() {
  // Las alertas globales se escuchan siempre, aunque la sección no
  // exista en el DOM (una página que sólo tenga el tablero).
  document.addEventListener(EVENTO_VENCIMIENTOS, (ev) => {
    pintarAlertasGlobales(/** @type {CustomEvent} */ (ev).detail ?? []);
  });

  const lista = $("venc-lista");
  if (!lista) return;
  if (lista.dataset.conectado === "si") return;
  lista.dataset.conectado = "si";

  lista.addEventListener("click", (ev) => {
    const destino = /** @type {HTMLElement} */ (ev.target);

    const interruptor = destino.closest("[data-toggle]");
    if (interruptor) {
      const id = Number(interruptor.dataset.toggle);
      const item = items.find((i) => i.category_id === id);
      // Apagar un vencimiento se lleva su detalle, así que también su
      // panel: si no, al volver a prenderlo aparecería abierto.
      if (panelAbierto?.id === id) panelAbierto = null;
      if (item) guardar(id, { enabled: !item.enabled });
      return;
    }

    // El día y el aviso son botones, así que viajan por este mismo
    // oyente de `click` y ya no por uno de `change` (F21-T03).

    /* Abrir o cerrar el panel de una de las dos filas. Va ANTES de los
       dos casos de abajo: `[data-abrir]` es el valor de la fila y
       `[data-dia]` / `[data-aviso]` son las opciones de adentro del
       panel, que es otra cosa. */
    const abrir = destino.closest("[data-abrir]");
    if (abrir) {
      alternarPanel(Number(abrir.dataset.venc), abrir.dataset.abrir);
      pintarSeccion();
      return;
    }

    const dia = destino.closest("[data-dia]");
    if (dia) {
      // Se cierra al elegir: lo que queda a la vista es el día puesto.
      panelAbierto = null;
      guardar(Number(dia.dataset.dia), { due_day: Number(dia.dataset.valor) });
      return;
    }

    const aviso = destino.closest("[data-aviso]");
    if (aviso) {
      panelAbierto = null;
      guardar(Number(aviso.dataset.aviso), { notice_days: Number(aviso.dataset.valor) });
      return;
    }

    if (destino.closest("[data-reintentar]")) cargar();
  });

  $("venc-filtro")?.addEventListener("click", (ev) => {
    const boton = /** @type {HTMLElement} */ (ev.target).closest("[data-filtro]");
    if (!boton) return;
    filtro = boton.dataset.filtro;
    pintarSeccion();
  });

  /* La lista se pide la primera vez que se ENTRA a la sección, no al
     cargar la página: Vencimientos no es la vista de arranque, y pedirla
     igual sería una llamada más en cada carga —y un error en la consola
     en la pantalla de login, donde todavía no hay sesión—. Las alertas
     del tablero y la campanita no dependen de esto: vienen con el
     dashboard. */
  document.addEventListener(EVENTO_RUTA, (ev) => {
    const id = /** @type {CustomEvent} */ (ev).detail?.id;
    if (id === "vencimientos" && !items.length && !cargando) cargar();
  });

  // Y si la página se abrió directo en `#/vencimientos`, el evento de
  // ruta ya pasó antes de que este módulo se conectara. Se lee de
  // `window.location` y no del `location` global: así funciona también
  // con el DOM de las pruebas, donde el global no existe.
  const ruta = (window.location?.hash ?? "").replace(/^#\/?/, "").split("?")[0];
  if (ruta === "vencimientos") await cargar();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
}
