/* El HTML de cada pieza · F22-T05

   Funciones puras: entran datos, sale una cadena. No tocan el DOM ni
   llaman a la API, así que se pueden probar sin navegador — y es lo
   que hace `tests/js/admin-vistas.test.mjs`.

   TODAS LAS CLASES SON LAS DE LA BILLETERA. `card shell`, `kpi
   kpi-metric shell`, `row`, `alert cg`, `pill`, `btn`. Si una pieza
   no existe allá, acá tampoco: lo único propio está en
   `styles/admin.css` y son cuatro reglas de medida. */

import { esc } from "./compartido/format.js";
import { ICONOS } from "./iconos.js";
import { corta, enPalabras, haceHoras, mesCorto, soloHora } from "./tiempo.js";

const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/* ---------- la tarjeta de indicador ---------- */

export function kpi(etiqueta, cifra, sub, ico, forma = "") {
  return `
<article class="kpi kpi-metric shell ${forma}">
  <div class="kpi-top">
    <div class="kpi-label">${esc(etiqueta)}</div>
    <span class="kpi-ico" aria-hidden="true">${svg(ico)}</span>
  </div>
  <div class="kpi-num num">${esc(cifra)}</div>
  <div class="kpi-sub">${esc(sub)}</div>
</article>`;
}

/** Las cuatro tarjetas de arriba. Las dos primeras macizas, como en
 *  Inicio: ahí están las dos cifras que se miran primero. */
export function resumen(r) {
  const sinEstrenar = r.cuentas - r.con_datos;
  const tarjetas = [
    kpi(
      "Cuentas",
      String(r.cuentas),
      r.activas === r.cuentas ? "todas activas" : `${r.activas} activas`,
      "personas",
      "kpi-maciza kpi-entra",
    ),
    kpi(
      "La usan",
      String(r.movieron_30),
      "movieron este mes",
      "pulso",
      "kpi-maciza kpi-sale",
    ),
    kpi(
      "Movimientos",
      String(r.movimientos),
      sinEstrenar ? `${plural(sinEstrenar, "cuenta", "cuentas")} sin estrenar` : "en total",
      "grafico",
    ),
    kpi(
      "Respaldo",
      haceHoras(r.respaldo_horas),
      r.respaldo_verificado ? "verificado" : "sin verificar",
      "escudo",
    ),
  ];
  return tarjetas.map((t, i) => t.replace("<article", `<article style="--i:${i}"`)).join("");
}

/* ---------- la cola de contraseñas ---------- */

/* EL AVISO ENTERO SE TOCA, y no lleva un botón adentro.
 *
 * Con un botón «Atender» colgando debajo del texto, cada pedido eran
 * tres piezas —icono, texto, botón— apiladas con un hueco al costado,
 * y dos pedidos en cola ocupaban media pantalla. Tocando el aviso se
 * llega al mismo lugar con los mismos toques, y la pieza se lee igual
 * que una fila de la lista de abajo: eso ya se sabe que se toca.
 *
 * Es un `<button>` y no un `<div>` con un `click`: así lo alcanza el
 * tabulador y un lector de pantalla lo anuncia como lo que es. */
function pedido(c) {
  return `
<button class="alert cg a-pend aviso-tocable" type="button" data-abrir="${esc(c.id)}">
  <span class="alert-ico" aria-hidden="true">${svg("llave")}</span>
  <span class="aviso-texto">
    <b>${esc(c.email)}</b>
    <span>Pidió poder cambiar su contraseña</span>
  </span>
  <span class="aviso-flecha" aria-hidden="true">${svg("flecha")}</span>
</button>`;
}

/** La tarjeta de la cola. Devuelve cadena vacía si no hay nadie: un
 *  panel que dice «no hay nada» ocupa el lugar de lo que sí hay. */
export function cola(cuentas) {
  const piden = cuentas.filter((c) => c.pide_clave);
  if (!piden.length) return "";
  return `
<article class="card shell">
  <div class="card-head cabecera-cola">
    <div>
      <h2>Contraseñas en cola</h2>
      <p>Pidieron poder cambiarla.</p>
    </div>
    <span class="pill t-pend">${piden.length}</span>
  </div>
  <div class="avisos">${piden.map(pedido).join("")}</div>
</article>`;
}

/* ---------- la lista de cuentas ---------- */

export function fila(c, i = 0) {
  const uso = c.movimientos
    ? `movió ${enPalabras(c.ultimo_movimiento)}`
    : "nunca cargó nada";
  return `
<button class="row ${c.pide_clave ? "row--pide" : ""}" type="button"
        style="--i:${i}" data-abrir="${esc(c.id)}">
  <span class="row-ico ${c.movimientos ? "" : "row-ico--tinta"}" aria-hidden="true">
    ${svg(c.movimientos ? "pulso" : "reloj")}
  </span>
  <span class="row-main">
    <b>${esc(c.email)}${c.activa ? "" : " · desactivada"}</b>
    <span>alta ${esc(corta(c.alta))} · ${esc(uso)}</span>
  </span>
  <span class="row-val">
    <b class="num">${c.movimientos}</b>
    <span>${c.movimientos === 1 ? "movimiento" : "movimientos"}</span>
  </span>
</button>`;
}

export const filas = (cuentas) => cuentas.map((c, i) => fila(c, i)).join("");

/* ---------- el gráfico de altas ---------- */

/** Barras en SVG propio, con el mismo lenguaje que los de la
 *  billetera: sin librería, sin ejes de más, la cifra arriba de la
 *  barra y el mes abajo. */
export function grafico(altas) {
  if (!altas?.length) return "";
  const max = Math.max(...altas.map((a) => a.cuantas), 1);
  const W = 520;
  const H = 150;
  const PB = 26;
  const PT = 14;
  const slot = W / altas.length;

  let barras = "";
  let ejes = "";
  altas.forEach((a, i) => {
    const alto = a.cuantas ? ((H - PB - PT) * a.cuantas) / max : 2;
    const centro = i * slot + slot / 2;
    barras +=
      `<rect class="bar" x="${(centro - 16).toFixed(1)}" y="${(H - PB - alto).toFixed(1)}"` +
      ` width="32" height="${alto.toFixed(1)}" rx="4" fill="var(--chart-inc)"` +
      ` opacity="${a.cuantas ? 1 : 0.25}"/>`;
    ejes += `<text class="axis-t" x="${centro}" y="${H - 8}" text-anchor="middle">${esc(mesCorto(a.mes))}</text>`;
    if (a.cuantas) {
      ejes += `<text class="axis-v" x="${centro}" y="${(H - PB - alto - 6).toFixed(1)}" text-anchor="middle">${a.cuantas}</text>`;
    }
  });

  return `
<article class="card shell">
  <div class="card-head"><div><h2>Altas por mes</h2><p>Cuándo se sumó cada uno.</p></div></div>
  <div class="chart-wrap">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img"
         aria-label="Altas de cuentas por mes"
         style="--escala-grafico:1;width:100%;height:150px">
      <line class="gridline" x1="0" y1="${H - PB}" x2="${W}" y2="${H - PB}"/>
      ${barras}${ejes}
    </svg>
  </div>
</article>`;
}

/* ---------- el detalle de una cuenta ---------- */

export function detalle(c) {
  const enMeses = c.meses ? `en ${plural(c.meses, "mes", "meses")}` : "todavía nada";
  return `
<div class="kpi-grid kpi-grid--admin" style="grid-template-columns:repeat(2,minmax(0,1fr))">
  ${kpi("Movimientos", String(c.movimientos), enMeses, "grafico").replace("<article", '<article style="--i:0"')}
  ${kpi("Último", enPalabras(c.ultimo_movimiento), c.movimientos ? "cargó algo" : "sin estrenar", "pulso").replace("<article", '<article style="--i:1"')}
  ${kpi("Entró", enPalabras(c.ultimo_ingreso), soloHora(c.ultimo_ingreso), "reloj").replace("<article", '<article style="--i:2"')}
  ${kpi("Alta", corta(c.alta), String(new Date(c.alta).getFullYear()), "personas").replace("<article", '<article style="--i:3"')}
</div>

${
  c.pide_clave
    ? `<div class="alert cg a-pend" role="note">
         <span class="alert-ico" role="img" aria-label="Pendiente">${svg("llave")}</span>
         <div><b>Pidió contraseña nueva</b><p>El enlace vale un solo uso.</p></div>
       </div>`
    : ""
}

<article class="card shell">
  <div class="card-head">
    <div>
      <h2>Contraseña</h2>
      <p>Generás un enlace de un solo uso y se lo pasás por donde puedas borrarlo.</p>
    </div>
  </div>
  <div class="hoja-acciones">
    <button class="btn btn--principal" type="button" id="btn-clave">
      Generar enlace de contraseña nueva
    </button>
    <div id="caja-enlace"></div>
    ${
      c.pide_clave
        ? '<button class="btn" type="button" id="btn-descartar">Sacar de la cola sin generar nada</button>'
        : ""
    }
    <p class="dicho" id="dicho-clave" role="status" aria-live="polite"></p>
  </div>
</article>

<article class="card shell">
  <div class="card-head">
    <div>
      <h2>La cuenta</h2>
      <p>${
        c.activa
          ? "Desactivarla le cierra la puerta sin borrarle nada."
          : "Está desactivada: no puede entrar, pero tiene todo lo suyo guardado."
      }</p>
    </div>
  </div>
  <div class="hoja-acciones">
    <button class="btn ${c.activa ? "btn--peligro" : "btn--principal"}" type="button" id="btn-estado">
      ${c.activa ? "Desactivar" : "Volver a activar"}
    </button>
    ${
      c.es_admin
        ? '<p class="campo-nota">Es tu propia cuenta de administración: no se puede desactivar desde acá.</p>'
        : ""
    }
    <p class="dicho" id="dicho-estado" role="status" aria-live="polite"></p>
  </div>
</article>`;
}

/** El enlace recién emitido. Se muestra una vez y no se guarda. */
export function enlace(datos) {
  return `
<div class="campo">
  <label for="el-enlace">El enlace, una sola vez</label>
  <code class="enlace-copiable" id="el-enlace">${esc(datos.enlace)}</code>
  <p class="campo-nota">
    Vale ${plural(datos.minutos, "minuto", "minutos")} y un solo uso. No queda
    guardado en ninguna parte: si cerrás esto, se genera otro.
  </p>
</div>
<button class="btn" type="button" id="btn-copiar">Copiar</button>`;
}
