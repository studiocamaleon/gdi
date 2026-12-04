# Centro de análisis · revisión del 3 de diciembre de 2026

Se revisaron los nueve reportes de Grafoprint, desde lo que muestra cada pantalla hasta la consulta que alimenta sus cifras. Las tres mejoras que priorizaría son seguir un producto mes a mes, conocer el peso de cada canal y fechar el equilibrio mensual. Las tres aprovechan datos que la aplicación ya guarda.

## Inventario y decisiones por reporte

| Reporte | Qué se puede ver hoy | Qué cambiaría y para qué |
|---|---|---|
| Resumen ejecutivo | Ventas netas de OT emitidas, costo y margen bruto, contribución, objetivo y avance del equilibrio, cumplimiento de producción, principales clientes y productos y alertas. | Agregar el día en que se cubrió la estructura, o la contribución que todavía falta. Comparar el mes en curso con los mismos días del mes anterior. Conservar accesos al detalle de Finanzas y Comercial. |
| Comercial | Ventas, órdenes, ticket medio y mediana, ítems por OT, comparativas, mix por categoría y tecnología, estacionalidad, clientes, vendedores y dormidos. | Dar prioridad a ventas y pedidos por canal. Un canal puede traer muchos pedidos chicos y otro pocos trabajos de gran valor. Mantener un resumen de productos y clientes con acceso a sus reportes. |
| Embudo | Presupuestos formales enviados en el período, aprobaciones, avance a producción y entrega, montos, causas de pérdida, tiempos entre etapas y presupuestos abiertos a hoy. | Corregir primero las conversiones parciales. La conversión puede crear varias OT para un presupuesto y el reporte sigue una sola referencia. Contar el presupuesto una vez, acumular los importes de las OT válidas y distinguir conversión parcial y completa. Luego comparar aprobación por canal del presupuesto, sobre grupos enviados en fechas comparables. |
| Clientes | Clientes activos y nuevos, retención respecto del período anterior, mediana histórica entre compras, ventas de nuevos y recurrentes, concentración de los tres principales, margen y segmentos de riesgo. | Unificar el criterio de inactividad. Comercial fija 60 días y Clientes y Alertas usan el umbral de la empresa. Sumar recompra a 30, 60 y 90 días por mes de primera compra, tomando sólo clientes que ya tuvieron tiempo de volver. Sirve para ver si los nuevos clientes se quedan. |
| Ventas y producto | Importe por categoría y producto, ranking, evolución dentro de una categoría, margen y contribución según permiso, ticket por ítem, adicionales, medidas, superficie, materiales teóricos y tecnología. | Convertirlo en **Rendimiento de productos**. Incorporar búsqueda de un producto, cantidades por unidad, OT distintas y evolución mensual con comparación. Una segunda mejora es comparar el material teórico con lo consumido en OT que registran stock. Mostrar qué proporción cuenta con ambas mediciones. |
| Producción | Cola y bloqueos actuales, finalización a tiempo, atraso y ciclo, pasos por día, tiempo real frente al cotizado, utilización por centro, pausas, calidad del registro y ahorros por consolidación. | Separar «Terminada en fecha» y «Entregada en fecha». El indicador actual usa el último paso completado. Medir además los días desde finalización hasta entrega registrada, con cobertura de fechas, y distinguir retiro y despacho. En despachos, la entrega registrada por el taller requiere confirmación adicional para medir la recepción en destino. |
| Salud del ETA | Promesas medibles y cobertura, error absoluto medio, mediana, percentil 90, sesgo, tolerancia y calibración de duraciones por familia. | Mostrar por mes cuántas promesas pudieron medirse y cómo evolucionó su error. Comparar el primer pronóstico con las revisiones usando el hito guardado por ítem. Así se ve si mejora lo que se le promete inicialmente al cliente. |
| Equipo | Horas y pasos por persona, días con actividad, proporción de tiempos medidos, desvíos frente a lo cotizado, polivalencia, familias con una sola persona y desempeño de vendedores con comisión estimada según permiso. | Mostrar la evolución de horas medidas y la cobertura por familia y mes. Permite distinguir dependencia habitual de una sola persona de un período con pocos trabajos. Llevar el ranking de venta al recorrido comercial y conservar aquí la cobertura del taller. |
| Finanzas | Ventas, margen, contribución, gastos fijos por categoría, equilibrio del rango, deuda actual por antigüedad, principales deudores, días de cobro estimados y costo de cobrar por medio. | Incorporar el historial mensual del equilibrio. Dar visibilidad a dos cifras que la API ya calcula para el período, el importe de OT finalizadas que pasó a ser exigible y los cobros brutos registrados. Sirven para explicar por qué puede crecer la venta y seguir faltando caja. |

El inventario se contrastó con el [catálogo y las categorías](../src/lib/reportes-config.ts), las [pantallas de los reportes](../src/components/panel) y los [servicios de cálculo](../apps/api/src/reportes). Los permisos por reporte, los permisos de márgenes y comisiones y las funciones contratadas siguen siendo relevantes al mover un indicador.

## Rendimiento de productos y escala de los gráficos

Hoy hay un camino parcial en **Ventas y producto → Evolución de las ventas → Explorar categoría**. Muestra la evolución del importe por producto dentro de la categoría. El gráfico destaca seis series y agrupa las demás en «Resto». La tabla de evolución conserva sus importes individuales y el ranking de la categoría muestra hasta veinte productos. El gráfico agrupa de forma automática por día para rangos de hasta 31 días, por semana entre 32 y 120 y por mes a partir de 121. Por eso elegir «Trimestre actual» da semanas aunque la pregunta sea cuánto se vendió en cada uno de esos tres meses. [Vista de evolución](../src/components/panel/reporte-producto-mix.tsx) · [Agrupación automática](../apps/api/src/reportes/periodo.ts) · [Series y ranking](../apps/api/src/reportes/producto.service.ts)

**Recorrido propuesto.** Buscar un producto por nombre o código, elegir «Últimos 12 meses» y «Agrupar por mes». Mostrar un gráfico y una tabla con **cantidad vendida**, **OT que lo incluyeron**, **venta neta**, **precio medio por unidad** y **variación frente al mes anterior**. Agregar margen o contribución para quien tenga permiso y vea suficiente cobertura de costos. Al seleccionar un mes, abrir las OT que explican el resultado. También se podría entrar al mismo detalle desde el ranking.

Ejemplo ficticio para un producto vendido por unidad. En septiembre el importe crece **12,5 %** y el volumen cae **25 %**. La evolución en pesos por sí sola oculta que se vendieron menos unidades.

| Mes | Unidades | OT | Venta neta | Precio medio por unidad | Variación de unidades |
|---|---:|---:|---:|---:|---|
| Agosto | 20 | 1 | $1.200 | $60 | Sin mes previo |
| Septiembre | 15 | 1 | $1.350 | $90 | −25 % |
| Octubre | 0 | 0 | $0 | — | −100 % |
| Noviembre | 4 | 1 | $360 | $90 | Volvió a venderse |

- **Período y agrupación independientes.** Ofrecer Automático, Día, Semana y Mes en las series temporales que admiten esas escalas. Conservar ambos filtros al navegar y exportar. Las tarjetas de deuda actual, colas y bloqueos deben seguir identificadas como fotos de hoy.
- **Comparaciones legibles.** Completar meses transcurridos sin ventas con cero. Marcar el mes abierto como parcial, ofrecer comparación hasta el mismo día y excluir los meses futuros. Si el período anterior vale cero, mostrar el cambio absoluto y «Primera venta» o «Volvió a venderse» sólo cuando el historial permita distinguirlos.
- **Identidad y cantidades.** Usar el identificador de catálogo conservado en la cotización para que un cambio de nombre mantenga la serie y dos productos homónimos tengan fichas separadas. Conservar trabajos a medida y renglones históricos sin vínculo en grupos explícitos. Sumar cantidades por unidad comercial compatible y contar cada OT una vez por producto. El precio medio ponderado sale de dividir ventas netas por cantidad comparable. [Datos de los ítems y cotizaciones](../apps/api/prisma/schema.prisma)

## Participación por canal

En **Comercial**, una fila por canal con venta neta, porcentaje de las ventas, OT distintas, porcentaje de las OT y ticket promedio. Una columna con la variación en puntos porcentuales frente al período anterior muestra si un canal está ganando participación.

La base debe coincidir con Comercial al centavo. Se toman los subtotales de renglones comerciales raíz de OT emitidas, por empresa y fecha local de emisión, excluyendo borradores y cancelaciones. Los descuentos de línea ya están aplicados. Los cargos generales quedan fuera de esa base. El importe con IVA puede mostrarse como referencia. Para el canal se usa la elección guardada en la OT. Presencial, WhatsApp, correo electrónico, web y aplicación móvil son los actuales. Teléfono y vendedor externo conservan su historia. Una OT sin canal aporta a «Sin indicar» y al denominador. [Cálculo de ventas vigente](../apps/api/src/reportes/ventas.service.ts) · [Canales actuales e históricos](../src/lib/canales-venta.ts)

Ejemplo ficticio. Si WhatsApp aporta $600 de $1.000 y dos de cinco OT, representa **60 % del importe** y **40 % de los pedidos**. Mostrar ambos resuelve dos decisiones distintas. Si el total vendido es cero, la participación monetaria queda sin base de comparación. Las preventas o consultas que nunca generaron una OT requerirían otra fuente para medir captación.

Como control de calidad, mostraría el porcentaje de venta con canal identificado. Para comparar períodos, calcularía la diferencia en puntos porcentuales sobre los valores completos y redondearía sólo al mostrar.

## Día de equilibrio mensual

Resumen y Finanzas ya calculan ventas, costos variables, contribución, gastos fijos vigentes y el nivel de ventas necesario para cubrirlos. Para un rango parcial, el cálculo vigente prorratea los gastos fijos. La alerta compara el avance con los días transcurridos. En el esquema y en los servicios revisados no aparece un registro de la fecha del primer cruce. [Rentabilidad](../apps/api/src/reportes/rentabilidad.service.ts) · [Costos variables](../apps/api/src/reportes/costos-snapshot-sql.ts) · [Alertas](../apps/api/src/reportes/alertas.service.ts)

**Definición propuesta.** Para cada empresa y mes calendario, sumar desde el día 1 las ventas netas emitidas menos los costos variables de esas mismas líneas. El primer día local cuyo acumulado alcanza o supera **los gastos fijos vigentes del mes completo** es el día del equilibrio. Evaluar el saldo al cierre de cada día y usar decimales sin redondear hasta la presentación. El porcentaje de margen promedio de fin de mes puede diferir mucho del de los primeros trabajos.

- Si se alcanzó, mostrar la fecha y el saldo al corte. Con gastos fijos de $1.000 y contribuciones de $400, $350 y $250 los días 1, 8 y 12, el cruce ocurre el **día 12**. Una contribución posterior de −$100 deja el mes $100 por debajo. Ambas cifras importan.
- Si aún falta, mostrar cuánto queda por cubrir **en contribución**. Cuando faltan costos o hay estimaciones parciales, indicar la cobertura y tratar la fecha como estimada. Sin gastos fijos configurados, indicar qué dato hace falta para calcularla.
- En Finanzas, mostrar una fila por mes con gastos fijos, contribución, primer cruce y resultado al cierre. En Resumen alcanza una tarjeta para el mes. Una consulta permite reconstruir meses anteriores con los datos disponibles hoy. Si se quiere conservar lo que el dueño vio al cerrar el mes, hace falta guardar un cierre con los importes utilizados, la fecha y sus revisiones. Hoy los gastos fijos pueden editarse o desactivarse y las OT pueden cancelarse. [Vigencia de gastos de estructura](../apps/api/src/gastos-fijos/gastos-fijos.service.ts)

## Organización y orden de trabajo

Conservaría las nueve rutas y reduciría la navegación de cinco grupos a cuatro. **Resumen** como entrada ejecutiva. **Comercial** con Ventas y canales, Rendimiento de productos, Embudo y Clientes. **Operaciones** con Producción, Equipo y Precisión de fechas. **Finanzas** con Rentabilidad y equilibrio y una sección de Cobranza. En cada pantalla, los indicadores del período y las fotos actuales tendrían encabezados explícitos. Las vistas generales pueden mostrar una cifra y enlazar al reporte que la explica.

| Orden | Entrega | Cómo comprobar que sirve |
|---|---|---|
| 1 | Rendimiento por producto, selector Día/Semana/Mes y participación por canal. | Elegir un producto aunque esté fuera del ranking, comparar un trimestre en tres meses y llegar a las OT. La venta y los pedidos por canal deben reconciliar con Comercial. |
| 2 | Día de equilibrio en Resumen e historial mensual en Finanzas. | Verificar cruce exacto, cruce seguido de caída, mes sin alcanzar, gastos sin configurar, costos incompletos y límites de mes en la zona de la empresa. |
| 3 | Corregir lecturas que pueden cambiar una decisión y simplificar la navegación. | Un presupuesto convertido en varias OT cuenta una vez. Cambiar el umbral de inactividad produce cifras coherentes entre Comercial, Clientes y Alertas. Finalización y entrega registrada tienen fecha, denominador y cobertura propios. |
| 4 | Tendencia de recompra, precisión del primer pronóstico y consumo registrado frente al teórico. | Publicar el tamaño de muestra y la cobertura. Mostrar el detalle explicativo sólo para quienes puedan consultar sus datos de origen. |

Para evaluar el costo de las nuevas consultas, filtraría primero por empresa y fechas de emisión y agregaría en PostgreSQL. El histórico mensual del producto elegido puede cargarse al abrir su detalle. El informe de canales sólo necesita ventas y órdenes. El cálculo del equilibrio sí necesita costos variables, que pueden venir de componentes, tercerización o Trabajo a medida. Conviene reutilizar el cálculo existente y medir los planes con distintas cantidades de OT antes de adoptar índices o tablas de resumen.

## Qué se comprobó

Se revisaron catálogo, pantallas, contratos de API, consultas y campos persistidos en la revisión `716613e1c`. Las comprobaciones de datos se hicieron en PostgreSQL local en modo de solo lectura, separando empresas y meses. Los volúmenes siguientes describen la muestra de desarrollo. También pasaron 131 pruebas existentes de componentes, rutas y utilidades de reportes.

- **Canales.** En 39 OT de dos empresas, distribuidas en tres combinaciones de empresa y mes, los importes y las cantidades por canal coincidieron con el total comercial. La participación monetaria sumó 100 % antes del redondeo en los grupos con ventas.
- **Productos.** Los 66 renglones comerciales de la muestra tenían un producto asociado. Al agruparlos por producto y mes se conservaron los importes, las OT distintas y las cantidades por unidad. Un producto aparecía en más de un mes. El ejemplo ficticio de cuatro meses permitió comprobar un mes vacío, una base anterior de cero y dos renglones del mismo producto en una OT.
- **Equilibrio.** Dos de las tres combinaciones de empresa y mes tenían gastos fijos configurados. En la muestra local ninguna alcanzó el equilibrio. El ejemplo ficticio comprobó el cruce por igualdad, la caída posterior, un mes debajo de la meta y el caso sin gastos fijos.
