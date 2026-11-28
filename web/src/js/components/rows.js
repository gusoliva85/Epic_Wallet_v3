/* Filas de lista · F01-T10
   Referencia: mockup 01, .row · SKILL.md §8

   Dos filas y un separador:

     filaMovimiento   icono de dirección, categoría, fecha y
                      descripción, importe con signo y color.
     filaCategoria    inicial, nombre, cantidad y porcentaje, barra de
                      participación y total.
     separadorDia     la cabecera de un grupo de movimientos.

   Las dos filas son `<button>`: se abren para ver el detalle, así que
   tienen que alcanzarse con el tabulador y mostrar el foco. Un `div`
   con `onclick` no se alcanza y no lo anuncia el lector.

   El importe llega ya formateado del backend. El frontend sólo
   formatea y nunca calcula (General, regla del cliente), así que acá
   no se hace aritmética: el signo lo decide `tipo`, no el valor. */

import { esc } from "../format.js";
import { icono } from "../iconos.js";
import { iconoDeCategoria } from "../categorias-iconos.js";

/* Signo menos tipográfico (U+2212), no el guión del teclado. El guión
   es más corto y a la altura equivocada: al lado de un `+` en una
   columna de cifras, se nota. */
const MENOS = "−";

/**
 * Fila de movimiento.
 *
 * El color no es el único que dice si entra o sale: va además el signo
 * y la flecha. Es regla del sistema, y sin eso un ingreso y un egreso
 * se confunden para quien no distingue el verde del rojo.
 *
 * @param {{id: string|number, tipo: "ingreso"|"egreso", categoria: string,
 *          importe: string, fecha: string, descripcion?: string,
 *          origen?: string}} m
 */
export function filaMovimiento({
  id,
  tipo,
  categoria,
  importe,
  fecha,
  descripcion = "",
  origen = "",
}) {
  const entra = tipo === "ingreso";
  const detalle = descripcion
    ? `${esc(fecha)} · ${esc(descripcion)}`
    : esc(fecha);

  /* La marca es el icono de la categoría del movimiento, y la flecha
     queda de respaldo cuando esa categoría no tiene ninguno (F20-T11:
     "no veo estos iconos" en Movimientos). Las dos van en el color de
     la dirección, que es lo que distingue esta fila de la de
     categorías, donde el icono va en tinta: acá el color SIGNIFICA
     —entra o sale— y allá no.

     LA DIRECCION NO SE PIERDE AL CAMBIAR LA FLECHA POR EL ICONO: la
     dice el signo del importe, que es texto y lo lee el lector de
     pantalla, y la repite el color. La regla que importa sigue en pie
     —el color nunca es el único portador—; lo que deja de estar es el
     tercer portador, que era redundante con el signo. */
  const deCategoria = iconoDeCategoria(categoria);
  const marca = deCategoria ?? (entra ? "sube" : "baja");

  return (
    `<button class="row" type="button" data-movimiento="${esc(id)}" ` +
    `style="--c:var(--color-${entra ? "inc" : "egr"})">` +
    // aria-hidden: la marca repite lo que ya dicen el signo del
    // importe y el nombre de la categoría de al lado.
    `<span class="row-ico" aria-hidden="true">` +
    `<svg viewBox="0 0 24 24">${icono(marca)}</svg>` +
    "</span>" +
    '<span class="row-main">' +
    `<b>${esc(categoria)}</b><span>${detalle}</span>` +
    "</span>" +
    '<span class="row-val">' +
    `<b class="num ${entra ? "amt-in" : "amt-out"}">` +
    `${entra ? "+" : MENOS}${esc(importe)}</b>` +
    `<span>${esc(origen)}</span>` +
    "</span>" +
    "</button>"
  );
}

/**
 * Fila de categoría, con barra de participación.
 *
 * `participacion` es cuánto se llena la barra (0–100), relativo a la
 * categoría que más gastó. Se recorta igual que en las tarjetas: un
 * valor fuera de rango daría una barra negativa o desbordada.
 *
 * `destacada` es la categoría que más gastó: lleva el scarlet de la
 * señal y el resto el jade del acento. Toda la lista en rojo no avisa
 * de nada — es una lista de gastos, se espera que gasten (F20-T02,
 * mockup: el mismo criterio que el día más alto del gráfico diario).
 *
 * @param {{id: string|number, nombre: string, total: string,
 *          detalle?: string, participacion?: number, pie?: string,
 *          destacada?: boolean}} c
 */
export function filaCategoria({
  id,
  nombre,
  total,
  detalle = "",
  participacion = 0,
  pie = "",
  destacada = false,
}) {
  const ancho = Math.min(100, Math.max(0, Number(participacion) || 0));
  const c = destacada ? "var(--color-egr)" : "var(--color-accent)";

  return (
    `<button class="row" type="button" data-categoria="${esc(id)}" ` +
    `style="--c:${c}">` +
    // El icono —o las iniciales, si ninguno le queda— es un adorno
    // que repite el nombre de al lado: si no se oculta, el lector dice
    // «AL Alquiler».
    marcaDeCategoria(nombre) +
    '<span class="row-main">' +
    `<b>${esc(nombre)}</b><span>${esc(detalle)}</span>` +
    // La barra es decoración: el porcentaje ya está en el detalle.
    '<span class="cat-track" aria-hidden="true">' +
    `<i class="cat-fill" data-ancho="${ancho}"></i>` +
    "</span>" +
    "</span>" +
    '<span class="row-val">' +
    `<b class="num">${esc(total)}</b><span>${esc(pie)}</span>` +
    "</span>" +
    "</button>"
  );
}

/**
 * La marca de una fila de categoría: su icono, o las iniciales del
 * nombre si no hay ninguno que le quede (F20-T10, mockup 09 forma A).
 *
 * VA EN TINTA Y NO EN EL COLOR DE LA FILA, con `row-ico--tinta`. El
 * `--c` de la fila sigue existiendo y sigue pintando la barra de
 * participación: ahí el color SIGNIFICA —es la categoría que más
 * gastó—. En el icono no significaría nada: veintiún dibujos del
 * mismo color de acento no dicen más que en tinta, y el de la
 * destacada competiría con su propia barra, que es la que avisa.
 *
 * El dibujo nunca sale del servidor: de la API llega el nombre, de
 * `iconoDeCategoria` sale una clave conocida y de `icono()` el trazo.
 *
 * @param {string} nombre
 */
function marcaDeCategoria(nombre) {
  const nombreIcono = iconoDeCategoria(nombre);
  if (!nombreIcono) {
    return `<span class="row-ico" aria-hidden="true">${esc(inicial(nombre))}</span>`;
  }
  return (
    '<span class="row-ico row-ico--tinta" aria-hidden="true">' +
    `<svg viewBox="0 0 24 24">${icono(nombreIcono)}</svg>` +
    "</span>"
  );
}

/**
 * Las dos primeras letras del nombre, en mayúscula.
 *
 * Se exporta porque es la única parte de la fila que transforma el
 * dato en lugar de mostrarlo, y conviene poder probarla sola.
 */
export function inicial(nombre) {
  return String(nombre ?? "")
    .trim()
    .slice(0, 2)
    .toUpperCase();
}

/** Cabecera de un grupo de movimientos: «04 de octubre 2026». */
export function separadorDia(texto) {
  return `<div class="day-sep">${esc(texto)}</div>`;
}

/**
 * Anima las barras de participación que haya dentro de `raiz`.
 *
 * Igual que las barras de las tarjetas: nacen en 0 y reciben el ancho
 * al frame siguiente, o la transición no tiene de dónde partir.
 */
export function animarParticipacion(raiz = document) {
  const barras = raiz.querySelectorAll(".cat-fill[data-ancho]");
  if (!barras.length) return;

  requestAnimationFrame(() => {
    barras.forEach((b) => {
      b.style.width = `${b.dataset.ancho}%`;
    });
  });
}

/**
 * Pinta una lista de filas y arranca las barras.
 *
 * De una sola vez, por el mismo motivo que las tarjetas: una
 * asignación a `innerHTML` por fila recalcula el layout una vez por
 * fila, y una lista de movimientos de un mes tiene decenas.
 */
export function pintarFilas(contenedor, filas) {
  if (!contenedor) return;
  contenedor.innerHTML = filas.join("");
  animarParticipacion(contenedor);
}

/**
 * Hace entrar una fila recién creada: cae desde arriba y empuja al
 * resto de la lista hacia abajo (pedido de Gustavo, 2026-10-27:
 * cargar un movimiento tiene que *verse* aparecer en la lista).
 *
 * **El alto se mide acá y viaja a la animación como variable**: una
 * fila mide lo que mide según su contenido, y `height: auto` no se
 * puede animar. Se lee el alto real ya pintado, el `@keyframes` va de
 * 0 a ese valor, y al terminar se saca la clase para que la fila
 * vuelva a su alto automático — si se quedara con el alto fijo, una
 * descripción larga en otra pantalla la cortaría.
 *
 * Devuelve `true` si encontró la fila. No es decoración de más: si
 * la fila no está (un filtro la deja afuera, o el mes es otro), no
 * pasa nada y quien llama no tiene que averiguarlo.
 *
 * @param {Element | null} contenedor la lista ya pintada
 * @param {string | number} id el `data-movimiento` de la fila nueva
 */
export function destacarFilaNueva(contenedor, id) {
  // Se busca comparando el dataset y no con un selector armado con el
  // id adentro: así no hace falta escaparlo ni confiar en que sea un
  // número.
  const fila = [...(contenedor?.querySelectorAll("[data-movimiento]") ?? [])].find(
    (f) => f.dataset.movimiento === String(id),
  );
  if (!fila) return false;

  fila.style.setProperty("--alto-fila", `${fila.offsetHeight}px`);
  fila.classList.add("row--nueva");
  fila.addEventListener(
    "animationend",
    () => {
      fila.classList.remove("row--nueva");
      fila.style.removeProperty("--alto-fila");
    },
    { once: true },
  );
  return true;
}
