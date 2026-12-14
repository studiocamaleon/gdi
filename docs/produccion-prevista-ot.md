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

La simulación se ejecuta en segundo plano con el reloj y la zona del taller. Al cambiar la receta o renovarse el contexto se descartan los horarios anteriores. La pestaña no reserva turnos, modifica precios ni crea órdenes. Los nombres de los operadores se muestran únicamente con el permiso y la función de asignación. Las otras órdenes se representan mediante cantidades en cola.

## Ejemplo reproducible con datos ficticios

Una orden inicia a las 09:00. El diseño ocupa 15 minutos. Después se pueden imprimir el frente durante 45 minutos y cortar el soporte durante 30 minutos al mismo tiempo. El montaje requiere ambos y ocupa 20 minutos.

| Indicador | Resultado |
| --- | --- |
| Trabajo interno | 15 + 45 + 30 + 20 = 110 minutos |
| Tiempo transcurrido sin cola | 15 + 45 + 20 = 80 minutos |
| Fin sin cola | 10:20 |
| Fin con 35 minutos previos de cola en Diseño y los demás recursos libres | 10:55 |

Si la impresión incluye 35 minutos de máquina autónoma, 5 de preparación, 2 de limpieza y 3 de traslado, el paso sigue ocupando 45 minutos. El personal interviene durante 10 de ellos. Los casos están en las [pruebas de Producción](../src/components/comercial/produccion-prevista.test.tsx) y las [pruebas de la ficha](../src/components/comercial/propuesta-emision-navegacion.test.tsx).

## Límites y próximas mejoras

1. **Explicar el atraso.** La información disponible permite ubicar la mayor espera. Para recomendar cambios de recurso o prioridad habría que comparar escenarios y medir cuánto cambia la fecha final sin comprometer otras OT.
2. **Lotes y entregas parciales.** La simulación comercial toma el producto completo. Para dar una hora por lote hace falta distribuir la carga y definir qué preparaciones se comparten. Dividir todos los minutos por cantidad sería impreciso.
3. **Calidad de los datos.** Sin una duración explícita el motor puede recurrir a la mediana de la familia. Un cero explícito se conserva. Para operaciones sin datos suficientes, estaciones ambiguas, máquinas faltantes o proveedores sin plazo, la ficha indica qué revisar. El nombre del proveedor depende de la información disponible en la cotización.
4. **Trabajos a medida.** El recorrido aprovecha la estación manual y los tiempos existentes. El cálculo de superficie y aprovechamiento sigue siendo una mejora independiente. Requiere medidas, cantidad de piezas y material compatible para que el motor resuelva el consumo antes de planificar.
