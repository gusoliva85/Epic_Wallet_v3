/* Selector de fecha propio · F21-T03
   Referencia: `epic-wallet-ux` §5 · General §12.1 (no hay meses futuros)
   · mockup `11_Mockup_Selector_Propio.html`, sección 3, versión 3 —
   elegida por Gustavo el 2026-12-05.

   QUÉ REEMPLAZA. `<input type="date">`, que en un teléfono abre el
   calendario del sistema operativo. Para elegir, el 95% de las veces,
   el día de hoy — que ya venía puesto.

   QUÉ ES. Tres píldoras —Hoy, Ayer, Otro día— y, **sólo** si se toca
   «Otro día», la rejilla del mes debajo. Empieza en un renglón y crece
   si hace falta. El caso normal son cero toques: la fecha ya está en
   Hoy cuando se abre el formulario.

   DOS REGLAS DE NEGOCIO VIVEN ACÁ, no sólo estilo:

   - **No hay meses futuros** (General §12.1). Los días posteriores a
     hoy van `disabled` de verdad, no mudos: un día que se ve tocable y
     no responde parece que la aplicación se colgó. Y la flecha de mes
     siguiente se apaga al llegar al mes de hoy.
   - **Hoy es hoy en Buenos Aires**, no en el dispositivo. Viajando con
     el teléfono en otra zona, «hoy» tiene que seguir siendo el día de
     la aplicación, el mismo que decide `services.months.mes_actual`.
     Por eso la fecha de referencia la pasa quien llama, que ya la
     calcula con `Intl` en la zona del proyecto.

   Todo el estado es el string `AAAA-MM-DD`: el mismo formato que ya
   mandaba el `<input type="date">` a la API, así que del otro lado no
   cambia nada.
*/

import { esc } from "../format.js";

/* Los nombres se piden a `Intl` y no se escriben: un arreglo de doce
   strings es lo mismo en español, pero no en la zona ni en el formato
   que el resto de la aplicación ya usa. */
/* `timeZone: "UTC"` NO es un detalle: las fechas de este archivo se
   arman con `Date.UTC`, así que medianoche UTC del 1 de octubre es el
   30 de septiembre a la noche en Buenos Aires. Sin esto, la rejilla
   decía «septiembre 2026» mirando octubre. */
const MES_LARGO = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });
const DIA_LARGO = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** `AAAA-MM-DD` → las tres partes, como números. */
function partes(iso) {
  const [a, m, d] = String(iso).split("-").map(Number);
  return { a, m, d };
}

function armar(a, m, d) {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Cuántos días tiene un mes. El día 0 del siguiente es el último de éste. */
function diasDelMes(a, m) {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Le resta días a un `AAAA-MM-DD` sin salirse de UTC: con la hora local
 * de por medio, restar un día cerca del cambio de horario da el mismo. */
function menosDias(iso, n) {
  const { a, m, d } = partes(iso);
  const t = new Date(Date.UTC(a, m - 1, d));
  t.setUTCDate(t.getUTCDate() - n);
  return armar(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** El texto de abajo: «viernes 5 de diciembre». Se arma en UTC por lo
 * mismo que `menosDias`. */
function enPalabras(iso) {
  const { a, m, d } = partes(iso);
  return DIA_LARGO.format(new Date(Date.UTC(a, m - 1, d)));
}

function nombreDeMes(a, m) {
  return MES_LARGO.format(new Date(Date.UTC(a, m - 1, 1)));
}

/**
 * Convierte un contenedor vacío en el selector de fecha.
 *
 * @param {HTMLElement|null} caja
 * @param {{hoy: string, valor?: string, alCambiar?: (iso: string) => void}} config
 *        `hoy` en `AAAA-MM-DD` y en la zona del proyecto: lo calcula
 *        quien llama, no este módulo (ver el encabezado).
 */
export function crearFecha(caja, { hoy, valor, alCambiar } = {}) {
  if (!caja) return null;

  let elegido = valor || hoy;
  /** El mes que muestra la rejilla, que no es siempre el del valor:
   * se puede estar mirando noviembre con el 5 de diciembre elegido. */
  let mesVisible = partes(elegido);
  let abierto = false;

  const ayer = () => menosDias(hoy, 1);
  const modo = () => (elegido === hoy ? "hoy" : elegido === ayer() ? "ayer" : "otro");

  function pintar() {
    const m = modo();
    // «Otro día» queda marcada tanto si la fecha no es hoy ni ayer como
    // si se la tocó para abrir la rejilla: lo que marca es qué está a la
    // vista, no sólo qué valor hay.
    const otraActiva = m === "otro" || abierto;

    let html =
      '<div class="fecha-chips">' +
      `<button class="chip${m === "hoy" ? " solid" : ""}" type="button" data-f="hoy" ` +
      `aria-pressed="${m === "hoy"}">Hoy</button>` +
      `<button class="chip${m === "ayer" ? " solid" : ""}" type="button" data-f="ayer" ` +
      `aria-pressed="${m === "ayer"}">Ayer</button>` +
      `<button class="chip${otraActiva ? " solid" : ""}" type="button" data-f="otro" ` +
      `aria-pressed="${otraActiva}" aria-expanded="${abierto}" aria-controls="${caja.id}-rejilla">` +
      "Otro día</button>" +
      "</div>";

    html += `<div class="fecha-rejilla" id="${caja.id}-rejilla"${abierto ? "" : " hidden"}>`;
    if (abierto) {
      const { a, m: mes } = mesVisible;
      const hoyP = partes(hoy);
      const esMesDeHoy = a === hoyP.a && mes === hoyP.m;
      html +=
        '<div class="fecha-mes">' +
        '<button class="chip" type="button" data-mes="-1" aria-label="Mes anterior">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        `<b>${esc(nombreDeMes(a, mes))} ${a}</b>` +
        '<button class="chip" type="button" data-mes="1" aria-label="Mes siguiente"' +
        // No hay meses futuros: en el mes de hoy la flecha va apagada
        // de verdad, no muda.
        (esMesDeHoy ? " disabled" : "") +
        '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        "</div>";

      html += '<div class="dias surco" role="group" aria-label="Día del mes">';
      for (let d = 1; d <= diasDelMes(a, mes); d++) {
        const iso = armar(a, mes, d);
        const futuro = iso > hoy;
        html +=
          `<button type="button" data-d="${d}"${futuro ? " disabled" : ""}` +
          (iso === elegido ? ' class="elegido" aria-current="date"' : "") +
          `>${d}</button>`;
      }
      html += "</div>";
    }
    html += "</div>";

    // La fecha en palabras, siempre: la rejilla dice el número y las
    // píldoras dicen «hoy», pero ninguna de las dos dice de qué mes es
    // cuando se vuelve atrás.
    html += `<p class="fecha-pie">${esc(enPalabras(elegido))}</p>`;

    caja.innerHTML = html;
  }

  function poner(iso) {
    elegido = iso;
    mesVisible = partes(iso);
    pintar();
    alCambiar?.(iso);
  }

  caja.addEventListener("click", (ev) => {
    const boton = /** @type {HTMLButtonElement|null} */ (ev.target.closest("button"));
    if (!boton || boton.disabled) return;

    if (boton.dataset.f === "hoy") {
      abierto = false;
      poner(hoy);
    } else if (boton.dataset.f === "ayer") {
      abierto = false;
      poner(ayer());
    } else if (boton.dataset.f === "otro") {
      // Alterna: tocarla de nuevo cierra la rejilla sin cambiar la fecha.
      abierto = !abierto;
      pintar();
    } else if (boton.dataset.mes) {
      const paso = Number(boton.dataset.mes);
      let { a, m } = mesVisible;
      m += paso;
      if (m === 0) {
        m = 12;
        a -= 1;
      } else if (m === 13) {
        m = 1;
        a += 1;
      }
      mesVisible = { a, m, d: 1 };
      pintar();
    } else if (boton.dataset.d) {
      poner(armar(mesVisible.a, mesVisible.m, Number(boton.dataset.d)));
    }
  });

  pintar();

  return {
    /** El valor, en `AAAA-MM-DD`. Es lo que se manda a la API. */
    valor: () => elegido,
    /** Lo pone sin avisar: se usa al abrir el formulario en edición. */
    poner(iso) {
      elegido = iso || hoy;
      mesVisible = partes(elegido);
      // La rejilla se abre sola si la fecha no es ni hoy ni ayer: es la
      // señal de que se está editando algo viejo y conviene ver dónde
      // cae.
      abierto = modo() === "otro";
      pintar();
    },
    /** Vuelve al estado de un alta nueva: hoy, y la rejilla cerrada. */
    reiniciar() {
      elegido = hoy;
      mesVisible = partes(hoy);
      abierto = false;
      pintar();
    },
  };
}
