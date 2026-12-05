/* Datos de ejemplo de las seis vistas · F01-T13

   TODO en un solo archivo a propósito. Cuando exista `/api/dashboard`
   (fase 3), reemplazar esto es borrar este archivo y cambiar de dónde
   lee cada vista: ninguna vista inventa un número por su cuenta.

   Los importes vienen como STRINGS ya formateados, igual que los va a
   mandar el backend: el frontend sólo formatea y nunca calcula. Si acá
   hubiera números, las vistas se acostumbrarían a hacer cuentas y
   después habría que sacarlas.

   Los valores son de octubre de 2026 y son inventados. Cada pantalla
   lo dice: una cifra creíble sin aclaración se puede tomar por un dato
   real. */

export const MES = "Octubre 2026";

/* `LABORALES` se fue en F21-T01, y conviene que quede escrito por qué.
   Tenía cuatro fichas: una real —el saldo inicial, que lo reemplaza
   `saldo-inicial.js` con el valor de `GET /api/me`— y tres inventadas:
   «Sueldo actual $1.980.000», «Vigente desde Septiembre 2026» y «Primer
   mes registrado Mayo 2026».

   El comentario de arriba afirma que «cada pantalla lo dice». Esa
   pantalla no lo decía: las tres cifras falsas se mostraban al lado de
   la cierta, sin ninguna marca, a cualquier cuenta. En una aplicación
   de plata eso no es una maqueta pendiente, es un sueldo falso
   presentado como el de la persona.

   La regla que dejó esto (`epic-wallet-ux` §6): una pieza sin dato real
   NO se muestra, o se muestra vacía diciendo qué falta, o se marca como
   maqueta con `.grafico-pendiente`. Nunca con cifras creíbles. El
   historial salarial vuelve cuando exista su endpoint (General §28). */

/* Vacía a propósito (Gustavo, 2026-10-17): las alertas son un tema de
   "Después del MVP" (roadmap) — no hay ninguna regla real todavía que
   las genere. Con datos de ejemplo acá, la campanita mostraba "4" sin
   que hubiera una sola alerta de verdad. `conectarAlertas()` ya
   esconde el globo solo cuando la lista está vacía (`contador.hidden
   = D.ALERTAS.length === 0`); no hace falta tocar nada más para que
   quede sin número hasta que exista la fase de alertas. */
export const ALERTAS = [];
