---
name: epic-wallet-ux
description: Reglas de experiencia de uso de Epic Wallet 3.1 — para quién se diseña, presupuesto de toques por tarea, primera vez y estados vacíos que enseñan, formularios, qué control es propio y qué se delega al sistema, reversibilidad en lugar de confirmaciones, vocabulario, gráficos legibles en 390 px y ayuda en contexto. Cargar SIEMPRE junto con `epic-wallet-ui` antes de tocar un recorrido, un formulario, un control de selección, un estado vacío, un texto de interfaz o un gráfico. `epic-wallet-ui` dice cómo se ve una pieza; esto dice si la pieza tiene que estar ahí.
---

# Epic Wallet 3.1 · Experiencia de uso

**Qué es esto.** La otra mitad de `epic-wallet-ui`. Esa skill dice **cómo se ve**
una pieza —relieve, tokens, tipografía—. Esta dice **si la pieza tiene que estar
ahí, cuántos toques cuesta llegar y qué entiende alguien que no la construyó.**

**Las dos se cargan juntas.** Una pantalla puede cumplir cada token de
`epic-wallet-ui` y ser igual inusable: eso es exactamente lo que pasó hasta
F20-T23. La belleza se verificaba; el uso no se verificaba contra nada.

**De dónde sale.** Del pedido de Gustavo del 2026-12-05 —«si uno no sabe cómo
usar la aplicación, es muy difícil de entenderla»— y de la auditoría que quedó
escrita en `documentacion/06_Mejoras_de_Experiencia.md`. Las prácticas son las de
siempre (Nielsen, WCAG 2.2, las guías de iOS y Android sobre controles nativos,
la skill `dataviz` para los gráficos); lo que es de este proyecto es **a qué
escala se aplican**: pocos usuarios conocidos, un teléfono, plata real.

**Documentos que mandan por encima de esto:** `01_Documento_General.md` (reglas
financieras), `02_Documento_Tecnico.md`, `03_Roadmap.md` (las tareas) y
`epic-wallet-ui` (la forma). Si algo de acá contradice una regla financiera,
gana la regla.

---

## 0 · Para quién se diseña

**No para Gustavo.** Gustavo ya sabe dónde está todo: construyó la aplicación
mirándola nacer. Los que la van a usar son **Nélida, Diego, Sergio y quien
venga**, que abren una pantalla con veintiuna categorías y cinco tarjetas y no
tienen a nadie al lado.

La prueba de cada pantalla nueva es una sola pregunta:

> **¿Alguien que nunca vio esta aplicación sabe qué hacer acá sin que se lo
> expliquen?**

Si la respuesta necesita un «es que en realidad…», la pantalla está mal, no la
persona.

**Corolario que cuesta aceptar.** Un pedido de Gustavo sobre una pantalla
—«sacale el margen», «ponelo más chico»— es su gusto sobre lo que él ya entiende.
Vale, y se hace. Pero **no prueba que la pantalla se entienda**: eso sólo lo
prueba alguien que la ve por primera vez. Las dos cosas se anotan por separado.

---

## 1 · Las seis reglas que no se negocian

1. **Reconocer, no recordar.** Lo que se puede elegir de una lista no se escribe
   de memoria, y lo que ya se sabe no se vuelve a preguntar. La aplicación
   conoce el mes, la fecha, la última categoría usada y el tipo más frecuente:
   si los pregunta en blanco, está haciendo trabajar a la persona para
   ahorrarse una línea de código.
2. **Nunca un número inventado en una pantalla con datos reales.** Ni de muestra,
   ni de maqueta, ni «hasta que llegue el endpoint». Una cifra creíble sin
   aclaración **es** un dato para quien la lee, y en una aplicación de plata eso
   no es un detalle estético: es información falsa. Si la pieza no tiene dato
   real, la pieza no se muestra (§6).
3. **Ningún nombre, inicial ni dato de una persona escrito en el código.** Sale
   del perfil de la sesión o no sale. Es la regla 9 de `epic-wallet-ui`, repetida
   acá porque su daño es de experiencia: el usuario nuevo ve las iniciales de
   otro y entiende que entró a la cuenta ajena.
4. **La aplicación no usa diálogos del sistema.** `confirm`, `alert`, `prompt`,
   el desplegable nativo de un `select` y el calendario nativo de un
   `type="date"` son pantallas de Android o de iOS, no de Epic Wallet: rompen la
   única cosa que la aplicación tiene para que se sienta propia. Las dos
   excepciones están en §5.
5. **Lo destructivo se deshace, no se confirma.** Ver §7.
6. **Un concepto, una palabra, en toda la aplicación.** Ver §8.

---

## 2 · El presupuesto de toques

Toda tarea tiene un presupuesto. **Se cuenta en toques desde la pantalla de
inicio, con la aplicación recién abierta**, y se cuenta a mano, tocando el
teléfono — no se estima leyendo el código.

| Tarea | Presupuesto | Por qué ése |
|---|---|---|
| Cargar un gasto común | **4** | es lo que se hace cien veces por mes (criterio de F04-T09) |
| Cargar un ingreso | 5 | el tipo cambia, el resto es igual |
| Ver en qué se fue la plata del mes | 1 | está en el inicio o no está |
| Corregir el importe de un movimiento de hoy | 4 | el error se descubre al toque de haberlo cometido |
| Crear una categoría | **4** | hoy son 6 y es el pedido explícito de Gustavo |
| Poner el vencimiento de un ítem | 4 | |
| Cambiar de mes | 1 | |
| Entrar a una sección cualquiera | 2 | la barra o la hoja «Más» |

Tres reglas para gastarlo:

- **La tarea frecuente no se mete en Ajustes.** Ajustes es para lo que se toca
  una vez. Si algo se hace seguido, va donde se lo necesita.
- **Crear algo se puede hacer desde donde hace falta.** Si al cargar un gasto no
  existe la categoría, se crea **ahí**, sin perder lo escrito ni salir de la
  hoja. Mandar a la persona a Ajustes y que vuelva a empezar es el camino más
  corto a que deje de usar la aplicación.
- **Un toque que no lleva a ninguna parte cuenta igual.** Abrir «Más» para
  descubrir qué hay adentro son dos toques que la persona pagó por no saber.

---

## 3 · La primera vez

Una cuenta nueva tiene veintiuna categorías, un mes, cero movimientos y cero
inversiones. **Eso no es un error, es el 100% de lo que ve un usuario nuevo**, y
hasta hoy no está diseñado.

- **El estado vacío enseña, no informa.** «Sin gastos este mes» describe. «Cargá
  tu primer gasto con el botón +» enseña y además **trae el botón**. Todo estado
  vacío de una pantalla donde se puede hacer algo lleva su acción adentro.
- **El primer recorrido es una sola cosa por vez.** No un tour de seis pantallas:
  una tarjeta en el inicio que dice qué hacer primero, y que **desaparece sola**
  cuando ya se hizo. Nada que haya que cerrar a mano para siempre.
- **Lo que la aplicación necesita que se configure, lo pide cuando lo necesita.**
  El saldo inicial no se pide al registrarse: se pide la primera vez que el
  patrimonio tendría que dar un número y no da. Pedir todo al principio es la
  forma más rápida de perder a alguien antes de que vea para qué sirve.
- **El nombre se pide en el registro.** Es el único dato que la interfaz usa de
  entrada (el saludo, las iniciales) y pedirlo después significa que la primera
  pantalla está mal de arranque.

---

## 4 · Formularios

- **Todo campo que se puede adivinar viene puesto.** Hoy: tipo «Egreso» y fecha
  de hoy. Falta: la categoría más usada de ese tipo.
- **El campo que importa recibe el foco.** En «Nuevo movimiento» es el importe.
  Que la persona tenga que tocarlo para empezar a escribir es un toque regalado.
- **El teclado correcto, y en el teléfono eso se verifica mirando:**
  `inputmode="numeric"` para importes, `type="email"` + `autocomplete` en el
  acceso. Un campo de 16 px mínimo, o iOS hace zoom y corre la pantalla.
- **Se valida al salir del campo, no al tipear la primera letra**, y el error va
  **pegado al campo que lo causó**, no sólo arriba del botón.
- **Un botón que manda algo se apaga mientras manda, y lo dice.** Ya está hecho
  (`.cargando` + `aria-busy`): vale para cada formulario nuevo.
- **Lo opcional se dice en la etiqueta** y es lo último. Si hay más de un campo
  opcional, van plegados.
- **Lo que se escribió no se pierde nunca.** Cerrar una hoja por accidente, que
  falle la red, que caduque la sesión: al volver, los campos están como estaban.

---

## 5 · Controles propios y controles del sistema

El criterio es uno: **se delega al sistema lo que el sistema hace mejor que
nosotros, y nada más.**

| Se delega | Por qué |
|---|---|
| El teclado (`inputmode`, `type`) | es el teclado de la persona y lo conoce |
| El gestor de contraseñas (`autocomplete`) | reemplazarlo rompe el llavero del teléfono |
| El scroll, la inercia, «atrás», compartir | son del sistema operativo |

| NO se delega | Con qué se reemplaza |
|---|---|
| `<select>` | **selector propio**: hoja inferior con las opciones como filas tocables de 44 px, buscador si hay más de diez, el icono de la categoría a la vista, y «+ Nueva» al final |
| `<input type="date">` | **selector propio** de día del mes en curso, con «Hoy» y «Ayer» como dos atajos: el 95% de las cargas es uno de esos dos |
| `<select>` de 31 opciones (día de vencimiento) | **rejilla de números**, que se lee de un golpe y se toca de uno |
| `confirm()` | hoja de confirmación propia, o mejor: deshacer (§7) |
| `alert()` | `toast()`, que ya existe |

**Un `select` sin `appearance: none` es peor que un `select`:** muestra la flecha
del sistema, su tipografía y sus métricas dentro de una pieza con relieve. Si por
alguna razón queda un `select` nativo, al menos tiene que estar neutralizado y
con flecha propia — pero el camino es el selector propio.

**El selector propio se escribe una vez y se usa en todos lados.** Hoy hay
`<select>` en movimientos, categoría del filtro, comparación por ítem, tipo de
inversión, día y aviso de vencimiento, y categoría del histórico: siete lugares,
un componente.

Lo que el componente propio tiene que cumplir para no ser un retroceso:
`role="listbox"` con `aria-selected`, se abre con Enter y con Espacio, se recorre
con las flechas, se cierra con Escape, la opción elegida recibe el foco al abrir,
y el foco vuelve al disparador al cerrar. Un desplegable propio sin teclado es
peor que el nativo.

---

## 6 · Datos de muestra: la regla y su única forma

**En una pantalla con datos reales no entra un dato de muestra.** No hay versión
suave de esto.

Una pieza sin dato real tiene **tres** salidas, en este orden:

1. **No se muestra.** Es la buena. Si no hay historial salarial, no hay tarjeta
   de historial salarial.
2. **Se muestra vacía, diciendo qué falta y cómo cargarlo** («Todavía no cargaste
   tu sueldo» + el botón).
3. **Se muestra como maqueta declarada**, con la marca `.grafico-pendiente` que
   ya define `epic-wallet-ui` §11.3: borde punteado, el alto real y un texto que
   dice **qué** va ahí y **en qué fase llega**. Nunca con cifras creíbles.

`datos-muestra.js` **no se importa desde ningún módulo que pinte una pantalla
con datos reales.** Ése es el límite, y es verificable con un grep.

---

## 7 · Borrar, deshacer y errores

- **Deshacer antes que confirmar.** Borrar un movimiento ejecuta y muestra
  `toast("Movimiento borrado · Deshacer")` por 6 segundos. Un `confirm` interrumpe
  cien veces para evitar un error que ocurre una, y para colmo se aprende a
  apretar «sí» sin leer.
- **Se confirma sólo lo que no se puede deshacer**, y entonces la hoja de
  confirmación **dice qué se pierde con números** («Se borran 63 movimientos de
  mayo»), nunca «¿estás seguro?».
- **Un error dice qué pasó, de quién es la culpa y cómo salir.** Nunca un callejón:
  siempre hay reintentar, volver o guardar lo escrito. Un error del servidor no se
  cuenta como «hiciste algo mal».
- **El error de red se distingue del error de datos.** «No hay internet» y «ese
  importe no se puede guardar» se resuelven distinto, y la persona tiene que saber
  cuál de los dos es.

---

## 8 · Vocabulario

**Un concepto, una palabra.** Hoy la misma cosa se llama de tres formas y eso es
la mitad de «no se entiende».

| Concepto | Palabra única | Lo que no se usa más |
|---|---|---|
| El rubro de un gasto o ingreso | **categoría** | «ítem», «rubro» |
| Un gasto o un ingreso cargado | **movimiento** | «transacción», «operación» |
| Una tenencia de la cartera | **inversión** | «posición», «activo», «símbolo» |
| El mes que se está mirando | **mes en pantalla** | «mes actual» (que es otra cosa: el de hoy) |
| Un mes cerrado con totales | **mes consolidado** | «histórico» a secas |

Y el tono: **español rioplatense, voseo, segunda persona, frases cortas.** El
texto le habla a la persona («cargá», «tocá»), nunca al sistema («se ha
registrado el movimiento»). Un texto de interfaz que necesita dos renglones para
decir qué hace un botón es un botón mal nombrado.

---

## 9 · Gráficos

Rige `epic-wallet-ui` §9 para la forma y **la skill `dataviz` para la lectura**.
Lo que esta sección agrega es lo que no entraba en ninguna de las dos:

- **Cabe en 390 px o no está.** Un gráfico que necesita 900 px de ancho en la
  pantalla principal no es un gráfico: es un gráfico escondido detrás de un
  gesto que nadie descubre. La salida no es comprimir —ilegible— sino **cambiar
  la unidad**: por semana en el teléfono, por día en una vista que se pide.
- **Un eje.** Dos escalas en un dibujo inventan una correlación que el dato no
  tiene, y es el error de gráficos más denunciado que existe. Dos magnitudes de
  órdenes distintos van en **dos dibujos apilados que comparten el eje X**, que
  es lo que se quería mostrar —el salto del día del sueldo contra la curva del
  ahorro— sin la mentira de la alineación arbitraria.
- **El gráfico nunca reemplaza los números** (ya es regla de `epic-wallet-ui`), y
  además **todo valor se puede leer sin hover**: la lista o el pie de cifras lo
  dicen. Un dato que sólo existe en un tooltip no existe en un teléfono.
- **Se puede tocar.** Barra, punto o día: un toque muestra su valor. Ya está
  hecho en el diario (`conectarLectura`); vale para cada gráfico nuevo.
- **Una escala no cambia de significado entre modos.** Si al cambiar de modo el
  eje cambia de escala, se dice en pantalla o no se cambia.

---

## 10 · Ayuda

En este orden, y el orden importa: **cada nivel existe porque el anterior no
alcanzó.**

1. **Que no haga falta.** La etiqueta correcta, el valor por defecto correcto, el
   estado vacío que enseña. Es el 80% de la ayuda y es gratis.
2. **Ayuda en contexto**, donde está la duda: la `.ghost-note` que ya usa la
   aplicación («el importe siempre se ingresa positivo»), y un botón «?» en la
   cabecera de un panel que abre **una hoja corta sobre ese panel**, no un
   manual.
3. **Un «Cómo funciona» en Ajustes**: una pantalla con las reglas que la
   aplicación da por sabidas y que nadie puede adivinar — qué es un mes
   consolidado, por qué comprar una inversión no es un gasto, por qué la tasa de
   ahorro dice N/A, cómo se apaga sola una alerta de vencimiento. Son las reglas
   del `01_Documento_General.md` traducidas a seis frases.
4. **El video, al final.** Un video no se busca, no se actualiza y no está cuando
   la duda aparece. Se graba cuando los tres niveles anteriores ya están, y sobre
   la aplicación corregida — grabarlo antes es grabar lo que hay que cambiar.

---

## 11 · Cómo se verifica

**Esto no se testea con `pytest` ni con `npm test`, y el criterio del proyecto
sigue valiendo:** si el test falla, ¿me enteré de algo que la pantalla no me
hubiera mostrado? Para experiencia, casi nunca.

Se verifica con **recorridos, en el teléfono, contando toques**:

| Recorrido | Qué se mira |
|---|---|
| Cuenta nueva, primeros cinco minutos | ¿sabe qué hacer sin ayuda? ¿aparece algún dato que no cargó? |
| Cargar un gasto | toques contados contra §2 |
| Corregir un gasto recién cargado | toques, y que no haya que buscarlo |
| Crear una categoría desde el alta | que no se pierda lo escrito |
| Poner un vencimiento | toques, y los dos selectores |
| El mes consolidado | que diga lo que es, no «no hay movimientos» |
| Sin conexión | que avise y que no pierda lo escrito |

Lo único que sí conviene que cuide una prueba automática, porque es un grep y no
una opinión:

- ningún nombre ni inicial de persona escrito en el HTML o el JS;
- `datos-muestra.js` no importado desde un módulo de pantalla real;
- ningún `confirm`, `alert` ni `prompt` en `web/src/js/`;
- ningún `<select>` ni `type="date"` nativo fuera del componente propio.

---

## 12 · Qué NO hacer

- No agregar una pantalla sin su estado de primera vez.
- No mandar a Ajustes para completar una tarea que empezó en otra pantalla.
- No usar un diálogo del sistema (§1.4).
- No mostrar una cifra que no salió del servidor (§6).
- No escribir el nombre ni las iniciales de nadie (§1.3).
- No pedir confirmación de algo que se puede deshacer (§7).
- No llamar «ítem» a una categoría (§8).
- No poner dos escalas en un gráfico (§9).
- No grabar el video antes de corregir la aplicación (§10).
- No dar por verificada una pantalla porque Gustavo la aprobó: él ya sabe cómo
  funciona (§0).
