# Materiales y aprovechamiento en Nueva orden de trabajo

## Qué puede decidir el vendedor

Al armar una orden, un presupuesto o un borrador, **Materiales** muestra qué soporte necesita el taller, qué productos lo piden y cómo se distribuyen las piezas. Cuando la empresa usa previsión de inventario también muestra las reservas, el saldo libre, los faltantes y las fechas previstas de reposición. En una orden emitida se conserva el seguimiento de inventario de esa orden.

La decisión comercial, la de compra y la de producción usan cantidades distintas. Por ejemplo, dos piezas de 600 × 1.000 mm suman 1,2 m² netos. Si entran en una placa de 1 × 2 m, el taller necesita una placa, el acomodo ocupa el 60 % y quedan 0,8 m² sin ocupar. Parte de esa superficie puede corresponder a márgenes o recortes aprovechables. Para conocer la merma real hace falta registrar qué pasó en taller.

## Qué información aportan los motores

| Origen | Cálculo disponible | Cómo se usa |
| --- | --- | --- |
| [Cotización](../apps/api/src/ordenes-trabajo/materiales-cotizacion.proyeccion.ts) | Recorre pasos activos, componentes fabricados y lotes de producción compartidos. | Proyecta los ítems actuales del borrador. La consulta de disponibilidad y el detalle de materiales parten de las mismas necesidades. |
| [Materiales de la orden](../apps/api/src/ordenes-trabajo/materiales-orden.proyeccion.ts) | Distingue material, consumible y desgaste. Convierte las cantidades usando las equivalencias guardadas. Identifica pliegos comprados, merma operativa y soportes reutilizados. | Agrupa por variante y conserva producto, paso, cantidad de origen y cantidad de stock. El lote operativo se cuenta una vez. Las unidades que no se pueden convertir quedan por revisar. |
| [Estrategias de costo](../apps/api/src/productos-servicios/nesting/costing/strategies) | El catálogo puede costear por superficie exacta, tramos de placa, longitud consumida o unidades. | Se mantiene el cálculo del catálogo. Cuando el motor costeó directamente el acomodo, inventario toma el soporte físico completo con la merma configurada. Un importe aislado no permite deducir esa cantidad. |
| [Aprovechamiento](../src/lib/aprovechamiento-orden.ts) y [visor](../src/components/nesting/nesting-viewer.tsx) | El plano conserva soportes, posiciones y dimensiones. El visor ya interpreta contornos y huecos de las piezas. | La ficha reutiliza esos planos, incluidos los consolidados, y distingue área de piezas, área sin ocupar y desperdicio incluido en el costo cuando está disponible. En una imposición que sólo guarda un pliego patrón, el porcentaje se refiere al patrón. La última hoja puede estar incompleta. |
| [Previsión de inventario](../apps/api/src/inventario/prevision-materiales.service.ts) | Descuenta reservas por ubicación activa y compromisos previos sobre las compras pendientes. Considera fechas confirmadas, estimadas y plazos de proveedores. | Lo reservado ya está descontado del saldo libre. Un faltante puede tener cobertura en camino. La consulta previa por sí sola no reserva ni genera compras. |
| [Fecha de entrega](../src/lib/prevision-materiales.ts) | El motor de taller espera el abastecimiento de la orden completa desde el día siguiente a la recepción y aplica la agenda y capacidad del taller. | El resumen advierte si la reposición coincide con una entrega o llega después, aunque la fecha final de la OT sea posterior. Se revisa también la primera entrega de cada distribución elegida. Si falta una fecha de abastecimiento se pide confirmación. Se mantienen los compromisos ingresados. |

Con los permisos de consulta de materiales, la geometría y los consumos cotizados se pueden revisar aun si el plan no incluye previsión de stock. Un trabajo anterior que sólo tiene importes conserva ese historial. Para obtener una necesidad de inventario hay que editarlo y vincular la variante.

## Trabajo a medida

1. Elegir **m²** o **unidad** y pulsar **Calcular por medidas**. Ingresar ancho y alto en mm y cantidad de piezas de cada tamaño. El sistema suma el área antes de redondear el total comercial a dos decimales. En unidades usa el total de piezas.
2. Para calcular aprovechamiento, elegir una variante activa con dimensiones y el paso de producción que la consume. Definir margen por lado, separación y permiso de giro de 90°. El giro empieza desactivado para respetar la orientación.
3. Pulsar **Revisar cálculo**. El servidor verifica empresa, acceso a inventario, vigencia de la variante, dimensiones, conversión de unidades, precio y tipo de cambio. Usa [el algoritmo de placa](../apps/api/src/productos-servicios/nesting/algorithms/grid-2d-multi.ts) o [el de rollo](../apps/api/src/productos-servicios/nesting/algorithms/shelf-rollo.ts). Para papel cortado consulta también el pliego de origen.
4. En **Costo total** el importe debe cubrir horas y soporte. En **Desglosar costos** se suma el soporte calculado y se cargan aparte los insumos adicionales. La venta conserva el precio pactado. Si se venía cargando el mismo soporte como importe manual hay que quitar ese importe al vincularlo.
5. Agregar el trabajo y abrir **Materiales** para ver el plano y revisar disponibilidad. Al guardar se recalcula y se verifica que coincida con la revisión aceptada. Al emitir rige la política de reservas configurada.

En trabajos a medida se consideran hojas o placas completas y el largo consumido a todo el ancho del rollo. Con un rollo de 1,5 m de ancho, dos piezas de 600 × 1.000 mm y margen de 10 mm por lado, el consumo es 1,02 m lineales, equivalente a 1,53 m². A USD 2 por m² y un cambio ficticio de ARS 1.000 por dólar el soporte cuesta ARS 3.060.

Se admiten hasta 40 medidas por trabajo y hasta 500 piezas para calcular un acomodo interactivo. Para calcular sólo el área se puede superar esa cantidad de piezas. Se vincula un soporte principal por trabajo. El sistema pide dividir el pedido si supera el largo conocido de un rollo. Los importes libres adicionales siguen siendo estimaciones económicas.

## Cuándo conviene compartir material

**Simular juntos** compara productos con la misma variante, formato, familia de paso, recursos, caras, márgenes, separación y giro compatibles. Requiere piezas rectangulares explícitas. Se excluyen, entre otros, los patrones de imposición, los panelizados, los lotes ya consolidados, las distribuciones de entrega y los planos vectoriales vinculados. El resultado es una alternativa geométrica. El vendedor debe verificar orientación, terminaciones y fechas con el taller.

Dos carteles de 450 × 900 mm sobre placas de 1 × 1 m, con 10 mm de margen y 5 mm de separación, ocupan el 40,5 % de cada placa por separado. Juntos entran en una placa al 81 %. La necesidad de la orden sigue siendo dos placas mientras los trabajos se produzcan por separado.

## Aplicar el aprovechamiento en una OT

En **Nueva orden → Materiales**, elegí **Simular juntos** y revisá el plano, las piezas de cada producto, el costo asignado y los minutos de taller. Con acceso a materiales y márgenes, y el tablero habilitado, **Aplicar aprovechamiento** actualiza la previsión de stock, Producción, Costos y Rentabilidad. La venta se conserva. En el ejemplo anterior se necesita una placa. La reserva depende de la política de Inventario y recién puede generarse al emitir.

- Cada producto puede participar en una agrupación por vez. Se pueden aplicar otros grupos independientes en la misma orden. La numeración P1, P2 y siguientes identifica los productos del plano.
- Las horas manuales se respetan. Con preparación automática de máquina se toma una preparación y una limpieza, conservando las corridas. Se reparte por superficie útil con el mismo criterio de redondeo de los productos compuestos.
- La comparación permanece disponible si el costo individual no es reproducible. Para aplicar se necesitan una mejora de costo comprobable, el mismo recurso, variante, perfil, color, tintas, caras, formato, tarifa, margen y giro compatibles. Quedan fuera los trabajos a costo total libre, los cortes vinculados, los pliegos derivados y los pasos con operaciones internas, entregas distintas o personal ya asignado.
- **Deshacer agrupación** recupera los valores individuales antes de emitir. Para un borrador guardado, entrá en edición. Una recotización, un cambio de cantidad, una entrega manual diferente o una asignación invalidan el grupo afectado. Al emitir se fija el plano de taller.
- En el tablero, **Plano compartido** identifica las piezas. Una operación espera los requisitos de todos los participantes, registra una sola vez el tiempo y permite que cada producto siga con su terminación.

### Cómo se comprueba

La ficha envía las posiciones de los productos, los pasos seleccionados y una huella del cálculo. [La API](../apps/api/src/ordenes-trabajo/lote-orden.persistencia.ts) reconstruye el plan con las cotizaciones de la empresa y bloquea sus versiones al guardar. El [cálculo común](../apps/api/src/ordenes-trabajo/lote-orden.ts) fija el resultado en la trazabilidad de cada línea de la OT y conserva intacta la cotización original. Inventario distingue el lote de orden del lote interno de un compuesto. El taller comparte la lógica de precedencias y ejecución de los compuestos.

Las [pruebas de la ficha](../src/components/comercial/lotes-orden.test.tsx) verifican el plano, costo, tiempos, reversión e invalidación. Las [pruebas de emisión](../apps/api/src/ordenes-trabajo/__tests__/emision-reservas.integration.spec.ts) comprueban la reserva, el informe de rentabilidad y la ejecución con una empresa ficticia en PostgreSQL.

## Próximas mejoras recomendadas

1. **Vincular más insumos por paso** para trabajos con impresión, laminado y montaje. Cada capa necesita sus propias dimensiones, consumos y equivalencias. Conviene conservar el ingreso de costos libres para servicios externos.
2. **Comparar previsión y consumo real** al cerrar la OT. Separar devoluciones, sobrantes reutilizables y desperdicio confirmado. Un rectángulo libre en un dibujo todavía no acredita un recorte en inventario.
3. **Abastecer por etapa** cuando el taller pueda comenzar antes de recibir todos los materiales. Requiere vincular cada entrada a la operación que la necesita, contemplar entregas parciales y respetar dependencias y capacidad.
