/* Qué icono le toca a cada categoría · F20-T10
   Referencia: 02_Documento_Tecnico.md §12.4 · mockup 09, forma A

   Las categorías las escribe cada persona, así que no hay forma de
   saber de antemano cómo se llaman. Lo que hay es un diccionario de
   PALABRAS: si el nombre de la categoría contiene alguna, se usa su
   icono. Si no coincide con ninguna, la fila sigue mostrando las
   iniciales, como hasta F20-T09 — nunca queda un hueco vacío.

   POR QUE ACA Y NO EN LA BASE DE DATOS. Elegir el icono a mano por
   categoría es más preciso, pero es una columna nueva, un endpoint y
   una pantalla de Ajustes. Con el diccionario, agregar un caso que
   falló cuesta una línea y no cuesta una migración. Si algún día hace
   falta elegirlo a mano, esto se vuelve el valor por defecto de esa
   columna y no se tira nada.

   EL ICONO NO VIENE DEL SERVIDOR, y eso es lo que lo hace seguro: lo
   que llega de la API es el NOMBRE de la categoría, y lo único que
   sale de acá es una clave de este archivo, que después `icono()`
   vuelve a validar contra su propia lista. Un nombre raro no puede
   inyectar nada: lo peor que pasa es que no coincida y queden las
   iniciales. */

/** Normaliza para comparar: sin mayúsculas, sin acentos y sin eñes.
 *
 * `normalize("NFD")` separa cada letra de su tilde y el reemplazo
 * borra las tildes sueltas, así «Verdulería» y «VERDULERIA» son lo
 * mismo. La eñe se trata aparte porque al descomponerla queda una `n`
 * con tilde: sin esto, «Niños» y «Ninos» no coincidirían. */
function normalizar(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

/* Las palabras de cada icono, en orden de prioridad: gana la primera
   que aparece en el nombre.

   EL ORDEN IMPORTA Y HAY CASOS QUE LO NECESITAN. "Tarjeta de crédito"
   lleva tarjeta, no crédito; "gas" está después de "gasto" y de
   "gaseosa" porque es la palabra más corta de la lista y aparece
   adentro de las otras dos. Al agregar una palabra nueva, pensar
   dónde va, no sólo cuál es. */
const PALABRAS = [
  // --- servicios y vivienda ---
  ["alquiler", ["alquiler", "renta mensual"]],
  ["edificio", ["expensa", "consorcio", "administracion"]],
  ["luz", ["luz", "edenor", "edesur", "electricidad", "epec", "edelap"]],
  ["impuesto", ["abl", "impuesto", "rentas", "arba", "afip", "monotributo", "patente", "inmobiliario"]],
  ["telefono", ["telefono", "celular", "twenty", "claro", "movistar", "personal", "internet", "fibertel", "wifi", "flow"]],

  // --- comida ---
  ["delivery", ["delivery", "pedidos ya", "pedidosya", "rappi"]],
  ["carne", ["carnicer", "carne"]],
  ["pollo", ["polleria", "pollo"]],
  ["verduleria", ["verduler", "fruter", "verdura", "fruta"]],
  ["supermercado", ["super", "mercado", "almacen", "coto", "carrefour", "jumbo", "disco", "vea", "chino"]],
  ["restaurante", ["restaur", "resto", "bar", "cafe", "cafeteria", "panaderia", "heladeria"]],
  ["mercaderia", ["mercader", "insumo", "stock", "compras"]],

  // --- transporte ---
  ["nafta", ["nafta", "combustible", "gasoil", "ypf", "shell", "axion", "puma"]],
  ["transporte", ["transporte", "sube", "colectivo", "subte", "tren", "taxi", "uber", "cabify", "peaje", "cochera", "estacionamiento", "auto", "seguro del auto"]],

  // --- vida ---
  ["ropa", ["ropa", "indumentaria", "calzado", "zapatilla", "zapato"]],
  ["facultad", ["facultad", "universidad", "davinci", "da vinci", "colegio", "escuela", "curso", "capacitacion", "educacion"]],
  ["salud", ["salud", "farmacia", "medic", "obra social", "osde", "swiss", "galeno", "prepaga", "dentista", "oculista"]],
  ["familia", ["mama", "papa", "familia", "hijo", "hija", "abuela", "abuelo", "regalo"]],

  // --- plata ---
  ["tarjeta", ["tarjeta", "visa", "master", "amex", "credito", "naranja"]],
  ["sueldo", ["sueldo", "salario", "honorario", "aguinaldo", "ingreso", "freelance"]],

  /* `gas` va último de los servicios por ser la palabra más corta:
     aparece dentro de "gasto", "gaseosa" y "gasoil", que ya se
     resolvieron arriba. */
  ["gas", ["gas", "metrogas", "naturgy", "camuzzi", "garrafa"]],
];

/**
 * El nombre del icono para una categoría, o `null` si no hay ninguno
 * que le quede — en ese caso la fila muestra las iniciales.
 *
 * @param {string} nombre el nombre de la categoría, tal como lo
 *   escribió la persona
 * @returns {string | null} una clave de `iconos.js`
 */
export function iconoDeCategoria(nombre) {
  const limpio = normalizar(nombre);
  if (!limpio) return null;

  for (const [icono, palabras] of PALABRAS) {
    if (palabras.some((p) => limpio.includes(p))) return icono;
  }
  return null;
}

/** Se exporta sólo para las pruebas: así se puede verificar que el
 * diccionario no nombre un icono que no existe. */
export const ICONOS_DEL_DICCIONARIO = Object.freeze(PALABRAS.map(([i]) => i));
