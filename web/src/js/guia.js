/* El recorrido de ayuda · F21-T06
   Referencia: `documentacion/mockups/18_Mockup_Recorrido_De_Ayuda.html`,
   versión 3 (pantalla completa) con el naranja en la dosis B.

   UNA SOLA PIEZA, USADA DE DOS MANERAS. Era lo que F21-T06 y F21-T07
   pedían por separado —un recorrido la primera vez, y una ayuda por
   pantalla— y es la misma cosa: seis diapositivas que explican la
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

/* Las seis diapositivas, en orden. `vista` es lo que se lee al lado
   del número de paso; no es la ruta. */
export const SLIDES = [
  {
    vista: "Inicio",
    titulo: "Tu mes, de un vistazo",
    texto:
      "Arriba de todo, el ahorro del mes: lo que entró menos lo que salió. Abajo, en cuatro tarjetas, los ingresos, los egresos, lo que gastaste hoy y el ahorro acumulado de todos los meses juntos.",
    plano: "inicio",
  },
  {
    vista: "Cargar",
    titulo: "Cargar un movimiento",
    texto:
      "El botón + está siempre a mano, abajo a la derecha. Elegís si es egreso o ingreso, escribís el importe, la categoría, y listo. El importe se escribe siempre en positivo: el signo lo pone la aplicación.",
    plano: "masBoton",
  },
  {
    vista: "Inicio",
    titulo: "El día a día",
    texto:
      "Cada barra es un día del mes: lo que entró y lo que salió. La línea es el ahorro acumulado. Se arrastra de costado para recorrer el mes, y las cifras de la izquierda se quedan quietas.",
    plano: "grafico",
  },
  {
    vista: "Inicio",
    titulo: "En qué se te va",
    texto:
      "Debajo del gráfico, el gasto del mes agrupado por categoría, de mayor a menor. Tocá una y se abren los movimientos que la componen.",
    plano: "categorias",
  },
  {
    vista: "Historial",
    titulo: "Comparar con los meses anteriores",
    texto:
      "Historial pone los meses uno al lado del otro. Sirve para ver si este mes se te fue la mano: si gastaste más en comida que los seis meses anteriores, acá salta.",
    plano: "historial",
  },
  {
    vista: "Vencimientos",
    titulo: "Que no se te pase nada",
    texto:
      "Prendé las categorías que pagás todos los meses y decile qué día vencen. Te avisa antes, y deja de avisar sola en cuanto cargás un movimiento de esa categoría.",
    plano: "vencimientos",
  },
];

/* Qué diapositiva abre el «?» en cada sección. Las que no están acá
   caen en la primera: es el recorrido entero, que nunca está de más.

   Inicio tiene tres diapositivas (tablero, gráfico, categorías) y el
   «?» abre la primera: desde ahí se llega a las otras dos tocando
   «Siguiente», que es justamente el recorrido. */
const PRIMERA_DE = {
  inicio: 0,
  movimientos: 1,
  historial: 4,
  vencimientos: 5,
};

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
let indice = 0;
let usuario = null;
let ruta = "inicio";

function pintar() {
  const cuerpo = document.getElementById("guia-cuerpo");
  const barra = document.getElementById("guia-progreso");
  const boton = document.getElementById("guia-siguiente");
  if (!cuerpo || !barra || !boton) return;

  const s = SLIDES[indice];
  const ultima = indice === SLIDES.length - 1;

  barra.style.width = `${((indice + 1) / SLIDES.length) * 100}%`;

  // Los textos son nuestros, no del servidor: van literales. Si algún
  // día salen de la API, pasan por `esc()`.
  cuerpo.innerHTML =
    `<span class="guia-paso"><b>${indice + 1}</b> de ${SLIDES.length} · ${s.vista}</span>` +
    `<h2 class="guia-titulo" id="guia-titulo">${s.titulo}</h2>` +
    `<div class="guia-plano">${PLANOS[s.plano]()}</div>` +
    `<p class="guia-texto">${s.texto}</p>`;

  boton.textContent = ultima ? "Cerrar" : "Siguiente";
}

/** Abre el recorrido en la diapositiva `desde` (0 por omisión). */
export function abrir(desde = 0) {
  if (!hoja) return;
  indice = Math.min(Math.max(desde, 0), SLIDES.length - 1);
  pintar();
  hoja.abrir();
}

/** «Siguiente», y en la última «Cerrar». */
function siguiente() {
  if (indice >= SLIDES.length - 1) {
    hoja?.cerrar();
    return;
  }
  indice += 1;
  pintar();
}

/* Se anota al CERRAR, no al llegar a la última: quien cierra con
   Escape en la tercera tampoco quiere que vuelva a aparecer sola. */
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
      abrir(0);
    }
  }, 700);
}

export async function conectar() {
  const nodo = document.getElementById("guia");
  if (!nodo) return;

  const disparador = document.getElementById("btn-ayuda");
  hoja = crearHoja(nodo, { alCerrar });
  if (!hoja) return;

  // El «?» no alterna: abre en la diapositiva de la pantalla donde
  // estás. Por eso no se le pasa como `disparador` a `crearHoja`.
  disparador?.addEventListener("click", () => abrir(PRIMERA_DE[ruta] ?? 0));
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
