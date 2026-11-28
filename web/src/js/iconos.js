/* Los iconos, como trazo SVG · F01-T09
   Salen del mockup aprobado (constante ICO).

   Van en un módulo y no en cada componente para que el mismo concepto
   —un ingreso, un egreso, el ahorro— se dibuje igual en toda la
   aplicación. Son trazos sin `<svg>` alrededor: quien los usa pone el
   envoltorio con su propio tamaño.

   No se escapan ni pasan por `esc()` a propósito: son constantes de la
   aplicación, no datos. Lo que nunca puede pasar es que un icono venga
   del servidor; para eso está la lista cerrada de `icono()`. */

const TRAZOS = {
  sube: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  baja: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  ahorro:
    '<path d="M4 12a6 6 0 016-6h5l3-2v4a6 6 0 01-2 4.5V17h-3v-2h-3v2H7v-2.2A6 6 0 014 12z"/>',
  caja:
    '<rect x="3" y="4" width="18" height="16" rx="3"/>' +
    '<circle cx="12" cy="12" r="3.6"/><path d="M12 5.5v2M12 16.5v2"/>',
  grafico: '<path d="M3 17l5-6 4 3.5L21 6"/><path d="M15.5 6H21v5.5"/>',
  billetera:
    '<path d="M3 8.5A2.5 2.5 0 015.5 6H19a2 2 0 012 2v9a2 2 0 01-2 2H5.5A2.5 2.5 0 013 16.5v-8z"/>' +
    '<path d="M3 9.5h13.5a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5H3"/>' +
    '<circle cx="7" cy="12.5" r="1.1"/>',
  porcentaje:
    '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/>' +
    '<circle cx="16.5" cy="16.5" r="2.5"/>',
  calendario:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  // --- severidades, para los avisos ---
  tilde: '<path d="M4.5 12.5l5 5 10-11"/>',
  aviso:
    '<path d="M12 3.8L2.6 20.2h18.8L12 3.8z"/><path d="M12 10v4.2"/>' +
    '<circle cx="12" cy="17.4" r="1"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.3l3.4 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.9" r="1"/>',

  // Libro mayor: lo que registra el patrimonio.
  libro:
    '<path d="M6 4h11.5A1.5 1.5 0 0119 5.5v15H7.5A1.5 1.5 0 016 19V4z"/>' +
    '<path d="M9.2 4v16.5"/>',

  /* El ojito de mostrar y ocultar la contraseña. Dos trazos distintos y
     no uno con una línea encima: la barra tachada es lo único que
     distingue «oculta» de «visible» de un vistazo, y tiene que leerse
     en 20 px. */
  ojo: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.1"/>',
  ojo_tachado:
    '<path d="M4 4l16 16"/>' +
    '<path d="M9.6 6.2A9.6 9.6 0 0112 5.8c6 0 9.5 6.2 9.5 6.2a17 17 0 01-2.8 3.6"/>' +
    '<path d="M6.4 8.2A17 17 0 002.5 12S6 18.2 12 18.2a9 9 0 003.3-.6"/>' +
    '<path d="M10 10a3.1 3.1 0 004.2 4.2"/>',

  /* ---------------------------------------------------------------
     LOS ICONOS DE CATEGORIA · F20-T10

     Reemplazan a las iniciales en la fila de "Gastos por categoría"
     (mockup 09, forma A). Mismo lenguaje que los de arriba: lienzo de
     24×24, de trazo, puntas redondeadas, sin relleno.

     Quién le toca a cada categoría lo decide `categorias-iconos.js`,
     por el nombre. Acá sólo están los dibujos: este archivo no sabe
     nada de categorías ni del idioma en que están escritas.

     Son dibujos propios y no una librería: el proyecto no suma
     dependencias de interfaz (skill, regla 7), y veintiún trazos
     pesan menos que cualquier paquete de iconos.
     --------------------------------------------------------------- */

  /* Una hamburguesa: pan, relleno y base. Es "delivery" en general,
     no una comida en particular. */
  delivery:
    '<path d="M4 11.4c0-3.5 3.6-6.4 8-6.4s8 2.9 8 6.4"/>' +
    '<path d="M3.2 14.6h17.6"/>' +
    '<path d="M5 17.4h14a3 3 0 01-3 2.6H8a3 3 0 01-3-2.6z"/>',

  /* Una cuchilla de carnicero. Antes era un corte de carne con el
     hueso, y a 17 px se leía como un blanco de tiro. */
  carne:
    '<path d="M3.6 5.4a1.4 1.4 0 011.4-1.4h7.6v9.4H5a1.4 1.4 0 01-1.4-1.4z"/>' +
    '<path d="M12.6 8.2l6.3 6.3a2.1 2.1 0 01-3 3l-6.3-6.3"/>',

  /* Un muslo: la bola de carne, el hueso y su nudo. */
  pollo:
    '<circle cx="15.1" cy="8.1" r="4.7"/>' +
    '<path d="M11.8 11.4l-3.6 3.6"/>' +
    '<circle cx="6.6" cy="15" r="1.7"/><circle cx="8.2" cy="16.6" r="1.7"/>',

  /* Una caja: la mercadería que entra. */
  mercaderia:
    '<path d="M3.4 7.6L12 3.6l8.6 4v8.8L12 20.4l-8.6-4z"/>' +
    '<path d="M3.4 7.6L12 11.6l8.6-4M12 11.6v8.8"/>',

  telefono:
    '<rect x="6.8" y="2.8" width="10.4" height="18.4" rx="2.6"/>' +
    '<path d="M10.4 18.2h3.2"/>',

  ropa:
    '<path d="M9.2 3.8L4.4 6.3l1.9 3.4 2-1v11.5h7.4V8.7l2 1 1.9-3.4-4.8-2.5"/>' +
    '<path d="M9.2 3.8a2.8 2.8 0 005.6 0"/>',

  /* Un brote: dos hojas y su tallo. */
  verduleria:
    '<path d="M12 20.4c0-6 3-10.2 8.2-11.2-1 6.2-4.1 9.4-8.2 11.2z"/>' +
    '<path d="M12 20.4c0-4.1-2.1-7.1-6.1-8.1 1 4.1 3.1 6.6 6.1 8.1z"/>' +
    '<path d="M12 20.4V13"/>',

  /* Birrete: la facultad, los cursos, el colegio. */
  facultad:
    '<path d="M12 4.2l9 3.9-9 3.9-9-3.9 9-3.9z"/>' +
    '<path d="M6.6 10.5v4.4c0 1.7 2.4 3 5.4 3s5.4-1.3 5.4-3v-4.4"/>',

  /* Un edificio con su portón: expensas y todo lo del consorcio. La
     casa de `alquiler` es distinta a propósito — son dos gastos que
     van juntos en la lista y tienen que distinguirse. */
  edificio:
    '<rect x="4.4" y="3.4" width="15.2" height="17.2" rx="2.2"/>' +
    '<path d="M8.6 8h2.2M13.2 8h2.2M8.6 12.2h2.2M13.2 12.2h2.2"/>' +
    '<path d="M10.4 20.6v-4h3.2v4"/>',

  alquiler:
    '<path d="M3.4 10.6L12 4l8.6 6.6"/>' +
    '<path d="M5.8 9.8v9.8a1 1 0 001 1h10.4a1 1 0 001-1V9.8"/>' +
    '<path d="M10.2 20.6v-5.2h3.6v5.2"/>',

  /* Un surtidor. */
  nafta:
    '<path d="M4.4 20.4V5.8a2 2 0 012-2h4.8a2 2 0 012 2v14.6"/>' +
    '<path d="M3.6 20.4h10.4M5.6 9.4h8"/>' +
    '<path d="M15.6 8.2l2.8 2.8v6.6a1.6 1.6 0 11-3.2 0V6.6"/>',

  luz:
    '<path d="M12 3.4a5.8 5.8 0 00-3.4 10.5v1.7h6.8v-1.7A5.8 5.8 0 0012 3.4z"/>' +
    '<path d="M9.6 18.2h4.8M10.6 20.8h2.8"/>',

  gas: '<path d="M12 3.2c2.9 3.9 4.9 6 4.9 8.9a4.9 4.9 0 01-9.8 0c0-1.6.8-3 2-4.4.4 1.2 1 2 1.8 2.2.1-2.4.6-4.6 1.1-6.7z"/>',

  /* Una boleta: ABL, rentas, cualquier impuesto. */
  impuesto:
    '<path d="M6.4 3.6h7.2l4 4v12.8H6.4z"/>' +
    '<path d="M13.6 3.6v4h4"/>' +
    '<path d="M8.8 12.8h6.4M8.8 16.2h4.2"/>',

  tarjeta:
    '<rect x="3.2" y="5.8" width="17.6" height="12.4" rx="2.4"/>' +
    '<path d="M3.2 10.2h17.6"/><path d="M6.6 14.8h3.2"/>',

  familia:
    '<path d="M12 20.2s-7.2-4.4-7.2-9.3A4.1 4.1 0 0112 8.2a4.1 4.1 0 017.2 2.7c0 4.9-7.2 9.3-7.2 9.3z"/>',

  supermercado:
    '<path d="M6 7.4h12l-1 12.2H7L6 7.4z"/>' +
    '<path d="M9.4 7.4V5.8a2.6 2.6 0 015.2 0v1.6"/>',

  restaurante:
    '<path d="M7 3.2v7.6M5 3.2v3.8a2 2 0 004 0V3.2M7 10.8v10"/>' +
    '<path d="M16.6 3.2c-1.3 2-1.9 3.9-1.9 6.4h3.8c0-2.5-.6-4.4-1.9-6.4zM16.6 9.6v11.2"/>',

  salud:
    '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4"/>' +
    '<path d="M12 8.4v7.2M8.4 12h7.2"/>',

  transporte:
    '<path d="M4.4 16.6h15.2"/>' +
    '<circle cx="8.2" cy="16.6" r="1.9"/><circle cx="15.8" cy="16.6" r="1.9"/>' +
    '<path d="M4.8 16.6v-2.9l1.8-6.1h10.8l1.8 6.1v2.9"/>' +
    '<path d="M5.4 13.7h13.2"/>',

  /* El signo pesos: el sueldo y cualquier ingreso con nombre propio. */
  sueldo:
    '<path d="M12 3.6v16.8"/>' +
    '<path d="M8.2 8.4h6.2a2.7 2.7 0 010 5.4H9.4a2.7 2.7 0 000 5.4h6.6"/>',

  /* El sello de la marca en las pantallas de cuenta: una caja fuerte,
     el mismo signo que el mockup usa para la bóveda. */
  caja_fuerte:
    '<rect x="3.5" y="5" width="17" height="14" rx="3"/>' +
    '<circle cx="12" cy="12" r="3.2"/><path d="M12 6.2v1.6M12 16.2v1.6"/>',
};

/** Los nombres válidos. Útil para las pruebas y para no adivinar. */
export const ICONOS = Object.freeze(Object.keys(TRAZOS));

/**
 * Devuelve el trazo de un icono por nombre.
 *
 * Un nombre que no existe devuelve cadena vacía y no `undefined`: así
 * una tarjeta con un icono mal escrito sale sin icono en lugar de
 * mostrar «undefined» dentro del SVG.
 */
export function icono(nombre) {
  return TRAZOS[nombre] ?? "";
}
