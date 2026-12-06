/* Los iconos de la pantalla · F22-T05

   Son siete y son trazos, no archivos: `stroke` y `fill:none` los
   pone `components.css` para cualquier `<svg>` dentro de las piezas
   del sistema, así que acá sólo va el camino. Los seis primeros son
   los mismos que usa el mockup de F22-T04. */
export const ICONOS = {
  personas:
    '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0111 0"/>' +
    '<path d="M16 5.6a3.2 3.2 0 010 4.8M17.5 19a5.5 5.5 0 00-2-4.2"/>',
  pulso: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>',
  llave: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3.5M15 12v2.5"/>',
  escudo:
    '<path d="M12 3l7 3v5.5c0 4.2-3 7.6-7 8.5-4-.9-7-4.3-7-8.5V6l7-3z"/>' +
    '<path d="M9 12l2 2 4-4"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.3l3.4 2"/>',
  grafico: '<path d="M3 17l5-6 4 3.5L21 6"/><path d="M15.5 6H21v5.5"/>',
  tilde: '<path d="M4.5 12.5l5 5 10-11"/>',
  flecha: '<path d="M9 6l6 6-6 6"/>',
};
