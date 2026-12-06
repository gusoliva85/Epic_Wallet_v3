/* Fechas en palabras · F22-T05

   En la pantalla del administrador ninguna fecha exacta importa: lo
   que importa es «hoy», «ayer», «hace 11 días». Una columna de
   `21/11/2026` obliga a restar mentalmente en cada renglón; «hace 11
   días» ya es la respuesta.

   Todo se calcula contra el día de Buenos Aires, que es el que define
   el proyecto, y no contra el del navegador: si Gustavo mira esto
   desde otro huso, «hoy» tiene que seguir siendo hoy acá.

   `Intl` hace el trabajo sucio. Es nativo y no agrega nada al bundle. */

export const ZONA = "America/Argentina/Buenos_Aires";

const DIA = new Intl.DateTimeFormat("es-AR", {
  timeZone: ZONA,
  day: "numeric",
  month: "short",
});
const DIA_Y_ANIO = new Intl.DateTimeFormat("es-AR", {
  timeZone: ZONA,
  day: "numeric",
  month: "short",
  year: "numeric",
});
// `hour12: false` explícito: `es-AR` devuelve «09:14 a. m.» por
// defecto, y acá la hora va debajo de un «hoy» que ya dio el día. En
// la billetera se muestra igual, de 0 a 23.
const HORA = new Intl.DateTimeFormat("es-AR", {
  timeZone: ZONA,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const MES_LARGO = new Intl.DateTimeFormat("es-AR", {
  timeZone: ZONA,
  month: "short",
});

/** La fecha de un instante, en Buenos Aires, como AAAA-MM-DD.
 *
 * `en-CA` da justo ese formato y es la forma más corta de pedirlo sin
 * armar la cadena a mano. */
const EN_BUENOS_AIRES = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function aFecha(valor) {
  if (!valor) return null;
  // Una fecha sola (`2026-11-21`) se interpreta como UTC y en
  // Argentina cae el día anterior. El mediodía la deja quieta.
  const crudo = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? `${valor}T12:00:00` : valor;
  const d = new Date(crudo);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function diaDe(fecha) {
  return EN_BUENOS_AIRES.format(fecha);
}

/** Cuántos días enteros pasaron, contando días de calendario. */
export function diasAtras(fecha, ahora = new Date()) {
  const a = Date.parse(`${diaDe(fecha)}T00:00:00Z`);
  const b = Date.parse(`${diaDe(ahora)}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

/** «hoy», «ayer», «hace 11 días», «14 nov», «3 oct 2025». */
export function enPalabras(valor, ahora = new Date()) {
  const f = aFecha(valor);
  if (!f) return "—";
  const d = diasAtras(f, ahora);
  if (d <= 0) return "hoy";
  if (d === 1) return "ayer";
  if (d < 30) return `hace ${d} días`;
  const mismoAnio = diaDe(f).slice(0, 4) === diaDe(ahora).slice(0, 4);
  return (mismoAnio ? DIA : DIA_Y_ANIO).format(f);
}

/** Lo mismo, con la hora pegada cuando fue hoy o ayer. */
export function conHora(valor, ahora = new Date()) {
  const f = aFecha(valor);
  if (!f) return "nunca";
  const d = diasAtras(f, ahora);
  return d <= 1 ? `${enPalabras(valor, ahora)}, ${HORA.format(f)}` : enPalabras(valor, ahora);
}

/** Sólo la hora: «09:14». Debajo de un «hoy» que ya está arriba,
 *  repetir «hoy, 09:14» no agrega nada. */
export function soloHora(valor) {
  const f = aFecha(valor);
  return f ? HORA.format(f) : "—";
}

/** La fecha corta de siempre: «11 oct». Para la columna de alta. */
export function corta(valor) {
  const f = aFecha(valor);
  return f ? DIA.format(f) : "—";
}

/** De «2026-11» a «nov». Para el eje del gráfico de altas. */
export function mesCorto(aaaaMm) {
  const f = aFecha(`${aaaaMm}-15`);
  return f ? MES_LARGO.format(f).replace(".", "") : aaaaMm;
}

/** «hace 2 h», «hace 40 min», «hace 3 días». Para el respaldo. */
export function haceHoras(horas) {
  if (horas === null || horas === undefined) return "sin dato";
  if (horas < 1) return `hace ${Math.max(1, Math.round(horas * 60))} min`;
  if (horas < 48) return `hace ${Math.round(horas)} h`;
  return `hace ${Math.round(horas / 24)} días`;
}
