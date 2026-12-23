/* Los planos del recorrido de ayuda · F21-T06
   Referencia: `documentacion/mockups/18_Mockup_Recorrido_De_Ayuda.html`

   SON PLANOS, NO CAPTURAS, y eso es la decisión (acordada con Gustavo
   el 2026-12-06). Una captura envejece mal: se cambia una pantalla y
   la ayuda queda mintiendo — es el mismo motivo por el que el video
   explicativo salió de la fase. Un plano dibuja la SILUETA de la
   pantalla con la pieza de la que habla la diapositiva resaltada: no
   se parece tanto como para quedar desactualizado, y alcanza para
   decir "mirá acá".

   Ningún color escrito a mano: la pieza resaltada toma `--realce`
   —que `components.css` define— y el anillo que la señala toma
   `--btn-naranja`, el naranja de la señal. Todo lo demás es material.

   Cada función devuelve el string de un `<svg>` entero. */

const P = { w: 150, h: 260 }; // el plano, en unidades propias

const marco = (dentro) =>
  `<svg class="plano" viewBox="0 0 ${P.w} ${P.h}" role="img" aria-hidden="true">` +
  `<rect x="1" y="1" width="${P.w - 2}" height="${P.h - 2}" rx="14" fill="var(--surf-2)" stroke="var(--color-ink-4)" stroke-opacity=".25"/>` +
  dentro +
  "</svg>";

/** La barra de abajo, con una posición encendida. */
const botnav = (activa = -1) => {
  let s = `<rect x="8" y="${P.h - 26}" width="${P.w - 16}" height="18" rx="7" fill="var(--surf)"/>`;
  for (let i = 0; i < 6; i++) {
    const x = 13 + i * ((P.w - 26) / 6);
    const on = i === activa;
    s += `<rect x="${x.toFixed(1)}" y="${P.h - 21}" width="12" height="8" rx="3" fill="${on ? "var(--color-accent)" : "var(--color-ink-4)"}" opacity="${on ? 1 : 0.35}"/>`;
  }
  return s;
};

const topbar = () =>
  `<rect x="8" y="8" width="${P.w - 16}" height="16" rx="7" fill="var(--surf)"/>` +
  `<rect x="14" y="13" width="26" height="6" rx="3" fill="var(--color-ink-4)" opacity=".45"/>`;

/* La pieza RESALTADA toma `--realce`, que cada versión del mockup
   define; las demás son material. Y, resaltada, lleva además un anillo
   que la señala — una clase, para poder prenderlo o apagarlo. */
const bloque = (x, y, w, h, { on = false, r = 7 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${on ? "var(--realce)" : "var(--surf)"}"/>` +
  (on
    ? `<rect class="anillo" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="${r + 3}" fill="none" stroke="var(--btn-naranja)" stroke-width="1.6"/>`
    : "");

const raya = (x, y, w, op = 0.4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="var(--color-ink-4)" opacity="${op}"/>`;

/* 1 · Inicio: la héroe y las cuatro */
const inicio = () =>
  marco(
    topbar() +
      bloque(8, 32, P.w - 16, 44, { on: true }) +
      `<rect x="16" y="44" width="40" height="5" rx="2" fill="var(--sobre-realce)" opacity=".6"/>` +
      `<rect x="16" y="54" width="62" height="11" rx="3" fill="var(--sobre-realce)" opacity=".9"/>` +
      bloque(8, 82, (P.w - 20) / 2, 30) +
      bloque(P.w / 2 + 2, 82, (P.w - 20) / 2, 30) +
      bloque(8, 118, (P.w - 20) / 2, 30) +
      bloque(P.w / 2 + 2, 118, (P.w - 20) / 2, 30) +
      bloque(8, 154, P.w - 16, 56) +
      botnav(0),
  );

/* 2 · el botón + */
const masBoton = () =>
  marco(
    topbar() +
      bloque(8, 32, P.w - 16, 34) +
      bloque(8, 72, P.w - 16, 34) +
      bloque(8, 112, P.w - 16, 60) +
      `<circle cx="${P.w - 26}" cy="${P.h - 48}" r="17" fill="var(--color-accent)"/>` +
      `<path d="M${P.w - 26} ${P.h - 56}v16M${P.w - 34} ${P.h - 48}h16" stroke="var(--sobre-realce)" stroke-width="2.6" stroke-linecap="round"/>` +
      // El halo del botón +: es el `.anillo` de este plano —late igual que
      // los de los otros cinco— pero conserva su color, que es el del botón
      // de verdad. La opacidad en reposo la deja la animación, en .35.
      `<circle class="anillo" cx="${P.w - 26}" cy="${P.h - 48}" r="25" fill="none" stroke="var(--color-accent)" stroke-width="1.2"/>` +
      botnav(0),
  );

/* 3 · el gráfico del día */
const grafico = () => {
  let barras = "";
  const alturas = [14, 22, 9, 30, 18, 26, 12, 34, 20, 15, 28];
  alturas.forEach((a, i) => {
    barras += `<rect x="${30 + i * 9}" y="${132 - a}" width="5" height="${a}" rx="2" fill="var(--sobre-realce)" opacity=".75"/>`;
  });
  const puntos = alturas.map((a, i) => `${32.5 + i * 9},${126 - a * 0.9}`).join(" ");
  return marco(
    topbar() +
      bloque(8, 32, (P.w - 20) / 2, 24) +
      bloque(P.w / 2 + 2, 32, (P.w - 20) / 2, 24) +
      bloque(8, 62, P.w - 16, 80, { on: true }) +
      `<rect x="14" y="70" width="12" height="4" rx="2" fill="var(--sobre-realce)" opacity=".5"/>` +
      `<rect x="14" y="88" width="12" height="4" rx="2" fill="var(--sobre-realce)" opacity=".5"/>` +
      `<rect x="14" y="106" width="12" height="4" rx="2" fill="var(--sobre-realce)" opacity=".5"/>` +
      barras +
      `<polyline points="${puntos}" fill="none" stroke="var(--sobre-realce)" stroke-width="1.6" stroke-linejoin="round"/>` +
      bloque(8, 150, P.w - 16, 60) +
      botnav(0),
  );
};

/* 4 · gastos por categoría */
const categorias = () => {
  let filas = "";
  const anchos = [96, 78, 60, 44, 30];
  anchos.forEach((w, i) => {
    const y = 96 + i * 22;
    filas +=
      `<circle cx="20" cy="${y + 7}" r="5" fill="var(--sobre-realce)" opacity=".55"/>` +
      `<rect x="30" y="${y + 2}" width="${w * 0.42}" height="4" rx="2" fill="var(--sobre-realce)" opacity=".75"/>` +
      `<rect x="30" y="${y + 10}" width="${w}" height="5" rx="2.5" fill="var(--sobre-realce)" opacity=".3"/>`;
  });
  return marco(
    topbar() + bloque(8, 32, P.w - 16, 50) + bloque(8, 88, P.w - 16, 122, { on: true }) + filas + botnav(0),
  );
};

/* 5 · historial */
const historial = () => {
  let col = "";
  const alt = [26, 34, 18, 40, 30, 22];
  alt.forEach((a, i) => {
    col += `<rect x="${20 + i * 19}" y="${118 - a}" width="12" height="${a}" rx="3" fill="var(--sobre-realce)" opacity=".8"/>`;
  });
  let tabla = "";
  for (let i = 0; i < 4; i++) {
    tabla += raya(16, 140 + i * 16, 50, 0.45) + raya(76, 140 + i * 16, 28, 0.3) + raya(112, 140 + i * 16, 28, 0.3);
  }
  return marco(topbar() + bloque(8, 32, P.w - 16, 94, { on: true }) + col + bloque(8, 132, P.w - 16, 78) + tabla + botnav(2));
};

/* 6 · vencimientos */
const vencimientos = () => {
  let filas = "";
  for (let i = 0; i < 4; i++) {
    const y = 76 + i * 30;
    const on = i < 2;
    filas +=
      `<rect x="14" y="${y + 6}" width="46" height="5" rx="2.5" fill="var(--sobre-realce)" opacity=".7"/>` +
      `<rect x="14" y="${y + 15}" width="30" height="4" rx="2" fill="var(--sobre-realce)" opacity=".35"/>` +
      `<rect x="${P.w - 48}" y="${y + 6}" width="26" height="14" rx="7" fill="var(--sobre-realce)" opacity="${on ? 0.85 : 0.25}"/>` +
      `<circle cx="${on ? P.w - 29 : P.w - 41}" cy="${y + 13}" r="5" fill="var(--color-accent)"/>`;
  }
  return marco(topbar() + bloque(8, 32, P.w - 16, 34) + bloque(8, 72, P.w - 16, 138, { on: true }) + filas + botnav(3));
};

/* 5 · movimientos: la lista del mes */
const movimientos = () => {
  let filas = "";
  for (let i = 0; i < 5; i++) {
    const y = 86 + i * 24;
    filas +=
      `<circle cx="22" cy="${y + 9}" r="6" fill="var(--sobre-realce)" opacity=".5"/>` +
      `<rect x="34" y="${y + 3}" width="${52 - (i % 3) * 8}" height="5" rx="2.5" fill="var(--sobre-realce)" opacity=".75"/>` +
      `<rect x="34" y="${y + 12}" width="26" height="4" rx="2" fill="var(--sobre-realce)" opacity=".35"/>` +
      `<rect x="${P.w - 56}" y="${y + 6}" width="${34 - (i % 2) * 8}" height="6" rx="3" fill="var(--sobre-realce)" opacity=".85"/>`;
  }
  return marco(
    topbar() +
      // La barra del mes y el buscador, que es lo que corona la lista.
      bloque(8, 32, P.w - 16, 18) +
      bloque(8, 56, P.w - 16, 20) +
      `<circle cx="20" cy="66" r="4" fill="none" stroke="var(--color-ink-4)" stroke-width="1.4" opacity=".55"/>` +
      `<path d="M23 69l4 4" stroke="var(--color-ink-4)" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>` +
      bloque(8, 82, P.w - 16, 128, { on: true }) +
      filas +
      botnav(1),
  );
};

/* 6 y 7 · la comparación por ítem, que es el segundo modo de
   Movimientos (F23-T05). Son dos planos porque son dos cosas: dónde se
   toca y qué dibuja, y después qué dicen los números de abajo. */

/** El conmutador de los dos modos con «Comparación» elegido. No lleva
 *  anillo: el anillo señala UNA pieza por plano, y acá la pieza de la
 *  que habla la diapositiva es la de abajo. */
const modosComparacion = () =>
  `<rect x="8" y="56" width="${P.w - 16}" height="16" rx="7" fill="var(--surf-2)"/>` +
  `<rect x="${P.w / 2 - 2}" y="58" width="${P.w / 2 - 8}" height="12" rx="6" fill="var(--color-accent)"/>` +
  `<rect x="20" y="62" width="34" height="4" rx="2" fill="var(--color-ink-4)" opacity=".5"/>` +
  `<rect x="${P.w / 2 + 6}" y="62" width="34" height="4" rx="2" fill="var(--sobre-realce)" opacity=".9"/>`;

const comparacion = () => {
  const base = 192;
  const alturas = [34, 44, 30, 48, 40, 18];
  let barras = "";
  alturas.forEach((a, i) => {
    const x = 24 + i * 19;
    barras +=
      `<rect x="${x}" y="${base - a}" width="11" height="${a}" rx="3" fill="var(--sobre-realce)" opacity="${i === alturas.length - 1 ? 0.4 : 0.85}"/>` +
      // la cifra que va arriba de cada barra
      `<rect x="${x}" y="${base - a - 7}" width="11" height="3" rx="1.5" fill="var(--sobre-realce)" opacity=".55"/>`;
  });
  return marco(
    topbar() +
      bloque(8, 32, P.w - 16, 18) +
      modosComparacion() +
      bloque(8, 80, P.w - 16, 130, { on: true }) +
      // el combo del ítem y el rango de tres
      `<rect x="14" y="88" width="${P.w - 28}" height="13" rx="6" fill="var(--sobre-realce)" opacity=".22"/>` +
      `<rect x="14" y="107" width="${P.w - 28}" height="12" rx="6" fill="var(--sobre-realce)" opacity=".16"/>` +
      `<rect x="${P.w / 2 - 20}" y="109" width="40" height="8" rx="4" fill="var(--sobre-realce)" opacity=".7"/>` +
      barras +
      `<rect x="16" y="${base}" width="${P.w - 32}" height="1.4" rx="0.7" fill="var(--sobre-realce)" opacity=".35"/>` +
      botnav(1),
  );
};

const comparacionCifras = () => {
  let graf = "";
  [18, 24, 14, 26, 20, 10].forEach((a, i) => {
    graf += `<rect x="${26 + i * 17}" y="${122 - a}" width="9" height="${a}" rx="2.5" fill="var(--color-ink-4)" opacity=".4"/>`;
  });
  let fichas = "";
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? P.w / 2 + 2 : 14;
    const y = 138 + Math.floor(i / 2) * 26;
    fichas +=
      `<rect x="${x}" y="${y}" width="${P.w / 2 - 16}" height="22" rx="6" fill="var(--sobre-realce)" opacity=".16"/>` +
      `<rect x="${x + 6}" y="${y + 5}" width="22" height="3" rx="1.5" fill="var(--sobre-realce)" opacity=".5"/>` +
      `<rect x="${x + 6}" y="${y + 12}" width="34" height="5" rx="2.5" fill="var(--sobre-realce)" opacity=".85"/>`;
  }
  let filas = "";
  for (let i = 0; i < 2; i++) {
    const y = 189 + i * 11;
    filas +=
      `<rect x="14" y="${y}" width="46" height="4" rx="2" fill="var(--sobre-realce)" opacity=".6"/>` +
      `<rect x="${P.w - 56}" y="${y}" width="30" height="4" rx="2" fill="var(--sobre-realce)" opacity=".85"/>`;
  }
  return marco(
    topbar() +
      bloque(8, 32, P.w - 16, 18) +
      modosComparacion() +
      bloque(8, 80, P.w - 16, 48) +
      graf +
      bloque(8, 132, P.w - 16, 78, { on: true }) +
      fichas +
      filas +
      botnav(1),
  );
};

/* 8 · ajustes */
const ajustes = () => {
  let filas = "";
  for (let i = 0; i < 5; i++) {
    const y = 48 + i * 32;
    filas +=
      `<rect x="16" y="${y + 10}" width="${54 - (i % 3) * 10}" height="5" rx="2.5" fill="var(--sobre-realce)" opacity=".75"/>` +
      `<rect x="16" y="${y + 19}" width="34" height="4" rx="2" fill="var(--sobre-realce)" opacity=".3"/>` +
      `<path d="M${P.w - 26} ${y + 11}l6 5-6 5" fill="none" stroke="var(--sobre-realce)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`;
  }
  return marco(topbar() + bloque(8, 32, P.w - 16, 178, { on: true }) + filas + botnav(-1));
};

export const PLANOS = {
  inicio,
  masBoton,
  grafico,
  categorias,
  movimientos,
  comparacion,
  comparacionCifras,
  historial,
  vencimientos,
  ajustes,
};
