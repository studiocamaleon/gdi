# Herramientas comerciales de Nueva orden

Desde **Productos → Reutilizar y agrupar** se puede repetir un pedido del cliente seleccionado, buscar otra OT, usar una plantilla y organizar renglones. En **⋯** de cada producto se puede duplicar, comparar cantidades, asignar un grupo y, en trabajos a medida, guardar una plantilla.

Las acciones están disponibles al crear una OT y al editar un borrador con permiso de gestión. La consulta de otras órdenes requiere permiso de lectura. La empresa controla el acceso a trabajos a medida y la visibilidad de los márgenes con sus permisos habituales. Los pedidos emitidos conservan la vista de los grupos.

## Qué se reutiliza

| Origen | Qué hace la ficha | Qué revisa el vendedor |
| --- | --- | --- |
| Catálogo | Recupera el producto, la ruta, los opcionales y la configuración original. Vuelve a cotizar con el cliente, el período, el cambio y el contexto de materiales del pedido actual. | Precio de origen y precio actual. Si el producto dejó de estar disponible, se puede desmarcar y volver a cotizar el resto. |
| Trabajo a medida | Recupera descripción, formato, pasos, horas, costos libres y precio base. El motor vuelve a resolver la producción, el soporte y los impuestos. | Texto, importes manuales y costos fijos. La descripción puede contener indicaciones específicas del pedido anterior. |
| Impresiones rápidas | Abre la carga completa con identificadores nuevos y mantiene juntos los segmentos del tomo. Se aplica el tarifario del canal actual. | Documentos, páginas, copias, terminaciones y originales a adjuntar. En una selección mixta, los productos comunes se agregan al confirmar y las impresiones quedan para revisar en su editor. |

Cada copia recibe una identidad nueva. Se excluyen vínculos a cotizaciones anteriores, descuentos, cupones, instrucciones de producción del catálogo, brief, archivos adjuntos, entregas, avances y operadores. Los diseños vectoriales y sellos personalizados de otro cliente requieren volver a cargar el diseño. La OT de origen permanece intacta.

La consulta de precios no guarda líneas de cotización. Las incorporaciones usan la misma revisión de precios, reservas y emisión que un alta desde el editor. El botón **Editar copia** abre el editor antes del alta. Cancelarlo descarta la copia.

## Alternativas de cantidad

Se pueden ingresar entre dos y cinco cantidades distintas. Una alternativa fallida muestra su propio motivo. **Usar** reemplaza sólo el renglón elegido. La comparación mantiene el descuento manual de catálogo y pide resolver primero cupones o entregas distribuidas.

- El catálogo comparte el cálculo de piezas, área, perímetro y cantidades con el editor. Las medidas mixtas deben conservar sus proporciones con piezas enteras. En venta lineal directa cambia el largo del material. Para vectores se conservan las fuentes que permiten al motor reconstruir el contorno.
- Los trabajos manuales simulan repetir el mismo trabajo. Los importes totales y las horas varían en proporción. Se mantiene el precio unitario y se calcula nuevamente el aprovechamiento del soporte cuando corresponde. Revisar los costos fijos antes de emitir.
- El centro de copiado considera las otras cargas de la OT. El margen definitivo se consulta al revisar el pedido completo. Las cantidades distintas por página se editan en Impresiones rápidas.
- El detalle interno de costo y margen está oculto inicialmente. Usa el análisis de rentabilidad por renglón. No incluye cargos generales, canjes ni ahorros por lotes y señala cálculos incompletos.

## Persistencia

Cada producto admite un grupo comercial de hasta 80 caracteres. Al agrupar se ordena la vista y se muestra el total del grupo con el tratamiento fiscal elegido. Se conserva el índice original para entregas, lotes y archivos. Un cambio exclusivo de grupo mantiene el identificador de la línea y el de su cotización.

Las plantillas se guardan al confirmar la acción, independientemente de la OT. Se comparten dentro de la empresa. El servidor valida la configuración con el motor y guarda sólo los datos reutilizables. El nombre es único por empresa y la versión impide pisar cambios ajenos. Reemplazar o eliminar una plantilla no modifica órdenes anteriores.

## Prueba local con datos ficticios

1. Cargar 500 tarjetas y comparar 100, 250 y 500. Verificar que cerrar mantenga el pedido y que **Usar** cambie una sola línea.
2. Duplicar, editar la copia y cancelar. Repetir guardando la copia. Agrupar ambas, guardar el borrador y volver a abrirlo.
3. Repetir un pedido del cliente. En otra prueba, importar sólo algunos productos de otra OT. Comparar importes antes de confirmar.
4. Guardar un trabajo por m² como plantilla y abrirlo en otro pedido. Cambiar medidas, revisar el cálculo y comprobar el área resultante.
5. Duplicar una carga de copiado y comparar juegos. Verificar que no se hayan copiado los adjuntos ni reemplazado los documentos originales.
