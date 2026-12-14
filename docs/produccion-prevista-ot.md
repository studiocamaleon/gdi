# Producción prevista en Nueva orden de trabajo

## La decisión que tiene que poder tomar ventas

Antes de comprometer una entrega, el vendedor necesita saber qué va a fabricar el taller, qué recursos requiere y cuánto margen queda. Antes de esta etapa, la ficha ya calculaba la fecha sugerida. La pestaña Producción podía quedar vacía o limitarse a la elección de operadores. El detalle del producto mostraba la receta y Costos agrupaba minutos por centro de costo. Faltaba relacionar esa información con la agenda del taller.

La nueva vista se usa mientras se arma la orden o el presupuesto y al abrir un borrador. En una OT emitida sigue vigente el seguimiento real de producción, incluido el caso de control manual.

## Cómo leer la pestaña

- **Trabajo en taller** suma la duración de las operaciones internas activas. Sirve para dimensionar la carga. Un paso de 30 minutos con dos operarios sigue durando 30 minutos.
- **Fin de producción** es el final del último producto que necesita taller o proveedor. Se muestra cuando el motor tiene una previsión para todos. La fecha de entrega puede ser posterior por el margen de cada producto o por el compromiso elegido. La ficha conserva las fechas manuales.
- **Mayor espera** identifica la estación cuyo paso espera más desde que puede empezar hasta que encuentra lugar. Incluye noches, días sin actividad y disponibilidad de recursos. Una espera larga puede deberse al cierre del turno. Por sí sola no prueba saturación ni identifica el camino crítico.
- **Carga por estación** ordena las estaciones por minutos de esta orden. Las barras comparan cada carga con la mayor. La cola cuenta pasos abiertos de otras órdenes, incluidos los que todavía dependen de un paso previo. La cantidad de pasos en cola no equivale a minutos de espera.
- **Recorridos por producto** permite alternar entre ruta y lista. Cada momento agrupa ramas que pueden avanzar en paralelo según sus dependencias. Dos ramas que compiten por el mismo recurso pueden ejecutarse en horarios distintos.
- **Detalle del tiempo** muestra el desglose cotizado cuando sus bloques concuerdan con la duración del paso. Cuando existen tramos programados, diferencia la atención del operario, la máquina atendida, la máquina autónoma y la atención sin verificar. Son dos formas de explicar la misma operación.
- **Antes de emitir** permite saltar al tiempo del taller y a los avisos de producción. Desde cada recorrido se puede volver al producto. Las advertencias de producción son informativas y se mantienen las validaciones de emisión existentes.

## Qué aporta cada parte del sistema

| Origen | Información que se reutiliza | Decisión de implementación |
| --- | --- | --- |
| Cotización guardada o recién calculada | Pasos activos, alternativas, opcionales, niveles, equipo, plazos, fases, componentes y notas del producto | Mostrar la configuración que se cotizó. Cambiar la configuración desde Productos para que se vuelva a cotizar. |
| [Proyección de la receta](../src/lib/eta-cotizacion.ts) | Dependencias, nodos omitidos, etapas compuestas y operaciones compartidas entre piezas | Construir una sola receta para el gráfico y la simulación. Conservar la estación elegida a mano en trabajos a medida. |
| [Costos](../src/lib/costos-orden.ts) | Atribución de minutos y cargos a los centros que los tarifan | Mantener separada la lectura financiera. Una preparación puede estar tarifada en otro centro y ya estar incluida en la duración de la operación. |
| [Previsión de materiales](../src/lib/prevision-materiales.ts) | Disponibilidad y fecha de reposición cuando el plan incluye esta función | Mantener visibles los pasos aunque el abastecimiento impida estimar una fecha. Si la función está deshabilitada, se puede calcular la capacidad sin afirmar disponibilidad de stock. |
| [Motor de producción](../src/lib/flujo-produccion.ts) | Cola, calendarios, feriados, máquinas, personal, precedencias, separaciones y mediana histórica por familia | Recuperar los horarios de los productos nuevos en la misma simulación de la fecha. Evitar calcular otra agenda al abrir la pestaña. |
| [Planificación](../src/lib/planificacion-geometria.ts) | Tramos de atención del personal y de funcionamiento autónomo | Usar el mismo resumen de fases. La separación posterior de la estación se muestra aparte del tiempo cotizado. |
| [Fechas](../src/lib/eta-fechas.ts) | Fecha del taller, margen por producto y fecha sugerida | Comparar la previsión con la entrega elegida. Para entregas divididas, remitir al detalle de los lotes. |

La simulación se ejecuta en segundo plano con el reloj y la zona del taller. Al cambiar la receta o renovarse el contexto se descartan los horarios anteriores. La pestaña no reserva turnos, modifica precios ni crea órdenes. Los nombres de los operadores se muestran únicamente con el permiso y la función de asignación. La carga por estación muestra cantidades en cola. En la comparación avanzada, los usuarios con permiso para ver Planificación también pueden consultar los números de las OT afectadas y los cambios de horario.

## Ejemplo reproducible con datos ficticios

Una orden inicia a las 09:00. El diseño ocupa 15 minutos. Después se pueden imprimir el frente durante 45 minutos y cortar el soporte durante 30 minutos al mismo tiempo. El montaje requiere ambos y ocupa 20 minutos.

| Indicador | Resultado |
| --- | --- |
| Trabajo interno | 15 + 45 + 30 + 20 = 110 minutos |
| Tiempo transcurrido sin cola | 15 + 45 + 20 = 80 minutos |
| Fin sin cola | 10:20 |
| Fin con 35 minutos previos de cola en Diseño y los demás recursos libres | 10:55 |

Si la impresión incluye 35 minutos de máquina autónoma, 5 de preparación, 2 de limpieza y 3 de traslado, el paso sigue ocupando 45 minutos. El personal interviene durante 10 de ellos. Los casos están en las [pruebas de Producción](../src/components/comercial/produccion-prevista.test.tsx) y las [pruebas de la ficha](../src/components/comercial/propuesta-emision-navegacion.test.tsx).

## Planificación avanzada en Nueva OT y borradores

En **Producción → Planificación avanzada**, elegí si querés simular desde hoy o desde una fecha posterior. Si hay varios productos, podés dar prioridad a uno o a toda la orden. Pulsá **Comparar escenarios** y seleccioná una tarjeta para revisar el efecto en cada entrega. Los productos listos en mostrador quedan fuera de la carga.

| Alternativa | Qué cambia |
| --- | --- |
| Prioridad normal | Compite con el criterio habitual de la previsión de ventas. |
| Con prioridad | Gana el desempate por un mismo horario disponible. Conserva los pasos en curso, las reservas, la reposición de materiales y las esperas de la distribución elegida. Si hay una operación compartida, también da prioridad a los productos de los que depende. |
| Al final de la cola | Espera a que se liberen la estación y los recursos compartidos según la simulación inicial. Después vuelve a medir el impacto. |

La tarjeta destaca la última fecha sugerida, con el margen de cada producto y los días no laborables. El fin de fabricación se muestra aparte. Los tiempos entre escenarios incluyen las horas fuera de turno. El panel no cambia la fecha escrita por el vendedor, no modifica la agenda y no reserva capacidad. Si cambian los datos o se actualiza la carga del taller, volvé a comparar.

**Cuello de botella probable.** El motor compara la misma receta con el taller libre y con su carga actual. Si la orden termina después, recorre las dependencias desde el último paso y busca la mayor espera adicional en esa rama. La demora final puede ser distinta de la espera de una estación porque hay tareas paralelas y cambios de turno. La comparación se omite cuando el plan incluye una espera deliberada al final de la cola.

**Impacto sobre otras órdenes.** La referencia es la agenda sin la nueva OT. Un paso puede retrasarse sin afectar una entrega. Se agrupan los componentes de cada producto o lote y se distinguen demoras, pérdidas de margen, nuevos atrasos y compromisos que ya estaban atrasados. El número de OT se cuenta una vez por orden. El detalle requiere permiso para ver Planificación. Una previsión parcial o una entrega sin comparación exige revisar el taller.

**Entregas parciales.** En Productos, abrí **Distribuir entregas**, definí cantidades y fechas y elegí una alternativa vigente. La comparación usa los tiempos medidos en cada tanda, sus preparaciones y dependencias. Cada entrega termina cuando se completa su última operación necesaria. Para cambiar las cantidades o compromisos, volvé al producto. Las alternativas que requieren reprogramar otras órdenes se revisan en Distribuir entregas.

Ejemplo de las [pruebas del simulador](../src/lib/escenarios-ot.test.ts) con una estación de 09:00 a 18:00 y margen cero. Ya hay una OT de ocho horas para hoy y entra otra de dos horas. Con prioridad normal, la nueva termina mañana a las 10:00. Si se la prioriza, termina hoy a las 11:00 y la anterior pasa a mañana a las 10:00. Esto genera un nuevo atraso. Si la operación anterior ya empezó, se mantiene en curso.

## Límites y próximas mejoras

1. **Alcance de la comparación.** Requiere las capacidades de previsión de entrega y planificación avanzada. Compara prioridades y horarios con la ruta elegida. Un cambio de material, máquina o proceso requiere volver a configurar el producto.
2. **Datos de lotes.** Un plan vencido, editado o con operaciones incompletas necesita revisión. El simulador evita combinar una distribución con un lote de trabajo compartido o con una asignación manual de personal incompatible.
3. **Calidad de los datos.** Sin una duración explícita el motor puede recurrir a la mediana de la familia. Un cero explícito se conserva. Para operaciones sin datos suficientes, estaciones ambiguas, máquinas faltantes o proveedores sin plazo, la ficha indica qué revisar. El nombre del proveedor depende de la información disponible en la cotización.
4. **Trabajos a medida.** El recorrido aprovecha la estación manual y los tiempos existentes. El cálculo de superficie y aprovechamiento sigue siendo una mejora independiente. Requiere medidas, cantidad de piezas y material compatible para que el motor resuelva el consumo antes de planificar.
