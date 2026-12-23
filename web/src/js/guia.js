/* El recorrido de ayuda · F21-T06
   Referencia: `documentacion/mockups/18_Mockup_Recorrido_De_Ayuda.html`,
   versión 3 (pantalla completa) con el naranja en la dosis B.

   UNA SOLA PIEZA, USADA DE DOS MANERAS. Era lo que F21-T06 y F21-T07
   pedían por separado —un recorrido la primera vez, y una ayuda por
   pantalla— y es la misma cosa: diez diapositivas que explican la
   aplicación. La primera vez se abren en la 1; el «?» de la barra de
   arriba las abre en la que habla de la pantalla donde estás.

   SE AVANZA, NO SE VUELVE, Y NO HAY X. Un solo botón: «Siguiente», que
   en la última diapositiva dice «Cerrar». Decidido por Gustavo el
   2026-12-06: "La X sacala, no. Solamente que sea un botón siguiente".
   Escape también cierra, porque eso lo da `crearHoja` y quitárselo
   sería trabajo extra para empeorar el teclado.

   Las ilustraciones son PLANOS, no capturas: el motivo está en
   `guia-planos.js`. */

import { crearHoja } from "./components/sheet.js";
import { PLANOS } from "./guia-planos.js";
import { EVENTO, rutaActual } from "./router.js";
import { usuarioActual, alCambiarLaSesion } from "./auth.js";

/* Las diez diapositivas, en orden. `vista` es lo que se lee al lado
   del número de paso; no es la ruta. */
export const SLIDES = [
  {
    vista: "Inicio",
    titulo: "Tu mes, de un vistazo",
    texto:
      "Arriba de todo, el <b>ahorro del mes</b>: lo que entró menos lo que salió. Abajo, en cuatro tarjetas, los ingresos, los egresos, lo que gastaste hoy y el ahorro acumulado de todos los meses juntos.",
    plano: "inicio",
  },
  {
    vista: "Cargar",
    titulo: "Cargar un movimiento",
    texto:
      "El <b>botón +</b> está siempre a mano, abajo a la derecha. Elegís si es egreso o ingreso, escribís el importe, la categoría, y listo. El importe se escribe siempre en positivo: el signo lo pone la aplicación.",
    plano: "masBoton",
  },
  {
    vista: "Inicio",
    titulo: "El día a día",
    texto:
      "Cada barra es un día del mes: lo que entró y lo que salió. La línea es el <b>ahorro acumulado</b>. Se arrastra de costado para recorrer el mes, y las cifras de la izquierda se quedan quietas.",
    plano: "grafico",
  },
  {
    vista: "Inicio",
    titulo: "En qué se te va",
    texto:
      "Debajo del gráfico, el gasto del mes agrupado <b>por categoría</b>, de mayor a menor. Tocá una y se abren los movimientos que la componen.",
    plano: "categorias",
  },
  {
    vista: "Movimientos",
    titulo: "Todo lo del mes, uno por uno",
    texto:
      "<b>Movimientos</b> es la lista completa del mes, del último al primero. Buscás por nombre, filtrás por categoría, y tocando uno lo editás o lo borrás. Lo que cargás acá es lo que suman las tarjetas de Inicio.",
    plano: "movimientos",
  },
  {
    vista: "Movimientos",
    titulo: "Comparar un gasto mes a mes",
    texto:
      "Arriba de la lista está el otro modo de la pantalla: <b>Comparación</b>. Elegís una categoría y un rango (3, 6 o 12 meses) y cada barra es un mes, con su importe encima. La última va más tenue: es el mes en curso y todavía no terminó.",
    plano: "comparacion",
  },
  {
    vista: "Movimientos",
    titulo: "Lo que te dicen esos números",
    texto:
      "Debajo del gráfico: el <b>promedio</b> de los meses ya cerrados, el <b>último cerrado</b>, el <b>más caro</b> y el <b>más barato</b>, y cuánto cambió este mes contra el anterior. Más abajo, la lista mes por mes con la variación de cada uno.",
    plano: "comparacionCifras",
  },
  {
    vista: "Historial",
    titulo: "Comparar con los meses anteriores",
    texto:
      "<b>Historial</b> pone los meses uno al lado del otro. Sirve para ver si este mes se te fue la mano: si gastaste más en comida que los seis meses anteriores, acá salta.",
    plano: "historial",
  },
  {
    vista: "Vencimientos",
    titulo: "Que no se te pase nada",
    texto:
      "Prendé las categorías que pagás todos los meses y decile <b>qué día vencen</b>. Te avisa antes, y deja de avisar sola en cuanto cargás un movimiento de esa categoría.",
    plano: "vencimientos",
  },
  {
    vista: "Ajustes",
    titulo: "Lo que podés cambiar",
    texto:
      "Acá viven tus <b>categorías</b> (crearlas, renombrarlas, elegirles icono), el <b>tema</b> claro u oscuro, tus datos de cuenta y el <b>respaldo</b>. Nada de lo que toques acá borra un movimiento.",
    plano: "ajustes",
  },
];

/* QUÉ ABRE EL «?» EN CADA SECCIÓN, y es lo que lo distingue del
   recorrido: no abre las diez paradas en una, abre SÓLO las de esa
   pantalla. Pedido de Gustavo el 2026-12-06: "si estoy en movimiento y
   abro, quiero que me explique qué es lo que veo en movimiento. Con el
   mismo modal, pero solamente con esas descripciones".

   Inicio se lleva cuatro porque son cuatro piezas de la misma
   pantalla: el tablero, el botón de cargar, el gráfico y las
   categorías. Movimientos se lleva TRES desde F23-T05: la lista, y dos
   de la comparación por ítem —dónde se toca y qué dibuja, y qué dicen
   las cifras de abajo—, que es la mitad de la pantalla y no entra en
   una. Las demás, una cada una.

   Cartera y Patrimonio no tienen diapositiva propia todavía: ahí el
   «?» abre el recorrido entero, que nunca está de más. */
const GRUPOS = {
  inicio: [0, 1, 2, 3],
  movimientos: [4, 5, 6],
  historial: [7],
  vencimientos: [8],
  config: [9],
};

/** El recorrido completo, en orden. */
const TODAS = SLIDES.map((_, i) => i);

/* La constancia de que ya lo vio. Lleva el id de la cuenta adentro
   porque dos personas pueden usar el mismo teléfono y la segunda
   merece su recorrido. */
const marca = (id) => `epic.wallet.guia.${id}`;

function yaLoVio(id) {
  try {
    return globalThis.localStorage?.getItem(marca(id)) === "1";
  } catch {
    // Modo privado o almacenamiento bloqueado: se muestra el
    // recorrido. Molestar una vez por sesión es mejor que esconder la
    // única explicación que tiene la aplicación.
    return false;
  }
}

function anotarQueLoVio(id) {
  try {
    globalThis.localStorage?.setItem(marca(id), "1");
  } catch {
    /* ídem */
  }
}

// ===================================================================
//  La pieza
// ===================================================================

let hoja = null;
/* La secuencia en curso: qué diapositivas de `SLIDES` se están
   mostrando y en cuál estamos. Con el recorrido entero son todas;
   con el «?» de Movimientos, una sola. */
let secuencia = TODAS;
let paso = 0;
let usuario = null;
let ruta = "inicio";

function pintar() {
  const cuerpo = document.getElementById("guia-cuerpo");
  const barra = document.getElementById("guia-progreso");
  const boton = document.getElementById("guia-siguiente");
  if (!cuerpo || !barra || !boton) return;

  const s = SLIDES[secuencia[paso]];
  const ultima = paso === secuencia.length - 1;

  barra.style.width = `${((paso + 1) / secuencia.length) * 100}%`;

  // Los textos son nuestros, no del servidor: van literales, y por eso
  // pueden traer un `<b>` adentro —la palabra clave de la diapositiva,
  // desde el 2026-12-23—. Si algún día salieran de la API, pasan por
  // `esc()` y la negrita tendría que venir de otro lado.
  cuerpo.innerHTML =
    `<span class="guia-paso"><b>${paso + 1}</b> de ${secuencia.length} · ${s.vista}</span>` +
    `<h2 class="guia-titulo" id="guia-titulo">${s.titulo}</h2>` +
    `<div class="guia-plano">${PLANOS[s.plano]()}</div>` +
    `<p class="guia-texto">${s.texto}</p>`;

  boton.textContent = ultima ? "Cerrar" : "Siguiente";
}

/**
 * Abre el recorrido con las diapositivas que se le pasen.
 * @param {number[]} cuales índices de `SLIDES`; por omisión, todas
 */
export function abrir(cuales = TODAS) {
  if (!hoja) return;
  secuencia = cuales.length ? cuales : TODAS;
  paso = 0;
  pintar();
  hoja.abrir();
}

/** Las diapositivas que le tocan a una sección. */
export function grupoDe(seccion) {
  return GRUPOS[seccion] ?? TODAS;
}

/** «Siguiente», y en la última «Cerrar». */
function siguiente() {
  if (paso >= secuencia.length - 1) {
    hoja?.cerrar();
    return;
  }
  paso += 1;
  pintar();
}

/* Se anota al CERRAR, no al llegar a la última: quien cierra con
   Escape en la tercera tampoco quiere que vuelva a aparecer sola.

   Lo anota también cuando lo abrió el «?»: si ya lo fue a buscar a
   mano, el recorrido automático ya no le enseña nada. */
function alCerrar() {
  if (usuario?.id) anotarQueLoVio(usuario.id);
}

/**
 * ¿Corresponde abrir el recorrido solo? Las tres condiciones, juntas
 * y en un lugar donde se pueden probar:
 *
 * - hay sesión (sin cuenta no hay a quién explicarle nada, y tampoco
 *   dónde anotar que ya lo vio);
 * - la aplicación está a la vista: con la pantalla de ingreso delante,
 *   el recorrido se abriría encima del login mientras termina el giro
 *   de entrada;
 * - esta cuenta no lo vio nunca.
 *
 * @param {{id: string} | null} quien
 * @param {{accesoVisible?: boolean, abierta?: boolean}} estado
 */
export function debeAbrirseSolo(quien, { accesoVisible = false, abierta = false } = {}) {
  if (!quien?.id) return false;
  if (accesoVisible || abierta) return false;
  return !yaLoVio(quien.id);
}

let pendiente = null;

/* El respiro de 700 ms es para el giro de entrada del acceso: sin él,
   quien recién entra ve el recorrido aparecer encima de una animación
   a medio terminar. */
function revisarPrimeraVez() {
  clearTimeout(pendiente);
  pendiente = setTimeout(() => {
    const visible = !document.getElementById("acceso")?.hidden;
    if (debeAbrirseSolo(usuario, { accesoVisible: visible, abierta: hoja?.estaAbierta() })) {
      // La primera vez SIEMPRE son todas: es el paseo completo.
      abrir(TODAS);
    }
  }, 700);
}

export async function conectar() {
  const nodo = document.getElementById("guia");
  if (!nodo) return;

  const disparador = document.getElementById("btn-ayuda");
  hoja = crearHoja(nodo, { alCerrar });
  if (!hoja) return;

  // El «?» no alterna: abre las diapositivas de la pantalla donde
  // estás. Por eso no se le pasa como `disparador` a `crearHoja`.
  disparador?.addEventListener("click", () => abrir(grupoDe(ruta)));
  document.getElementById("guia-siguiente")?.addEventListener("click", siguiente);

  // En `document`: es donde `router.js` emite `epic:ruta`.
  document.addEventListener(EVENTO, (ev) => {
    ruta = /** @type {any} */ (ev).detail?.id ?? ruta;
  });
  ruta = rutaActual() ?? ruta;

  usuario = await usuarioActual();
  alCambiarLaSesion((estado) => {
    usuario = estado.usuario;
    if (estado.hay) revisarPrimeraVez();
    else hoja?.cerrar();
  });
  revisarPrimeraVez();
}
