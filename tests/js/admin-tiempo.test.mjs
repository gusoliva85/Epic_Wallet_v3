/* Las fechas en palabras del administrador · F22-T05

   Se prueba porque es el único cálculo de esta pantalla, y porque se
   equivoca de un día con una facilidad que mirar la pantalla no
   revela: hay que estar mirando justo a la hora justa.

   Lo que se fija acá es que todo se cuente contra el día de Buenos
   Aires. A las 22 de Argentina, en UTC ya es mañana: si «hoy» se
   calculara en UTC, un movimiento cargado hace diez minutos diría
   «ayer». */

import { strict as assert } from "node:assert";
import { test } from "node:test";

const { enPalabras, conHora, corta, mesCorto, haceHoras, diasAtras, aFecha, soloHora } =
  await import(new URL("../../web-admin/src/js/tiempo.js", import.meta.url).href);

// 6 de diciembre de 2026, 12:00 de Buenos Aires (15:00 UTC).
const AHORA = new Date("2026-12-06T15:00:00Z");

test("hoy, ayer y los días contados", () => {
  assert.equal(enPalabras("2026-12-06T13:00:00Z", AHORA), "hoy");
  assert.equal(enPalabras("2026-12-05T13:00:00Z", AHORA), "ayer");
  assert.equal(enPalabras("2026-11-25T13:00:00Z", AHORA), "hace 11 días");
});

test("pasados 30 días se vuelve a la fecha", () => {
  // «hace 47 días» no le dice nada a nadie; «20 oct» sí.
  assert.equal(enPalabras("2026-10-20T13:00:00Z", AHORA), "20 oct");
});

test("otro año lleva el año", () => {
  assert.ok(enPalabras("2025-10-20T13:00:00Z", AHORA).includes("2025"));
});

test("una fecha sola no se corre un día", () => {
  // `new Date("2026-12-06")` es medianoche UTC, que en Argentina es
  // el 5 a las 21. Sin el mediodía que pone `aFecha`, esto diría
  // «ayer».
  assert.equal(enPalabras("2026-12-06", AHORA), "hoy");
  assert.equal(enPalabras("2026-12-05", AHORA), "ayer");
});

test("el día se cuenta en Buenos Aires y no en UTC", () => {
  // 22:30 del 6 en Argentina = 01:30 del 7 en UTC.
  const tarde = new Date("2026-12-07T01:30:00Z");
  assert.equal(enPalabras("2026-12-06T23:00:00Z", tarde), "hoy");
});

test("sin fecha no se inventa ninguna", () => {
  assert.equal(enPalabras(null, AHORA), "—");
  assert.equal(enPalabras(undefined, AHORA), "—");
  assert.equal(aFecha("cualquier cosa"), null);
  assert.equal(conHora(null, AHORA), "nunca");
});

test("la hora se pega sólo cuando fue hoy o ayer", () => {
  assert.ok(conHora("2026-12-06T12:14:00Z", AHORA).startsWith("hoy, "));
  assert.ok(conHora("2026-12-05T12:14:00Z", AHORA).startsWith("ayer, "));
  assert.equal(conHora("2026-11-25T13:00:00Z", AHORA), "hace 11 días");
});

test("diasAtras cuenta días de calendario, no de 24 horas", () => {
  // Las 23:50 de ayer y las 00:10 de hoy son 20 minutos, y un día.
  const hoyTemprano = new Date("2026-12-06T03:10:00Z"); // 00:10 en AR
  assert.equal(diasAtras(aFecha("2026-12-06T02:50:00Z"), hoyTemprano), 1); // 23:50 del 5 en AR
});

test("la fecha corta y el mes del gráfico", () => {
  assert.equal(corta("2026-10-11T12:00:00Z"), "11 oct");
  assert.equal(mesCorto("2026-11"), "nov");
});

test("el respaldo en palabras", () => {
  assert.equal(haceHoras(2.1), "hace 2 h");
  assert.equal(haceHoras(0.5), "hace 30 min");
  assert.equal(haceHoras(0.001), "hace 1 min");
  assert.equal(haceHoras(72), "hace 3 días");
  assert.equal(haceHoras(null), "sin dato");
});

test("la hora va de 0 a 23 y sin «a. m.»", () => {
  // `es-AR` devuelve «09:14 a. m.» si no se le dice lo contrario, y
  // eso debajo de un «hoy» es ruido.
  assert.equal(soloHora("2026-12-06T12:14:00Z"), "09:14");
  assert.equal(soloHora("2026-12-06T23:05:00Z"), "20:05");
  assert.equal(soloHora(null), "—");
});
