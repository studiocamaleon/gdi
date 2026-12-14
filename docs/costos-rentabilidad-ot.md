# Costos y rentabilidad de una nueva orden

## Cómo leer la pestaña

En una orden en preparación, **Costos** permite responder cuánto deja el trabajo, qué producto conviene revisar y cuánto margen quedaría con un descuento. El resumen enlaza a la pestaña cuando detecta una pérdida, productos por debajo del objetivo, costos incompletos, materiales sin precio o una oportunidad de ahorro.

1. Revisá el estado de la orden y la venta neta estimada para cubrir los costos y alcanzar el objetivo.
2. Abrí **Distribución del costo** para identificar los productos que explican un rubro. Producción incluye trabajo, preparación y traslados de los centros. El detalle de los centros permanece debajo.
3. En **Margen por producto**, las pérdidas y los datos incompletos aparecen primero. Al desplegar una fila se ven los pasos y se puede volver a editar el producto. Las operaciones internas explican el paso que las contiene.
4. En **Simular descuento**, compará el resultado actual con el nuevo. **Usar límite** completa el campo. **Aplicar descuento** solicita la recotización. **Cancelar** descarta la simulación.
5. En **Costo del aprovechamiento**, revisá qué parte de los materiales corresponde a piezas, superficie cobrada sin ocupar y merma operativa. **Ver materiales** permite revisar los gráficos y la comparación geométrica.

Los avisos de rentabilidad son informativos. Se conservan los requisitos de emisión, los permisos para modificar trabajos a medida y la aprobación comercial de presupuestos.

## Qué valor aporta cada motor

| Fuente | Dato usado y alcance |
| --- | --- |
| [Motor universal](../apps/api/src/motor-universal/motor.service.ts) | Congela costos, pasos, rutas, opcionales, componentes fabricados, cantidad comercial de precio, recargos sin margen, lista y tasas. Se toma el resultado de la receta que se cotizó. |
| [Precio de catálogo](../apps/api/src/productos-servicios/precio/liquidacion-precio.ts) | Comparte con el simulador la aplicación del descuento, las bases de cálculo y la liquidación por unidad. El precio compuesto consolida los bloques antes de liquidar. |
| [Trabajos a medida](../apps/api/src/trabajos-medida/liquidacion-medida.ts) | Liquida el importe pactado con precisión decimal, por total o por unidad y con precio neto o final. El costo estimado ya incluye soporte y horas cargadas. |
| [Consolidado de la OT](../src/lib/costos-orden.ts) | Suma una vez los productos y una vez el neto de los cargos generales. Desglosa los componentes sin volver a sumar sus costos al padre. Conserva como pendiente de desglose el importe que los pasos históricos no explican. |
| [Reportes de rentabilidad](../apps/api/src/reportes/rentabilidad.service.ts) y [de producto](../apps/api/src/reportes/producto.service.ts) | El margen bruto de productos usa venta neta menos costo de los ítems principales. Excluye borradores y cancelaciones. La nueva orden permite ver ese subtotal antes de descontar gastos adicionales. Los reportes históricos conservan sus fórmulas. |
| [Costeo de soportes](../src/lib/economia-aprovechamiento.ts) | Usa la geometría, el costo de la línea y su estrategia. Para comparar trabajos repite el acomodo rectangular y verifica que el método reproduzca primero los costos individuales. |

### Cómo conciliar los números

- **Venta neta** es la suma de los subtotales de los productos cotizados después de los descuentos. El IVA trasladado al cliente queda fuera de la venta neta. Puede influir en una comisión calculada sobre el bruto.
- **Margen bruto de productos** equivale a esa venta menos el costo de los productos. Puede ser positivo aunque el resultado de la orden sea negativo.
- **Margen de la orden** parte del precio base que deja el motor después de impuestos internos y comisiones. Se le descuentan la fabricación y los cargos generales, como el flete. El porcentaje se calcula sobre la venta neta. Si la venta es cero, se muestra el resultado en dinero y el porcentaje queda sin definir.
- **Contribución** descuenta los costos variables y deja disponible el importe para cubrir los centros de costo. El detalle real de horas y la conciliación de la pasarela de pagos siguen disponibles en las órdenes emitidas.
- **Equilibrio y venta objetivo** suponen costos de fabricación constantes, la misma proporción de productos y las mismas tasas efectivas. Si la venta neta es V, el costo total es C, el margen de la orden es M y el objetivo como fracción es t, el equilibrio es V × C / (M + C) y la venta objetivo es V × C / (M + C − V × t). Solo se muestran con base positiva y datos suficientes.

### Ejemplo ficticio

Una orden con venta neta de $66.000, costo de productos de $45.100 y flete de $2.400, sin comisiones ni impuestos internos, tiene un margen bruto de $20.900. Después del flete deja $18.500, un 28,03 % de la venta neta. Con un objetivo del 25 %, el descuento porcentual sugerido es 4,04 %. Un descuento del 40 % llevaría el resultado a una pérdida de $7.900.

## Alcance de las simulaciones

El [simulador](../src/lib/rentabilidad-orden.ts) trabaja sobre los precios guardados en la cotización. Un descuento reemplaza el anterior en los productos seleccionados. Un monto se reparte según el neto de lista y se redondea el acumulado en la moneda de la empresa. Se respetan los traslados protegidos. Las líneas excluidas y el flete permanecen al valor actual.

El límite se busca sobre el margen de la orden completa, por centésima de punto o unidad mínima de moneda. Algún producto individual puede quedar por debajo de la referencia. El límite es orientativo porque la lista guardada puede tener redondeos y la recotización puede encontrar otros precios, tasas o tarifas. Si una línea de Copiado usa su tarifario especial o faltan los datos necesarios, la pantalla explica por qué falta la proyección. Los canjes se revisan en Fidelización.

La separación de superficie útil y vacía distribuye el costo geométrico ya cotizado. La merma adicional se separa antes de esa distribución. Con m² exactos no se imputa costo a los huecos. Un pliego patrón sin detalle de toda la tirada, un lote ya asignado o una línea ambigua quedan fuera de la estimación.

El ahorro conjunto requiere materiales y recursos compatibles, precios y merma comparables y geometría verificable. Se excluyen entregas parciales y estrategias que necesitan información ausente, como escalones de placa. El margen potencial mantiene la venta y los tiempos originales. Al confirmar [Aplicar aprovechamiento](materiales-aprovechamiento-ot.md#aplicar-el-aprovechamiento-en-una-ot) la orden usa el reparto efectivo de material y preparación. Los reportes calculan el costo sobre la trazabilidad de la OT agrupada.

## Permisos y configuración

La lectura del margen requiere `finanzas.ver_margenes`. La API consulta únicamente `ConfiguracionInsights.margenPctMin` de la empresa autenticada. Si aún no existe configuración se usa 25 %. Se respeta un objetivo explícito de 0 %. Ante una falla de lectura la pestaña identifica la referencia provisoria.

Guardar un objetivo cambia el umbral compartido de la empresa en el Panel. Reutiliza el permiso `reportes.resumen.ver`, la capacidad `reportes_produccion` y la actualización parcial de umbrales. El cambio no modifica precios de catálogo, la política de aprobaciones ni los informes históricos.

## Comprobaciones locales

Las pruebas usan órdenes ficticias y cubren la navegación entre pestañas, cancelación sin recotizar, permisos, edición del umbral, impuestos y comisiones por base, descuentos anteriores, precios pactados, pérdida con descuento total, merma y ahorro potencial.

- [Cálculos de rentabilidad](../src/lib/rentabilidad-orden.test.ts)
- [Integración de la ficha y del simulador](../src/components/comercial/propuesta-emision-navegacion.test.tsx)
- [Comparación y permisos en Materiales](../src/components/comercial/materiales-previstos.test.tsx)
- [Referencia por empresa en la API](../apps/api/src/cotizaciones/objetivo-margen.spec.ts)
