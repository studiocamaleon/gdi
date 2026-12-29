# Validación de producción

## 2026-12-29 — Formularios de WhatsApp en Windows y Mac

La instalación de Windows 0.7.1 podía consultar la ficha pero su ID faltaba en la lista que permite mostrar los formularios. Con autorización se actualizó únicamente `GRAFO_WHATSAPP_EXTENSION_IDS` en la máquina web de producción. Primero se agregó Windows conservando Mac. Tras las pruebas locales se incorporó el origen común del ZIP 0.7.2 conservando los dos anteriores.

- **Producción.** Tras cada reinicio se verificaron la configuración y la salud. La lista final del proceso web coincide con los tres ID esperados. Fly indicó `passing`, la salud pública respondió HTTP 200 y `/panel-whatsapp` sin sesión respondió HTTP 307. Los ID se conservan fuera del repositorio.
- **Servidores.** La web mantuvo la imagen `sha256:5fe852c1e4ce345dda926c50a35c18c2d8cc28b9727806870f83ba1060fb1580` de la revisión `8efc85bb0` y los recursos del 21/12. No se modificaron otras variables, la API, los workers ni la base de datos. No hubo migraciones.
- **Cliente.** Pasaron 48 pruebas de extensión y 35 de la web. Chrome en Mac obtuvo el mismo ID en dos perfiles con carpetas distintas, una extraída del ZIP. Con datos ficticios se simuló un bloqueo inicial, se comprobó el aviso a los 20 segundos y se abrieron los formularios de OT y pago después de recuperar el acceso. Sólo hubo solicitudes de lectura. Queda comprobar la apertura en la PC Windows original. No se crearon órdenes ni cobros reales.
- **Reversión.** Para volver a 0.7.1, desactivar 0.7.2, reactivar la instalación original y recargar WhatsApp Web. Para revertir la configuración, con autorización retirar sólo el origen agregado que corresponda, preservar los demás y verificar de nuevo los ID y la salud tras el reinicio. Al recrear la máquina, recuperar la lista vigente del entorno antes de reemplazarla.

## 2026-12-21 — OT y cobros desde WhatsApp Web

La web, la API y ambos workers ejecutan `8efc85bb0fdf1fffb8bd30f5d18282e7599afa45` del [PR #157](https://github.com/studiocamaleon/gdi/pull/157), que incorpora los dos commits del [PR #155](https://github.com/studiocamaleon/gdi/pull/155). La extensión 0.7.1 abre ventanas centradas y ajustables para las órdenes y los cobros. La web permite incrustar únicamente la ruta privada `/panel-whatsapp` desde los ID autorizados para este entorno en `GRAFO_WHATSAPP_EXTENSION_IDS`. Los ID se mantienen fuera del repositorio. Al recrear la web, conservar la lista del entorno.

Pasaron los diez controles de [la revisión comprobada](https://github.com/studiocamaleon/gdi/commit/1fc8a0ad319729b98976031816396b00bdebb218), incluidos [permisos](https://github.com/studiocamaleon/gdi/actions/runs/50879960631/job/157048857226), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50879960553/job/157048865757) y [CodeQL](https://github.com/studiocamaleon/gdi/runs/157049205057). Sólo se agregó la guía de ensayo entre las imágenes y esa revisión. En local pasaron 44 pruebas de extensión, 157 de web y 17 de API. Se verificaron la salud de la web, la API y la base, las 329 migraciones sin pendientes, las colas y las versiones de los cuatro procesos. Sin sesión, el formulario redirigió al ingreso, las consultas de la extensión recibieron 401 y la API directa rechazó el acceso con 403.

Se promovieron los mismos digest probados en [staging](../staging/VALIDACION.md), sin recompilar. Se comprobó la ruta privada en el servidor y la configuración exclusiva del origen de extensión de producción. Las verificaciones en este entorno fueron de lectura. Se recargó la instalación existente de Chrome y se comprobó la versión 0.7.1 en WhatsApp Web. El panel consultó el teléfono del chat abierto e indicó que faltaba su ficha de cliente.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:5fe852c1e4ce345dda926c50a35c18c2d8cc28b9727806870f83ba1060fb1580` | `sha256:515f5143af97ea305d647c80a6019ae30b7eb3cc5c7b9b4807a96efd175e64d6` | 1 vCPU shared, 1024 MB |
| API | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Se comprobó la copia anterior de 2026-12-21T19:26:27.093Z. Se custodió la fuente cifrada por 31 días. El cierre del [PR #157](https://github.com/studiocamaleon/gdi/pull/157) registra el comprobante posterior firmado y su hora una vez actualizado el inventario del copiador. La verificación cubre la integridad de los archivos.

Para revertir, recuperar el panel 0.5.0 en su carpeta original, recargar Chrome y volver a los digest anteriores de la web y del backend en la API y ambos workers. Restaurar la configuración anterior de la web y el inventario del copiador. No se modificó el esquema.

## 2026-12-21 — Consulta de clientes desde WhatsApp Web

La web, la API y ambos workers ejecutan `5439efc0024e6e5b194c6137c2927a22e0d4a5a8` del [PR #154](https://github.com/studiocamaleon/gdi/pull/154). El panel 0.4.0 muestra el saldo de toda la cuenta corriente. Para cada OT emitida entre las últimas diez indica el total, lo pagado y lo que falta pagar. También incluye presupuestos pendientes, avance de producción y accesos a una nueva OT o presupuesto con el cliente seleccionado.

Pasaron las 147 pruebas locales y los diez controles de la revisión de código, incluidos [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50844428694/job/156925035900), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50844428737/job/156925014642) y [CodeQL](https://github.com/studiocamaleon/gdi/runs/156925242953). Las 329 migraciones ya estaban aplicadas. Se comprobó la revisión de los cuatro procesos, el funcionamiento de la web, la API y la base de datos, la carga de la página de inicio de sesión y el rechazo de consultas anónimas en el panel y en la API directa.

Se promovieron por digest las mismas imágenes [probadas en staging](../staging/VALIDACION.md), sin recompilar. La variante de consulta mantiene los permisos anteriores y excluye los módulos de envío. Se comprobó en Chrome que el panel 0.4.0 detectó al cliente del chat abierto y que la deuda total, los cargos, los pagos y los importes pendientes coincidieron con su cuenta corriente, incluida una OT con pago parcial. La comprobación fue de solo lectura, sin mensajes ni cambios en los datos comerciales.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:515f5143af97ea305d647c80a6019ae30b7eb3cc5c7b9b4807a96efd175e64d6` | `sha256:7b81499588aa121fb08ca5b47fa173454f03b569ac890ca5f7f30c1d416bb32b` | 1 vCPU shared, 1024 MB |
| API | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Se conservaron los recursos, el generador PDF y la imagen del copiador. Se protegió el código fuente con cifrado independiente por 31 días y se verificó el comprobante anterior de 2026-12-21T16:24:51.905Z. El cierre del [PR #154](https://github.com/studiocamaleon/gdi/pull/154) registra el resultado del control de la primera copia posterior con el inventario nuevo. Estos controles no incluyen una restauración.

Para revertir, usar los digest anteriores de web y API en el mismo entorno, incluido el de API en ambos workers, y actualizar el inventario del copiador. No hay cambios de esquema. En Chrome se puede recuperar la versión 0.3.1 del panel.

## 2026-12-20 — Seguridad y espera de materiales en las OT

La web, la API y ambos workers ejecutan `0abc9edceaf28eca526935934b68a3c352d83755` con Node 24.24.0. El lote autorizado incluye las dependencias de seguridad y la espera de materiales de los [PR #151](https://github.com/studiocamaleon/gdi/pull/151) y [PR #152](https://github.com/studiocamaleon/gdi/pull/152). La integración `8d81c7ab4` conserva la revisión ejecutada. Sólo difieren los registros operativos. Pasaron [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50710048640/job/156478298727), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50710048667/job/156478298567), [Grafo3D](https://github.com/studiocamaleon/gdi/actions/runs/50710048640/job/156478298445), [CodeQL](https://github.com/studiocamaleon/gdi/runs/156478451186) y [Vercel](https://vercel.com/camaleon/grafoprint-web/rEKwv6fxhMkNMxs1soFdtEgGuadv).

Se promovieron por digest las dos imágenes [comprobadas en staging](../staging/VALIDACION.md), sin recompilarlas. Se mantuvieron la configuración de producción, los recursos y los servicios de PDF y respaldo. Se aplicó una vez `20261221001000_espera_emision_ot`. Hay 329 migraciones completas y 13 disparadores de reactivación. Se verificaron los permisos de la aplicación y del lector de respaldo.

GitHub confirmó la corrección de las 93 alertas previstas, incluidas las 13 críticas. Quedaron 12 moderadas fuera del lote. La web comercial y Grafo3D respondieron HTTP 200. En Fly se comprobaron las versiones de Node y paquetes, la conexión a la base, el acceso al login y la protección del proxy y la API directa. Se verificaron las rutas de Nueva OT y Resumen, la búsqueda por teléfono, costos y plantillas, SVG y PDF en memoria. La consulta de alertas de cada empresa coincidió con su cola en modo de sólo lectura. En el momento de la revisión había 0 OT en alerta y 0 fallos técnicos en espera. Las pruebas de reactivación se realizaron únicamente en staging. No se emitieron órdenes, mensajes ni cobros de prueba en producción.

Se custodiaron las fuentes cifradas de forma independiente por 31 días. Antes de publicar se verificaron la firma y la integridad del manifiesto y el cierre cifrados de la copia de 2026-12-21T01:27:28.892Z. La copia horaria iniciada durante la publicación conserva el inventario anterior. El [cierre del PR #152](https://github.com/studiocamaleon/gdi/pull/152) registra la actualización del inventario y la hora de la primera copia verificada con la nueva revisión. La comprobación de integridad no incluye una restauración.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:7b81499588aa121fb08ca5b47fa173454f03b569ac890ca5f7f30c1d416bb32b` | `sha256:c1c52a72b381f13a90c9319cc219c0d4cb203cce6c11b3442d347cde87ad14db` | 1 vCPU shared, 1024 MB |
| API | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, restaurar las imágenes anteriores de web, API y ambos workers de `19b62bb2c`. Conservar las columnas aditivas, los disparadores y la cola. La versión anterior puede volver a reintentar indefinidamente. Revisar ocupación, salud, permisos e inventario de respaldo al terminar.

## 2026-12-20 — Nueva OT, trabajos a medida y clientes

La web, la API y ambos workers ejecutan `19b62bb2cdcc1451e117582624acdf1d9e567d29` del [PR #150](https://github.com/studiocamaleon/gdi/pull/150). El lote autorizado reúne los cambios de Nueva OT, trabajos a medida y clientes. [Nueva OT](https://app.grafoprint.com.ar/comercial/crear-propuesta) incluye búsqueda por teléfono, controles de emisión, costos, materiales, grupos, plantillas y planificación. [Resumen](https://app.grafoprint.com.ar/reportes/resumen) identifica a los clientes recurrentes que superan el plazo sin compras.

En local pasaron 665 pruebas de interfaz y 408 de API. La revisión pasó [permisos y separación de empresas](https://github.com/studiocamaleon/gdi/actions/runs/50649039798), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50649039717), [análisis completo](https://github.com/studiocamaleon/gdi/actions/runs/50649039847) y el [control de alertas de CodeQL](https://github.com/studiocamaleon/gdi/runs/156286322673) sin hallazgos nuevos. La prueba del resumen financiero usa el texto del DOM. La vista previa de Vercel pasó. No cambiaron marketing ni Grafo3D.

Se aplicó la migración `20261214163000_grupos_ot_plantillas_medida` una vez. Las 328 migraciones están completas. Se comprobó la columna opcional de agrupación de ítems y el acceso de la aplicación y del lector de respaldo a las plantillas. Las órdenes anteriores conservan su comportamiento.

Se promovieron por digest las imágenes comprobadas en staging. Se cotejaron los manifiestos de origen y destino. Se conservaron la configuración, la capacidad de las máquinas y el generador de PDF.

Se comprobó la revisión de los cuatro procesos y la salud de la web, la API y la base. Se verificaron la búsqueda y el resumen con datos ficticios, el cálculo de horas y soporte sin duplicarlos y la lectura de grupos y plantillas. Se comprobó la presencia de los cambios en la web compilada. Sin sesión, Nueva OT y Resumen redirigieron al ingreso, el proxy devolvió 401 y la API directa devolvió 403. Las pruebas no incluyeron emitir una orden ni registrar un cobro en este entorno.

Se archivaron las fuentes con cifrado propio y retención de 31 días. Se actualizó el inventario del copiador. Se verificaron la firma del comprobante y la integridad del manifiesto y del cierre cifrados antes y después de la publicación. El comprobante posterior es del 2026-12-20T17:16:50.536Z. No se hizo una restauración en este ciclo.

| Servicio | Imagen publicada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:c1c52a72b381f13a90c9319cc219c0d4cb203cce6c11b3442d347cde87ad14db` | `sha256:9aa8d4f3ac807c3d27f0bb61e6718794487fefc5331c4cd1d9450adc187e9d79` | 1 vCPU shared, 1024 MB |
| API | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, usar las imágenes anteriores de web, API y workers de `2ade86eb0`. Mantener la columna opcional y la tabla de plantillas. La versión anterior no utiliza esos datos. Verificar salud, accesos y respaldo después del cambio.

## 2026-12-14 — Prioridades de taller en PDF desde Planificación

La web, la API y los dos workers ejecutan `2ade86eb07f46b191b1a06fe44ece3f5bf8c4684` del [PR #149](https://github.com/studiocamaleon/gdi/pull/149). Se promovieron las imágenes de staging sin recompilar y se verificó que sus identificadores coincidieran. [Abrir Planificación](https://app.grafoprint.com.ar/produccion/planificacion).

El botón **PDF de prioridades** incluye todas las OT pendientes y en producción de la empresa, independientemente del período y los filtros del calendario. Las ordena por entrega y deja al final las OT sin fecha. Cada producto muestra cantidad, entrega, avance, estado y paso actual o siguiente.

Se comprobó la descarga desde el botón con una sesión de producción en Chrome. También se generó un PDF en memoria y se comprobó el formato A4 de todas las páginas. Los totales de OT y de productos comerciales coincidieron con consultas independientes en la misma transacción de solo lectura. Se verificaron el orden de entrega y los estados de los ítems. La rama mantuvo sin cambios marketing y Grafo3D. Antes de promover las imágenes, la vista previa de Vercel ya había fallado y el sitio comercial respondió HTTP 402. La aplicación y su API en Fly respondieron correctamente.

La revisión ejecutada pasó los controles de [permisos y separación entre empresas](https://github.com/studiocamaleon/gdi/actions/runs/49325166010), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/49325166078) y [análisis de código](https://github.com/studiocamaleon/gdi/actions/runs/49325160242). CodeQL no detectó alertas nuevas. Las 327 migraciones coincidieron con el repositorio. Se conservaron los recursos y el esquema de datos.

La web y la API respondieron HTTP 200 en sus controles de salud. Se comprobó la conexión a la base, la revisión de los cuatro procesos actualizados y la presencia del botón y la ruta de descarga en la web compilada. Sin sesión, Planificación redirigió al ingreso, el proxy rechazó la descarga con 401 y la API directa con 403.

Se guardaron las fuentes cifradas con retención de 31 días. Se verificaron la firma del comprobante previo y la integridad del manifiesto y del cierre cifrados. El [cierre del PR #149](https://github.com/studiocamaleon/gdi/pull/149) registra el inventario actualizado del copiador y la comprobación posterior. Esta comprobación no incluyó una restauración.

| Servicio | Imagen publicada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:9aa8d4f3ac807c3d27f0bb61e6718794487fefc5331c4cd1d9450adc187e9d79` | `sha256:9dcfc85a46f9b916f53767705a484e5e144a5c5e552d575304eec1feeb69453b` | 1 vCPU shared, 1024 MB |
| API | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, volver a las imágenes anteriores de la web, la API y ambos workers de `4075525e7`. No se requieren cambios de base de datos.

## 2026-12-04 — Ventas por canal, categoría y producto e historial de precios

La web, la API y los dos workers ejecutan `4075525e7348a4590242f717de375d091f74eb91` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147), con las imágenes verificadas en staging. [Abrir Comercial](https://app.grafoprint.com.ar/reportes/comercial#ventas-por-canal).

- **Comercial.** En una transacción de producción de solo lectura se compararon las ventas sin IVA y el número de OT con una suma independiente de los renglones emitidos. Se recorrieron todas las páginas del ranking de productos y se comprobaron los porcentajes de canal, categoría y producto sobre el total del período.
- **Productos y equilibrio.** Las series diaria, semanal y mensual del producto de mayor venta reprodujeron el mismo importe del período. Se verificó la consulta de eventos de precio y el resultado del equilibrio para los dos meses consultados. En staging se probaron aumentos, bajas, cambios de regla y guardados repetidos en un producto ficticio. [Pruebas en staging](../staging/VALIDACION.md).
- **Historial de precios.** Se aplicó la migración aditiva `20261203190000_cambios_precio_producto`. Se verificaron las 327 migraciones, el trigger y los permisos de la aplicación y del lector del respaldo. Los cambios de precio se registran a partir de la publicación en producción.
- **Servicios.** La API y la base respondieron, se comprobaron en lectura una OT, un cobro y un archivo, y el servicio privado generó un PDF válido. La ruta de Comercial llevó al ingreso desde una sesión pública.
- **Respaldo.** Se guardó el archivo Git del commit en el depósito privado de producción, con cifrado independiente y retención de 31 días. Se verificaron la firma del comprobante previo y la integridad de su manifiesto cifrado. El [cierre del PR #147](https://github.com/studiocamaleon/gdi/pull/147) documenta el comprobante posterior a la publicación.

| Servicio | Imagen en producción | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:9dcfc85a46f9b916f53767705a484e5e144a5c5e552d575304eec1feeb69453b` | `sha256:10e7ff2790ba79c9736b436a358afe617865f0ab156768befb2ab7f1157fd517` | 1 vCPU shared, 1024 MB |
| API | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir la aplicación, restaurar las imágenes anteriores de la web, la API y los dos workers. Conservar la tabla de cambios de precio y su historial.

## 2026-12-01 — Recarga del tablero y presupuestos de PVC sin impresión

Web, API y los dos workers ejecutan `100ffeccc54626bbc8e4887333159b1f911abd10` de los [PR #145](https://github.com/studiocamaleon/gdi/pull/145) y [PR #146](https://github.com/studiocamaleon/gdi/pull/146). El esquema tiene 326 migraciones aplicadas.

Se promovieron las mismas imágenes probadas en staging. La verificación pública de ingreso respondió HTTP 200, la API informó base disponible y se comprobó en lectura una OT, un cobro y un archivo listo. El generador de PDF devolvió un documento válido de 8837 bytes. [Pruebas de tablero y conversión de PVC en staging](../staging/VALIDACION.md).

En el primer candidato se detectó una diferencia de tres horas entre el servidor y el navegador argentino al abrir un presupuesto con tipo de cambio. Se corrigió la presentación con la zona horaria de la empresa y se comprobó la recarga en Argentina y UTC.

| Servicio | Imagen publicada | Imagen anterior para reversión | Recursos por máquina |
|---|---|---|---|
| Web | `sha256:10e7ff2790ba79c9736b436a358afe617865f0ab156768befb2ab7f1157fd517` | `sha256:c58fa537bd8e66ec0d0e9713132be4cfd91f146105f941eec2947f46c0ac92be` | 1 vCPU shared, 1024 MB |
| API | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | 1 vCPU shared, 1024 MB |
| Generador de PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |

Se verificó la copia del código Git cifrada para este entorno con retención de 31 días. Los comprobantes firmados posteriores se registran en el [cierre del PR #146](https://github.com/studiocamaleon/gdi/pull/146).

## 2026-12-01 — Tipos de React y dependencia cross-spawn de la API

Web, API y los dos workers ejecutan `0271799c1633bfc43313e8aa156b562a3c4987cb` de los [PR #143](https://github.com/studiocamaleon/gdi/pull/143) y [PR #144](https://github.com/studiocamaleon/gdi/pull/144). La aplicación, marketing y Grafo3D usan `@types/react` 19.3.3 y React 19.3.1. La API confirmó `cross-spawn` 7.1.2 en ejecución. La fecha de captura del tipo de cambio de la ficha se representa en la zona de la empresa durante la primera carga. El esquema tiene 326 migraciones aplicadas y ninguna pendiente.

Se promovieron por digest las imágenes de web y API probadas en staging. Los dos workers usan la misma imagen de API. El PDF conservó la imagen de la publicación anterior. La comprobación en la base de producción fue de solo lectura.

El ingreso respondió HTTP 200, la API informó base disponible y se verificó la lectura de una OT, un cobro y un adjunto listo. Gotenberg convirtió una página ficticia en un PDF válido (8837 bytes).

| Servicio | Imagen publicada | Imagen anterior para reversión | Recursos por máquina |
|---|---|---|---|
| Web | `sha256:c58fa537bd8e66ec0d0e9713132be4cfd91f146105f941eec2947f46c0ac92be` | `sha256:bf1f33a7d83a498ca62689a951bb6422174731fea9238996c03e22d825394464` | 1 vCPU shared, 1024 MB |
| API | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:ba2584994808f1b90f8be5530830424655b2595f94127273deb2155ae3aed2bc` | 1 vCPU performance, 2048 MB |
| Worker | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:ba2584994808f1b90f8be5530830424655b2595f94127273deb2155ae3aed2bc` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:ba2584994808f1b90f8be5530830424655b2595f94127273deb2155ae3aed2bc` | 1 vCPU shared, 1024 MB |
| Generador de PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |

El código Git se cifró con la clave del entorno y se guardó en el depósito privado de B2 con retención de 31 días. Se comparó el hash del archivo original en ambos entornos. El copiador quedó configurado con las imágenes y las fuentes de la versión publicada. Se verificó el comprobante previo `dbe40481-dee7-42d2-a854-d5d90346a6b5`. El [cierre del PR #143](https://github.com/studiocamaleon/gdi/pull/143) registra el identificador y la verificación del comprobante posterior.

Pasaron 2870 pruebas de aplicación, 18 de marketing, 447 de Grafo3D, 109 de órdenes y producción y 6 de dependencias de la API. La auditoría de ejecución de la API terminó sin hallazgos altos ni críticos. [Contenedores](https://github.com/studiocamaleon/gdi/actions/runs/46722534379/job/142911548700) · [Accesos HTTP](https://github.com/studiocamaleon/gdi/actions/runs/46722533413/job/142911547951) · [Auditoría npm](https://github.com/studiocamaleon/gdi/actions/runs/46722533490/job/142911548663).

## 2026-12-01 — Emisión de OT con cobro y recuperación automática del archivo

Web, API y ambos workers ejecutan `448fe77aaf5190966472fba0bfd48e47d1304698` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). El generador de PDF ejecuta Chromium `156.0.8078.114` de Debian. La aplicación abrió el ingreso, la API leyó una OT, un cobro y un adjunto, y Gotenberg convirtió una página ficticia a PDF. Hay 326 migraciones aplicadas y ninguna pendiente.

Se promovieron por digest las tres imágenes probadas en staging. Se verificaron la revisión o versión efectiva en los cinco servicios, los recursos y la configuración de cada máquina. Las pruebas que escriben OT, dinero y archivos se hicieron en staging. [Mediciones y recuperación automática](../staging/VALIDACION.md).

| Imagen | Digest desplegado | Digest anterior para reversión |
|---|---|---|
| API y workers | `sha256:ba2584994808f1b90f8be5530830424655b2595f94127273deb2155ae3aed2bc` | `sha256:9b97f6781f1cd0a4324421823dd2fac004fffc09d867a8b2407835ef86dbacc4` |
| Web | `sha256:bf1f33a7d83a498ca62689a951bb6422174731fea9238996c03e22d825394464` | `sha256:002da44c60f3844ece63807a1af48587117271c567cca96504a82496898ad813` |
| PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |

El inventario del copiador incluye las imágenes y el código exactos de la revisión. El código versionado se cifró con la clave propia de este entorno y se custodió en B2 con retención de 31 días. Se verificó la firma del comprobante previo `b078dd8a-1f3e-4801-b92d-b22386f65caa`. El identificador del comprobante posterior, su fecha y el resultado de la verificación quedan en el cierre del [PR #142](https://github.com/studiocamaleon/gdi/pull/142).

Pasaron 22 pruebas locales del flujo de archivos, emisión y consultas. La compilación remota validó los contenedores y la conversión a PDF. [Contenedores y PDF](https://github.com/studiocamaleon/gdi/actions/runs/46700034350/job/142830673526) · [Pruebas HTTP](https://github.com/studiocamaleon/gdi/actions/runs/46700034307/job/142830673037).

## 2026-11-26 — Carga de archivos en segundo plano al emitir la OT

Web, API y los dos workers ejecutan `573428967301ada397310dfa057175be5fec341e` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). El historial tiene 326 migraciones, incluida `20261126190000_trabajo_emision_ot`. La carga de archivos usa el almacenamiento local del navegador y el servicio de archivos existente. Se verificaron los permisos de las tablas nuevas y la lectura de OT.

| Servicio | Digest |
| --- | --- |
| API y ambos workers | `sha256:9b97f6781f1cd0a4324421823dd2fac004fffc09d867a8b2407835ef86dbacc4` |
| Web | `sha256:002da44c60f3844ece63807a1af48587117271c567cca96504a82496898ad813` |

Se promovieron los mismos dos digests de staging. La web respondió al ingreso. Desde la API se comprobó la lectura de una OT, un cobro vinculado y un archivo confirmado en un ítem. El generador PDF convirtió una página ficticia. La migración conservó los recuentos de empresas, usuarios, órdenes y lotes fiscales activos. Las pruebas que crean órdenes, movimientos de caja y adjuntos se ejecutaron en staging. [Mediciones por escenario](../staging/VALIDACION.md).

La publicación conservó los recursos de las máquinas. Se verificaron la firma y el manifiesto descifrado del comprobante posterior `8f954f7e-d1ef-4e4b-bc68-85a24ffbeb1c` del 2026-11-26T19:57:01.075Z, junto con las fuentes y las imágenes desplegadas. El último ensayo de restauración integral figura en el registro anterior.

Antes de revertir, terminar o reintentar las cargas pendientes desde el navegador de origen y drenar la cola de emisión. Conservar las dos tablas y restaurar la web `sha256:1365485109290971eae955fceb37aedf7ae5218e5fba19e2b005f94c8547fa1b` y el backend `sha256:dbfd74f4e0aba840152c2ffc43f80444ed182ed55313432b29eaad0376677a55` en este entorno.

## 2026-11-26 — Punto de entrega y despacho por localidad

La web, la API y ambos workers ejecutan `ddcb0a8399932b1aa78ceb4711822650337ad19f` del [PR #139](https://github.com/studiocamaleon/gdi/pull/139). El cambio usa el campo de despacho que ya tenían las OT y la misma serie de 325 migraciones. Las máquinas conservaron sus recursos.

| Servicio | Digest verificado |
| --- | --- |
| API y ambos workers | `sha256:dbfd74f4e0aba840152c2ffc43f80444ed182ed55313432b29eaad0376677a55` |
| Web | `sha256:1365485109290971eae955fceb37aedf7ae5218e5fba19e2b005f94c8547fa1b` |
| Generador PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Verificación en producción

Se promovieron por digest las dos imágenes probadas en staging. Se comprobó la revisión dentro de los cuatro procesos y se comparó la configuración de cada máquina con la anterior. La página de ingreso respondió HTTP 200 y el control de salud de la web respondió correctamente. La API leyó una OT y su campo de despacho en una transacción de solo lectura. El generador PDF convirtió una página de prueba.

### Respaldo y reversión

Las fuentes de la versión quedaron cifradas bajo custodia y se actualizó el inventario del copiador con las imágenes publicadas. Consultar el identificador, la fecha del comprobante posterior y el resultado de la verificación de firma, manifiesto e imágenes en el [registro de cierre del PR #139](https://github.com/studiocamaleon/gdi/pull/139). La restauración integral corresponde al ensayo anterior.

Para revertir esta publicación, volver a la web `sha256:5403118e6634e4be845020b67536aba3c0ecc8242114e1a3d5a84580a5e54c43` y a API/ambos workers `sha256:a5fa71bbdcf7ac43093301863a3bf9704cdb004229f3800f4e9555c21fcf0ec5` en el registro de este entorno. Conservar el esquema y los destinos ya cargados. La versión anterior exige domicilio al editar un despacho.

## 2026-11-26 — Rendimiento de OT, producción y despachos

[PR integrador #138](https://github.com/studiocamaleon/gdi/pull/138), con los PR #134, #135, #136 y #137. Web, API y ambos workers ejecutan `aa75cf6248ffc7205376fe4015b48c07f82767b1`. La API consultó la base y el servicio PDF convirtió una página ficticia. El historial pasó de 323 a 325 migraciones y se conservaron los recuentos de control.

| Servicio | Digest vigente |
| --- | --- |
| API y ambos workers | `sha256:a5fa71bbdcf7ac43093301863a3bf9704cdb004229f3800f4e9555c21fcf0ec5` |
| Web | `sha256:5403118e6634e4be845020b67536aba3c0ecc8242114e1a3d5a84580a5e54c43` |
| PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Comprobación de producción

Se promovieron por digest las imágenes de staging. El índice de medianas quedó válido y se leyó una OT con el esquema de despachos en una transacción de solo lectura. El renderizador generó en memoria una etiqueta ficticia de 1200 × 800 px. Tanto el acceso de la aplicación como la API pública respondieron HTTP 200. La sesión autenticada de producción abrió el listado de órdenes y mostró «Despachar por transporte» en el formulario de creación. El worker fiscal y la API pasaron el control de configuración. El recorrido que emitió y completó una orden está documentado en la [validación de staging](../staging/VALIDACION.md).

### Respaldo y reversión

Antes de migrar se verificaron dentro de producción la firma y la huella del comprobante `f2f533a1-e3c0-4c20-a9cb-7eb67dd787b8`, completado el 2026-11-26T05:46:45.568Z (UTC). Después de publicar se actualizaron la fuente cifrada y el inventario del copiador con las imágenes activas. El [registro de cierre del PR #138](https://github.com/studiocamaleon/gdi/pull/138) referencia el comprobante posterior, su fecha y los controles de firma, huella y revisión. La restauración integral corresponde a un ensayo anterior.

Para volver a la aplicación anterior, restablecer web `sha256:c7b317564907cdeee05cb193db163ca0c8a853e4561a71451d4b29c167311452` y API/ambos workers `sha256:26b9b76b74650bfbd1d8e5ede96efcbbb68fb720207df551aee738c1d153126f` en los registros propios del entorno. El índice y el campo opcional son aditivos. Conservar los datos de despacho capturados y el esquema al revertir el código.

## 2026-11-25 — Publicación del cierre de PR y ramas

Lucas autorizó revisar e integrar los doce PR pendientes, publicar el lote e incluir los avances locales de Chile y el plan/prototipo de GrafoCommerce. [PR integrador #133](https://github.com/studiocamaleon/gdi/pull/133), con historial conservado. Alcance y equivalencias de ramas en [el registro de cierre](../../docs/cierre-ramas-2026-11-25.md).

Revisión de aplicación **`101ed93273837bfbbb96a60497f3d9f33f9c4563`**, confirmada dentro de web, API y ambos workers con Node 24.21.0. Se promovieron las cuatro imágenes comprobadas en staging por digest, **sin reconstrucción**. Las fuentes operativas `7eec79adda42779b56736e816ff69b9b45917a76` incluyen el ajuste de espera PDF y su registro; también quedaron cifradas bajo custodia. Los commits documentales posteriores no cambian la aplicación ejecutada.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:26b9b76b74650bfbd1d8e5ede96efcbbb68fb720207df551aee738c1d153126f` |
| Web | `sha256:c7b317564907cdeee05cb193db163ca0c8a853e4561a71451d4b29c167311452` |
| PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Publicación y salud

Antes de actualizar la aplicación se verificaron configuración, salud, respaldo reciente y ausencia de emisiones, lotes, PDFs o trabajos BullMQ activos. Se aplicaron sólo `20261103200000_piloto_desde_invitacion` y `20261103220000_clientes_rut_chile`: 321 → 323 migraciones, recuentos conservados y sin seed/reset. No se copiaron credenciales entre entornos.

Se conservaron las máquinas, tamaños, redes, dominios y accesos. Único ajuste adicional: `CHROMIUM_START_TIMEOUT=60s` en PDF, igual que staging. El valor predeterminado de 20 segundos agotaba el arranque del Chromium actualizado; se detuvo el avance del lote, se corrigió la espera y se inició la máquina con esa configuración antes de continuar. Tras quedar saludable se actualizaron API, ambos workers y web. Se verificó la versión real por servicio, base disponible y generación de PDF válida con Chromium `156.0.8078.108`.

### Recorridos comprobados

Trabajo a medida, pago parcial, archivo desde la orden sin «Editar orden» y notas amarillas en ambas vistas están aprobados sobre estas mismas imágenes en [staging](../staging/VALIDACION.md#2026-11-25--cierre-integrado-de-pr-y-avances-locales). También están comprobados RUT, alta pública, caja CLP, aislamiento de empresa, pilotos/invitaciones, geometría y recuperación aislada. En producción se comprobó la pantalla Operación diaria, con sus columnas y sin alertas de error. API y worker conservan la misma configuración fiscal; esa comparación no emite ni consulta comprobantes ante ARCA. Se usaron comprobaciones de salud y lectura, sin pagos ficticios ni facturas reales. GrafoCommerce sigue siendo un plan/prototipo con pagos simulados. No se habilitaron ventas Paddle ni integraciones externas nuevas.

### Respaldos — incidente recuperado y copia posterior verificada

El control previo detectó que los intentos posteriores al 24/11 a las 12:17 UTC fallaban en B2 con HTTP 503 `service_unavailable` durante `b2_upload_file`. El copiador de #124 renueva el destino y reabre el archivo en hasta tres intentos acotados; sus pruebas y una copia real en staging pasaron. Se promovió primero su mismo digest, conservando la aplicación b411 y las 321 migraciones hasta obtener una copia previa válida.

Copia previa `552264b9-f51e-4be6-ae0d-58654f503084`, 25/11 20:03 UTC, 2.354 archivos y 321 migraciones: firma y manifiesto verificados. Su inventario de aplicación corresponde a b411; el reemplazo del copiador está registrado separadamente en esta publicación.

Copia posterior **`f629f32d-3e08-455a-ba5a-0a24ceab441d`**, terminada **2026-11-25T20:43:27.161Z**: firma, huellas y manifiesto descifrado correctos; **323 migraciones**, **2359 archivos**, revisión `101ed93273837bfbbb96a60497f3d9f33f9c4563` y los cuatro digests de esta tabla. Incluye las fuentes de aplicación y la configuración operativa `7eec79adda42779b56736e816ff69b9b45917a76`. El inventario activo conserva hasta diez revisiones; las fuentes antiguas retiradas de ese índice siguen guardadas en el almacenamiento privado y en los comprobantes previos. No se eliminaron objetos de respaldo ni se desactivó el monitor.

Esta verificación del comprobante no repitió la restauración de producción. Las pruebas aisladas de recuperación del lote usan identidades ficticias, lector de sólo lectura y servicios externos simulados.

### Reversión y cierre

La revisión anterior b411 y sus digests están en el registro del 20/11. Las dos migraciones son aditivas y permiten volver a las imágenes de aplicación anteriores sin borrar datos. Se conserva la espera de 60 segundos para PDF; revertir una imagen no revierte el esquema ni restaura datos. Los detalles de CI, merge y cierre de los PR absorbidos se completan en #133; antes de iniciar trabajo nuevo se debe comprobar que `main`, GitHub y local estén alineados.

## 2026-11-20 — Trabajo a medida, pagos, archivos y notas

Lucas autorizó aplicar en producción el lote previamente verificado en staging. [PR integrador #132](https://github.com/studiocamaleon/gdi/pull/132), que conserva los commits de Trabajo a medida del [PR #131](https://github.com/studiocamaleon/gdi/pull/131) y los 12 commits entregados mediante bundle. Revisión ejecutada **`b4118ccfc952b3fcd36bd4157334b6e0ba9ed64d`**, confirmada dentro de web, API y ambos workers. Los commits posteriores registran la operación, sin modificar el código de aplicación publicado.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:9b66843c8bed87b90da0d1673767bf62526a673d3b23694fe6d933bfff12cb0e` |
| Web | `sha256:01b6b5ab7f32662038fe95e14d4719036c8ee48cd0d9bd5e3a614ba5dc2ea5be` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

Las imágenes se copiaron a los registros `grafoprint-production-api` y `grafoprint-production-web`, comprobando que los manifiestos conservan exactamente los digests de staging. Sin reconstrucción. Marketing, Grafo3D, dependencias y configuración de Vercel no cambian.

### Trabajo a medida

Chrome, con la sesión existente de producción, comprobó Nueva orden → Productos → Agregar producto → Crear trabajo a medida. El formulario cargó las rutas, estaciones y tarifas del taller. Una transacción de sólo lectura sobre el backend publicado comprobó el permiso administrativo, las capacidades reales de la empresa, diez centros, 41 rutas, siete estaciones y la integridad del catálogo. No se agregó el trabajo ni se guardó una orden de prueba.

### Pagos desde la orden

En una orden existente, sin entrar en «Editar orden», se comprobó el acceso «Registrar pago parcial o total» con el vínculo a esa orden. No se registraron cobros ni comprobantes de ensayo en producción. El registro completo de un pago ficticio de ARS 2.100, con retorno a la orden y saldo correcto, ya se había probado sobre las mismas imágenes en staging.

### Archivos desde la orden

La vista de consulta mostró los cuatro adjuntos existentes del producto y el control habilitado «Arrastrá archivos de la orden». No se subieron ni borraron archivos de clientes. La carga completa de un SVG ficticio y su aparición posterior en el sheet se había comprobado en staging.

### Notas de producción

La nota existente de un producto apareció con fondo amarillo en el flujo de la orden y en su sheet de Operación diaria. Verificación visual y estilo calculado coincidente: `bg-yellow-100`, `oklch(0.973 0.071 103.193)`. No se alteraron notas, estados ni asignaciones del taller. Cero errores de consola en el recorrido; capturas e identificadores quedan fuera de Git.

### Migraciones, operación y controles

- **321 migraciones**, sin pendientes: se aplicaron `20261118120000_trabajos_a_medida` y `20261120120000_estacion_paso_a_medida`. Historial y checksums previos intactos; cantidades y huellas de identificadores iguales antes/después en siete tablas principales. Sin seeds, resets ni cambios de catálogo. El permiso nuevo se asignó sólo a roles Administrador del sistema, según la migración verificada.
- Antes de actualizar: cero trabajos activos en colas, emisiones pendientes de verificación, lotes fiscales o PDF en proceso. Machines API cambió únicamente la imagen de los cuatro servicios. Recursos, red, secretos, comandos, servicios, reinicios y configuración de cada máquina conservados. PDF mantiene su configuración de producción; el ajuste de espera de Chromium a 60 segundos continúa siendo exclusivo de staging.
- Salud web/API 200, API protegida directa 403 y BFF anónimo 401. Configuración fiscal de API/worker coincidente antes y después. Consulta de conexión/delegación con ARCA desde el worker correcta, con certificado cifrado y **cero emisiones**.
- **147 pruebas locales** y compilaciones remotas completas aprobadas antes de staging. CI del candidato `4005f52a4`: [HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/44837584403), [contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/44837584319), los tres análisis y el check CodeQL aprobados; cero alertas abiertas del PR. El cierre de #132 registra también el CI del commit documental final y las conversaciones resueltas.

### Respaldo, integración y reversión

Comprobante previo `9c097eda-8957-47e2-a14d-c579e54dab84`, completado `2026-11-20T23:20:08.512Z`, con firma, huellas y manifiesto descifrado verificados. Fuente exacta cifrada bajo custodia de producción. Inventario del copiador actualizado con las imágenes ejecutadas y diez fuentes, conservando las de reversión, PDF y copiador. La fuente histórica retirada del inventario activo continúa en el catálogo privado y almacenamiento cifrado; no se borró ningún archivo custodiado. El [cierre de #132](https://github.com/studiocamaleon/gdi/pull/132) registra el comprobante posterior, su revisión, imágenes y verificación. No se repite una restauración SQL completa.

Integración mediante merge que conserva los commits; #131 queda incluido por ascendencia y su cierre se comprueba al terminar. #127 y todos los PR independientes permanecen fuera del lote. La revisión del merge y su relación con la revisión ejecutada se registran en #132.

Reversión de imágenes: API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:ad915f6a7d534d549187eb90dfc17c079562539a3e5e101f17953822532e7b74`; web a `registry.fly.io/grafoprint-production-web@sha256:cfb47440bcfe191cd6861770510f35bbe399c00e911f7b7f5b67cd20a02c9c8b`, revisión anterior `821dd09e5e1d785e5f76a3e3690f056448104267`. Antes de volver, comprobar los trabajos a medida que se hayan creado: la versión anterior no implementa ese modelo. Conservar esquema aditivo y datos, sin resets ni restauración sobre la base existente. Preservar la configuración de producción y restituir el inventario del copiador al estado realmente ejecutado.

## 2026-11-17 — Clientes completos y corrección fiscal para refacturar

Lucas autorizó publicar e integrar el [PR #130](https://github.com/studiocamaleon/gdi/pull/130), después de su validación local y en staging, y confirmó el uso de los datos actuales del cliente. Revisión ejecutada **`821dd09e5e1d785e5f76a3e3690f056448104267`** en web, API y ambos workers. Se promovieron exactamente los manifiestos verificados en staging, comprobando sus digests, sin reconstruir. Los commits posteriores sólo registran la validación y publicación; los PR independientes quedan fuera del lote.

**Cambio:** la búsqueda de clientes consulta todo el padrón por nombre, razón social o CUIT y permite recorrer páginas. La nota de crédito total prepara un borrador con la identidad, letra, ítems, descuentos, impuestos, moneda y órdenes originales. Al emitirse, libera la facturación de las órdenes y conserva sus pagos para la nueva factura con datos actuales. Un borrador de factura desactualizado se rechaza antes del primer envío y se puede descartar. El detalle y el PDF conservan la identidad fiscal histórica. Ver [el circuito y sus límites](../../docs/correccion-fiscal-clientes.md).

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ad915f6a7d534d549187eb90dfc17c079562539a3e5e101f17953822532e7b74` |
| Web | `sha256:cfb47440bcfe191cd6861770510f35bbe399c00e911f7b7f5b67cd20a02c9c8b` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Pruebas previas:** 108 pruebas de API y 32 de interfaz, tipos y lint aprobados. Incluyen B pagada → NC B → nueva A, conservación del pago, USD, varias alícuotas, órdenes agrupadas, crédito duplicado, permisos y separación entre empresas. Compilaciones remotas completas y CI aprobados; cero alertas abiertas de CodeQL y conversaciones pendientes antes de publicar. En staging se repitió el circuito con el backend compilado, proveedor manual y datos ficticios revertidos al finalizar. [Registro de staging](../staging/VALIDACION.md). Marketing y Grafo3D sin cambios.

**Producción, sin escrituras fiscales:** transacción de sólo lectura comprobó búsqueda paginada, selección por ID y CUIT con guiones, identidad histórica de la factura, estado emitido y pagado, y condición fiscal actual del cliente. Chrome confirmó la búsqueda fuera del límite anterior, identidad actual y letra A; la pantalla de corrección mostró la letra B, receptor, importe y orden originales. No se crearon borradores, notas de crédito, facturas ni cobros de ensayo. Captura e identificadores permanecen en evidencia privada, fuera de Git.

**Operación fiscal y salud:** cero trabajos activos, emisiones pendientes de verificar, lotes o PDF en proceso antes de actualizar. Configuración fiscal de API y worker coincidente antes y después. Consulta de conexión con ARCA de producción correcta desde el worker, usando el certificado cifrado y sin emitir. Revisión ejecutada comprobada en los cuatro servicios actualizados; seis servicios de producción saludables. Web/API 200, búsqueda anónima 401 y API privada directa 403. Machines API cambió sólo las imágenes; recursos, secretos, arranque y configuración de aplicación preservados. PDF y copiador conservan sus imágenes. 319 migraciones, ninguna nueva; sin seeds, resets ni cambios de catálogo. Los cinco servicios de staging se apagaron por inactividad y su copiador siguió activo, conservando el mecanismo independiente de #127.

**Respaldo:** comprobante previo con firma y manifiesto verificados; fuente exacta cifrada bajo custodia. Inventario del copiador actualizado con las imágenes ejecutadas y diez fuentes. Se rotó una revisión antigua del inventario nuevo, conservando las fuentes vigentes, las de reversión y las de PDF/copiador; el catálogo completo, el archivo cifrado y las copias anteriores no se borraron. El [cierre del PR #130](https://github.com/studiocamaleon/gdi/pull/130) registra el comprobante posterior y la verificación de firma, huellas, descifrado, revisión e imágenes, además del CI final. No se repite una restauración SQL completa en esta publicación.

**Reversión:** cambiar sólo las imágenes de API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:96243ac4f3f29aa1ce643e81c324d34821ab1b6f98377f31b091d77531d73bf8` y web a `registry.fly.io/grafoprint-production-web@sha256:6d63e8a1b37b649ec2c8fbcc1e8a40b84690e4b1cd4204b9a81c2f4e8977fc38`. Conservar configuración, recursos y los otros servicios; restituir el inventario previo del copiador. No revertir base ni datos. La reversión recupera la lista limitada y la pantalla anterior de corrección fiscal.

## 2026-11-16 — Configurar y agregar productos sin bloquear la orden

Lucas autorizó corregir las trabas, comprobar precios/entregas y publicar en producción. [PR #129](https://github.com/studiocamaleon/gdi/pull/129), desde `main` actualizado. Revisión ejecutada **`e01215db942207a84f27bfa5616eca1b29ae6f52`**; el commit posterior sólo documenta el despliegue. Se promovió el manifiesto probado en staging, conservando exactamente su digest, sin recompilar. Los PR independientes permanecen fuera del lote.

**Cambio:** la estimación de entrega simulaba todo el taller durante el render de la ficha y volvía a simularlo al completar las fechas. Ahora el mismo motor corre en un worker del navegador; sólo los cambios de receta, materiales o carga del taller disparan una nueva simulación. Cancela respuestas obsoletas, omite las simulaciones sin recetas estimables y mantiene las fechas manuales. Se puede seguir configurando productos durante el cálculo; guardar o emitir espera el resultado vigente.

| Servicio | Digest ejecutado |
| --- | --- |
| Web, actualizada | `sha256:6d63e8a1b37b649ec2c8fbcc1e8a40b84690e4b1cd4204b9a81c2f4e8977fc38` |
| API / worker / worker-pdf, conservados | `sha256:96243ac4f3f29aa1ce643e81c324d34821ab1b6f98377f31b091d77531d73bf8` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Pruebas:** 171 casos locales aprobados, lint y tipos del módulo; compilación remota con tipos completos, [HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/43950368932), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/43950368964), CodeQL y Vercel aprobados en la revisión ejecutada. Cero alertas abiertas de CodeQL. La comparación del worker compilado servido desde staging con el motor anterior conserva exactamente las estimaciones y fechas, incluidos calendarios, abastecimiento y margen. Detalles y límite del ensayo de staging en [su registro](../staging/VALIDACION.md). Marketing y Grafo3D sin cambios.

**Recorrido real en Chrome:** tres agregados locales a una ficha nueva, con talonarios y vinilo, tardaron **373, 401 y 434 ms** desde la acción hasta la lectura de la pantalla. Antes se había medido una pausa de 6–8 segundos al sumar productos; inmediatamente antes de publicar, un nuevo ensayo volvió a superar el plazo de 2,9 segundos del clic. Son mediciones de este recorrido, no una garantía para todas las configuraciones. Cambios rápidos de cantidad conservaron el último valor y su precio. El total del producto de control coincidió antes/después y la suma de las tres líneas fue correcta. Las entregas automáticas se completaron con el margen del taller; una fecha manual posterior permaneció intacta al agregar productos y al renovar la carga del taller. Cero errores de consola. No se guardaron órdenes, presupuestos, cobros ni facturas de ensayo. Capturas, precios e identificadores permanecen en evidencia privada, fuera de Git.

**Operación:** web saludable, revisión ejecutada comprobada, worker compilado accesible y sesión anónima rechazada. Machines API cambió sólo la imagen; configuración, recursos y secretos comparados y conservados. API y workers siguen en `5fdf610f13e0857d2700d29b318de9a31d8c0dc8`, con la corrección del tóner. Sin migraciones, seeds, resets ni cambios de catálogo. Compilación remota; no se reinició Docker ni se modificaron otros proyectos. Staging conserva su encendido bajo demanda y se liberó la retención temporal al terminar las pruebas.

**Respaldo:** copia previa con firma y manifiesto verificados; fuente exacta cifrada bajo custodia. Inventario del copiador actualizado con la combinación real de imágenes y diez fuentes, preservando las anteriores. El [cierre del PR #129](https://github.com/studiocamaleon/gdi/pull/129) registra el comprobante posterior y su verificación de firma, huellas, descifrado, revisión e imágenes, además del CI final sobre el commit documental. No se repite una restauración SQL completa en esta publicación.

**Reversión:** cambiar únicamente la imagen web a `registry.fly.io/grafoprint-production-web@sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211`, conservar los otros servicios y restituir el inventario previo del copiador. No revertir base ni datos. La reversión recupera las pausas anteriores del cotizador, pero conserva la corrección del tóner en la API.

## 2026-11-16 — Corrección urgente del tóner de talonarios

Lucas autorizó corregir y publicar directamente en producción, **sin pasar por staging**, por la urgencia del cálculo. El [PR #128](https://github.com/studiocamaleon/gdi/pull/128) parte de `main` actualizado. Revisión ejecutada: **`5fdf610f13e0857d2700d29b318de9a31d8c0dc8`**. Compilación remota, pruebas locales y CI previos a la publicación. No se incorporaron las propuestas independientes #123–#127.

**Corrección:** la imposición de talonarios ya contiene el área de todas las hojas. El cálculo de consumibles la interpretaba como el patrón de un solo pliego y volvía a multiplicarla. Ahora original y copias heredadas informan explícitamente el área total; caras y merma se aplican una sola vez. Las posiciones vacías no consumen tóner. Se conserva el aprovechamiento y la cantidad de papel. Las cotizaciones guardadas no cambian automáticamente: requieren recalcular.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:96243ac4f3f29aa1ce643e81c324d34821ab1b6f98377f31b091d77531d73bf8` |
| Web, conservada | `sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Pruebas:** 97 pruebas locales en cinco suites, incluidas 18 regresiones del tóner; 16 de las nuevas pruebas reproducían el error antes del cambio. Cubren cantidades 1, 3, 4, 20 y 40; ambos modos de talonario incompleto, copias heredadas, doble faz y merma. [HTTP y permisos](https://github.com/studiocamaleon/gdi/actions/runs/43882197144), [contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/43882197058) y CodeQL aprobados en la revisión ejecutada; cero alertas abiertas para el PR y cero conversaciones pendientes. Se incluye el ajuste compartido de Chromium a `156.0.8078.79-1~deb13u1`, necesario para compilar CI porque la versión anterior ya no está disponible; no se publicó otra imagen del generador PDF ni el resto de #127. Marketing y Grafo3D sin cambios.

**Producción:** cotizaciones completas dentro de una transacción de sólo lectura, con el catálogo real, para talonarios de 10 × 15 cm, 50 hojas, simple faz y blanco y negro. Resultado: 4 unidades = **1,35 g**, 20 = **6,75 g**, 40 = **13,5 g**. Antes, los dos últimos casos calculaban 33,75 g y 135 g. Chrome confirmó el recorrido de 20 unidades y cuatro por hoja, con 250 pliegos y precio recalculado. No se guardaron órdenes ni presupuestos de prueba.

**Operación:** API y base saludables; versión comprobada en API y ambos workers. Configuración de las tres máquinas conservada íntegramente salvo la imagen, incluidos recursos, comandos, reinicios y tiempos de cierre. Colas, lotes fiscales y documentos PDF en proceso: cero antes de actualizar. Configuración fiscal API/worker coincidente. Sin migraciones, cambios de catálogo, seeds ni alteraciones de órdenes existentes. Web y generador PDF conservan sus imágenes anteriores.

**Respaldo:** fuentes de la revisión cifradas y custodiadas; inventario del copiador actualizado con nueve revisiones, conservando las anteriores. Comprobante previo de `2026-11-16T13:13:49.097Z` verificado. El resultado del comprobante posterior se registra en el cierre de #128: verificación de firma, huellas, descifrado del manifiesto y coincidencia de revisión e imágenes. No se repite una restauración SQL completa en esta publicación.

**Reversión:** restituir únicamente API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c`, manteniendo configuración y datos. Restituir el inventario privado anterior del copiador. El esquema no cambió; no restaurar la base sobre producción.

**Integración:** el cierre integra #128 con sus commits después de comprobar el CI final del registro documental. Las imágenes siguen correspondiendo a `5fdf610f13e0857d2700d29b318de9a31d8c0dc8`. #127 conserva su alcance independiente de staging; los demás PR pendientes quedan fuera de esta publicación. La evidencia final del merge queda asociada al PR.

## 2026-10-27, 23:02 UTC — Cartel Backlight completo en producción

Lucas autorizó promover el [PR #122](https://github.com/studiocamaleon/gdi/pull/122) y crear «Cartel Backlight» con hierro 20 × 20, lona Backlight, tubos de 60 o 120 cm a 220 V sin fuente, fondo y cenefas. Revisión funcional **`0849d73dd06fe244c9ebcd8021c0a6504a8a10ff`**, comprobada primero en local y staging. API, ambos workers y web ejecutan esa revisión; imágenes promovidas por digest, sin reconstruirlas entre entornos.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c` |
| Web | `sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Producto publicado:** `CARTEL-BACKLIGHT`, activo, con cinco productos auxiliares y seis componentes efectivos. El nodo bastidor doble usa el perfil de hierro 20 × 20 del catálogo y emite despiece, vista 3D y medidas de interior, lona con demasía, fondo y cenefas. La iluminación compara tubos enteros autorizados de 60/120 cm a 220 V y ambas orientaciones, con paso de catálogo de 30 cm y holgura de 2 cm. Elige la alternativa compatible de menor costo de tubos, sin fuente externa ni mezcla de largos dentro de un cartel. Fondo en chapa separada; cenefas horizontales y laterales con solapas de 2 cm y nesting compartido. Incluye cableado, fijaciones, preparación, plegado y armado final.

Se reutilizaron los materiales reales sin duplicarlos: **seis productos nuevos, cero materiales y cero variantes nuevas**. La ficha de tubos ahora identifica su largo y plantilla específica, conservando potencia, tensión, precio y separación. Por confirmación del titular, sólo la variante de chapa galvanizada de 122 × 244 cm pasó de precio por m² a precio por hoja; se conservaron unidades de stock/uso/compra y las demás variantes. Una lectura posterior comparó ambos materiales con sus capturas previas y confirmó exclusivamente esos cambios. La receta original de Lona Backlight permaneció igual; el compuesto usa una copia configurada con demasía. Identificadores, precios comerciales y capturas privadas fuera de Git.

**Cotizaciones del motor en producción:** los mismos cinco casos de staging pasaron con el catálogo real. 240 × 120 × 15 cm para cantidades uno, dos y tres utiliza 12 tubos de 60 cm por cartel y dos, tres y cinco chapas totales respectivamente. 180 × 90 × 20 cm utiliza seis tubos de 60 cm y dos chapas. 300 × 150 × 20 cm utiliza diez tubos de 120 cm y cinco chapas, con panelizado. Verificados costos por hoja, cantidades, herencia de medidas, agrupación exclusiva de cenefas, 20 minutos de plegado por cartel y ausencia de fuente.

**Chrome:** ficha publicada y vigente, cotización completa de 240 × 120 × 15 cm, plano con 12 tubos, cuatro filas y 108 W a 220 V; lona, fondo independiente, cuatro cenefas de 19 cm de ancho en una chapa y bastidor 3D con 18 piezas y tres barras. Consolas de ficha y cotización sin errores. No se guardaron OT ni presupuestos de prueba ni se emitieron comprobantes. El cálculo conserva los ritmos de taller preparados y margen del 25%; separación y tiempos se pueden ajustar en la receta. La estimación no sustituye la validación física de uniformidad según profundidad y lona.

**Controles:** 76 pruebas relacionadas de API y siete de web; cinco cotizaciones completas locales y de staging, además de producción. [HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40593127344), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/40593127498), CodeQL sin alertas abiertas del PR y Vercel aprobados en la revisión funcional. El cierre documental se comprueba nuevamente antes del merge. Compilaciones remotas con tipos; constructor temporal propio retirado. Sin builds de producción en la Mac ni cambios en Docker u otros proyectos.

**Operación:** seis servicios saludables, tamaños conservados (API de producción performance, una CPU y 2 GB), secretos de los ocho servicios de aplicación de ambos entornos sin cambios. Web/API 200, API directa 403 y BFF sin sesión 401. Configuración fiscal API/worker coincidente y consulta ARCA de sólo lectura aprobada, con cero emisiones. Migración aditiva `20261027160000_tira_led_carteleria` aplicada: **319 migraciones**, ninguna pendiente, checksums anteriores intactos. Sin seeds ni resets; empresas, usuarios, órdenes y archivos de los controles previos conservados. Cero lotes fiscales activos antes de actualizar.

**Respaldo:** fuentes exactas cifradas custodiadas por 31 días e inventarios actualizados. Antes de desplegar se detectaron dos intentos horarios fallidos de producción (21 y 22 UTC); el diagnóstico de origen y destino fue correcto y una ejecución supervisada completó una copia a `2026-10-27T22:24:27.964Z`, con firma y manifiesto comprobados. No se determinó la causa de esos fallos ni se alteraron imagen, monitor, cifrado, aislamiento o programación del copiador. Tras actualizar su inventario, la ejecución normal completó la copia posterior **`2026-10-27T23:01:10.469Z`**: firma, huellas y descifrado del manifiesto verificados, revisión, fuentes e imágenes coincidentes, 319 migraciones y 938 archivos. **No se repitió una restauración SQL completa.**

**Reversión:** API/workers a `registry.fly.io/grafoprint-production-api@sha256:23570178c1d0c9b4a80123199d0dfdbf1d54bc1712c82d7ae5e2b86cecaf12c0`; web a `registry.fly.io/grafoprint-production-web@sha256:6f1fe0a935ddbbf59b3f82d94ca48dcaf8602e54aeaba0f5029c32c05e4c03e9`. Conservar PDF, esquema aditivo, datos y corrección confirmada del precio por hoja. Desactivar el Backlight si se vuelve a una versión sin estas familias; la ficha anterior de tubos está capturada en privado para una reversión de catálogo dirigida. Restituir el inventario de respaldo correspondiente; no restaurar encima de producción ni borrar órdenes.

**Integración:** el cierre fusiona #122 en `main` después de su CI final, conservando commits. El commit documental posterior no cambia las imágenes ejecutadas. Se comprueba que `origin/main` contenga la revisión funcional y que los PR independientes continúen abiertos. No hay PR absorbidos en este lote.

## 2026-10-26, 23:22 UTC — Carteles compuestos y vinilo sin impresión con troquelado

Lucas autorizó publicar las mejoras de carteles compuestos del [PR #120](https://github.com/studiocamaleon/gdi/pull/120) y la corrección de vinilo del [PR #121](https://github.com/studiocamaleon/gdi/pull/121), después de las pruebas de staging. Se promovieron las mismas imágenes verificadas, sin reconstruir: backend **`dfa866cba1ee44326d8845419aef0b9385a49ac4`**, combinación de ambos cambios; web **`7bd8703295cd1d857fe1afb0c91bbaeff300c996`**. El código del lote integrado coincide con la revisión combinada; sólo difieren estos registros documentales. Marketing y los demás PR quedan fuera.

**Carteles:** un solo SVG/DXF y ancho final proporcional alimentan los componentes. El diseño aparece antes de los materiales y cada componente utiliza tarjetas ilustradas de placa. El resumen refleja el plan calculado y permite revisar los layouts por material y máquina. El frente láser puede dividir piezas sobredimensionadas, con unión recta por defecto; Polyfan conserva encastres. Se respetan las políticas explícitas de máquina y la protección de recorridos CAD internos.

**Vinilo:** el nesting inicial incorpora márgenes, separación y orientación del plotter activo que comparte el rollo. El corte conserva esas posiciones y el material incluye el largo necesario. «Sin impresión» mantiene tiempo y costo de impresión en cero; continúa el rechazo de rollos que físicamente no entran en la máquina.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:23570178c1d0c9b4a80123199d0dfdbf1d54bc1712c82d7ae5e2b86cecaf12c0` |
| Web | `sha256:6f1fe0a935ddbbf59b3f82d94ca48dcaf8602e54aeaba0f5029c32c05e4c03e9` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Staging:** los SVG y DXF de diagnóstico cotizan el cartel Polyfan/Metalex a aproximadamente 170 cm, con dos placas, dos layouts y 78 fragmentos. Se comprobaron las partes 1/2 y 2/2 del frente de Metalex. Las 5.000 piezas de vinilo de 4 × 4 cm cotizan sin impresión con medio corte y corte profundo; CMYK también funciona y quitar el corte conserva el resultado anterior. Detalle en [VALIDACION de staging](../staging/VALIDACION.md).

**Chrome en producción:** Vinilo impreso blanco, 5.000 unidades de 4 × 4 cm, «Sin impresión» y «Troquelado / Medio corte» devuelve precio y habilita agregar a la OT, sin el error de márgenes anterior. El cartel compuesto disponible de Polyfan con acrílico cotiza el SVG a 170 cm: dos placas, dos layouts y 77 fragmentos, 39 en Polyfan con una división y 38 enteros en acrílico. Se revisaron ambos lotes y las tarjetas ilustradas. El compuesto Metalex no figura en este catálogo de producción; su división se ensayó en staging con la misma versión. No se guardaron órdenes, presupuestos, cobros ni facturas. Los archivos de diagnóstico, precios, nombres e identificadores privados permanecen fuera de Git.

**Controles:** 117 pruebas locales para vinilo y 181 del lote combinado aprobadas; los recorridos y pruebas previas de carteles constan en staging. [CI HTTP del lote exacto](https://github.com/studiocamaleon/gdi/actions/runs/40414078504) y [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/40414075824) aprobados. CodeQL sin alertas abiertas y Vercel aprobados en los PR de origen. El cierre documental vuelve a comprobar HTTP, contenedores, CodeQL y Vercel antes del merge de #121.

**Operación:** los manifiestos promovidos conservan exactamente sus digests. Revisión comprobada en los cuatro servicios actualizados; seis máquinas saludables, recursos y secretos de aplicación conservados. HTTPS web/API 200, API directa protegida 403 y BFF anónimo 401. Configuración fiscal coherente entre API y worker, y consulta ARCA de sólo lectura desde el worker aprobada, sin emisiones. 318 migraciones completas con checksums intactos, ninguna pendiente; sin migraciones, seeds ni resets. Las lecturas de base verificaron ausencia de lotes fiscales activos. No se compiló en la Mac, no se modificó Docker y no se creó un constructor remoto adicional para esta promoción.

**Respaldo:** copia previa con firma y manifiesto comprobados. Ambas fuentes exactas cifradas quedaron bajo custodia y el inventario del copiador refleja la combinación de revisiones e imágenes. Copia posterior completada `2026-10-26T23:21:43.489Z`: firma, huellas y descifrado del manifiesto comprobados; revisión, ambas fuentes e imágenes coincidentes, 318 migraciones y 862 archivos. Verificación local con las claves bajo custodia, sin transferirlas al servidor. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:6ccd111fb3b890db07307cbbd3a38391b7d668111e9fdd37b761569d552865ae`; web a `registry.fly.io/grafoprint-production-web@sha256:c047ca8b416ca8b64a7c232cd25cdb783a1d6b900fc1617b92ded479e63434a2` (`f94e85fa82`). Conservar PDF y restituir el inventario previo del copiador. No revertir esquema ni borrar datos; la reversión recupera el flujo anterior de carteles y el fallo del vinilo sin impresión con troquelado.

**Integración:** #120 se integró primero en `main` (`69563003fe9cb902fbd6961c60ae12218c367831`). #121 incorpora ese estado sin cambios funcionales adicionales, registra la publicación y se integra después de su CI final. El cierre comprueba que ambos PR estén fusionados, que `main` contenga el código publicado y que los PR independientes permanezcan sin modificar.

## 2026-10-23, 14:26 UTC — Cantidad manual del paso y SVG de más de 30 piezas

Lucas autorizó publicar el [PR #119](https://github.com/studiocamaleon/gdi/pull/119) en staging, probarlo y promoverlo a producción si los controles eran correctos. Revisión funcional **`f94e85fa82eb5117433d11fe788b1dbae83b045a`**, desde `main` (`c9720d56a`). El registro documental posterior no reconstruye las imágenes. Sin dependencias de otros PR ni cambios en marketing.

Al seleccionar «Cantidad ingresada al cotizar», el tiempo usa el dato propio del paso y el editor deja de mostrar «Sobre qué cantidad se aplica». La ayuda aclara el nombre, la unidad y el ritmo. Se conserva la configuración operativa para materiales. La importación, el catálogo, los componentes, la cotización y las capas aceptan hasta 500 diseños vectoriales; se mantienen los límites de tamaño y geometría del archivo.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:6ccd111fb3b890db07307cbbd3a38391b7d668111e9fdd37b761569d552865ae` |
| Web | `sha256:c047ca8b416ca8b64a7c232cd25cdb783a1d6b900fc1617b92ded479e63434a2` |
| PDF | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo funcional:** se reprodujeron ambos problemas en la versión anterior de staging. El mismo SVG ficticio de 50 cuadrados primero mostró el rechazo de 30 piezas y luego se importó completo desde Chrome, se guardó y conservó sus 50 diseños al recargar. La cotización HTTP con esas 50 fuentes fue exitosa y el análisis geométrico acomodó las 50 piezas en una placa. Con ritmo de 8 m²/h, una cantidad propia de 5 m² produce 37,5 minutos aunque la cantidad del producto pase de 3 a 9; 2,5 m² producen 18,75 minutos. La pantalla corregida muestra la explicación y no el selector redundante. El producto ficticio queda en staging para revisión. No se crearon OT, cobros ni facturas para esta prueba.

**Controles:** 60 pruebas web y 81 de API aprobadas en local, incluidos SVG de 50 y 500 diseños, preparación de cotización y acomodo real de 50 piezas. Tipos focalizados de 21 archivos, lint y diff sin errores. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39960578359), [contenedores/tipos y recorrido](https://github.com/studiocamaleon/gdi/actions/runs/39960578342), CodeQL sin alertas abiertas y Vercel aprobados en la revisión funcional. El commit documental final vuelve a comprobarse antes del merge.

**Compilación PDF:** el primer CI reprodujo el fallo por el paquete Chromium `155.0.8059.79` retirado de Debian. Se fijó `156.0.8078.47-1~deb13u1`, comprobado en el [repositorio oficial de Debian](https://packages.debian.org/trixie/chromium). El nuevo CI pasó, incluida la generación de PDF y los controles de privilegios. Staging y producción generaron un PDF sintético por su red privada y confirmaron la versión de Chromium, manteniendo el aislamiento del servicio.

**Operación:** imágenes compiladas en Fly y promovidas por digest, sin reconstruir entre entornos. Los fallos transitorios al subir web/PDF al registro se resolvieron publicando las mismas imágenes ya compiladas; los tokens temporales se revocaron. Revisión comprobada en API, ambos workers y web; seis servicios saludables y recursos conservados. HTTPS web/API 200, API directa protegida 403 y BFF sin sesión 401. Secretos de aplicación conservados. Worker fiscal de producción comprobado con su configuración y una consulta ARCA de sólo lectura, sin emitir comprobantes; staging conserva el proveedor manual. Constructor temporal propio retirado. Sin compilaciones de producción, cambios de Docker ni interrupciones de otros proyectos en la Mac.

**Datos:** 318 migraciones completas, checksums intactos y ninguna pendiente. Sin migraciones, seeds ni resets. En producción se comprobó la interfaz seleccionando cantidad manual en un editor sin guardar y se validaron los servicios mediante lecturas; el PDF sintético no se guardó como documento comercial. Accesos, nombres e identificadores privados permanecen fuera de Git.

**Respaldo:** fuentes exactas cifradas, inventario actualizado y copia posterior completada `2026-10-23T14:23:35.724Z`. Firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 726 archivos. Custodia y descarga cifradas mediante el copiador existente; verificación local sin transferir claves privadas al servidor. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:ce102c1db524ad8ed169f0ae33ade0142896590930b7c60f08f820f5f4c51b91`; web a `registry.fly.io/grafoprint-production-web@sha256:784542e77ef1b1b56183b251ba390fb6fa5cfb00f65212a426da8a557050fc4b`; PDF a `registry.fly.io/grafoprint-production-pdf@sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92`. Restituir el inventario del copiador; no revertir esquema ni borrar datos. La reversión vuelve a limitar la edición/importación vectorial a 30 diseños y puede impedir operar colecciones mayores ya guardadas.

El cierre integra #119 en `main` y consulta los PR abiertos. No hay PR absorbidos; WhatsApp #116 y las dependencias automáticas son trabajos independientes.

## 2026-10-21, 16:54 UTC — Empleado vinculado al administrador y vendedor automático

Lucas autorizó publicar el [PR #118](https://github.com/studiocamaleon/gdi/pull/118), probar la asociación de su administrador y una OT en staging y, si funcionaba, promover a producción. Revisión funcional **`231f5727036285d54643a520c1975bc6af8b6f02`**, desde `main` (`d44a067c3`). El registro documental posterior no reconstruye imágenes. WhatsApp #116 y las propuestas de dependencias quedan fuera.

Configuración → Usuarios permite vincular, cambiar o quitar el empleado de usuarios existentes, incluido el propio administrador, conservando rol y acceso. El empleado asociado es el vendedor predeterminado de nuevas OT y presupuestos cuando no se elige otro. Se rechazan legajos ajenos, dados de baja u ocupados por otro usuario; el cambio es transaccional y queda auditado. El historial comercial conserva su vendedor.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ce102c1db524ad8ed169f0ae33ade0142896590930b7c60f08f820f5f4c51b91` |
| Web | `sha256:784542e77ef1b1b56183b251ba390fb6fa5cfb00f65212a426da8a557050fc4b` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo en staging:** desde Chrome, con el administrador de la empresa de demostración, se creó un legajo de prueba con contactos ficticios. En Configuración → Usuarios se vinculó a la propia fila «VOS» y se comprobó persistencia tras recargar. Se creó y emitió una OT de ensayo sin elegir manualmente vendedor: el detalle y la base guardaron el empleado asociado. Una transacción de sólo lectura confirmó que el rol Administrador, sus restricciones y los vendedores de las 12 OT anteriores permanecieron iguales. Se utilizó un cliente ficticio sin contacto real ni consentimiento de WhatsApp; no hubo cobros, facturas ni envíos externos. El legajo y la OT ficticia permanecen en staging para revisión.

**Lectura en producción:** Configuración → Usuarios carga correctamente y la propia fila del administrador ofrece «Vincular empleado». El selector responde correctamente y explica que no hay legajos disponibles: los actuales ya pertenecen a otros usuarios. Falta crear el legajo propio para completar la asociación real. Se cerró sin guardar: el ensayo de asociación y la OT son exclusivos de staging; no se crearon órdenes ni se modificaron legajos reales en producción. Una carga durante el reemplazo de la API falló de forma transitoria; con el despliegue saludable, la recarga y la consulta funcionaron.

**Pruebas:** 92 de API y seis del formulario aprobadas en local, incluida integración con base para vincular → OT → presupuesto → desvincular y conservar atribución histórica. Tipos del formulario y lint aprobados. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39603999242), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39603999115), análisis y check CodeQL sin alertas abiertas del PR y Vercel aprobados para el candidato. El último commit documental se comprueba nuevamente antes del merge. Marketing/Grafo3D y sus configuraciones no cambian.

**Operación:** compilación remota y promoción de los mismos manifiestos por digest, sin reconstruir entre entornos. Revisión comprobada en API, ambos workers y web; seis servicios saludables, HTTPS web/API 200, API directa protegida 403 y BFF sin sesión 401. Recursos, regiones y secretos de aplicación conservados. Configuración fiscal automática de producción comprobada entre API y worker; staging conserva su proveedor manual y no valida ARCA. No se emitieron comprobantes ni se hizo una consulta fiscal real. Constructor temporal propio retirado; Docker y otros proyectos locales intactos.

**Datos:** 318 migraciones completas, checksums intactos y ninguna pendiente. Sin migraciones, seeds ni resets. Las comprobaciones de producción fueron de sólo lectura. Evidencia detallada, nombres e identificadores privados permanecen fuera de Git.

**Respaldo:** fuentes cifradas custodiadas e inventario actualizado. Copia posterior completada `2026-10-21T16:54:11.000Z`, con firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 606 archivos. La custodia y descarga cifradas usaron el copiador existente; firma y descifrado se verificaron localmente, sin transferir claves privadas al servidor. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:ac048e8ce0996df59e8ec6c253a4630abed180bee14ca202367e8d251d3e0925`; web a `registry.fly.io/grafoprint-production-web@sha256:e7f96c433a8538f0c927026af93b2a10bae976ae6528aae67b6765a64b8c9207` (`92b49288c7`, #117). Restituir el inventario del copiador; no revertir esquema ni borrar datos. Se pierde el nuevo control de vinculación, pero las asociaciones y atribuciones ya guardadas permanecen.

El cierre integra #118 en `main` conservando la revisión funcional y este registro. Se consultan otra vez los PR abiertos; no se cierran propuestas independientes ni se borran sus ramas o carpetas.

## 2026-10-20, 23:23 UTC — Condiciones por estado de pasos extra

Publicado el [PR #117](https://github.com/studiocamaleon/gdi/pull/117), con autorización de Lucas para promover después de comprobar Refilado dependiente de Troquelado activo e inactivo en staging. Revisión funcional **`92b49288c7df43d801c964a82647947801fce316`**, desde `main` (`9683c9c2d`); el registro documental posterior no modifica las imágenes. El PR #116 de WhatsApp y las propuestas de dependencias son independientes y quedan fuera.

El selector incluye pasos base y extras de la misma alternativa, con su nombre visible. La API valida referencias y ciclos en esa misma secuencia, evita retirar un extra referenciado y conserva las relaciones al duplicar producto o alternativa.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ac048e8ce0996df59e8ec6c253a4630abed180bee14ca202367e8d251d3e0925` |
| Web | `sha256:e7f96c433a8538f0c927026af93b2a10bae976ae6528aae67b6765a64b8c9207` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Validación funcional:** en un producto ficticio de staging se guardaron desde Chrome ambas condiciones de Refilado y se confirmó persistencia tras recargar. Las cuatro cotizaciones usan esa configuración guardada: con «Activo», Refilado se ejecuta sólo al seleccionar Troquelado; con «Inactivo», sólo al omitirlo. El paso activo aporta 10 minutos y costo 166,67 del centro ficticio; el inactivo aporta cero minutos y costo. Se probó una referencia a un paso posterior. No se generaron documentos comerciales para el ensayo.

**Comprobación de producción:** catálogo y flujo existentes accesibles; el selector de Refilado muestra Troquelado y los demás pasos. Se inspeccionaron opciones sin guardar cambios en el producto real y se cerró la pestaña propia descartando el estado local. No se crearon ni modificaron OT, pagos o facturas. Durante el reemplazo de la API hubo una carga transitoria fallida; una vez saludables los servicios, la recarga y el recorrido funcionaron.

58 pruebas locales de API, 55 de frontend y tipos aprobados; la regresión del selector fallaba sobre el código anterior. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39509911000), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39509910907), CodeQL sin alertas abiertas y Vercel aprobados para el candidato. El último commit documental vuelve a pasar CI antes del merge. Marketing/Grafo3D y su configuración no cambian.

**Operación:** se promovieron exactamente los manifiestos probados en staging, sin recompilar. Revisión comprobada en API, web y ambos workers. Seis servicios saludables; HTTPS web/API 200, API directa privada 403 y BFF sin sesión 401. Mismos recursos, regiones y huellas de secretos de los ocho servicios de ambos entornos. El worker fiscal conserva su configuración automática y coincide con la API; no se emitió ni se hizo una nueva consulta fiscal real. Constructor propio temporal retirado; no se alteraron Docker ni servidores locales.

**Datos:** 318 migraciones completas, checksums intactos y ninguna pendiente, sin ejecutar migraciones, seeds ni resets. Las verificaciones de base de producción fueron de sólo lectura. Accesos e identificadores privados permanecen fuera de Git.

**Respaldo:** fuentes exactas cifradas y custodiadas, inventario actualizado y copia posterior completada `2026-10-20T23:22:21.302Z`. Firma, huellas y descifrado del manifiesto verificados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 575 archivos. Los cortes de B2 desde la Mac se resolvieron transfiriendo las fuentes ya cifradas mediante el copiador existente; se descargó la evidencia cifrada y se verificó localmente con las claves bajo custodia. No se transfirieron claves de descifrado al servidor ni se cambiaron permisos, retención o cifrado. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:a5b602b6d201b19824a49a2ecf8f1a878231d1b90b9da0c44e458fe037d61e30`; web a `registry.fly.io/grafoprint-production-web@sha256:c48f6b7fe2776537f7443ee1c780166ce83cc79a2d5a2067e1373b9bd7582732` (`e5244c3c7`, #115). Restituir el inventario del copiador. No requiere revertir esquema ni borrar datos; vuelve a ocultar extras en el selector y puede rechazar el guardado de condiciones que los referencien.

El cierre integra #117 en `main` conservando la revisión funcional y este registro. Se vuelven a consultar los PR abiertos; no se cierran trabajos independientes ni se borran sus ramas o carpetas.

## 2026-10-20, 19:19 UTC — Panel y TV: una misma prioridad de trabajo pendiente

Lucas autorizó publicar el [PR #115](https://github.com/studiocamaleon/gdi/pull/115) en staging, comprobar la coincidencia entre Panel y TV y, si era correcta, promoverlo a producción. Parte de `main` actualizado (`f1b1f56cb`), sin dependencias de otros PR. Revisión funcional **`e5244c3c756b93382c14e2a82538b6165e37aeae`**; el commit posterior registra la publicación sin reconstruir imágenes.

**Resultado:** ambos clasifican por producto o raíz de lote entregable, con su fecha propia y el día local de la empresa. Los componentes no duplican entregas. Contadores, pestañas y alertas del Panel parten de una única lectura. El TV rota exclusivamente pendientes: primero vencidos y después los de hoy. Los terminados quedan en «Para retirar» del Panel. Se conservan los permisos del vendedor; su alcance propio se aclara en pantalla. Los avances también comparten cálculo.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:a5b602b6d201b19824a49a2ecf8f1a878231d1b90b9da0c44e458fe037d61e30` |
| Web | `sha256:c48f6b7fe2776537f7443ee1c780166ce83cc79a2d5a2067e1373b9bd7582732` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo de staging:** la empresa ficticia conserva las notificaciones pausadas. Se agregó una OT con productos vencido, de hoy, terminado y futuro, cada uno con fecha propia. Antes, el Panel mostraba 12 atrasadas y 0 para hoy, mientras el TV mostraba 15, 1 y seis listas. Después, ambos muestran **15 atrasadas y 1 pendiente para hoy**; seis listas quedan exclusivamente en el Panel. Se verificaron totales, identificadores y avance de las filas por HTTP, y la lista completa en una transacción `READ ONLY / RepeatableRead` con los servicios compilados. El producto de hoy muestra 25 % en ambas vistas. Chrome comprobó los contadores, sus pestañas y la rotación, sin tarjetas terminadas en TV. Los dispositivos temporales del ensayo se revocaron y se verificó rechazo de sus credenciales; se conservaron las OT ficticias.

**Pruebas:** 73 de API y 21 de web en local, tipos focalizados, lint y CSS guard aprobados. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39473705060), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39473705184), CodeQL sin alertas del PR y Vercel aprobados. El primer intento de CI tuvo una instalación incompleta de Lightning CSS; el reintento del mismo código pasó todos los controles, sin omitir pruebas ni cambiar dependencias. El registro final vuelve a pasar CI antes del merge.

**Operación:** compilaciones remotas con tipos; promoción de los mismos manifiestos por digest, sin reconstruir para producción. El constructor temporal se creó en `iad` tras falta de capacidad en `gru` y se retiró al terminar. Los servicios mantienen regiones, recursos y secretos; seis máquinas saludables por entorno, incluida API performance en producción. Salud HTTPS 200, API directa privada 403 y BFF sin sesión 401; revisión exacta comprobada en API, web y ambos workers. Configuración fiscal del worker de producción verificada sin emitir comprobantes. No se alteraron Docker ni servidores locales.

**Datos:** 318 migraciones completas, checksums intactos y ninguna pendiente; no se ejecutaron migraciones, seeds ni resets. La comprobación de producción usó lectura consistente de los datos vigentes y verificó igualdad de todos los identificadores, totales y avances pendientes entre los servicios de Panel y TV. No se crearon órdenes, pagos, facturas ni dispositivos de prueba en producción.

Las pantallas abiertas deben recargarse una vez para cargar la nueva interfaz; luego conservan sus consultas automáticas. El Raspberry físico no se configuró en este ensayo. Panel y TV pueden reflejar instantes distintos durante una actualización (consultas cada 30 y 10 segundos); la comparación utiliza el mismo alcance empresarial y una misma instantánea.

**Respaldo:** fuentes exactas cifradas y custodiadas, inventario actualizado y copia posterior completada `2026-10-20T19:19:20.855Z`. Firma, huella y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 564 archivos. **No se repitió una restauración SQL completa.** Claves, identificadores privados y evidencia detallada permanecen fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:6d45001a28a9155b28cea0fded75aa4e0dfdf645abe1e7f4841561f0347ed483`; web a `registry.fly.io/grafoprint-production-web@sha256:fa218c19a013a7f2b3b275cf1b170279ce34ec647740afc42ffe1d736f2aabed` (revisión `c98872af8`, #114). Restituir el inventario del copiador; no requiere revertir esquema ni borrar registros. Esa reversión reintroduce las diferencias de unidades y mantiene tarjetas listas en TV.

El cierre integra #115 conservando la revisión funcional y este registro. Las propuestas independientes de dependencias quedan fuera; se consultan nuevamente los PR abiertos al terminar.

## 2026-10-20, 17:41 UTC — TV: listas para entregar sin atraso

Lucas autorizó probar una OT lista para entregar con fecha vencida en staging y, si dejaba de aparecer atrasada, publicar la corrección en producción. [PR #114](https://github.com/studiocamaleon/gdi/pull/114), creado desde `origin/main` actualizado (`08111a912`). Revisión funcional **`c98872af839e7a32dc497ee9613c6a0d4ec3c5c6`**. Los commits documentales posteriores registran la publicación sin reconstruir imágenes.

La TV conserva las entregas terminadas en «Listas para entregar», sin sumarlas a «Atrasadas» ni «Para hoy». La rotación prioriza atrasadas sin terminar, luego pendientes de hoy y finalmente listas. Una tarjeta lista mantiene su fecha de entrega, con borde verde y sin etiqueta de atraso. Se conserva el tratamiento de fechas de ítems, componentes y lotes.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:6d45001a28a9155b28cea0fded75aa4e0dfdf645abe1e7f4841561f0347ed483` |
| Web | `sha256:fa218c19a013a7f2b3b275cf1b170279ce34ec647740afc42ffe1d736f2aabed` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Validación:** 15 pruebas locales de API, incluida lectura HTTP con PostgreSQL de test, y ocho de interfaz/BFF/paginación; lint y guard de CSS aprobados. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39461532893), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39461532884), CodeQL sin alertas abiertas y Vercel aprobados para el candidato. El commit documental final vuelve a pasar CI antes del merge.

**Staging, antes y después:** en la empresa ficticia de ensayo, con notificaciones pausadas, se prepararon una OT finalizada con fecha 17/10 y otra pendiente con fecha 19/10. Antes del cambio, la primera tenía simultáneamente estado `lista` y `atrasada=true`. Después queda `lista`, `atrasada=false`; la pendiente conserva `atrasada=true` y aparece antes, aunque su fecha sea posterior. Con los mismos 19 productos, el contador pasa de 19 a 14 atrasadas, conservando cinco listas y cero pendientes de hoy. Los grupos ya no se solapan. Se comprobó por HTTP y en Chrome la tarjeta lista sin «Atrasada», su fecha original, borde verde y la rotación. Los dos dispositivos temporales del ensayo se revocaron; se conservaron las OTs ficticias y las demás pantallas.

Backend y web compilados remotamente con tipos; producción recibió los mismos digests verificados en staging. El primer intento de crear constructor en `gru` falló por falta de capacidad; sólo el constructor temporal se creó en `iad`, sin mover servicios de aplicación. Constructor propio retirado al terminar. No se compiló producción en la Mac ni se alteraron procesos locales u otros proyectos.

**Operación:** seis servicios saludables por entorno; mismos tamaños y regiones, incluida la API performance de producción. Revisión comprobada en los cuatro procesos actualizados. Salud HTTPS 200, API directa privada 403 y BFF sin sesión 401. Secretos de API, web y workers conservados; worker fiscal de producción coherente con la API. 318 migraciones completas, checksums intactos y ninguna pendiente; no se ejecutaron migraciones, seeds ni resets. No se registraron cobros, facturas ni mensajes de prueba en producción.

**Lectura en producción:** se consultaron las órdenes vigentes dentro de una transacción de sólo lectura, usando la selección y transformación compiladas de la TV. Se comprobó que todas las listas, incluidas las de fecha vencida, quedan fuera de atrasadas y después de los trabajos pendientes. No se modificaron órdenes ni se crearon dispositivos en producción. La instalación física y el arranque del Raspberry siguen fuera de este ensayo.

**Respaldo:** fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior completada `2026-10-20T17:39:56.095Z`: firma, huella y manifiesto descifrado verificados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 550 archivos. Las copias horarias de las 16:00 UTC fallaron antes de esta publicación; el ciclo siguiente volvió a completar ambos entornos y se verificaron copias recientes antes del despliegue. No se cambió la configuración para superar ese fallo. **No se repitió restauración SQL completa.** Evidencias y claves fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:64c308ad713c1716d4038be83e939205c5de7c8a711703df6ea7cb04aab5d910`; web a `registry.fly.io/grafoprint-production-web@sha256:080067d3ced86b030ce39252399fbd41c7c94c99a0ecc6f51cfd8d03392f0151` (revisión anterior `6ee6dee98`). Restituir también el inventario del copiador. No hay esquema que revertir ni datos que borrar; volver a esas imágenes reintroduce la clasificación errónea de TV.

El merge final de #114 conserva la revisión funcional y los registros operativos. Las propuestas independientes de dependencias quedan fuera de este cambio; se consultan nuevamente los PR abiertos al cerrar.

## 2026-10-20, 05:25 UTC — Lote de producción en tiempo real, cobros, OT y copiado

[PR integrador #113](https://github.com/studiocamaleon/gdi/pull/113), creado desde `origin/main` (`5b1ee5c0e`), conserva los commits de #104 y #106–#112. Lucas autorizó publicar el conjunto en producción después de comprobar una OT con anillado en staging. Las propuestas de Dependabot quedan fuera. Revisión funcional ejecutada **`6ee6dee98cfc07cfca1fa093ef5d7f75d0ba2a0d`**; los commits posteriores sólo registran la publicación y no reconstruyen las imágenes.

El lote incorpora la pantalla **Producción en tiempo real**, rotación automática y vinculación por código; cobros bancarios para vendedor con selección obligatoria y confirmación; edición y agregado de productos pendientes en OT sin facturar; atajos Hoy/Esta semana; En espera inicialmente colapsado; cálculo automático de copiado y corrección de anillado. El registro del sandbox de Meta es documental: no habilita mensajería de producción. La eliminación de HTTP Basic es exclusiva de staging; se conservan autenticación, permisos y canal privado web/API.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:64c308ad713c1716d4038be83e939205c5de7c8a711703df6ea7cb04aab5d910` |
| Web | `sha256:080067d3ced86b030ce39252399fbd41c7c94c99a0ecc6f51cfd8d03392f0151` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

Backend y web compilados en remoto con tipos. La conexión de seguimiento de la web se interrumpió tras tipos; se recuperó la imagen final del constructor, se verificó su revisión y BUILD_ID y se subió sin recompilar. Las credenciales temporales de registro se revocaron y el constructor propio se retiró. Producción utiliza exactamente los digests comprobados en staging, sin recompilar. Se conservan seis máquinas por entorno y todos sus tamaños, incluida API performance en producción. Salud web/API 200, acceso directo privado 403 y BFF sin sesión 401; revisión comprobada en los cuatro procesos actualizados. Las huellas de secretos de API, web y ambos workers se conservaron en los dos entornos. La configuración fiscal del worker de producción coincide con la API y mantiene su modo automático; no se realizó una nueva consulta ni emisión real a ARCA.

**Pruebas:** 154 pruebas locales de interfaz en nueve suites y 23 de API en cuatro suites. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39335049714), [contenedores/tipos/migraciones](https://github.com/studiocamaleon/gdi/actions/runs/39335049649), CodeQL sin alertas abiertas y Vercel aprobados en la revisión funcional. El último commit documental vuelve a comprobarse antes del merge. No se desactivaron controles para integrar.

**Anillado en staging:** con datos y PDF ficticios, primero se reprodujo el rechazo «El archivo y su cálculo productivo no coinciden». El cálculo guardaba hojas como cantidad del producto mientras la revisión esperaba libros. Ahora conserva libros y precio unitario por libro, sin aflojar la validación del archivo. Se cargó un original de 25 páginas A4 BN con anillado, se pasó de uno a dos ejemplares y la tarifa cambió automáticamente de $100 a $80 por hoja al alcanzar 50 hojas. La OT se emitió y recargó correctamente: 2 libros, 50 hojas, total $8.167,24. No apareció «Actualizar precios» ni el error anterior; sólo se ofrece reintentar ante un fallo real. No se emitieron facturas ni se registraron cobros para esta prueba.

Durante la redirección posterior a la emisión, Chrome registró un fallo de red al cargar RSC y mostró el aviso de salida. La OT ya existía: se abrió desde el listado y se recargó, sin repetir la emisión. Se observó además un aviso de hidratación React 418; no bloqueó la ficha ni alteró los datos comprobados. No se considera una consola libre de avisos.

La regresión del lote conserva la OT ficticia anterior con dos PVC y un banner iniciado, total $70.000 y $7.000 cobrados. El vendedor puede seleccionar Banco; transferencia a efectivo y acceso a Tesorería siguen rechazados. El banner iniciado continúa bloqueado. Se comprobó acceso sin Basic, login, origen y vinculación/revocación de una TV temporal; el ensayo funcional detallado del lote #110 queda en el registro del 19/10. El Raspberry físico y la mensajería con un número propio siguen siendo ensayos pendientes.

**Esquema:** 318 migraciones completas. Producción incorpora únicamente `20261019120000_pantallas_produccion` y `20261019160000_recibos_numero_por_empresa`, ya presentes en staging. Tabla nueva de pantallas y unicidad de recibos por empresa, conservando los recibos existentes. Rol de ejecución actualizado; checksums previos comprobados. Sin seeds, resets ni restauraciones sobre las bases activas. Las comprobaciones en producción son de lectura: gestión de pantallas sin dispositivos, Resumen ejecutivo con Hoy y Esta semana, y tablero con atrasadas y listos expandidos. En espera tiene cero trabajos en ese momento. No se crean OT, pagos ni comprobantes ficticios allí.

**Respaldo:** fuentes exactas cifradas y custodiadas; inventario del copiador actualizado a las imágenes activas. Copia posterior completada `2026-10-20T05:21:56.462Z`: firma válida, huella y manifiesto descifrado, revisión/fuentes/imágenes comprobadas, 318 migraciones y 511 archivos. Evidencia detallada y accesos fuera de Git. El comprobante de staging precede a la última OT ficticia y su PDF; las copias horarias siguientes recogerán esa prueba. **No se repitió restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-production-api@sha256:d44ec43ed9d170772251409e2d548a68f8d4d73d7b4e45ebefe95ff99c6eb11b`; web a `registry.fly.io/grafoprint-production-web@sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a`. Conservar la tabla de pantallas, los recibos y su unicidad por empresa; no borrar datos ni revertir el esquema para deshacer imágenes. Revisar compatibilidad antes de volver al código anterior y restituir el inventario del copiador. Esa reversión vuelve a introducir los comportamientos corregidos. PDF y copiador conservan sus imágenes.

La integración final de #113 conserva todas las fuentes del lote. Los PR absorbidos se fusionan o cierran por inclusión comprobada; el estado final se registra en el PR integrador. No se eliminan worktrees que utiliza el desarrollo local.

## 2026-10-16, 23:14 UTC — Cargos del presupuesto al facturar una OT

[PR #103](https://github.com/studiocamaleon/gdi/pull/103), desde `main`, con autorización del titular para probar staging y publicar producción sin emitir la factura afectada. Sólo esta corrección; dependencias automáticas, marketing y Grafo3D fuera.

Algunas OT convertidas de presupuestos conservaban el importe total de los cargos, pero perdían su detalle e IVA. La facturación detallada los omitía y rechazaba la diferencia. Se recupera únicamente el snapshot del presupuesto enlazado cuando coincide exactamente, a centavos, con el importe guardado; un detalle propio tiene prioridad. Las nuevas conversiones fiscales completas conservan ese snapshot. No se recalculan precios actuales ni se inventa un cargo para cubrir diferencias.

**Validación previa:** 120 pruebas locales en seis suites; cuatro regresiones reprodujeron el error antes del cambio. [CI HTTP y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/38959605989), [contenedores, tipos, migraciones y login](https://github.com/studiocamaleon/gdi/actions/runs/38959606015), CodeQL sin alertas abiertas y Vercel aprobados sobre la revisión funcional. El commit documental posterior vuelve a pasar CI antes del merge.

Ensayo sobre el servicio compilado de staging con empresa ficticia, proveedor manual y PostgreSQL: producto de 1,25 m², neto $125 e IVA $26,25; cargo neto $200 e IVA $42; total $393,25. Pasaron el borrador completo, parcial de $121, cuatro letras y ambos modos de detalle. Cero emisiones y conexiones externas. La transacción se revirtió y se comprobó que no quedó la empresa ficticia; seis tablas de control conservaron sus recuentos y huellas.

| Servicio | Revisión de fuentes | Digest |
| --- | --- | --- |
| API / worker / worker-pdf | `2a65d4c26350ce53a250ab356fb098666855befd` | `sha256:d44ec43ed9d170772251409e2d548a68f8d4d73d7b4e45ebefe95ff99c6eb11b` |
| Web, conservada | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a` |
| PDF, conservado | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | Imagen previa | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

Backend compilado remotamente con tipos y promovido sin recompilar, con digest idéntico entre entornos. Revisión ejecutada comprobada en API y ambos workers. Seis servicios saludables, mismos tamaños; HTTPS 200 y acceso anónimo rechazado 403/401. 316 migraciones completas, checksums intactos y ninguna pendiente. Sin seeds, resets ni migraciones de datos. Las seis tablas de control conservaron recuentos y huellas. Constructor temporal retirado.

**Producción:** comprobación de la OT afectada dentro de una transacción de sólo lectura. El método real de facturación preparó productos/cargos y resumen por OT con el total exacto aprobado, sin diferencias; la creación de comprobantes y la emisión estaban bloqueadas por el ensayo. Importe facturado conservado en cero. En Chrome, la ficha muestra el cargo original con neto/IVA correctos y el modal propone el saldo completo; se cerró sin emitir. Configuración fiscal del worker coherente con API y consulta de un comprobante ya existente ante ARCA correcta, sin emisión nueva. Consola sin errores ni advertencias durante el recorrido; Sentry sin incidencias de esta revisión en la consulta posterior inmediata, sin equivaler a observación prolongada.

Copia previa verificada: `646f5e78-3370-420d-834b-0f0b9cef4c05`, completada `2026-10-16T22:04:10.458Z`, con firma y manifiesto descifrado.

**Respaldo:** fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior `baff298b-d06a-44d1-b2bc-f1811287088e`, completada `2026-10-16T23:13:38.053Z`: firma válida, manifiesto descifrado, revisión e imágenes comprobadas, 316 migraciones, 402 archivos y 8 fuentes. **No se repitió restauración SQL completa.**

Reversión: API y ambos workers al digest anterior `sha256:59e1a73beb04a9a68953345628ec7e7a04c24fd20250381247ce8ffa3cd211bc` (`9d2cf372a`), en el registro de su entorno; restituir también el inventario previo del copiador. No hay esquema que revertir ni datos que borrar. El merge final de #103 conserva la revisión funcional; los commits posteriores sólo registran la publicación.

## 2026-10-15 — Lote de copiado, vendedor, LIQ y avisos sin duplicados

El titular aceptó staging y autorizó publicar el lote completo, agregando la corrección de avisos repetidos. [PR integrador #102](https://github.com/studiocamaleon/gdi/pull/102), que conserva los commits de #101, #100, #99, #98, #97, #94, #93 y #92. Propuestas automáticas de dependencias #63/#64/#71–#74 fuera; marketing y Grafo3D sin cambios.

**Alcance:** importación de planos sin el error por precisión de medidas; precios de tomos según tarifario; filas manuales CAD que conservan precio y cantidad al agregar a la OT; cantidad ingresada al cotizar por paso, con nombre/unidad y validación obligatoria; exclusión de un paso según el estado efectivo de otro; permisos y cuentas autorizadas al cobrar/entregar como vendedor; acreditación transaccional de varios cobros con una fecha y referencia de LIQ común; Chromium actualizado a `155.0.8059.79`; protección de avisos WATI ante respuestas ambiguas.

**Avisos duplicados:** consultas de sólo lectura a producción y WATI confirmaron tres pares con igual contenido/destinatario y dos IDs entregados. Había una fila por aviso, dos intentos y ningún reintento manual. No se conservaron los cuerpos HTTP originales. Se corrigió el camino reproducible que interpretaba indicadores negativos en HTTP 200 como rechazo seguro y reencolaba: ahora conserva el ID y consulta el resultado; una respuesta dudosa o corte no produce otro POST automático. El seguimiento recupera IDs y confirma entrega o fallo sólo contra el intento/campaña/destinatario concretos. No se borró historial ni se enviaron avisos reales de prueba.

**Validación:** 114 pruebas locales de avisos y nueve regresiones que fallaron antes del arreglo. Candidato integrado: 58 casos de avisos, permisos de vendedor y LIQ aprobados conjuntamente. [CI HTTP y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/38799483302), [contenedores/tipos/migraciones/login](https://github.com/studiocamaleon/gdi/actions/runs/38799483160), CodeQL sin alertas abiertas y Vercel aprobados sobre `9d2cf372a`. El registro documental final vuelve a pasar los controles antes del merge; no requiere recompilar imágenes.

**Staging:** tres respuestas WATI simuladas sobre los servicios realmente compilados, con PostgreSQL: contradictoria con ID, negativa sin ID y corte tras aceptar. Un POST por caso aun al reiniciar el despachador; recuperación del ID y entrega confirmadas. Cero envíos externos; transacción ficticia revertida y ausencia de datos comprobada. El recorrido anterior y aceptado en Chrome verificó vendedor cobrando/entregando una OT de $12.000, saldo cero, y administración acreditando dos cobros de $10.000/$20.000 con la misma LIQ, $29.637 netos. HTTP/base confirmaron permisos, idempotencia y rechazo de cobro extra. Las cuentas ficticias permanecen desactivadas. Ver [evidencia detallada de staging](../staging/VALIDACION.md).

| Servicio | Revisión de fuentes | Digest promovido sin recompilar |
| --- | --- | --- |
| API / worker / worker-pdf | `9d2cf372a96037fe7e92cd2fe637409c8e69bee7` | `sha256:59e1a73beb04a9a68953345628ec7e7a04c24fd20250381247ce8ffa3cd211bc` |
| Web | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a` |
| PDF | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | Imagen previa | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

Web y PDF reutilizan exactamente las imágenes aceptadas en staging; se verificó que sus fuentes no difieren del candidato. Backend compilado en remoto, constructor temporal retirado. Seis máquinas saludables con los tamaños originales, incluida API performance / 2 GB. HTTP 200 y rechazos anónimos 403/401; revisiones ejecutadas comprobadas. 316 migraciones completas, ninguna nueva ni pendiente y checksums intactos. Cinco tablas de control conservaron recuentos/huellas; Archivo pasó de 253 a 254 durante el uso real concurrente, por lo que no se afirma igualdad total de la base. Sin seeds, resets ni modificaciones financieras de ensayo.

**Chrome de producción:** listado, ficha y pagos de una OT entregada cargan correctamente; un cobro, saldo cero y bloqueo de cobro adicional. En Tesorería se seleccionaron dos cobros, se abrió la revisión con fecha y LIQ comunes, comisiones/retenciones y neto, y se canceló sin acreditar; selección limpiada. Sin errores ni advertencias de consola. Las escrituras como vendedor y la acreditación final fueron comprobadas en staging, no sobre dinero real de producción. Captura privada conservada fuera de Git. Worker fiscal y cifrado coherentes con API; PDF ficticio real generado en memoria por red privada, sin guardarlo. Sentry sin incidencias de la nueva revisión en la consulta posterior inmediata; no equivale a observación prolongada.

**Respaldo:** copia previa `4644b968-fc82-48e8-ac9a-3057b44a9847`, completada `2026-10-15T20:03:11.688Z`, comprobada antes de publicar. Fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior `d66802f2-9405-48a4-809b-75bf34737d76`, completada `2026-10-15T20:29:11.824Z` y verificada `2026-10-15T20:30:03.527Z`: firma válida y manifiesto descifrado, revisión e imágenes exactas, 316 migraciones, 314 objetos respaldados y 9 fuentes. Los primeros sondeos encontraron la copia anterior mientras la nueva terminaba. **No se repitió una restauración SQL completa.**

**Integración y reversión:** integrar #102 mediante merge que conserve los commits y cerrar los PR absorbidos con referencia a esta evidencia. Sólo quedan fuera las seis propuestas automáticas indicadas. Para revertir imágenes: API/ambos workers `sha256:3ac7aec47283a7dbb612949a60876c117bc7a1566f6c8d26d6745bcfa2aa7b3b`, web `sha256:30391c7708a6d08bbffdb0007e5646a4f5f18d47c7e7b649cf4795f23b0959a9`, PDF `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d`, en sus registros de producción. Restituir también el inventario previo del copiador. No hay esquema que revertir; conservar cobros, mensajes e historial.


## 2026-10-15, 13:21 UTC — Conversión de borrador con edición abierta

**Revisión web:** `15600992fdbfbb476793e362a53fe3b43f894ccb`, [PR #96](https://github.com/studiocamaleon/gdi/pull/96), sobre `main` después de #95. Corrige el bloqueo de «Cambiar a presupuesto» al entrar a editar una OT en borrador sin modificar datos. Los cambios sin guardar, pagos preparados y operaciones pendientes siguen bloqueando la conversión; durante la solicitud no se permite editar ni agregar pagos. Un error recupera la edición sin perder el documento. Misma autorización de publicación del cambio de tipo; #92–#94 y dependencias automáticas fuera del lote.

**Pruebas:** 54 casos web en tres suites, ESLint y tipos enfocados aprobados. La prueba nueva reprodujo el bloqueo antes de corregirlo. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38737464703), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/38737464586), CodeQL sin alertas abiertas y Vercel aprobados. Compilación remota completa con tipos; sin cambios de marketing, backend o migraciones. El registro documental posterior vuelve a comprobarse antes del merge.

**Chrome staging:** una OT ficticia guardada, sin cliente, permitió OT → presupuesto desde «Finalizar edición» → OT. Consultas de sólo lectura confirmaron total exacto $76,25, entrega 22/10/2026, cantidades, precios, costos, canal y snapshots conservados. Un cambio temporal de canal deshabilitó la conversión; cancelarlo recuperó la acción. Sin emisión, cobros ni producción; documento final archivado por la interfaz. El aviso React #418 de hidratación al cargar ya estaba documentado antes de este cambio y no se presenta como corregido; la conversión no produjo errores nuevos. Evidencia privada fuera de Git.

**Imagen web comprobada:** `sha256:30391c7708a6d08bbffdb0007e5646a4f5f18d47c7e7b649cf4795f23b0959a9`. API/ambos workers conservan `4c73bcb767497225a671412e64b9791971d071ba`, digest `sha256:3ac7aec47283a7dbb612949a60876c117bc7a1566f6c8d26d6745bcfa2aa7b3b`. PDF y copiador mantienen sus imágenes. Seis máquinas y tamaños originales; 316 migraciones, ninguna nueva. Sin seeds ni resets.

La primera subida al registro de Fly falló después de compilar; el reintento aprovechó la caché y completó la imagen. Se comprobó el mismo digest al copiarla a producción, sin recompilar. Constructor temporal `fly-builder-wild-thunder-663` retirado; Docker local y otros proyectos sin cambios.

Sólo se actualizó la web de producción. Revisión ejecutada y Sentry comprobados, salud web/API 200, acceso directo privado 403 y BFF anónimo 401. Chrome cargó el listado y una ficha de OT sin errores de consola. No se guardaron ni convirtieron documentos comerciales reales.

Fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior `b1442479-3814-4793-9966-cdd87ed1a1cf`, completada `2026-10-15T13:19:39.408Z`: firma válida, manifiesto descifrado, revisión/digests/fuentes comprobados, 316 migraciones y 256 archivos. Los primeros sondeos encontraron la copia anterior. **No se repitió una restauración SQL completa.**

Staging fue restituido a `5a1128328` (#94), incluidas sus seis imágenes, recursos e inventario. El lote de cantidad manual y exclusión sigue pendiente de aceptación. Ver [registro de staging](../staging/VALIDACION.md).

Reversión sólo de web a `registry.fly.io/grafoprint-production-web@sha256:44e890368ab40ed832b3b280d5946d2ceee70b5c07386fc8185bd3fc342b69dc` (`a7d34a80b`), actualizando también el inventario del copiador. No requiere modificar esquema ni restaurar datos. El merge final del #96 conserva la revisión funcional; los commits posteriores registran la publicación.

## 2026-10-15, 02:24 UTC — Cambio de tipo de borrador publicado

El titular autorizó publicar directamente después de las pruebas locales. Se realizó una comprobación técnica temporal en staging y se promovieron exactamente esas imágenes, sin otra aprobación pendiente.

**Revisiones ejecutadas:** web `a7d34a80beefba6b80e7312b81a64b703a424bea`; API y ambos workers `4c73bcb767497225a671412e64b9791971d071ba`, con código backend idéntico al candidato final ([PR #95](https://github.com/studiocamaleon/gdi/pull/95)). Permite cambiar OT en borrador ↔ presupuesto sin emitir, conservando importes, costos, snapshots, descuentos, fechas, adjuntos, reservas y planificación. Valida empresa, permisos, funciones contratadas y versión; reintentos idempotentes. No incluye cantidad manual ni exclusión de pasos (#92–#94), todavía pendientes de aceptación de staging, ni propuestas automáticas de dependencias.

**Validación:** 28 pruebas API en cuatro suites y 54 web en cuatro suites en local. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38668020257), [contenedores/tipos/login](https://github.com/studiocamaleon/gdi/actions/runs/38668020104) y CodeQL aprobados para la revisión funcional, sin alertas abiertas del PR. Compilaciones remotas con tipos; marketing/Grafo3D sin cambios. El registro final vuelve a pasar CI antes del merge.

**Regresión de cabecera:** el primer ensayo de navegador detectó que la acción de OT dependía del modo edición, que a la vez la deshabilitaba. Se corrigió la condición de visibilidad y se agregó a CI una prueba sobre la ficha real que falló antes y pasó después, junto con los otros 15 casos del modo consulta. La web inicial no se promovió a producción.

**Staging:** el servicio compilado pasó OT → presupuesto → OT, conservación de precios, costos y fecha, reintento, rechazo sin permisos y de versión vencida. Empresa y documentos ficticios dentro de una transacción revertida; se comprobó su ausencia al terminar. Chrome probó el recorrido real con un borrador QA de cinco A4, sin cliente, total exacto $381,25, conservado en ambos sentidos. Sin emisión ni producción; el borrador final quedó cancelado y los documentos de origen archivados con trazabilidad. No se enviaron presupuestos, pagos, facturas ni mensajes. Evidencias privadas fuera de Git.

| Servicio | Digest comprobado en staging y promovido sin recompilar |
| --- | --- |
| API / worker / worker-pdf | `sha256:3ac7aec47283a7dbb612949a60876c117bc7a1566f6c8d26d6745bcfa2aa7b3b` |
| Web | `sha256:44e890368ab40ed832b3b280d5946d2ceee70b5c07386fc8185bd3fc342b69dc` |

316 migraciones completas, ninguna nueva ni pendiente, checksums intactos. Seis máquinas saludables con los mismos recursos; API de producción conserva CPU performance / 2 GB. Salud HTTPS 200 y rechazos anónimos 403/401. Revisión y Sentry comprobados en los cuatro procesos actualizados. Gotenberg y copiador conservan sus imágenes. Desarrollo local y otros proyectos intactos.

**Chrome de producción:** carga de órdenes y ficha de borrador existente, acción «Cambiar a presupuesto» disponible. En staging se reprodujo al recargar un aviso recuperable React #418 de hidratación de texto, observado también en producción antes de esta publicación. No bloqueó el recorrido de ida y vuelta; queda pendiente su diagnóstico y corrección independiente. No se declara consola libre de errores. La comprobación final en una pestaña nueva de producción —ficha, botón habilitado y vuelta al listado— no registró avisos ni errores de consola; la evidencia se conserva fuera de Git. Verificación de lectura: no se transformaron documentos comerciales reales. El cambio en ambos sentidos se ejercitó en staging. Configuración fiscal API/worker comprobada, sin emitir comprobantes; PDF ficticio de una página generado en memoria desde el worker, sin guardarlo.

**Respaldo:** copia previa `abdf7d0e-c9c2-49ac-aa16-2d6b27010a7b`, completada `2026-10-15T01:03:40.113Z`, comprobada antes de desplegar. Fuentes exactas cifradas y retenidas 31 días e inventario del copiador actualizado. Copia posterior `abc27581-a1e9-4e59-8c25-58f973aab54a`, completada `2026-10-15T02:23:06.434Z`, firma y manifiesto descifrado verificados `2026-10-15T02:24:27.537Z`: 316 migraciones, 255 archivos y 8 fuentes. No se repitió una restauración SQL completa.

**Staging y alcance:** después del ensayo temporal se restituyeron exactamente API/workers `sha256:481e539b61961498b31051726daef7f16bc8cf67fdec234381c273e967cedf59` y web `sha256:43f6d5d35a9aaf580ed91476ae9129447f72d63b50b759ac12a4cb110b233cfe`, revisión `5a1128328` del PR #94, junto al inventario anterior del copiador. El lote #92–#94 continúa abierto para las pruebas del titular. Esta publicación no lo promueve.

**Cierre y reversión:** el cierre de #95 registra su merge y comprobación final de PR abiertos. Los commits documentales no cambian las imágenes publicadas. Para revertir sólo este cambio: API/workers `sha256:9661dd139d87f3a86b36ce4db0bea1692b9b2f9dedd99e37ed2545600136a4c7` y web `sha256:8b0f99cd99f120f2d98857900034f07c9161d03ec25542e16e6c43bc22e49957` de producción (`23fd03eec`). Conservar datos e historial, actualizar inventario y repetir salud. No hay esquema que revertir.

## 14/10/2026 — OT, cobros, conciliación y entregas por producto

El titular confirmó que el lote funcionaba en staging y autorizó publicarlo completo en producción. [PR integrador #91](https://github.com/studiocamaleon/gdi/pull/91), conservando los commits de #84–#90. Dependencias automáticas #63, #64 y #71–#74, TPV y CORS local continúan fuera de este lote.

**Revisión ejecutada:** `23fd03eec37cd5b224e371d6deb226781d43ea0b` en API, ambos workers y web. El candidato de CI `66928db5cfaa2a0f2c471703e122c175b8cc5590` difiere sólo por la configuración de Redis de una prueba y el registro de staging; se comprobó que no difiere código funcional. Las imágenes se copiaron al registro de producción y se compararon por digest, sin recompilar.

**Alcance:** presentación de las tandas de copiado; eliminación del aviso falso de margen al descontar; cobros con control transaccional del saldo e idempotencia, sin aceptar importes superiores ni duplicar reintentos; conciliación consecutiva sin recargar el layout; Polyfan rectangular y cantidad por placas; conservación de fecha y revisión automática del tarifario al elegir cliente; «Emitir y entregar» hoy para copiado finalizado, condicionado al pago completo; columna **Creada** con fecha de emisión y exportación; exclusión opcional de días hábiles de margen por producto en Comercial. La publicación no corrige ni elimina cobros históricos.

**Validación previa:** 119 pruebas web y 109 API del conjunto en local; 17 de planificación repetidas con Redis aislado. [CI HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38612377287), [contenedores, tipos, migraciones y login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/38612377304), CodeQL y Vercel aprobados sobre el candidato final de staging. Cero alertas abiertas de CodeQL para el PR. Protección de main activa, `http` obligatorio, sin bypass ni conversaciones pendientes. El registro documental de producción vuelve a pasar CI antes del merge.

| Componente | Digest de producción |
| --- | --- |
| API y ambos workers | `sha256:9661dd139d87f3a86b36ce4db0bea1692b9b2f9dedd99e37ed2545600136a4c7` |
| Web | `sha256:8b0f99cd99f120f2d98857900034f07c9161d03ec25542e16e6c43bc22e49957` |
| PDF/Gotenberg, conservado | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Operación:** 316 migraciones completas, sin nuevas ni pendientes y con checksums intactos. Recuentos e identificadores de las seis tablas contrastadas coinciden antes/después. Seis máquinas iniciadas y saludables, mismos tamaños y regiones; API con una CPU performance y 2 GB. Salud HTTPS 200 y rechazos anónimos 403/401. Revisión ejecutada y Sentry comprobados en los cuatro servicios actualizados. El primer muestreo de salud coincidió con el reinicio previsto del copiador al actualizar su inventario; el control posterior pasó completo. Sin seeds, resets, migraciones de datos entre entornos ni compilaciones locales; desarrollo local intacto.

**Chrome de producción:** Creada aparece antes de Entrega y muestra la fecha de emisión. Una OT existente y saldada muestra cobrado 100 %, pendiente cero y «No hay saldo pendiente de cobro», sin formulario para registrar otro. Cinco A4 de papel obra 75 g, B/N simple, canal Presencial: $1.000 con impuestos según Mostrador versión 2; el total se conserva al elegir después el cliente genérico y completar la revisión automática. Al marcar producción finalizada aparece «Emitir y entregar», fecha de hoy y bloqueo hasta cargar el 100 % del pago. La opción «Excluir días hábiles de margen» está disponible en Producto → Comercial; se inspeccionó sin cambiar la configuración. No hubo errores ni advertencias de consola en el recorrido. La ficha de prueba se descartó sin guardarla.

**Límites del recorrido:** no se emitieron OT, cobros, facturas ni mensajes de prueba en producción ni se cambiaron precios o productos reales. Las carreras de cobros, conciliación consecutiva, Polyfan, entrega completa y persistencia del margen por producto cuentan con las pruebas automáticas y de staging registradas; no se generaron movimientos reales para repetirlas en producción.

**Dependencias operativas:** configuración fiscal de API y worker coincidente y modo automático conservado. No se repitió una consulta a ARCA ni una emisión fiscal. Desde el worker PDF se generó en memoria un documento ficticio de una página y 8.651 bytes, sin guardarlo como archivo comercial.

**Respaldo:** comprobante previo `35a8146f-ec91-4c20-846d-5683aa1c87ee`, completado `2026-10-14T20:02:20.191Z`, firmado y descifrado. Fuentes de la revisión ejecutada y de su corrección de test custodiadas cifradas con retención de 31 días; inventario actualizado a las imágenes exactas. Copia posterior `5559b02b-eb86-4af0-904c-bb7ad8bb10a5`, completada `2026-10-14T20:16:16.365Z`, comprobante y manifiesto verificados a las `20:17:10 UTC`: firma válida, manifiesto descifrado, 316 migraciones, 235 archivos y nueve fuentes. No se repitió una restauración SQL completa.

**Integración y reversión:** el cierre del PR #91 registra el SHA de merge a main y el estado de #84–#90, cuyos commits se conservaron. El registro documental y el merge no cambian las imágenes ejecutadas. Para volver al código anterior: API/workers `sha256:ffb98489bfcf1210ebeb332e7c27a8e7ae8332bf709affe1f4ff6bdde56212dc`, web `sha256:189719be961310724ad43b76543e6231917ed77f5d981bbd9fed5af2c30ddfb2`, en sus registros de producción; PDF y copiador conservan imagen. No hay cambio de esquema que revertir. Revertir código retiraría también las protecciones de cobros de este lote; conservar datos, actualizar inventario y repetir salud.

## 13/10/2026 — Centro de copiado, hidratación y Canvas publicados

Publicado con autorización del titular tras comprobar staging. API, web y ambos workers ejecutan `69698c3eb83162c0d6a0cf06281630346c1c74b0`, candidato conjunto del [PR #83](https://github.com/studiocamaleon/gdi/pull/83), que conserva los commits de #75–#82. El registro documental posterior no cambia el código ejecutado. Las seis propuestas automáticas de dependencias #63, #64 y #71–#74 quedan para otro lote por decisión explícita; también continúan pendientes TPV y CORS del bucket local.

**Alcance:** tarifarios y selección por canal, objetivos de contribución por rango, preparación configurable y eliminación de autorización por margen; costo de hoja derivada y sobrantes de inventario; PDFs por tanda compatible; fecha de entrega, pouch y selección automática de anillos/tapas activos con diámetro correcto; producción finalizada al emitir con pasos y tiempos estimados en los reportes habituales. Incluye la hidratación del dashboard y la cotización de Canvas con varias medidas, bastidores por tamaño, despiece conjunto y selector de medida del visor.

**Validación previa:** 87 pruebas API y 30 web sobre el candidato integrado, además de las regresiones de cada PR. [CI HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38457490474), [contenedores/tipos/migraciones/login](https://github.com/studiocamaleon/gdi/actions/runs/38457490781), dependencias, CodeQL y Vercel aprobados. [Staging](../staging/VALIDACION.md) reprodujo el error de la segunda medida y confirmó dos/tres tamaños tras la publicación. Las imágenes se promovieron sin recompilar; se verificó igualdad de digest entre ambos registros.

| Componente | Digest de producción |
| --- | --- |
| API y ambos workers | `sha256:ffb98489bfcf1210ebeb332e7c27a8e7ae8332bf709affe1f4ff6bdde56212dc` |
| Web | `sha256:189719be961310724ad43b76543e6231917ed77f5d981bbd9fed5af2c30ddfb2` |
| Gotenberg/PDF, fuente `9ff0ba2ee` | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, misma imagen | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Base y operación:** cuatro migraciones aditivas, de 312 a 316 completas, con checksums previos intactos y rol de ejecución verificado sin DDL. Recuentos e identificadores de las seis tablas comprobadas coinciden antes/después. Sin seeds, resets ni importación de datos o credenciales entre entornos. Se mantienen seis máquinas, regiones y tamaños, incluida la API con una CPU performance y 2 GB. Salud HTTPS 200 y rechazo anónimo 403/401. Revisión ejecutada comprobada en API, web y ambos workers. Constructor remoto temporal retirado; desarrollo local intacto.

**Chrome de producción:** el producto real Cuadros canvas cotizó una, dos y tres medidas (30 × 40, 50 × 60 y 70 × 90 cm, una unidad de cada una). La primera conserva el precio anterior; las siguientes calculan el conjunto, mantienen el margen configurado y habilitan «Agregar a la OT». Centro de copiado también cotizó cinco A4 de papel obra 75 g, B/N simple, canal Presencial, con importe por hoja y total. No hubo errores ni advertencias de consola en ambos recorridos. No se emitieron órdenes, pagos, facturas ni envíos de prueba en producción; no se alteraron precios ni configuración comercial. Las pruebas de emisión completa, pouch, anillados y pasos finalizados del mismo lote están registradas en staging.

**Dependencias operativas:** control fiscal del worker aprobado y consulta de sólo lectura a ARCA coincidente con un comprobante existente, sin emisión. El worker PDF generó en memoria un PDF real de una página con contenido ficticio, 8.651 bytes; no se almacenó un archivo comercial.

**Respaldo:** antes de migrar se verificó firma y descifrado de la copia `5c1fffd8-e550-4279-883a-3c34036efcf4`. Fuentes del candidato y del generador PDF custodiadas cifradas; inventario del copiador actualizado a las imágenes exactas. Copia posterior `7b9523df-ad38-4c2a-8442-486eba7d01e4`, completada `2026-10-13T20:13:55.333Z`, comprobada a las `20:14:47 UTC`: firma válida, manifiesto descifrado, 316 migraciones, 176 archivos y nueve fuentes. Esta verificación no repitió una restauración SQL completa.

**Reversión:** restaurar API/workers `sha256:8d0323160ae2294449c57c7b4aa3431f26ec9839ecca774ed917bd3d5699d209`, web `sha256:922d3719b203818e1dbd101ea9320efb671790d087b588a3ab249d5b62c44ff6` y PDF `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d` en sus registros de producción. Conservar las migraciones aditivas y los datos nuevos; el retorno de código deja de exponer las funciones de este lote. Actualizar inventario del copiador y repetir salud si se revierte. No restaurar la base sobre la única copia activa.

## 10/10/2026 — Mantenimiento de dependencias (#70)

**Revisión ejecutada:** `9efc08ffe89afa9a833cf04970e1018ad1939550`. PR incluidos: #60, #61 y #67, con sus commits conservados. El titular autorizó el lote, las pruebas, staging y producción.

| Servicio | Digest |
| --- | --- |
| api | `sha256:8d0323160ae2294449c57c7b4aa3431f26ec9839ecca774ed917bd3d5699d209` |
| web | `sha256:922d3719b203818e1dbd101ea9320efb671790d087b588a3ab249d5b62c44ff6` |
| respaldo | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

La imagen de API se comparte con los workers general y PDF. Gotenberg conserva su imagen anterior. Seis máquinas iniciadas y saludables, sin cambios de tamaños, redes ni credenciales; 312 migraciones, sin migraciones nuevas ni seeds.

Pasaron 1.224 pruebas locales (incluidas 429 de Grafo3D), CI HTTP, dependencias de ejecución, CodeQL, Vercel y contenedores completos. Se corrigió un escenario antiguo de prueba de WhatsApp con teléfono ficticio inválido y se agregó su plan explícito; no cambió el comportamiento comercial de la aplicación. La restauración aislada comprobó PostgreSQL, rol lector, cifrado, recuperación y cuatro archivos ficticios.

El worker de staging ejecutó una cola sintética con BullMQ 6.3.11, fallo provocado, reintento y confirmación del segundo intento; se retiraron los recursos de ensayo. En Chrome se recargó la aplicación publicada y se comprobó el calendario de Planificación, apertura y cierre de su vista ampliada, y el listado de Facturación con acceso al historial y a comprobantes. Consola sin errores; no se alteraron órdenes ni registros.

Se promovieron exactamente los digests comprobados en staging. Pasaron el contrato de credenciales fiscales del worker y la consulta ARCA de sólo lectura. No se emitieron comprobantes reales ni se enviaron mensajes a clientes como prueba.

**Respaldo posterior:** `241a0ed4-8d32-4146-a33c-90cd5a5edb9d`, completado `2026-10-10T07:13:01.522Z`; firma y manifiesto descifrado comprobados, 312 migraciones y 133 archivos. Incluye fuentes custodiadas y referencias exactas a las imágenes. Esta lectura del respaldo real no repite una restauración SQL completa; la restauración con datos sintéticos se probó por separado.

**Límites:** la extensión se actualiza y comprueba en el repositorio; no se instala en navegadores de clientes. Las pruebas automáticas no equivalen a todas las interacciones posibles. Los PR #63, #64, #68 y #69 conservan verificaciones independientes; #62, #65 y #66 se cerraron sin incorporar por incompatibilidad o política de soporte.

**Reversión:** sin cambios de esquema, volver a las imágenes previas registradas:

- api: `registry.fly.io/grafoprint-production-api@sha256:a28ee9c0bbd573f646cda5ad9310a4125f2c6c107b045674c0ff26238561c126`.
- web: `registry.fly.io/grafoprint-production-web@sha256:d9ea0620d4f9d30bd29353a1d29ff2379e20ed90b4c00259b8c39c708ab9fc99`.
- respaldo: `registry.fly.io/grafoprint-production-respaldo@sha256:a82188f997a197d58be5b384175a7bb32a1e419428c05e58ed5a1bbcff01ac5f`.

Actualizar el inventario de respaldo y comprobar salud si se revierte. El merge final podrá diferir de la revisión ejecutada sólo por documentación, limpieza del escenario de prueba y el commit de integración.


## Primer ingreso e impresión rígida con corte — 01/10/2026, 16:20 UTC

- Publicación conjunta autorizada después del ensayo local y de staging. API y ambos workers ejecutan `b378ae41ead10c5a6ad08b0432aabecb660a5859`, imagen `registry.fly.io/grafoprint-production-api@sha256:f4171c0f2035177c75d8794a52a0cbfc526687f1b9897726a9e57088ab8e0319`. Se promovió el mismo digest probado en staging, sin recompilar. Web conserva `c42d6d506`; PDF y copiador conservan sus imágenes. Mismas máquinas, tamaños y controles de salud correctos.
- Corrige el bloqueo de `/tenants/current` posterior a un login válido con clave provisoria: permite mostrar el cambio obligatorio de contraseña. No se modificaron claves ni permisos de usuarios existentes. El alta de Usuarios continúa entregando clave provisoria, sin correo automático.
- El acomodo de impresión rígida incorpora el área útil de los cortes posteriores sobre el mismo material. En la imagen activa se comprobaron nueve piezas, dos placas y posiciones idénticas para impresión y láser, sin escribir datos de negocio. También se confirmó que la excepción de clave provisoria sólo está en el método de contexto de sesión.
- Pasaron 207 pruebas locales y los controles remotos de [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36889386716) y [contenedores con tipos](https://github.com/studiocamaleon/gdi/actions/runs/36889386717). El recorrido HTTPS de primer ingreso, cambio de clave y permisos se completó con un operador ficticio en [staging](../staging/VALIDACION.md); no se usaron contraseñas de personas reales para el ensayo de producción.
- Tras el despliegue, HTTPS de web/API devuelve 200 y PostgreSQL está disponible. Contexto vía web sin sesión: 401; API directa protegida: 403. Sin nuevas migraciones, seeds, resets ni cambios de DNS, integraciones fiscales o datos comerciales.
- Respaldo previo de las 16:00 UTC firmado y descifrado antes de desplegar. Fuentes nuevas cifradas bajo retención e inventario actualizado. Copia posterior `bf89d357-27b8-4358-bc72-18a3c3cea07f`, completada a las 16:19:47 UTC: firma y descifrado aprobados, 301 migraciones, un archivo e imágenes/fuentes correctas. No se repitió la restauración SQL. Constructor remoto y túnel retirados; Docker local no se reinició.
- [PR #13](https://github.com/studiocamaleon/gdi/pull/13), dependiente de #12, sin fusionar. Reversión de código disponible al digest backend anterior `338ce43559d5d91558f32f52587d93cd8200206aa71b9175071b41157e3b2b0e`; conserva el esquema pero recupera los dos fallos corregidos. No requiere revertir datos.

## Retenciones y acreditaciones — 01/10/2026, 10:35 UTC

- Despliegue expresamente autorizado después de probar en local y staging. Backend `c0aa8cf46cf31a00c942afd9d99dc7f952475690` y web `c42d6d5063ce9cea23ae037475443edc0b6a6156`; imágenes promovidas sin recompilar desde los artefactos probados de staging. Los cuatro servicios terminaron saludables y conservan sus tamaños. PDF, copiador, DNS e integraciones fiscales no cambiaron.
- API y ambos workers: `registry.fly.io/grafoprint-production-api@sha256:338ce43559d5d91558f32f52587d93cd8200206aa71b9175071b41157e3b2b0e`. Web: `registry.fly.io/grafoprint-production-web@sha256:839e3c369a7c1a4643ce8bb8c876dd249cbbf223f1793d9cdbd5fdc77b9e827b`.
- Respaldo previo firmado de las 10:00 UTC comprobado antes de migrar. Migración aditiva `20261001100000_medios_pago_retenciones`: 300 → 301, sin seeds ni resets. Los recuentos de empresas, clientes, cobros, métodos y movimientos no variaron. Rol de aplicación verificado sobre los nuevos campos, sin permiso DDL. No se aplicaron tasas fiscales supuestas ni se generaron cobros/facturas de prueba en producción.
- Las 91 pruebas locales dirigidas y el ensayo de servicios compilados sobre PostgreSQL de staging están detallados en [su registro](../staging/VALIDACION.md). HTTP y contenedores de GitHub aprobaron la revisión ejecutable final; ambas imágenes se compilaron con comprobación de tipos.
- Después del despliegue, HTTPS de API/web devuelve 200 y la base está disponible. El proxy sin sesión devuelve 401 y la API directa protegida 403. Chrome mostró los nueve métodos existentes y permitió abrir el formulario con calendario, fechas adicionales y reglas de retención. Se dejó una pestaña nueva para configurar; no se guardó ni se recargó el formulario anterior del usuario.
- Fuentes exactas cifradas y retenidas en B2; inventario del copiador actualizado. La copia posterior `e86d3286-66ee-4e7a-b334-11e8c74c0608`, completada a las 10:35:08 UTC, pasó firma y descifrado del manifiesto con 301 migraciones, archivo e imágenes/fuentes correctas. **No se repitió la restauración SQL en esta actualización.** Constructor remoto y túnel retirados; Docker de la Mac no se reinició.
- El calendario incluido cubre Argentina 2026; otros años/países muestran advertencia de cobertura parcial. Los cobros electrónicos requieren confirmar importes, fecha real y referencia desde Tesorería; el vencimiento previsto ya no crea ingresos automáticos. Efectivo/transferencias inmediatas sin agente bancario conservan su circuito; cheques siguen en cartera. Ver [guía y límites](../../docs/medios-pago-retenciones.md).
- [PR #12](https://github.com/studiocamaleon/gdi/pull/12), dependiente de #11, sin fusionar. Una reversión al backend anterior reactivaría el planificador antiguo de acreditaciones: revisar pendientes antes de revertir. El recorrido comercial completo y el primer comprobante fiscal legítimo siguen siendo verificaciones independientes.

## Activación fiscal y aviso de ambiente — 01/10/2026, 06:35–06:52 UTC

- El titular completó los datos fiscales y el punto de venta de webservices de la primera empresa. Se verificó la autorización mediante consulta WSFE y, con su confirmación expresa, se activó la integración. La interfaz confirmó `Conectada` y ambiente `Producción`. No se emitieron facturas en esta revisión.
- El aviso de homologación en Datos fiscales era un texto fijo incorrecto. La página ahora consulta el ambiente a la API: distingue producción, homologación, modalidad manual y ambiente no confirmado. No deduce el ambiente fiscal de `NODE_ENV`.
- Web actualizada a `d9e255a3f8fe2fde6049c860ff13de9b84885d7e`, imagen `registry.fly.io/grafoprint-production-web@sha256:5960f782e6d8fa734edae518bb0b44b83f099955c4dfc6f28851658b6eb606db`. API, ambos workers, PDF y copiador conservan las imágenes del despliegue inicial. Sin migraciones ni cambio de tamaños.
- Validación: 13 pruebas dirigidas, lint, compilación remota con tipos y comprobación de privilegios del contenedor aprobados. GitHub confirmó `http`, `containers` y `npm`. Tras desplegar, HTTPS de web/API y base correctos; Chrome mostró `ARCA · Producción`, proveedor automático y PV activo, con los datos guardados intactos.
- Fuentes cifradas de la revisión web bajo custodia B2; se actualizó el inventario del copiador con la imagen exacta y las fuentes de web/backend. El constructor remoto temporal se retiró al terminar. Docker local y los otros proyectos no se reiniciaron.
- Copia posterior completada a las 06:50:59 UTC: comprobante remoto auténtico y manifiesto descifrado con la llave custodiada; se comprobaron la nueva imagen, ambas revisiones fuente y un archivo respaldado. Esta comprobación no repitió la restauración SQL; el último ensayo SQL es el de las 06:00 descrito abajo.
- Continúa pendiente el recorrido funcional de negocio y la comprobación del primer comprobante comercial legítimo cuando corresponda. La activación fiscal y estas consultas no equivalen a emitir y validar un comprobante.

## Alta inicial y acceso definitivo — 01/10/2026, 06:17–06:22 UTC

**Registro histórico; la configuración y activación fiscal se completaron en la sección superior.**

- El titular ingresó a Plataforma en `app.grafoprint.com.ar` con su cuenta y MFA. Se creó la primera empresa desde la interfaz normal: plan Founder, suscripción activa/manual, sin importar datos locales.
- Se envió una única invitación al correo autorizado. La aplicación confirmó aceptación por el proveedor y Resend confirmó `Delivered`; el titular la aceptó y eligió personalmente su contraseña. No se copiaron el enlace de activación ni la contraseña al registro público.
- Se comprobó en Chrome el acceso del administrador de la empresa, el nombre correcto, Founder en el menú y el panel inicial sin órdenes ni actividad. La ficha de Plataforma confirmó la suscripción. Esta comprobación no sustituye el recorrido de cotización, orden, inventario y caja.
- Falta completar los datos fiscales confirmados por el titular, registrar el PV de webservices y verificar/activar la integración de esa empresa. La comprobación previa de WSFE con el certificado de Plataforma no equivale a esa configuración por empresa. No se emitieron facturas ni se creó historial sintético de negocio en producción.
- No se cambiaron imágenes, tamaños, credenciales ni DNS durante esta alta. Inbox continúa sin habilitación operativa y Paddle live permanece pendiente por separado.

## Despliegue inicial — 01/10/2026, 05:34 UTC

**Registro de la fase previa al alta; para el estado vigente, consultar la sección superior.** En esta fase no se importaron datos locales, no se había creado la primera empresa ni se habían enviado invitaciones. El administrador de Plataforma cambió su clave y activó MFA; el certificado fiscal se cargó mediante esa sesión.

### Versión y servicios

- Revisión desplegada: `4dc345b472a180542e2b1036a804e8eb3f02d63a`. GitHub aprobó `http`, `containers` y `npm` para esa revisión. Los contenedores Linux se compilaron en remoto, incluidos los tipos de TypeScript. Docker de la Mac y los procesos locales del usuario no se reiniciaron.
- Una máquina por servicio, en los tamaños previstos: web 1 GB; API 2 GB; worker 4 GB; worker PDF 1 GB; generador PDF 1 GB, todos en São Paulo. Copiador 512 MB en Virginia, red propia y volumen de 10 GB.
- API y web: salud correcta; conexión con PostgreSQL confirmada. Workers de cotización, geometría, planificación y PDF iniciados. API → generador PDF por red privada devuelve estado correcto. API directa sin credencial del canal responde 403; proxy web sin sesión responde 401.
- Inbox y registro público siguen deshabilitados. El planificador general sí está activo en producción: se revisaron mantenimiento de sesiones/archivos, vencimientos de trial, acreditaciones, gastos recurrentes, asignación de producción, instantáneas ETA y despacho de correos pendientes. `GRAFO_LOCAL_DISABLE_CRON` sólo apaga ese planificador en desarrollo; no usarlo como garantía de aislamiento en una recuperación. Paddle carece de credenciales y no hay integraciones WATI conectadas. No se emitieron comprobantes fiscales.

| Servicio | Imagen inmutable |
|---|---|
| API y ambos workers | `registry.fly.io/grafoprint-production-api@sha256:c6aeb212b5a1178d3d9c94a53b5f9365763b34ddb9d1c9a6ec9643101e2be766` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:11a56bc44e26a48bfbb19b80d64e1940e67d0b3e54ccbd446149864233692f62` |
| PDF | `registry.fly.io/grafoprint-production-pdf@sha256:221c24711a1466fc940a8a2ad8395f3b27d6ec130d060c93f22673f56255adc5` |
| Copiador | `registry.fly.io/grafoprint-production-respaldo@sha256:a82188f997a197d58be5b384175a7bb32a1e419428c05e58ed5a1bbcff01ac5f` |

### Datos, accesos y recuperación

- Neon: 300 migraciones completas sobre base nueva, sin seeds ni resets; roles separados de migración, aplicación y respaldo. Lector sin escritura ni creación de objetos. TLS y nombre de servidor verificados; Prisma usa `sslaccept=strict`.
- Redis: conexión TLS con certificado válido, `noeviction` y ensayo real de Queue/Worker/QueueEvents correcto. Sólo se eliminó la cola sintética del ensayo.
- R2: privado, CORS limitado a la aplicación; subida firmada, rechazo de sobrescritura, descarga exacta, rechazo anónimo y multipart comprobados. El lector de respaldo puede listar/leer y recibe 403 al intentar escribir. Tras recuperar y comparar su huella, se retiró únicamente el archivo sintético del ensayo; su versión cifrada permanece retenida en B2.
- B2: depósito de producción privado en la cuenta independiente, retención compliance de 30 días y claves limitadas al depósito/prefijo de producción. Clave amplia temporal revocada y rechazo 401 comprobado. Cuatro notas completas de recuperación confirmadas por el titular, separadas de staging.
- Primera copia automática completada a las 05:28 UTC: base nueva, un archivo sintético y fuentes de la revisión desplegada. Fuentes cifradas de unos 46 MB bajo retención; firma y versiones exactas verificadas. Healthchecks recibió la señal real y mostró UP.
- Recuperación a las 05:32 UTC: firma auténtica, descifrado y huellas correctos; restauración SQL en una base nueva y aislada, 300 migraciones, cero empresas, un administrador y su evento de alta. El archivo de 136 bytes coincide con el original. Se recuperó también el código. Cero envíos externos.
- Copia horaria siguiente, sin reinicio: completó a las 06:00:46 UTC. Se verificó el recibo firmado, se descargó/descifró y restauró a otra base SQL aislada. Contiene 300 migraciones, cero empresas y el estado posterior al alta de seguridad: secreto MFA descifrable y par certificado/clave ARCA válido y coincidente con su huella. Cero correos y cero emisiones en el ensayo.
- **Alcance de los ensayos:** acreditan base, archivo sintético, código y recuperación criptográfica de MFA/ARCA. Todavía no acreditan el ingreso interactivo a la aplicación restaurada, un recorrido empresarial recuperado ni el traslado completo de dominios a infraestructura de reemplazo. No se declara un RTO total.
- Administrador: contraseña personal definida por el titular, MFA activo y custodia de códigos confirmada en el flujo. Se retiró del archivo de preparación la clave provisoria ya reemplazada.
- Preflight de empresa nueva: 112 materiales de biblioteca, 11 categorías comerciales y 48 subcategorías disponibles por migraciones. Founder activo/manual, sin vencimiento de prueba. Sin seeds ni copia de datos locales.
- AFIP SDK: certificado y clave cargados desde Plataforma con MFA y confirmación del titular; estado vigente. A las 05:50 UTC se leyó el sobre cifrado de la base mediante el rol lector, se descifró con el servicio de la aplicación y se confirmó WSFE/PV 2 con el adaptador compilado, sin emitir. No se publicaron claves ni se importó configuración local. Resend tiene acceso de envío limitado al dominio; el correo real se verificará con la invitación autorizada.
- Acceso inicial: faltaba `WEB_ORIGIN` en el manifiesto web; el control rechazó el login con 503. Se agregó el origen definitivo a la configuración versionada y se aplicó temporalmente el dominio propio de Fly mientras se emite TLS. Ingreso y MFA comprobados en Chrome; escritura sin token desde el origen correcto devuelve 400 y desde origen ajeno 403. Las 19 pruebas de origen/canal de producción pasan. Misma imagen web, sin compilación adicional.

### Dominios y pendientes para habilitar el uso

Donweb contiene A/AAAA para `app.grafoprint.com.ar` y `api.grafoprint.com.ar`, y los CNAME ACME/TXT de propiedad indicados por Fly. Tras la espera inicial de propagación, Fly emitió ambos certificados administrados a las 06:06 UTC: estado Ready/active, RSA y ECDSA, vencimiento 30/12/2026. A las 06:13 UTC se comprobó HTTPS real con validación estricta: web `/login` y `/api/health`, y API `/api`, todos 200. La web comercial y los DNS de correo conservan sus destinos.

Se aplicó `WEB_ORIGIN=https://app.grafoprint.com.ar` en la máquina web existente, reutilizando su imagen y tamaño. Salud correcta tras el reinicio de esa máquina. La prueba de creación de sesión sin token devuelve 400 desde el origen definitivo, y 403 desde el anterior `.fly.dev` o un origen ajeno. No se crearon sesiones con esas pruebas. Falta comprobar el ingreso interactivo del administrador en el dominio definitivo.

El panel de AFIP SDK, proyecto Grafoprint Pro, registra dos consultas Production/WSFE `FECompUltimoAutorizado` (01:48 y 02:50 hora argentina). La sección CUITs mostró cero para el período seleccionado; ese listado no sustituye el resultado de las consultas ni requiere cargar allí el certificado propio, que la integración envía por API. Sin emisiones.

Pendientes: ingreso del administrador en el dominio definitivo; alta de empresa vacía con Founder privado/manual; invitación y acceso; configuración fiscal por empresa; recorrido funcional con datos sintéticos en entorno aislado y sin emisión fiscal. Paddle live continúa separado. No fusionar PR ni declarar seguridad absoluta a partir de estas verificaciones.

## Preparación — 01/10/2026

- Producción todavía no desplegada ni habilitada. Sin empresas, invitaciones, comprobantes fiscales ni importaciones locales.
- Nuevos recursos creados: cinco apps vacías Fly en red de producción y app de respaldo en su propia red; Redis exclusivo, TLS y noeviction; Neon PostgreSQL 16 exclusivo. Activación de AFIP SDK Pro confirmada.
- Base de seguridad `7b277e3bf`: GitHub confirmó `http`, `containers`, `npm` y CodeQL aprobados. Esto valida código/contenedores, no la configuración final de producción.
- ARCA de Plataforma en `91a73bead`: 143 pruebas distintas en once suites, tipos API/web y lint dirigidos aprobados en el ensayo local aislado. Sin consultas fiscales reales.
- Canal de producción: las seis pruebas iniciales reprodujeron la falta de protección específica antes del cambio. Después pasan 10 pruebas API y 41 web (incluyen staging, proxy y servidor). Producción no reutiliza la clave de staging y falla cerrada sin su credencial/IP válidas.
- Respaldos: 33 pruebas con cifrado/descifrado `age` real, incluyendo ida y vuelta con prefijo `produccion` y rechazo de entorno equivocado. Configuración exige activación explícita e identidad de origen. **No sustituye el ensayo cloud de la copia real de producción.**

Pendiente: credenciales limitadas, migraciones cloud, almacenamiento/CORS, despliegue remoto, DNS/HTTPS, correo, custodia y ensayo real de respaldo, ARCA/PV, administrador/MFA, plan privado y recorrido funcional. Registrar evidencia y versiones al completar cada paso.

## 01/10/2026 — Permisos por vista, cajas asignadas y recorrido publicado

Revisión **`2fee017048b1ba529f579dc5820878f9cf1ce066`**, PR #14 sobre #13, sin fusionar los PR. Lucas autorizó comprobar local, publicar en staging y promover a producción sólo después del ensayo. API, ambos workers, web y generador PDF usan este lote.

| Servicio | Imagen inmutable |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:47db777a89768d5f989dd8443532e52ea73f8d0ab1bf1937bf7036e5a5e48674` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:eb5699889ae1629f57e9a37eeaeaa11e2af118c3b808b2154d38583f435d2271` |
| PDF | `registry.fly.io/grafoprint-production-pdf@sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d` |

302 migraciones terminadas. `20261001220000_permisos_cuentas_usuario` agrega asignaciones de cuentas y claves de idempotencia de arqueos; no ejecuta seeds ni modifica roles existentes. El rol de aplicación pudo leer las nuevas columnas y sigue sin DDL. Una máquina por servicio, mismos tamaños; copiador conserva su imagen y recibió únicamente la configuración con las fuentes e imágenes nuevas.

### Comprobaciones

- Las 500 pruebas de API y 57 de interfaz previas del lote habían pasado. La corrección encontrada en el recorrido agregó siete regresiones; las cuatro suites focalizadas terminaron con 32 pruebas aprobadas. Revisión local de tipos sin errores y compilaciones completas remotas.
- CI del código desplegado: [HTTP y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/36918285844) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36918285859), ambos aprobados.
- Recorrido local con API completa, Next, sesión real y PostgreSQL exclusivo de tests. Vendedor con órdenes y caja limitada: creación de orden, cobro, arqueo exacto persistido, transferencia y repetición sin duplicado. Rechazo de cajas no asignadas y destinos no autorizados. Navegador confirmó que sólo se muestra Mostrador y que Fuerte sólo aparece como destino, sin saldo.
- Se corrigió el fallo detectado en Pagos de la OT: consultar pagos de una orden requiere acceso a esa vista; omitir `ordenId` no abre el listado general de Cobrar. El recibo del vendedor exige permiso de cobro, acceso a órdenes y cuenta operable.
- En staging pasaron **46 comprobaciones HTTP** con administrador, vendedor, sólo presupuestos y sólo informe comercial. Después de publicar la web se repitieron los accesos permitidos y rechazados. Un cobro ficticio adicional produjo un PDF nuevo de 22.510 bytes a través del generador actualizado, accesible al vendedor. No se emitieron comprobantes fiscales ni mensajes a clientes.
- Revisión de navegador en staging: Usuarios, lugares del equipo y editor con Comercial e informes independientes. Revisión en producción: sesión del administrador, Usuarios, cajas y métodos de pago. Los formularios se cerraron sin guardar cambios de clientes reales.
- Las empresas y usuarios sintéticos, sus órdenes, cobros y archivos fueron retirados de local y staging. Los conteos finales de staging coinciden con los previos. En producción se conservaron los conteos de clientes, medios, cobros y movimientos; no se importó el catálogo local.
- Salud web 200; controles Fly de API y PDF aprobados. API directa protegida 403 y BFF sin sesión 401 en producción. Doce máquinas activas entre los dos entornos, sin aumentar tamaño.

### Respaldo y límites

Copia previa válida de **2026-10-01T20:00:47.364Z**. Fuentes exactas cifradas y custodiadas en B2 con 31 días de protección. Copia posterior **`2aaddfa4-399d-4e62-b106-deb909091504`**, completada **2026-10-01T20:19:44.973Z**, con 302 migraciones, 1 archivos y las imágenes de la tabla: firma y descifrado del manifiesto comprobados. No se repitió una restauración SQL completa en esta publicación.

El recorrido usa una cotización y producto sintéticos de importe conocido; no reemplaza la validación industrial del catálogo a migrar. Centro de Copiado informa los requisitos faltantes: todavía debe incorporarse y verificar maquinaria/papel. Las restricciones de cuentas son opt-in por usuario. **No revertir a la API anterior después de asignar restricciones:** la versión vieja ignoraría las columnas nuevas; evaluar primero una corrección hacia adelante. El resto del plan de carga, recuperación cloud completa y facturación legítima mantiene los límites documentados anteriormente.


## 01/10/2026, 21:35 UTC — Cotizador y scroll de selectores (PR #15)

La API ejecuta **`fd7c20b88028d0445273ed310ab2edb5957854a0`** y la web **`5e6cffbab2bad64f6f8c4c5a2318c78d3186931b`**. PR #15 dependiente del #14; ninguno se fusionó durante esta corrección. Se comprobó local, luego staging y se promovieron las mismas imágenes por digest a producción.

| Servicio | Imagen vigente |
| --- | --- |
| API | `registry.fly.io/grafoprint-production-api@sha256:f4e5e6df330da2c742415933afb064efe4be06bcc963aa77d0df7fb6979e8895` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:4d211c03e12cdca75ec1c468d6155b0390a9002d425ce401cb99bb2edb030da1` |

Los workers y PDF mantienen `2fee01704` y las imágenes de la entrada anterior. Permanecen **302 migraciones**, una máquina por servicio y los mismos tamaños. No hubo migraciones de esquema, seeds, cambios de permisos ni de secretos de acceso.

- Crear propuesta caía en el render del selector porque la proyección comercial omitía `atributosSchemaJson`. La API conserva ese esquema pasando por el filtro de datos económicos privados. La regresión reproduce el render real del selector; no se oculta el error con un catálogo vacío.
- El CSS optimizado aplanaba los selectores de HeroUI y el aislamiento de estilos anclaba incorrectamente toda la cadena a `:scope`. Los descendientes del portal perdían `max-height`, `min-height` y `overflow-y`. Se conserva la raíz y sus combinadores mediante el parser de selectores, incluyendo pseudo-elementos, sin ampliar estilos a las pantallas anteriores.
- El buscador de asignaciones no tenía la función de filtrado conectada. Ahora filtra por nombre/grupo con comparación de mayúsculas y acentos. Se mantienen las opciones bloqueadas y los avisos de traslado.
- Nueve pruebas focalizadas aprobadas (cinco API, dos de contrato API/interfaz y dos de aislamiento CSS), con fallos reproducidos antes de corregirlos. Tipos de web y compilaciones remotas completas sin omitir la validación. CI del código: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36927855712), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36927855707) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36927855697), aprobados.
- Navegador local con componente real dentro de FormSheet, 35 opciones y CSS optimizado: lista de 320 px, desplazamiento hasta el final, selección de la última opción, teclado, búsqueda y ausencia de resultados comprobados. En staging se alcanzó el final del listado de pasos; en producción también el de máquinas. El cotizador abre el catálogo y la configuración del producto en ambos entornos. Formularios cerrados sin guardar asignaciones ni emitir órdenes.
- Controles de salud de Fly aprobados. Builder temporal retirado; no se reinició Docker ni se modificaron los servidores locales existentes.

### Recuperación de esta publicación

Fuentes de ambas revisiones cifradas y custodiadas con 31 días de protección. El inventario de recuperación conserva tanto la imagen de API nueva como la anterior que siguen usando los workers, además de la web, PDF y copiador. Copia posterior **`6a16a720-ef7e-43fe-8f59-62b0075f24f6`**, completada **2026-10-01T21:33:21.446Z**, con 2 archivos: firma, huella, descifrado del manifiesto y presencia de las fuentes/imágenes activas comprobados. Esta verificación de código no repitió la restauración SQL. Evidencia detallada privada fuera de Git.

### Migración operativa autorizada

Antes de estas correcciones se aplicó la migración operativa acordada: centros, máquinas, materiales/precios sin stock, catálogo con exclusiones, rutas/nodos/recetas, estaciones/equipo/horarios y gastos estructurales. Se preservaron clientes, accesos, cuentas, configuración fiscal e impuestos/comisiones de destino; no se importó historial comercial, fiscal ni de caja. Ensayo aislado previo, comparación completa del lote, diez cotizaciones comparadas con origen y comprobación posterior de producción.

La copia posterior a esa migración, `92be0b21-51f1-4a80-bb5e-532e643c69f3`, se restauró en una base aislada, con dos archivos descifrados y sus huellas verificadas. No se iniciaron servicios ni envíos desde la restauración. Las tres bases temporales de ensayo se retiraron después de comprobar que no tenían conexiones activas; se conservaron dumps y evidencia privada. Las configuraciones y precios que ya estaban incompletos en origen se detallan en el informe privado de migración; no se inventaron valores. Esto no equivale a probar todas las combinaciones del catálogo ni sustituye las validaciones pendientes de recuperación cloud y facturación legítima.


## 02/10/2026, 18:15 UTC — Inicio sin stock y atajos comerciales (PR #16)

Revisión **`debada9153ce43ad2e4a00e8c043b5982d8e2fdf`**, dependiente de PR #15. Publicación autorizada por Lucas: primero staging, recorrido aprobado y promoción de las mismas imágenes inmutables a producción. Sin fusionar PR anteriores ni modificar la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:8acc4b8db24ee0a3ea9b7c01329ebe4dfc354a3241bbef430046c9a4cdfeca8f` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:8fd868a4a16a68afa9bda97027e0bd0b7f3bcee0692522d60ecf391da2030b03` |

PDF conserva `2fee01704` y el digest `a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. Copiador conserva su imagen y recibe el inventario actualizado de código e imágenes. **303 migraciones**; `20261001223000_inicio_inventario` agrega indicadores de empresa y OT inicialmente falsos, sin seeds ni cambios de existencias. Rol de aplicación comprobado sin DDL. Una máquina por servicio, mismos tamaños; builder temporal retirado.

### Comprobaciones

- 124 pruebas API y 41 de interfaz/reglas locales aprobadas. [CI HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36937251818) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36937251834) de la revisión publicada aprobados; compilaciones completas con tipos, incluido Next.
- Staging: **28 comprobaciones HTTP** por BFF y sesiones reales en dos empresas sintéticas. Activación/desactivación, versión concurrente, vendedor sin facultad de cambiar el modo, aislamiento, previsión, emisión directa y desde borrador, repetición idempotente, conservación de necesidades de una OT anterior y marcas históricas. No se crearon existencias, reservas ni consumos en las nuevas OTs de inicio.
- El paso de producción sintético mantuvo el bloqueo de calidad; al resolverlo permitió finalizar sin exigir material ni generar movimientos. Las cotizaciones de emisión y el paso de ejecución fueron fixtures de importe conocido: este ensayo no equivale a probar todas las rutas industriales.
- El primer intento de emisión con fecha de entrega 2099 se guardó, pero la respuesta excedió 120 segundos. Se comprobó el guardado y se retiró sólo esa fixture. La repetición con fecha próxima completó las 28 comprobaciones. La causa de aquella demora no quedó aislada y no se atribuye a una corrección del motor.
- Navegador en ambos entornos: botón en Inventario → Stock, diálogo con alcance y estado desactivado; escribir **C** en el selector de clientes conserva la búsqueda sin abrir Centro de Copiado. No se guardaron formularios comerciales reales.
- Fixtures y usuarios temporales retirados de staging; conteos originales recuperados. En producción se conservaron los conteos de empresas, clientes, cobros, medios y movimientos de fondos; sin facturación ni comunicaciones de prueba. Modo de inicio apagado, sin OTs marcadas en producción al cerrar la verificación.
- Salud web/API 200, API directa protegida 403 y BFF sin sesión 401. La interrupción del build web durante la pausa y el posterior fallo de conexión de Fly se resolvieron reutilizando la compilación remota; no se reinició Docker ni se tocaron los servidores locales de desarrollo.

### Respaldo y uso

Copia posterior **`a97fca23-7ff6-4fcb-8df5-12a8185c99b5`**, completada **2026-10-02T18:13:51.725Z**: 303 migraciones, 2 archivos, fuente exacta cifrada con protección de 31 días e imágenes vigentes. Firma, huella y descifrado del manifiesto comprobados. No se repitió una restauración SQL completa en esta publicación. Evidencia detallada y accesos fuera de Git.

El modo queda **apagado por defecto**. Lo activa quien tenga Gestionar stock desde Inventario → Stock → Modo de inicio. Las nuevas órdenes no controlan ni consumen stock; conservan cantidades, costos y demás requisitos. Las anteriores mantienen su control y apagar el modo no provoca consumo retroactivo. Ver [guía](../../docs/inicio-sin-stock.md). **No revertir a código que ignore las marcas después de emitir OTs en este modo**; evaluar una corrección hacia adelante conservando columnas e historial.


## 02/10/2026, 22:00 UTC — Recorridos con permisos por vista (PR #17)

Código de ejecución **`088f92576ceb7bcbb4fbc73c53198c5f92ded19f`**. Rama dependiente del PR #16, sin fusionar la cadena. Primero se comprobó local y staging; después se promovieron a producción las mismas imágenes por digest. Los commits posteriores que registran esta evidencia no cambian el código desplegado.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:95f8b868c6b99b8bcb76d83308bd1b242d9c8f69647b1e7c9790a6d347748899` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:4067b9f5df484360ed938cd98e10177763501ba17110703dfcd141a5c74ca8e8` |

PDF conserva `2fee01704` y su digest `a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. El copiador conserva imagen y recibe inventario actualizado. Una máquina por servicio, mismos tamaños; builder temporal retirado.

### Cambios y pruebas

- Cotizaciones y OTs aceptan la respuesta sin costos/márgenes. El diseño SVG/DXF se guarda como archivo privado del trabajo, sin requerir modificar el catálogo. Las consultas auxiliares y los controles de gestión respetan el permiso de cada vista.
- La prueba del navegador encontró además una consulta de receta que aún exigía acceso al catálogo: se sustituyó por una proyección de componentes publicados, sin borradores, historial ni reglas privadas de precios.
- Dos migraciones aditivas: `20261002160000_diseno_cotizacion` y `20261002160100_diseno_cotizacion_vinculo`. **305 migraciones**, rol de aplicación sin DDL; sin seeds, resets ni cambios de roles reales.
- 443 pruebas API en 22 suites y 71 de aplicación en 11 archivos, sin contar repeticiones. Matriz de 50 vistas y 124 consultas principales/auxiliares. Chequeo global de tests históricos de API: 142 diagnósticos previos, sin nuevos; no se declara ese chequeo aprobado.
- Compilaciones remotas completas con tipos. [CI HTTP y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37066078130) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37066077984) del código desplegado aprobados.
- 79 comprobaciones HTTP tanto en local como en staging con seis perfiles ficticios: administración, vendedor equivalente al reportado, sólo presupuestos, lectura, producción y caja limitada. Cotización/guardado/reapertura, SVG/DXF, recetas publicadas y rechazos de acciones/datos ajenos.
- Chrome local: cotización simple, SVG, guardado, reapertura y reemplazo por DXF. Chrome staging: SVG de 100 × 80 mm a $1.500, agregar a OT, guardar, recargar y editar especificaciones. Geometría y precio conservados, sin costos visibles ni error de permisos.
- Datos sintéticos retirados de local y staging; conteos originales recuperados. Producción: formulario y catálogo cargan; sin guardar órdenes, emitir comprobantes ni enviar comunicaciones reales. Se conservaron los conteos de empresas, clientes, cobros, medios y movimientos entre verificaciones; el modo de inicio existente no se modificó.
- Salud web/API 200; API directa protegida 403 y BFF sin sesión 401. Los servicios locales ajenos al ensayo y Docker permanecieron intactos. Falló la conexión de Fly al terminar de subir la web; se recuperó la imagen ya compilada y se promovió sin reconstruirla.

### Respaldo y límites

Copia posterior **`7321d039-de37-425b-b582-e68382776fdc`**, completada **2026-10-02T21:59:27.083Z**: 305 migraciones, 2 archivos y fuentes exactas cifradas con protección de 31 días. Firma, huella, descifrado del manifiesto y presencia de las imágenes vigentes comprobados. No se repitió una restauración SQL completa. Evidencia detallada y secretos fuera de Git.

Antes de migrar se verificó la copia de `2026-10-02T21:00:51.150Z`. Las migraciones y publicación conservaron datos y configuración de la empresa existente.

Esta cobertura no asegura todas las combinaciones posibles de permisos, planes o rutas industriales. Ver [alcance detallado](../../docs/permisos-recorridos-validacion.md). Para revertir la interfaz, conservar las migraciones y archivos creados; la API debe seguir reconociendo `DISENO_COTIZACION`. No eliminar valores del enum ni diseños para revertir código.

## 02/10/2026 (Argentina) — Tomos PDF y avisos de la OT (PR #18)

Código de ejecución **`e11e431b368353fb12fd52fb6768c2ffbfa661b2`**, dependiente del PR #17. Publicación solicitada por Lucas, primero en staging y después en producción con las mismas imágenes por digest. Sin fusionar la cadena de PR ni cambiar la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:5e4c38bf4eb45b2cb4b845e66bf05a48ac02c99384970a612b11c8ec3e6eb971` |

PDF conserva `2fee01704` y su imagen anterior. **305 migraciones, sin cambios de esquema**; una máquina por servicio, mismos tamaños. Fuentes de ejecución cifradas con 31 días de protección y referencias anteriores conservadas para recuperación. No se recalculan cotizaciones históricas.

### Comprobaciones del lote

- 72 pruebas de API y 32 de interfaz/lógica, sin contar repeticiones. [CI de contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/37076522073) y [CI HTTP y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37076521960) aprobados para la revisión exacta publicada. Compilaciones remotas completas; Docker y otros proyectos locales intactos.
- Ensayo HTTP en staging con una empresa y un operador ficticios, máquina láser, papel y tóner de importes conocidos. Dos PDF de cinco páginas, rangos `1,3,5` y `2`, doble faz, diez juegos. El motor mantiene 40 carillas y 30 hojas; preparación de 10 a 5 minutos, precio de $2.339,10 a $1.505,70. Sueltos conservan dos preparaciones. Vista previa y guardado devuelven el mismo precio.
- Cotización, creación de borrador, subida privada de ambos originales y reapertura mediante los endpoints normales. Chrome abre **Ver PDF del tomo** desde Archivos de la OT guardada: **6 páginas y 2 reversos en blanco**; originales agrupados y conservados. No se imprimió físicamente ni se emitió una OT real.
- Chrome: nueva orden sin aviso superior ni widget del Asistente; aviso de inicio visible al abrir Materiales, con estilo Grafo. El modo sólo se activó para la empresa ficticia.
- Datos, usuario y objetos ficticios retirados de staging; recuentos iniciales recuperados. Evidencia detallada y capturas fuera de Git. No hay datos ni credenciales privados en este registro.

### Uso y reversión

Ver [guía de tomos](../../docs/tomos-pdf-y-avisos.md). Crear el tomo, ordenar originales, indicar rangos y juegos, y pulsar **Ver PDF del tomo**. Los juegos se indican al imprimir: el PDF contiene uno. Papel/color/tamaño distintos pueden requerir preparaciones separadas; no se unifican simple y doble faz en un mismo archivo.

La reversión de código puede usar los digests del registro anterior, conservando los originales y cotizaciones guardadas. Volver a cotizar con la versión anterior recupera su regla de preparación por documento; evitar hacerlo sin evaluar ese cambio de precio. No hace falta revertir migraciones.

### Cierre de la publicación

Salud web/API 200, API directa protegida 403 y BFF sin sesión 401; seis máquinas iniciadas y tamaños conservados. Builder temporal retirado. Copia posterior **`37db0712-10bd-4ee6-999a-f5b552431c65`**, completada **2026-10-03T00:00:20.774Z**, con 305 migraciones y 2 archivos: firma, huellas, descifrado de manifiesto, código exacto e imágenes desplegadas comprobados. El copiador terminó el ciclo automático y notificó éxito. No se repitió una restauración SQL completa en esta publicación.

Producción conservó recuentos de empresas, clientes, cobros, medios y movimientos, rol de aplicación sin DDL y configuración de inicio existente. Chrome abrió la nueva orden y Centro de copiado con una sesión de permisos limitados; Asistente oculto por defecto. No se guardaron datos comerciales, facturas, cobros ni envíos de prueba. Se acotó el inventario de fuentes activas para mantenerlo dentro del máximo de diez artefactos; las versiones históricas continúan protegidas en B2 y referenciadas por sus manifiestos anteriores.


## 03/10/2026 — Sentry y monitor de Plataforma (PR #20)

Revisión de ejecución **`b030b6ab7a471bf41e55ff6f460a928c4b808b63`**, dependiente del PR #19. Publicación autorizada, comprobada primero en staging y promovida a producción conservando los digests. No se fusionaron PR ni se modificó la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:804ae5218e78591c8629317eca1609998232e61c0a998d613ca7fabd0ea4839d` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:0d7ea346a5ee7da29931281f1e0f8f094b31d7f7145c63f246a2c265e8e02d42` |

Gotenberg conserva su imagen `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. **305 migraciones, ninguna nueva**. Seis máquinas iniciadas, mismos tamaños y controles de salud; web/API 200, API privada directa 403 y BFF sin sesión 401. Constructor temporal retirado, sin reiniciar Docker ni otros proyectos locales.

### Recorrido comprobado

- 36 pruebas enfocadas (28 backend, 8 interfaz), tipos y lint de los cambios. [CI de contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/37096268431), [HTTP y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37096268425) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37096268400) aprobados para la revisión exacta.
- Recepción de eventos ficticios desde API y navegador al pulsar **Probar monitoreo** en el panel. Eventos de transporte desde los contenedores de worker, worker PDF y Next servidor aceptados por Sentry, con servicio, entorno y versión correctos. No se hizo caer un proceso ni se provocó un fallo de una cola real para este ensayo.
- **Plataforma → Errores del sistema** muestra los grupos de ensayo, filtra entorno/estado/período y los incorpora automáticamente sin recargar. El acceso de lectura de Sentry es únicamente `event:read`; la API proyecta campos permitidos y no expone la credencial. Los ensayos se excluyen por defecto. Si falta el conteo del período, se muestra «—».
- Sesión personal de Plataforma y MFA obligatorios. Usuario de empresa rechazado en el monitor. En staging se verificó además el recorrido HTTP con un administrador ficticio y MFA; al finalizar se revocaron sus sesiones y permisos, conservando la auditoría. No se crearon accesos de ensayo en producción.
- Filtrado de datos sensibles e IP en Sentry; sin formularios, conversaciones, archivos, cookies, logs, Replay ni transacciones. Las pruebas locales cubren aislamiento y minimización; la vista recibida y el ensayo del emisor servidor corroboraron los datos técnicos permitidos.
- Dirección operativa de avisos verificada por el titular y configurada para los dos proyectos. Las reglas de alta prioridad notifican a un miembro explícito, sin depender de asignados sugeridos ni actividad reciente. Se solicitó una notificación de prueba por proyecto; Sentry confirmó «Notification fired!» para API. La recepción en la casilla tras cambiar el destinatario queda pendiente de confirmación del titular; no confundir envío con entrega.

### Copia y reversión

Copia posterior **`c6e8193e-bf2f-4d77-a1a9-2f5379139314`**, completada **2026-10-03T05:12:07.677Z**, con 305 migraciones y 2 archivos. Firma, huellas, descifrado del manifiesto, fuentes exactas cifradas con protección de 31 días e imágenes vigentes comprobados. No se repitió una restauración SQL completa. Evidencias y secretos fuera de Git.

Para desactivar la captura, establecer `SENTRY_ENABLED=false` y reiniciar los servicios afectados. Para revertir el lote completo, conservar la base y usar API/workers `e11e431b3` (digest `sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6`) y web `061a75873` (digest `sha256:adf8dfd9f5b386b6cea2bd785c4cad2fa4fd465303ab3edbd7a948d49d2d3b9f`). No eliminar datos ni revertir migraciones.

Mapas de código fuente desactivados en esta primera etapa. No equivale a monitoreo completo de disponibilidad, rendimiento, errores absorbidos por integraciones ni a una prueba de caída de producción. Ver [alcance y operación](../../docs/monitoreo-sentry.md).

## 05/10/2026, 21:06 UTC — Cobros delegados y permisos transversales (PR #22)

Revisión de ejecución **`0d0b70509c706c6c33875ef5e8a35890ad03107f`**, dependiente del PR #20. Publicación solicitada por el titular, primero en staging y después en producción con las mismas imágenes por digest. No se fusionaron PR ni se modificó Vercel. Los commits documentales posteriores no cambian la revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:b0a3b812577cb52b709b3ce5f286ce6232f6d9d6eaf90b3d7c0b7422f983fd85` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:dd3c8eee47dca7f638d1822d5efb4279143aeee2b70174babccf6b81008a0c69` |

Gotenberg conserva `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. **305 migraciones, ninguna nueva**; una máquina por servicio, seis iniciadas y mismos tamaños. Salud web/API 200, API privada directa 403 y BFF sin sesión 401. Constructor temporal de esta publicación retirado; Docker y otros proyectos locales intactos.

### Corrección y comprobaciones

- Cobrar desde una OT ya no exige entrar a Administración. Conserva los permisos de consulta del trabajo y del cliente, limita las cuentas a las asignadas y evita consultar deuda general sin autorización. El saldo usa el importe aplicado a la OT, aunque el recibo se reparta.
- Aprobación de presupuestos, gestión de empleados/comisiones, ejecución desde Estaciones/Colas y acciones de anulación se alinearon con los permisos extra y las vistas correspondientes. La matriz contrasta las 11 opciones actuales de «Aparte de los módulos» con autorización y rechazo en API.
- Regresión local: 234 pruebas de API y 116 de interfaz; ensayo HTTP con base desechable: 19. Ejecuciones enfocadas posteriores: 43 API y 42 interfaz, con solapamiento respecto de las anteriores. Tras corregir una declaración de tipo faltante, 39 pruebas de interfaz/navegación correctas.
- Compilaciones completas de backend y web en Fly, **con comprobación de tipos habilitada**. Los trabajos de GitHub de [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37371713733) y [HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37371713729) no consiguieron un ejecutor alojado y se cancelaron. **No se declaran aprobados**. La publicación se comprobó mediante builds remotos y ensayos directos; no se fusionó el PR.

- Promoción realizada tras las 20 comprobaciones HTTP/SSR en staging con un perfil cobrador sin acceso general a Administración. El ensayo generó y retiró un cobro ficticio y su PDF, sin operaciones de prueba en producción.
- Alcance del usuario afectado verificado en una transacción de sólo lectura: permiso de cobro activo y exactamente las dos cuentas elegidas por el titular, sin destinos de transferencia. La asignación se guardó desde la configuración autorizada, sin ampliar otros permisos.
- Recuentos de empresas, clientes, cobros, métodos de pago y movimientos conservados entre controles. Rol de aplicación sin DDL y configuración de inicio existente conservados. No se emitieron facturas, cobros ni comunicaciones reales de prueba.

### Respaldo

Copia previa `455005f0-7a7b-4aca-8d80-56a6a16c901c`, completada a las **20:01:03.183 UTC**. Copia posterior **`cad76e49-9e12-458e-87e3-7bde11650253`**, completada **2026-10-05T21:05:13.897Z**, con 305 migraciones y 11 archivos. Firma, huellas y descifrado del manifiesto, revisión exacta e inventario de imágenes comprobados. Fuentes cifradas protegidas durante 31 días; referencias históricas conservadas. **No se repitió una restauración SQL completa**. Evidencia y accesos fuera de Git.

### Reversión

Para revertir sólo este lote, conservar la base y usar la revisión anterior `b030b6ab7a471bf41e55ff6f460a928c4b808b63`: API/workers `sha256:804ae5218e78591c8629317eca1609998232e61c0a998d613ca7fabd0ea4839d` y web `sha256:0d7ea346a5ee7da29931281f1e0f8f094b31d7f7145c63f246a2c265e8e02d42`. Esto vuelve a introducir el bloqueo del cobro delegado. No revertir migraciones ni borrar operaciones comerciales.

## 05/10/2026, 22:40 UTC — Operadores habituales/de apoyo y acciones de la OT (PR #23)

Revisión de ejecución **`5837255089303538b7ec9cbe7f20d03c3b4ca5a7`**, dependiente del PR #22. Despliegue solicitado por el titular: staging, comprobación y promoción de las mismas imágenes a producción. Sin fusionar la cadena de PR ni modificar Vercel. Los commits documentales posteriores no cambian la revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:5a3b4b141345b67be3d97dd7cc6eca3d19a392ef8a344c933ae775dbd326e92e` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:e6baa8cb022b4d7483b52718411383a9fd6b54f721aeaf6f321a96dbb92fa137` |

Gotenberg conserva `2fee01704` y `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. Se mantienen las seis máquinas y sus tamaños. Salud web/API 200, API directa privada 403 y BFF sin sesión 401; versión ejecutada y configuración de Sentry comprobadas. Constructor remoto temporal retirado; Docker y los otros proyectos locales intactos.

### Migración y alcance

- **306 migraciones**: aplicada una sola vez `20261005220000_personal_habitual_apoyo`, mediante el migrador separado, sin seeds ni resets. Agrega el modo de personal por estación (habitual por defecto) y la elección de personal en el ítem de OT. Permisos de lectura del rol de ejecución comprobados, sin DDL.
- Las personas existentes siguen como habituales. Agregar un apoyo a otra estación no cambia su horario ni concede permisos de usuario. No se modificó el personal de las empresas operativas durante las pruebas.
- Elección previa por paso raíz: revisar disponibilidad, guardar/reabrir y emitir. Validación de nuevo al emitir y rollback si dejó de ser posible. La reasignación posterior no es reemplazada por la elección antigua del borrador.
- Menús únicos **Imprimir** y **Seguimiento**, conservando condiciones y permisos de documentos, etiqueta, historial, enlace y QR. Componentes/lotes y pasos iniciados mantienen los límites documentados en [la guía](../../docs/asignacion-operadores-ot.md).

### Comprobaciones

- **122 pruebas locales** (85 de motor/ETA/interfaz y 37 de integración con PostgreSQL), tipos completos de API/web y revisión visual local aprobadas previamente.
- CI del SHA desplegado: [HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37380181309/job/111999845353) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37380180950/job/111999844284), ambos correctos. Compilaciones completas remotas adicionales con tipos habilitados.
- **24 comprobaciones HTTP/SSR en staging** con empresa y usuarios ficticios: alta de estación habitual/apoyo, revisión, guardar/reabrir/emitir, rechazo sin supervisión y de cotización ajena, operador inválido, rollback por habilitación retirada, transferencia conservada al leer el tablero, reparto automático sin apoyo y ausencia de doble ocupación del habitual.
- Chrome en staging: desplegables Imprimir y Seguimiento, apertura del QR, configuración de Centro de copiado y opciones Habitual/De apoyo. Se cerró la configuración sin guardar; no se ejecutaron impresiones físicas.
- Datos y accesos ficticios retirados por sus identificadores; recuentos operativos de staging conservados. Producción recibió únicamente la migración y las imágenes; no se crearon órdenes, cobros, facturas ni comunicaciones de prueba allí. Se comprobó además en Chrome la pantalla de estaciones y el selector Habitual/De apoyo de Corporearte, cerrando sin guardar.

### Respaldo y reversión

Copia previa `613d7a1d-3f9d-4f3b-9a54-6292c105f7f0`, completada **2026-10-05T22:00:55.290Z**. Copia posterior **`888682dd-1cc5-4f1a-ada8-86016468d773`**, completada **2026-10-05T22:38:46.052Z**, con 306 migraciones y 20 archivos. Firma, huella y descifrado del manifiesto, revisión exacta y referencias de imágenes/fuentes comprobados. Fuentes cifradas y protegidas por 31 días. No se repitió una restauración SQL completa. Evidencias y accesos fuera de Git.

Para revertir este lote, mantener las columnas nuevas y volver a API/workers `sha256:b0a3b812577cb52b709b3ce5f286ce6232f6d9d6eaf90b3d7c0b7422f983fd85` y web `sha256:dd3c8eee47dca7f638d1822d5efb4279143aeee2b70174babccf6b81008a0c69` (`0d0b70509`). No borrar datos ni revertir migraciones. La versión anterior no distingue apoyos y podría incluirlos en el reparto automático: revisar las habilitaciones creadas después del despliegue antes de volver atrás.


## 2026-10-06, 12:11 UTC — Avisos de órdenes finalizadas, reintentos y botones (PR #24)

Revisión ejecutada **`8053bcf0ee05c6d8575e967547fc2888b448e690`**, dependiente del PR #23. Publicación solicitada por el titular: staging, validación y promoción de las mismas imágenes a producción. Sin fusionar la cadena de PR ni modificar la web comercial de Vercel. Los commits documentales posteriores no cambian esta revisión de ejecución.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:9b7a956cb647b28440d449f9e61ac24f4413a0ca65ddebb1cba2e798850115a7` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:61b249babbb53792f2f9d9597497bd47c5854fc7fcc45a5805786e5c535603c1` |

**306 migraciones; ninguna nueva.** Se conservan seis máquinas, sus tamaños, el PDF `2fee01704` (`sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`) y la imagen del copiador. Salud web/API 200, API directa privada 403 y BFF sin sesión 401. Revisión de ejecución y Sentry comprobados. Constructor temporal retirado al terminar; Docker y los otros proyectos locales intactos.

### Alcance y comprobaciones

- Finalizar el último paso genera la variante con/sin saldo que corresponda: QR si está habilitado; de lo contrario texto, si está habilitado. Las cuatro variantes comparten deduplicación. QR deja de figurar como pendiente de implementación y continúa siendo optativo.
- Historial de avisos: reintento de fallos Wati confirmados, previa confirmación del destinatario, misma fila y contador de intentos conservado. Registro de autor, control de versión, permisos y aislamiento. Los estados inciertos requieren su resolución manual habitual.
- Editar orden, Entregar, Imprimir y Seguimiento comparten componente Grafo y altura de 32 px; se conservan sus menús y acciones.
- **170 pruebas locales** previamente aprobadas. CI del SHA publicado: [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37387179827/job/112023670720) y [HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37387180140/job/112023432421), ambos correctos. Builds remotos con tipos habilitados; la interrupción de transporte durante la primera subida se resolvió publicando la misma imagen compilada por SSH, sin modificar el código.
- **35 comprobaciones HTTP/SSR en staging**: finalizar el último paso, las cuatro variantes, saldo parcial correcto, ambas opciones apagadas, reapertura sin duplicación, reintento válido, segundo clic rechazado, versión inválida, usuario sin permiso, otra empresa, anónimo y estado incierto. El ensayo usa cobros/órdenes ficticios y una integración sin credenciales externas; no envió mensajes.
- Chrome: menús de impresión/seguimiento y QR de una OT existente; historial de avisos y confirmación del reintento sobre una fila ficticia, cancelada sin enviar. Datos y usuarios del ensayo retirados por identificadores, sin limpiar los datos persistentes de staging.
- Producción: comprobación de lectura sobre una OT existente y de la configuración del canal. No se crearon operaciones comerciales ficticias, no se cambiaron las opciones de avisos y no se reenviaron mensajes históricos. La entrega real por Wati no fue ensayada en este despliegue y conserva las condiciones del proveedor, plantilla, consentimiento y horario.

### Respaldo y reversión

Copia previa **`566fb271-31aa-4ee9-9065-bc268373cb68`**, completada **2026-10-06T11:00:56.985Z**. Copia posterior **`b1e5c7a9-9dd9-4ffc-98c7-369adb8c5302`**, completada **2026-10-06T12:10:36.982Z**, con 306 migraciones y 20 archivos. Firma, huella y descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes comprobados. Fuentes cifradas protegidas por 31 días. **No se repitió una restauración SQL completa**. Evidencia privada fuera de Git.

Para revertir únicamente el código, conservar la base y volver a `5837255089303538b7ec9cbe7f20d03c3b4ca5a7`: API/workers `sha256:5a3b4b141345b67be3d97dd7cc6eca3d19a392ef8a344c933ae775dbd326e92e` y web `sha256:e6baa8cb022b4d7483b52718411383a9fd6b54f721aeaf6f321a96dbb92fa137`. Esto reintroduce la selección incorrecta de QR y quita el reintento. No borrar avisos ni operaciones y no revertir migraciones.
## 06/10/2026, 17:34 UTC — Niveles, planchas y descuentos en OT (PR #25)

Revisión ejecutada **`b89000446af1153ea720481c424a5eaad175a8f9`**, dependiente del PR #24. Publicación autorizada por el titular después de comprobar staging. Se promovieron las mismas imágenes por digest, sin recompilar para producción, fusionar PR ni modificar Vercel. Los commits documentales posteriores no cambian esta revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:006f62ffbbdc6456c37f72859c133f14d02146fcd7d55f4849e5c9e41ed9483f` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:a384f9677a0c2362db3179287f707fdd16ea11f9f75649e7398127dee96e8977` |

**306 migraciones, ninguna nueva.** Se mantienen seis máquinas y sus tamaños, Gotenberg `2fee01704` y la imagen del copiador. Salud web/API 200, API directa privada 403 y BFF anónimo 401. Revisión y configuración de Sentry verificadas en los cuatro servicios actualizados; rol de aplicación sin DDL comprobado. Constructor temporal propio retirado. Docker y los demás proyectos locales permanecieron intactos.

### Alcance y comprobaciones

- Perfiles por máquina y nivel en pasos de ruta, opcionales y nodos propios, conservando las elecciones anteriores y las reglas por operación del procesamiento vectorial. Configuración de niveles manuales conservada. No se actualizan productos masivamente.
- La plancha utiliza los márgenes físicos del pliego también cuando el usuario no puede ver costos. En staging, «Papel adhesivo / sticker troquelado» derivó 270,4 × 428,2 mm y cotizó correctamente una plancha por pliego.
- Descuentos manuales y cupones desde la ficha de una OT existente, incluso finalizada. Sin cambiar sus pasos, costos, materiales o presupuesto original. Controles de facturación preparada/emitida, total cobrado, límites del operador, permisos, versión y usos del cupón; registro de autor e importes.
- **320 pruebas dirigidas** aprobadas: 107 API de niveles/plancha, 72 web, 127 API de descuentos/órdenes/cupones, 10 con PostgreSQL aislado y 4 de interfaz de descuentos. [CI de permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37485067263) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37485066986) correctos para el SHA publicado; builds Fly con tipos habilitados.
- **26 comprobaciones HTTP/SSR y de resultados en staging**, incluyendo privacidad de costos, guardado/cotización por perfil, plancha útil, aplicar/quitar/reaplicar cupones, invariantes de producción, permisos, aislamiento y rechazos financieros. Prueba visual sobre una OT ficticia: 10% ($1.210 → $1.089), quitar ($1.210), cupón del 15% ($1.028,50) y recarga con importe conservado. Datos propios del ensayo retirados.
- Chrome en producción: listado y ficha de una OT existente, botones de descuento y cupón, apertura del diálogo y cancelación sin guardar, importe conservado. No se crearon órdenes ni se aplicaron descuentos, cupones, cobros o facturas ficticios en producción, ni se enviaron mensajes de ensayo.

### Respaldo y reversión

Copia previa **`2eb687ea-7df9-4263-a2a5-4c789123d451`**, completada **2026-10-06T17:01:02.684Z**. Copia posterior **`ba1675ee-f0e4-472e-986e-922c2376390d`**, completada **2026-10-06T17:33:31.233Z**, con 306 migraciones y 27 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes comprobados. Fuentes cifradas protegidas durante 31 días. **No se repitió una restauración SQL completa**. Evidencia y accesos fuera de Git.

Para volver al código anterior, mantener la base y usar `8053bcf0ee05c6d8575e967547fc2888b448e690`: backend `sha256:9b7a956cb647b28440d449f9e61ac24f4413a0ca65ddebb1cba2e798850115a7`, web `sha256:61b249babbb53792f2f9d9597497bd47c5854fc7fcc45a5805786e5c535603c1`. Esto elimina el ajuste de descuentos de la ficha y reintroduce la falla de plancha. Las revisiones de precio ya guardadas se conservan; antes de recotizar productos con niveles nuevos, revisar su compatibilidad. No borrar operaciones ni revertir migraciones.


## 06/10/2026, 22:09 UTC — OT, permisos del taller y caño estructural (PR #26)

Revisión ejecutada **`a9c2d563dae051d704b18bf71974a7c75b7517e8`**, dependiente del PR #25. Publicación autorizada tras el recorrido en staging. Se promovieron las mismas imágenes por digest, sin recompilar para producción ni fusionar los PR. Los commits documentales posteriores no cambian la revisión ejecutada. Vercel permanece sin cambios.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:c137b072cffaab608d02b9235effee55a9057478e0f3bb5a34b5b5c6fed25bd2` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:53cd120b3a43979fcd5bd11e4bae38d794412c1afefc80da16e3e5400f364608` |

**307 migraciones**: se agregó únicamente `20261006175000_unidad_barra`, mediante el migrador separado, sin seeds ni resets. Rol de aplicación sin DDL verificado. Se conservan seis máquinas y sus tamaños; Gotenberg y el copiador mantienen sus imágenes. Salud web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado en los cuatro servicios actualizados. Constructor temporal propio retirado; Docker y los otros proyectos locales intactos.

### Cambios y validación

- OT: copiar el teléfono junto al cliente; ZIP de todos los adjuntos de la orden o del trabajo abierto en Operación diaria; descuento y cupón exigen «Editar orden». Conserva controles de facturación, cobros y concurrencia.
- Operarios sin permiso comercial: sin «Ver OT», URL directa bloqueada y API comercial rechazada. El sheet usa una consulta operativa con contrato cerrado, sin precios, costos, snapshots o datos de cobros. Archivos y materiales siguen disponibles según sus permisos.
- Caño estructural: largo de barra, ancho/alto exterior y espesor de pared separados. Compra/stock en Barra y consumo en metros, con conversión correcta del despiece a costos, reservas y consumo. Orientación única de perfiles rectangulares en pasos obligatorios y opcionales; presentación de su etiqueta corregida durante el ensayo.
- Cantidades de 0,5 / 0,25 metros en el cotizador; velocidades y unidades coherentes en niveles con perfil de máquina. No se modifican masivamente productos ni la configuración de materiales existentes.
- **87 comprobaciones HTTP/SSR y de resultados del lote en staging**, con datos ficticios: bastidores simples/dobles, dimensiones y cantidades, barra de largo decimal, perfiles 20 × 30, geometría, compatibilidad de costos antiguos, rechazos de piezas inviables, emisión, reserva/consumo, permisos, ZIP y descuentos. Bastidor ficticio 2,40 × 1,20 × 0,18 m: 17,12 m de piezas, tres barras de 6 m y precio de venta de $40.800; agregado desde el navegador comprobado. Pruebas locales y detalles en [el registro de staging](../staging/VALIDACION.md).
- CI del SHA ejecutado: [permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37536433530) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37536433698), ambos correctos; builds remotos con tipos habilitados.
- Chrome en producción: ficha de Caño estructural, cuatro variantes y nuevos campos visibles, sin cambios pendientes de guardar. Sus unidades existentes continúan en metros lineales; no se eligió Barra ni se alteraron precios. OT existente: copia de teléfono disponible, descuento/cupón deshabilitados fuera de edición, descarga conjunta deshabilitada al no tener adjuntos. No se guardaron órdenes, descuentos, movimientos ni configuraciones ficticias en producción, ni se emitieron comprobantes o mensajes externos.
- Recuentos operativos antes/después iguales: 1 empresa, 771 clientes, 19 OT, 48 pasos, 8 cobros, 9 métodos de pago, 7 movimientos y 6 empleados. Los datos/objetos ficticios de staging fueron retirados por sus identificadores.

### Respaldo y reversión

Copia previa **`9dcc0310-5c39-46fa-970e-0fd3c9893997`**, completada **2026-10-06T22:01:10.707Z**. Copia posterior **`888c15b3-dbee-4eb0-ad84-005ba1c0782a`**, completada **2026-10-06T22:08:10.743Z**, con 307 migraciones y 39 archivos. Firma, huella y descifrado del manifiesto, revisión e inventario de imágenes/fuentes comprobados. Fuentes cifradas protegidas durante 31 días. **No se repitió una restauración SQL completa**. Evidencia privada fuera de Git.

La revisión anterior `b89000446` usa API/workers `sha256:006f62ffbbdc6456c37f72859c133f14d02146fcd7d55f4849e5c9e41ed9483f` y web `sha256:a384f9677a0c2362db3179287f707fdd16ea11f9f75649e7398127dee96e8977`. Conservar la base y comprobar que no existan registros utilizando BARRA antes de volver atrás: la versión anterior no reconoce esa unidad y reintroduce el acceso comercial indebido del operario. Priorizar una corrección hacia adelante; no borrar operaciones ni revertir migraciones.


## 07/10/2026, 00:41 UTC — Cliente de OT y precio de vinilo por metro (PR #26)

Revisión ejecutada **`53087e81c82d093876132a26f25af0b7533c038c`** (noche del 06/10 en Argentina). Correcciones agrupadas a pedido del titular: local, staging y promoción a producción de las mismas imágenes por digest. No se fusionaron PR ni se modificó Vercel. Los commits documentales posteriores no cambian esta revisión de ejecución.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:c2c7d1367060a051cdad6a24fafa33f7d7271aac8d19445bd82fd920499959e1` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:655b0becaa9507786368ac4aa088fc4d278773ac67821753e99fc56d556cdb93` |

**307 migraciones, ninguna nueva.** Se conservan seis máquinas, sus tamaños, Gotenberg y la imagen del copiador. Salud web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado comprobados en los cuatro servicios actualizados. Constructor temporal propio retirado al terminar; no se compiló en Docker local ni se alteraron otros proyectos.

### Correcciones y comprobaciones

- El selector inicial contiene 30 clientes. Ahora incorpora el cliente persistido de la OT aunque quede fuera de esa página, combina la búsqueda sin duplicados y conserva su nombre/teléfono en lectura y edición. Copiar no exige editar; si falta el número se muestra «Sin teléfono».
- Vinilo por metro directo: no gira la franja ni aplica demasía implícita derivada de separación entre piezas. Respeta demasía explícita y márgenes físicos; rechaza un corte en rollo sin layout válido antes de confundir área con metros. Mantiene preparación fija y mínimos comerciales explícitos.
- **172 pruebas API en ocho suites y 10 web en dos suites**, lint y diff correctos. Compilaciones completas API/web remotas con tipos habilitados. [CI de HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37549718127) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37549718140), aprobados para la revisión ejecutada.
- **25 comprobaciones HTTP/SSR y de resultados finales en staging**: cliente fuera de página, teléfono completo, guardar otro dato sin perder cliente/importe, lector sin escritura, operario rechazado y aislamiento entre empresas. Cotizaciones reales de 0,25 / 0,5 / 1 / 1,5 / 2 m con consumo 0,27 / 0,52 / 1,02 / 1,52 / 2,02 m y precios crecientes. Once controles API previos se solapan con esta pasada; no se suman como pruebas únicas.
- Chrome en producción: la OT reportada conserva el cliente en lectura y edición; muestra «Sin teléfono» porque ese registro carece de número. Se canceló sin guardar. El cotizador real mostró importes distintos y crecientes para 0,5 y 1 m; cerrado sin agregar productos ni guardar una orden. No se modificaron clientes ni se generaron cobros, facturas o comunicaciones de ensayo.

### Respaldo y reversión

Copia previa **`0f1effb3-5100-4898-b551-f6405f67926d`**, completada **2026-10-07T00:01:06.529Z**. Copia posterior **`4c446cee-5612-45cb-9943-ecbf600fceb9`**, completada **2026-10-07T00:40:42.415Z**, con 307 migraciones y 40 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de fuentes/imágenes comprobados. Fuente cifrada protegida durante 31 días. **No se repitió una restauración SQL completa**. Evidencias y accesos privados fuera de Git.

Para volver a `a9c2d563dae051d704b18bf71974a7c75b7517e8`, conservar la base: API/workers `sha256:c137b072cffaab608d02b9235effee55a9057478e0f3bb5a34b5b5c6fed25bd2`, web `sha256:53cd120b3a43979fcd5bd11e4bae38d794412c1afefc80da16e3e5400f364608`. Reintroduce ambos defectos; no borrar datos ni revertir migraciones. Priorizar una corrección hacia adelante.


## 07/10/2026, 20:50 UTC — Facturar, flujos recuperables y archivos generales (PR #27)

Publicación autorizada después de comprobar staging. **Backend `dd71567e38b81e573c0b9cba9a85020484d34624` y web `0e2e013d7e99aa0bc0390cc96ee5e9fe539f1ddd`**, promovidos desde las imágenes de staging por digest. El ajuste final es exclusivamente web: conserva los centavos del saldo fiscal. Los commits documentales posteriores no cambian las revisiones ejecutadas. No se fusionó la cadena de PR ni se modificó Vercel; #27 depende de #26.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:f3c54b59a098da9d6c9175b47bd2904f183ea95cecbb1bfbf44c80c445721b0c` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:fdeb342f2f47dacd3a7adc886932fc5f3f0411dc52c0af421ded49f40a33bee9` |

**307 migraciones, ninguna nueva.** Seis máquinas con los tamaños originales. Gotenberg y el copiador conservan sus imágenes. Web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado en API, ambos workers y web.

### Funcionalidad y pruebas

- Facturar aparece en la cabecera de una OT en lectura, bajo el permiso fiscal independiente de editar órdenes. Comprueba saldo actualizado y rechaza otra emisión si existe un comprobante en proceso o por verificar. Un usuario fiscal restringido sólo consulta comprobantes de la orden indicada, sin acceso al listado general.
- El modal conserva los centavos al abrir y al usar 100%/50%. Se reprodujo el redondeo anterior en staging con $2.420,66 y se verificó el importe exacto, $1.210,33 al 50% y botón habilitado tras corregirlo. Tres casos locales fallaron antes de la corrección y pasaron después.
- Los flujos se desactivan y recuperan sin borrar recetas ni versiones históricas. El flujo inactivo deja de ofrecerse al cotizar; se elige otra alternativa activa como preferida cuando corresponde.
- Operación diaria presenta archivos generales de OT en todos sus ítems, separados de los archivos propios del trabajo. Contador y ZIP incluyen ambos grupos sin incorporar archivos de otro ítem. El operario continúa sin acceso comercial a la OT.
- En staging: **35 comprobaciones HTTP/SSR y de resultados**, ocho fiscales repetidas después del ajuste decimal y recorrido Chrome con roles ficticios. Ensayados aislamiento entre empresas, 403 por permisos, revisiones intactas al desactivar/reactivar, ZIP con bytes correctos y separación de archivos en dos ítems. Datos y objetos de ambas rondas ficticias retirados; sin cobros, facturas ni mensajes externos.
- Local: último lote de **161 pruebas API** más integración de publicación y aislamiento de productos; **41 pruebas web** finales, lint y compilaciones remotas con tipos habilitados. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37682561420) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37682561432), aprobados para la revisión web final.
- Chrome en producción: apertura de Facturar sin entrar en edición, saldo con centavos y botón habilitado. Modal cerrado sin emitir. Menú «Desactivar flujo» comprobado en el producto existente, sin modificar sus rutas. No se crearon ensayos comerciales en producción.

### Incidencia durante el reemplazo web

Entre aproximadamente **20:41:26 y 20:47:24 UTC**, la máquina web de Fly quedó en `replacing`, reintentando descargar/preparar la imagen. El chequeo HTTP dio timeout y Fly registró ausencia de instancias saludables. El CLI no completó su espera; se interrumpió esa espera y se creó una instancia temporal del mismo tamaño para recuperar servicio. La máquina original terminó arrancando con el digest final y recuperó salud; se retiró la instancia temporal. Se verificaron nuevamente revisión, HTTP, controles privados y recorrido fiscal. El estado final conserva una sola máquina web y los seis servicios originales. No se restauró ni modificó manualmente la base por este incidente. Los registros operativos están fuera de Git.

Constructor remoto propio retirado después de promover las imágenes. No se aumentaron tamaños permanentes ni se alteraron otros proyectos locales.

### Respaldo y reversión

Copia previa **`90714ae8-3787-4467-939a-b6267d3b1619`**, completada **2026-10-07T20:01:14.566Z**. Copia posterior al primer lote **`3d6a7d0a-c598-4c3c-9c4f-7f7c25a6f0c6`**, completada **2026-10-07T20:29:06.195Z**. Copia final **`90c1ebb5-732c-41f4-bff2-3823a7d62cce`**, completada **2026-10-07T20:49:48.053Z**, con 307 migraciones y 61 archivos. Firma, huella, descifrado del manifiesto, fuentes e imágenes finales verificados. Código cifrado y protegido durante 31 días. **No se repitió una restauración SQL completa**.

Para volver al conjunto previo `53087e81c82d093876132a26f25af0b7533c038c`, mantener la base: backend `sha256:c2c7d1367060a051cdad6a24fafa33f7d7271aac8d19445bd82fd920499959e1`, web `sha256:655b0becaa9507786368ac4aa088fc4d278773ac67821753e99fc56d556cdb93`. Reintroduce los defectos de este lote y elimina el acceso a recuperar flujos. No borrar operaciones ni revertir migraciones; priorizar una corrección hacia adelante. La primera web de este lote (`d2ca245a…`) conserva el error de centavos y no debe usarse como solución definitiva.


## 08/10/2026, 00:29 UTC — Lote de octubre promovido desde staging (PR #37)

**API, ambos workers y web ejecutan `360037038ac17da69fa71b32c2fe3d864578c678`.** Publicación autorizada tras el ensayo completo del conjunto en staging. El PR #37 reúne #28–#36 y depende temporalmente de #27. No se fusionó `main` ni se modificó Vercel. El commit `f89743bcd` sólo completa la lista de permisos esperada por una prueba; los commits documentales posteriores tampoco modifican las imágenes.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:f6270c0d57aba902942ea5571e0996c8e5eeb64b8c1af08e0dc67b409a8929ee` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af` |

SHA-256 de ambos manifiestos idénticos a staging. **309 migraciones**, incluidas las tablas de lectores de notificaciones y solicitudes de alta de clientes. Migración aditiva y rol de aplicación sin DDL verificados, sin seeds ni resets. Conteos comerciales anteriores y posteriores conservados; no se crearon datos de ensayo en producción. Seis máquinas y tamaños originales, imágenes de Gotenberg y copiador intactas. Salud web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado en los cuatro servicios actualizados.

### Cambios y comprobaciones

- Pasos asignados automáticamente: pueden ejecutarlos integrantes habilitados de la estación y queda registrado quién lo hizo. Las asignaciones manuales conservan exclusividad. Operación diaria muestra fecha de entrega del ítem o, en su defecto, de la OT.
- Precio fijo: incluye los obligatorios y suma opcionales según costo y margen configurable en Producto → Precio. Sin margen explícito usa 0%; no se cambiaron las configuraciones comerciales existentes. Tiempo opcional y costo del centro afectan el importe final.
- Notificaciones: «Marcar leído», autor/fecha y actualización en vivo. Los lectores son visibles al equipo autorizado; el estado de no leído se conserva por usuario. No se atribuyen autores a lecturas históricas sin registro.
- CRM → Clientes → Solicitudes de alta: formulario móvil con datos fiscales, revisión, aprobación/rechazo, detección de duplicados y permiso `crm.aprobar_altas`. Cada empresa habilita su enlace; en producción se comprobó inicialmente desactivado. Este registro de clientes es independiente del registro público de empresas SaaS, que sigue cerrado.
- Permisos de Facturación/Comprobantes permiten crear el comprobante sin exigir un permiso general de Administración. Nota de crédito conserva su control adicional.
- Las finalizadas están en «Para retirar» y no cuentan como atrasadas por falta de entrega. Conserva los indicadores históricos de finalización.
- Interfaz de operadores alineada, liquidación con scroll interior y pie fijo, y foco único en campos de tiempo.
- **333 pruebas locales**: 157 API del lote, 39 de permisos transversales y 137 web. Compilaciones remotas completas con tipos, guard CSS y diff aprobados. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37701409659) y [CI contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37701409736) aprobados en `f89743bcd`, con el mismo código ejecutable desplegado.
- **Staging: 33 comprobaciones HTTP/SSE/SSR** y recorrido Chrome de escritorio/móvil. Precio base $10.000 y opcionales de 30/60/120 minutos: $14.000/$18.000/$26.000; control de asignaciones, lectores, permisos, aislamiento, duplicados, alta/aprobación, fecha y estilos. Se retiraron las dos empresas y siete usuarios ficticios. [Detalle](../staging/VALIDACION.md).
- **Producción, sólo lectura:** sesión administrativa real, nueva pestaña «Para retirar» con trabajos finalizados y desaparición del falso atraso; acceso a Solicitudes de alta; apertura de Facturar desde una OT con acción de emitir habilitada, cancelada sin emitir. No se modificaron órdenes, precios, clientes ni cuentas para comprobarlo.

### Operación, respaldo y reversión

El constructor remoto se apagó automáticamente tras terminar las compilaciones y Fly no pudo reiniciarlo por falta de CPU en su host. Se promovieron las imágenes existentes directamente entre repositorios del registro mediante `docker buildx imagetools create --prefer-index=false`, comprobando el hash del manifiesto destino. No se recompiló ni se aumentaron recursos. El constructor propio fue eliminado. Durante el reemplazo de la API, una pestaña con la web anterior registró React 441; tras recargar la nueva web el recorrido quedó operativo. No hubo recuperación de datos ni reemplazo manual de máquinas de aplicación.

Copia previa **`95924f84-ff72-4f94-aa90-69e980c67381`**, completada **2026-10-08T00:01:15.073Z**. Copia posterior **`4f36cc0a-9038-43e7-9e55-863cc59ac1cb`**, completada **2026-10-08T00:27:56.495Z**, con 309 migraciones y 62 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes verificados. Fuentes cifradas y protegidas durante 31 días. **No se repitió una restauración SQL completa.** Evidencias y accesos fuera de Git.

Reversión de código al conjunto anterior: backend `dd71567e3`, imagen `sha256:f3c54b59a098da9d6c9175b47bd2904f183ea95cecbb1bfbf44c80c445721b0c`; web `0e2e013d7`, imagen `sha256:fdeb342f2f47dacd3a7adc886932fc5f3f0411dc52c0af421ded49f40a33bee9`. Conservar las tablas y datos nuevos, que son compatibles con el código anterior; volver atrás retira las mejoras. No revertir migraciones ni borrar registros; priorizar una corrección hacia adelante.

## Cargos comerciales por zona — 08/10/2026

- Publicación autorizada desde el [PR #38](https://github.com/studiocamaleon/gdi/pull/38), dependiente de #37 y sin fusionar. API y ambos workers `d0645233b640dee694da09ff7ced50634055e0fb`, imagen `registry.fly.io/grafoprint-production-api@sha256:aaf0f547ead6509b541488a5f90519f5d6a81339eeb6880833bb340f0362cbcb`, con digest idéntico al probado en staging. Web conserva `360037038` y digest `sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af`. PDF y copiador conservan sus imágenes.
- Corrige la falta de zonas y tarifas del catálogo comercial que impedía emitir cargos como Viático. El permiso comercial permite consultar sus opciones e importes de cobro, sin abrir la configuración interna de costos/márgenes. La API valida el catálogo del tenant y recalcula el cargo. Sin migraciones, cambios de tamaño ni modificaciones de datos comerciales/fiscales.
- 260 pruebas locales, compilaciones remotas con tipos y controles HTTP aprobados para la revisión ejecutable: [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37714233747) y [permisos](https://github.com/studiocamaleon/gdi/actions/runs/37714233676). Staging aprobó 13 comprobaciones del recorrido, con dos presupuestos y una OT ficticios, roles comerciales limitados y separación de empresas; ver [su registro](../staging/VALIDACION.md).
- Producción: seis máquinas sanas con tamaños originales, HTTPS API/web 200, API protegida 403 y BFF sin sesión 401. Revisión exacta y Sentry activo verificados en los cuatro servicios. Consulta de sólo lectura usando el código compilado publicado: nueve cargos activos y tres zonas conservan códigos/tarifas; no se crearon presupuestos, órdenes ni facturas reales para probar.
- Fuente exacta cifrada y protegida 31 días en B2; inventario del copiador actualizado. Constructor remoto temporal eliminado después de publicar la imagen. La promoción usó copia entre registros sin recompilar ni reiniciar Docker local.
- Copia posterior `eb82f908-f5ee-4f5d-8371-bae8bcb30a3e`, completada a las 01:57:48 UTC: firma y descifrado del manifiesto verificados, 309 migraciones, 63 archivos y ambas revisiones fuente, incluida la nueva imagen backend. No se repitió restauración SQL.


## 08/10/2026, 12:46 UTC — Borradores y cargos promovidos desde staging (PR #39)

**API, ambos workers y web ejecutan `139ce05aba5e549973225e80e0b0c3ecc8433562`.** Publicación autorizada después de comprobar las tres correcciones en staging. El [PR #39](https://github.com/studiocamaleon/gdi/pull/39) depende de #38 y permanece abierto, sin fusionar la cadena ni modificar Vercel. Los commits documentales posteriores no cambian el código ejecutado.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:ba08b41d5412f01c8aae5276038f8e4aecaac9dcd49c883ce6b739a73e8478d9` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:4a79710ab2591b081c8927663fdb51848f6ee131228b6c6169d89234899ff01a` |

SHA-256 de ambos manifiestos idénticos a staging; promoción entre registros sin recompilar. **309 migraciones, ninguna nueva.** Seis máquinas con tamaños originales; PDF y copiador conservan sus imágenes. No se ejecutaron seeds ni resets.

### Resultado y validación

- Borradores nuevos de OT: número comercial al emitir, no al guardar. Los históricos ya numerados conservan su número.
- Presupuestos: «Guardar borrador» conserva el trabajo sin crear una OT ni enviarlo; se puede enviar después desde su detalle, respetando las reglas de aprobación.
- Cargos: agregar y quitar desde «Editar orden», con guardado conjunto de cargos, totales e historial. El servidor calcula tarifas por zona; conserva snapshots de los cargos existentes. Rechaza órdenes canceladas, facturadas o con comprobantes en preparación, versiones desactualizadas y totales inferiores a lo cobrado.
- **323 pruebas locales** (267 API y 56 web), [CI de permisos con 1.135 pruebas/73 suites](https://github.com/studiocamaleon/gdi/actions/runs/37718223090) y [CI completo de tipos/contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37718223002) aprobados para el SHA ejecutado.
- **Staging: 41 comprobaciones HTTP/SSR y de resultados**, más guardado visual en Chrome y comprobación de persistencia sin avisos. Numeración al emitir, cargo por zona, presupuesto borrador, estados permitidos, límites fiscales/cobros, permisos y separación de empresas. Dos empresas y cuatro usuarios ficticios retirados por identificador; sin objetos R2. [Registro detallado](../staging/VALIDACION.md).
- **Producción, sólo lectura:** seis servicios sanos, HTTP web/API 200, API privada directa 403 y BFF sin sesión 401. Revisión exacta y Sentry configurado en los cuatro servicios actualizados. Consulta con el código publicado dentro de transacción de sólo lectura: nueve cargos y una zona conservan la información comercial requerida, sin exponer campos internos de costos. No se crearon órdenes, presupuestos, cobros ni comprobantes reales como ensayo.

### Incidencia conocida fuera del lote

En staging se reprodujo un problema previo de productos con diseño obligatorio: se exige completar el brief, pero el formulario sólo se monta para opcionales. Ese componente no cambia en este PR. Se informó al titular y quedó registrado como pendiente separado, con datos y evidencia ficticios; no se presenta esta publicación como solución de ese problema. El recorrido de borradores se completó con un producto de trabajo manual.

### Respaldo y reversión

Copia previa **`1584a0b6-cee6-4077-ac2f-7755c1fce76f`**, completada **2026-10-08T12:01:11.529Z**. Posterior **`b52d2a92-b43f-4c0e-bdde-b251c888b5b0`**, completada **2026-10-08T12:43:33.444Z**, con 309 migraciones y 64 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes verificados. Fuente cifrada y protegida durante 31 días. **No se repitió una restauración SQL completa.** Evidencias y accesos fuera de Git. El primer sondeo aún encontró la copia anterior; se comprobó la nueva al terminar.

El constructor temporal propio `fly-builder-ancient-breeze-3294` fue eliminado. No se compilaron contenedores en la Mac ni se alteraron otros proyectos. No hubo cambios de recursos permanentes.

Reversión de código disponible: API/workers `d0645233b`, digest `sha256:aaf0f547ead6509b541488a5f90519f5d6a81339eeb6880833bb340f0362cbcb`; web `360037038`, digest `sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af`. **Los borradores nuevos usan referencias internas `BORRADOR-…`; el código anterior no les asigna número al emitir.** Priorizar corrección hacia adelante; una reversión exige conservar la base y bloquear su emisión hasta resolver la compatibilidad. No renumerar históricos, borrar registros ni restaurar sobre la única base activa.


## 08/10/2026, 17:48 UTC — Lote comercial, producción y entrega de QR (PR #47)

API y ambos workers ejecutan **`37917a28cad39349d09738818ac94179165b7433`**; web **`ead4447d594d525655f90aaf3a758e520f113cd6`**. La diferencia es únicamente el dato de vendedor de un fixture frontend. El [PR #47](https://github.com/studiocamaleon/gdi/pull/47) reúne #40–#46 y la corrección de Wati, con dependencia temporal de #39; permanece sin fusionar. No se modificó `main` ni Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:fc7449a7f2a7bada65822ef904dcd4c447dc77df5ceec3f165ea0de6b4e445a8` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:4025c88c130d97f5bff6ff2548ad55c06c900bf6762330cf22fb38d9b7dfb557` |

**311 migraciones.** Se aplicaron `20261008150000_presupuestos_versiones` y `20261008190000_wati_entrega_confirmada`, sin seeds ni resets. Rol de ejecución sin DDL y acceso al esquema nuevo comprobados. Seis servicios conservan tamaño; PDF y copiador conservan imagen. Salud API/web 200, acceso directo protegido 403, BFF anónimo 401, revisión exacta y Sentry configurado comprobados.

### Cambios y pruebas

- Descarte de borradores de OT y presupuesto; versiones de presupuestos aún no aprobados, con número e historial conservados. La versión anterior deja de aceptar acciones; presupuestos aprobados no admiten nuevas versiones.
- Filtros opcionales de facturación para cobro completo sin facturar y fecha de emisión. Factura de una OT detallada por ítems y cargos; opción de resumen por orden para agrupadas y detalle completo seleccionable. Las pruebas fiscales usaron datos ficticios; no se emitió ningún comprobante real de ensayo.
- Emisión de presupuesto con guardado y redirección sin `beforeunload`; búsqueda de clientes sin acentos, foco inmediato y resultados de productos priorizados por uso comercial válido. Solicitudes de autorregistro generan aviso interno a quienes pueden revisarlas.
- Pasos del ítem ordenados por precedencia del flujo. Desde cualquier ítem de una OT finalizada/entregada, el operario puede recuperar la etiqueta; se conserva la prohibición de leer la ficha comercial y sus importes.
- QR Wati con imagen variable `qr_url`, plantillas `_v2` y API v2. Aceptación del proveedor separada de envío/entrega/lectura/fallo; consulta periódica sin emitir ni reintentar mensajes. Dos ensayos autorizados al titular, con y sin saldo ficticio: proveedor confirmó entrega; titular confirmó QR visible. [Detalle](../../docs/wati-qr-entrega.md).
- Local: 325 suites / 2.412 casos web aprobados, más cuatro casos nuevos de estados de entrega (suite final 13/13); etiqueta final 10/10. API: 316 casos del lote correctos entre ejecuciones y fixture aislado de planes 36/36. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37814053855) y [CI contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/37814054157) aprobados en la revisión final.
- Staging: 41 comprobaciones HTTPS/BFF/resultados base más 29 del lote. Incluyen permisos, aislamiento, conflictos, importes, versiones, descarte, filtros, acentos, frecuencia, aviso interno y etiqueta PDF con operario sin OT.
- Chrome en staging: foco real y búsqueda «Jose» → «José»; producto agregado con rol comercial limitado; presupuesto emitido y redirigido sin cartel, persistencia comprobada y ningún envío externo. Operario: Pre-prensa → Impresión → Corte, etiqueta abierta, PDF descargado y reabierto desde el ítem, sin enlace a la OT ni precios. No se ensayó impresión física: staging carece de certificado QZ del servidor; la descarga funciona. La espera automática de descarga perdió la conexión del navegador, pero su historial confirmó el archivo y se comprobó la cabecera PDF del archivo guardado.
- Se retiraron dos empresas, seis usuarios y tres PDF sintéticos por identificadores y claves exactos. Staging vuelve a una empresa, dos clientes, siete OT, 31 pasos y 24 archivos.

### Verificación de producción

Se promovieron los mismos manifiestos probados en staging, sin recompilar. Conservados 775 clientes, 38 OT, 92 pasos, 16 cobros, nueve métodos de pago, 15 movimientos y seis empleados en el control posterior. No se crearon documentos comerciales de prueba. Nueve avisos históricos se conciliaron con fallos confirmados por Wati, comparando teléfono, parámetros completos, campaña y hora; actualización condicionada a no haber cambiado la fila y evento de auditoría por OT. Quedaron fallidos, disponibles para reintento manual, **sin reenviarlos**.

### Recuperación y límites

Antes de publicar se restauraron copias en bases locales temporales aisladas, con tareas externas apagadas: staging con 309 migraciones, 24 archivos de huella idéntica, una clave MFA y una integración descifradas; producción con 309 migraciones, 72 archivos, dos claves MFA y una integración descifradas. Las dos migraciones nuevas se ensayaron también sobre esos clones; se eliminaron al terminar. No se arrancó la aplicación restaurada ni se probó un cambio completo a infraestructura cloud de reemplazo.

Copia previa **`8a7df31f-8cd9-4a20-98a1-4a583a5383ca`**, completada **2026-10-08T17:01:17.202Z**. Posterior **`b1566239-e12f-42dc-8e98-bfb4ffe09e5a`**, completada **2026-10-08T17:47:41.699Z**, con 311 migraciones y 73 archivos. Firma y huella, descifrado del manifiesto, imágenes exactas y ambas revisiones fuente verificadas. El respaldo posterior no se restauró de nuevo. Fuentes cifradas y protegidas bajo custodia privada. El primer sondeo posterior aún encontró la copia anterior; se verificó la nueva al completarse.

El constructor remoto propio `fly-builder-lively-sun-8459` fue eliminado. Sin builds de producción en la Mac ni cambios en Docker u otros proyectos. La autenticación temporal del registro expiró durante la promoción: se renovó sin ampliar permisos y se verificaron los digests idénticos.

**Reversión:** la migración de versiones admite varias filas con el mismo número de presupuesto. El backend previo `139ce05ab` asume una sola: no restaurar su imagen sin revisar compatibilidad y bloquear las operaciones afectadas. Conservar historial y migraciones; priorizar corrección hacia adelante. Nunca restaurar encima de la única base activa. El problema previo del brief de diseño obligatorio sigue registrado por separado; este lote no lo corrige.

## 2026-10-08, 20:07 UTC — API con CPU performance

Cambio de recursos autorizado expresamente por Lucas después del diagnóstico de lentitud de producción. La máquina API `d8946dec3e9278`, en `gru`, pasó de **1 CPU shared / 2048 MB** a **1 CPU performance / 2048 MB** mediante actualización de la máquina existente. El manifiesto de producción conserva este tamaño para futuros despliegues.

### Evidencia y alcance

- Antes del cambio: chequeos de salud con timeout; muestra de 81 solicitudes completadas, excluyendo streams, con mediana de 12.558 ms y máximo de 30.717 ms. Métricas históricas de Fly alrededor de las 20:00 UTC: saldo de ráfaga prácticamente agotado y throttling aproximado del 93 % del intervalo. Memoria disponible; la muestra PostgreSQL no mostró bloqueos ni agotamiento de conexiones. Esto no descarta otros problemas puntuales de transacciones o Redis.
- Imagen conservada exactamente: `registry.fly.io/grafoprint-production-api@sha256:fc7449a7f2a7bada65822ef904dcd4c447dc77df5ceec3f165ea0de6b4e445a8`. Comparación de configuración antes/después: sólo cambió `guest.cpu_kind`; número de CPU y memoria idénticos. Sin compilación, despliegue de código, migraciones, cambios de secretos ni modificación de datos comerciales.
- Actualización terminada correctamente; máquina iniciada y chequeo Fly en `passing`. La métrica histórica `fly_instance_cpu_baseline` confirmó el cambio de **0,0625 a 1 CPU** tras actualizarse el recolector. Dos consultas HTTPS de salud de API: **200**, base `up`, **372 y 356 ms** desde la Mac. Web **200**, **346 ms**.
- Muestra posterior de CPU de 10 segundos: **1 tick de steal de 1.003 ticks totales** (aproximadamente 0,1 %); presión CPU `avg10` de 3,14 %. Es una muestra inmediata de baja carga; no sustituye validar el comportamiento durante un pico real.
- No se cambiaron web, workers, generador PDF, base, Redis ni copiador. Los cambios de lotes de facturación siguen locales. No se emitieron facturas ni se enviaron mensajes como ensayo.

La primera invocación del CLI con imagen explícita duplicó el digest y fue rechazada antes de modificar la máquina. Se repitió la actualización sin argumento de imagen, conservando la configuración existente; el digest exacto se verificó después.

El cambio aumenta el costo de CPU de la API conforme al tipo performance autorizado. Reversión de recursos disponible volviendo a `shared` con una CPU y 2048 MB, aunque reintroduciría el riesgo de agotamiento observado; no requiere revertir código ni datos. Evidencia operativa privada fuera de Git.


## 2026-10-08, 21:18 UTC — Facturación durable, cargos y consulta fiscal (PR #48)

Publicado con autorización de Lucas después de validar staging. API, ambos workers y web ejecutan **`f44aab7803487ed8f285d89b1ab508b0f37c6646`**. Se promovieron exactamente las imágenes probadas, comprobando su digest; no se recompiló para producción. El [PR #48](https://github.com/studiocamaleon/gdi/pull/48) depende de #47; no se fusionó ningún PR ni se modificó `main` o Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:7eb79bc7fc280a39eb7730b80f17f7b98ca36b2f97d17ee7c76f45fd3a9641ef` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:aba8644ee0fc64c0607f1cf46165b795f3f8f43fadb8d46e158201d1a16a777e` |

### Cambios y comprobación

- Facturación de lotes durable en PostgreSQL y worker general existente, con respuesta 202, idempotencia, recuperación de reservas vencidas, PDF y seguimiento del envío. La interfaz muestra progreso y errores por factura y avisa sólo al iniciador al finalizar; los envíos no confirmados quedan como observaciones. No se agregó un worker ni una dependencia de Redis para esta cola.
- Cargos detallados en presupuesto público, PDF y correo; descarte de borradores fuera del listado normal, con historial conservado. Consulta fiscal con espera visible, actualización inmediata del comprobante y respuesta o error persistentes. Bandeja personal accesible sin Panel, conservando sus controles de permisos y aislamiento.
- **312 migraciones.** Aplicada `20261008210000_facturacion_lotes_durables`, aditiva; sin seeds ni resets. Rol de ejecución con acceso a las tablas nuevas, sin DDL. Orden de actualización: worker, worker PDF, API y web. PDF y copiador conservaron imagen.
- Seis máquinas iniciadas, recursos idénticos a la captura previa; la API conserva **una CPU performance / 2048 MB**. Salud de API/web 200, acceso directo protegido 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados por servicio. Consulta Sentry de esta revisión/entorno sin incidencias. API y workers sin errores en la muestra; los cinco errores web de stream eran anteriores al despliegue, entre las 15:02 y las 19:14 UTC.
- [CI permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37841379429), [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37841379184) y [CI dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37841379230) aprobados. Validación funcional y límites documentados en [staging](../staging/VALIDACION.md): datos ficticios, proveedor manual, PDF real, correo HTML, lotes, bandeja personal, consulta repetida y recorrido Chrome. Se retiraron los fixtures y siete archivos de ensayo.
- En producción se verificó por lectura una autorización fiscal pendiente, comparando la respuesta de ARCA con la solicitud original congelada. La consulta coincidió y devolvió CAE. No se volvió a emitir, no se persistió esa recuperación ni se enviaron facturas reales como prueba de publicación; usar la acción del comprobante también inicia el aviso al cliente y requiere la autorización operativa correspondiente. No se crearon fixtures en producción ni se ejecutó un lote fiscal real de ensayo. El comportamiento bajo un pico comercial real sigue sin medirse.

### Recuperación y reversión

La copia horaria previa de las 20:01 UTC había fallado. Un reintento en el copiador existente, con su bloqueo normal y fuentes de sólo lectura, completó la copia `9c64aef4-324f-47c4-9f33-d6319c2e6050` a las **2026-10-08T20:25:41.691Z**, con 311 migraciones y 99 archivos. Firma y manifiesto comprobados antes de migrar. No se determinó la causa del fallo previo y no se presenta el reintento como prueba de su corrección definitiva.

Se actualizó el inventario de recuperación con las imágenes y la fuente exacta cifrada, protegida durante 31 días. La copia automática posterior `26f6d647-45e4-45a9-9a67-941b3e9683f0` completó a las **2026-10-08T21:17:39.025Z**, con 312 migraciones y 103 archivos. Firma válida, manifiesto descifrado, revisión y digests exactos comprobados. El primer sondeo encontró aún la copia anterior; se comprobó la nueva al terminar. **No se repitió una restauración SQL completa**; la restauración aislada anterior sigue documentada arriba. Las evidencias y accesos permanecen fuera de Git.

Constructor remoto propio retirado al terminar las compilaciones. Sin compilaciones de producción en la Mac, cambios de Docker ni interrupciones de otros proyectos.

Reversión de código disponible con las imágenes de PR #47 registradas arriba, conservando la CPU performance de la API. Mantener tablas e historial de lotes: el código anterior no procesa la cola nueva ni muestra su avance y vuelve al flujo síncrono. Detener nuevas solicitudes y resolver los lotes activos antes de una reversión operativa; priorizar corrección hacia adelante. No eliminar registros ni restaurar encima de la única base activa.


## 2026-10-08, 21:39 UTC — Recuperación fiscal con cobros previos

Durante la recuperación operativa autorizada se encontró un segundo bloqueo: ARCA confirmaba la autorización, pero una comparación del saldo como float8 rechazaba un cobro del mismo importe NUMERIC y revertía toda la persistencia. Se reprodujo mediante una transacción revertida y un filtro de lectura: el importe como `number` no encontraba la fila, el decimal exacto sí. No se creó otra emisión ni se alteró el envío fiscal original.

Se corrigió el filtro y descuento mediante `Prisma.Decimal`, conservando el control condicional de saldo y concurrencia. Las dos reproducciones fallaron antes y pasaron después: **37 pruebas locales** y el [CI completo](https://github.com/studiocamaleon/gdi/actions/runs/37846635084), además de permisos/aislamiento y dependencias, aprobados. En staging se recuperaron dos comprobantes manuales ficticios con cobros previos, uno por OT y otro general; PDF, saldo cero, una emisión e imputación, repetición sin duplicados y cero avisos externos. Fixtures retirados. Ver [validación de staging](../staging/VALIDACION.md).

Se promovió la misma imagen validada, sin recompilar para producción:

| Servicio | Revisión / imagen |
| --- | --- |
| API / worker / worker-pdf | `7ff929fd7ab73d61d78d8725a3f2693ffdae4462` / `registry.fly.io/grafoprint-production-api@sha256:047249efdfcecff8926509d70f236c87eaedc4aa7d8d25aad3c6738bd57cbe97` |
| Web, conservada | `f44aab7803487ed8f285d89b1ab508b0f37c6646` / `registry.fly.io/grafoprint-production-web@sha256:aba8644ee0fc64c0607f1cf46165b795f3f8f43fadb8d46e158201d1a16a777e` |

Seis máquinas saludables y mismos recursos, incluida una CPU performance / 2048 MB para API. Salud API/web 200, acceso privado directo 403 y BFF anónimo 401. Revisiones exactas y Sentry habilitado comprobados por servicio; cero incidencias de la nueva revisión en la consulta posterior. Sin migraciones, cambios de esquema, PR fusionados ni cambios de `main` o Vercel. Constructor remoto propio retirado después de la compilación; Docker y otros proyectos conservados.

### Operación real autorizada

Lucas autorizó expresamente recuperar la factura existente y enviar su aviso al cliente destinatario. A las **21:38 UTC**, la acción «Consultar resultado» recuperó el CAE coincidente con la solicitud congelada y dejó visible «Comprobante registrado correctamente», estado «Con CAE» y acceso al PDF. Se comprobó el mismo número, **una emisión, un PDF y una imputación**, con el saldo cancelado por el cobro ya existente. No se volvió a emitir ni a cobrar. El aviso de WhatsApp fue aceptado por Wati en **un intento**, con clave única por comprobante. A las **21:40 UTC**, el seguimiento normal confirmó estado **enviada / leido**: el destinatario ya leyó el mensaje. Se comprobó el único intento y la ausencia de duplicados. Identificadores, datos fiscales y evidencia operativa permanecen fuera de Git.

Reversión disponible a la imagen API `7eb79bc7fc280a39eb7730b80f17f7b98ca36b2f97d17ee7c76f45fd3a9641ef`, conservando datos, esquema, historial y recursos; esa reversión reintroduce el fallo decimal. Priorizar corrección hacia adelante y no restaurar encima de la única base activa.


Fuente exacta cifrada y protegida por 31 días; inventario de recuperación actualizado. Copia posterior `7b9f371d-cc58-4636-b657-f18b1c2160a5`, completada **2026-10-08T21:40:39.093Z**, con 312 migraciones y 104 archivos. Firma válida, manifiesto descifrado y fuente/digest backend nuevos comprobados. El primer sondeo encontró todavía la copia anterior; la nueva se comprobó al terminar. **No se repitió una restauración SQL completa.** Evidencia operativa privada fuera de Git.


## 2026-10-08, 21:48 UTC — Credencial fiscal del worker tras el primer lote real

El primer lote real de tres clientes terminó con observaciones. Sentry registró **tres ocurrencias** de [GRAFOPRINT-API-E](https://grafoprint.sentry.io/issues/7782051184/), entre 21:43:51 y 21:43:56 UTC, en `EmisionFiscalService.proveedor`, ejecutado por el worker. La causa fue `AFIPSDK_ACCESS_TOKEN` ausente en ese proceso; API sí lo tenía y ambos usaban ambiente `prod`. La clave de cifrado del worker estaba presente. Fue una omisión de configuración del despliegue, no un rechazo de ARCA ni un bloqueo de la API. El proveedor manual usado en staging no podía detectar la falta del secreto de producción.

Se comprobó que los tres comprobantes asociados permanecían **borrador, sin número, CAE ni filas de ComprobanteEmision**. El fallo ocurrió antes de admitir/enviar una solicitud fiscal. El lote quedó cerrado con observaciones y su notificación personal registrada. No se reabrió, reintentó ni reemitió el lote durante este diagnóstico.

Se incorporó únicamente el token fiscal de la misma API al worker existente, verificando previamente que su fuente operativa privada coincidiera con la API activa. Se conservó el resto de sus secretos y se actualizó `worker.env` privado. Reinicio normal del worker por actualización de secreto; no se recompiló ni cambió código de aplicación, esquema, tamaño, API, web, PDF o worker PDF. Runtime backend conserva `7ff929fd7`, web `f44aab780`.

Comprobación posterior:

- El nuevo control `deploy/verificar-worker-fiscal.mjs produccion` falló antes indicando el token ausente y pasó después en modo automático, con ambiente, token y cifrado coherentes con API. No imprime secretos ni huellas.
- Desde **el worker**, `FECompConsultar` de un comprobante ya autorizado devolvió autorización coincidente con su solicitud congelada. Esto comprobó credencial SDK, descifrado del certificado de plataforma y acceso efectivo a ARCA desde el proceso que emite. Consulta de sólo lectura, sin persistir otro resultado ni enviar avisos.
- Seis servicios saludables y tamaños conservados; API/web 200, acceso privado 403, BFF anónimo 401.
- Cinco pruebas locales del control aprobadas e incorporadas al CI. Staging quedó explícitamente manual, `arcaValidada: false`, sin trasladar credenciales.

Los tres borradores conservan sus accesos desde el lote para revisión y emisión autorizada. No crear otro comprobante sólo para superar el error ni considerar la consulta de lectura una prueba de emisión fiscal real en lote. Los identificadores y secretos operativos permanecen fuera de Git. Se exige este control y la consulta desde worker antes de habilitar o restaurar facturación automática en adelante.

## 2026-10-08 — Autoregistro, teléfonos e historial de lotes (PR #49)

Publicado con autorización del usuario tras validar staging. Revisión de código `00511a1e1ed932fc23112b7e75ad4583809337ce` en API, worker, worker PDF y web. Se copiaron las imágenes de staging al registro de producción y se comprobaron manifiestos de igual digest, sin recompilar: backend `sha256:0830c8a90f925fd36bcc6b7d615538f38b449c7443db213a0a2c6da022cc681a`, web `sha256:7e351d75af3987132d995aa099a51d9a16339ce5ca867c329c3a370af760145f`.

Antes de actualizar no había lotes activos. Orden: worker, worker PDF, API y web. Sin migraciones, cambios de recursos ni fusiones de PR. Se conserva la API performance de una CPU/2 GB y el resto de tamaños anteriores. Los seis servicios están saludables; HTTPS API/web 200, acceso privado directo 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en los cuatro procesos actualizados.

- Chrome en producción: Facturación sin lotes terminados, acceso al historial con los dos lotes anteriores y resultados fiscales/envíos separados. Autoregistro público existente con Argentina (+54) por defecto, ayuda de pegado y control nuevo. Sin crear clientes, renovar enlaces, emitir facturas ni enviar avisos reales durante esta comprobación.
- Preflight fiscal automático aprobado: configuración del worker coincidente con API. Un primer sondeo durante el reinicio de API no pudo leerla; pasó al finalizar. Consulta de sólo lectura desde worker a ARCA devolvió el comprobante existente número 3 autorizado, con CAE y datos coincidentes. No constituye un ensayo nuevo de emisión fiscal real.
- Base conservada: una empresa, 776 clientes, 27 cobros, nueve métodos, 22 movimientos, 45 OT, 115 pasos y seis empleados. 312 migraciones; rol de aplicación sin DDL. Sin seeds ni resets.
- Sentry sin incidencias de la revisión al verificar. Logs de API y workers sin errores; los errores de cierre de stream encontrados en el historial web son anteriores al despliegue. Evidencias operativas privadas fuera de Git.

Pruebas locales, CI y recorrido ficticio de staging registrados en `deploy/staging/VALIDACION.md`. Staging usa proveedor manual sin ARCA: la integración fiscal efectiva se comprobó aparte desde el worker de producción. El alcance fiscal argentino del autoregistro se conserva. Sólo el historial pagina de 20; OT para facturar y comprobantes siguen con límites de 500/200 sin paginación real.

Fuente exacta cifrada bajo custodia por 31 días. Copia previa `7f3dbb22-3a9c-47c4-9987-e79f817ac658`, completada 22:56:44.847Z, con 312 migraciones y 111 archivos, firma y manifiesto verificados. Una copia horaria anterior falló antes de esta publicación; reiniciar sólo el copiador permitió obtener esta copia previa correcta, sin causa confirmada del fallo inicial. Configuración posterior del copiador actualizada con los digests y fuentes nuevos.

Copia posterior `36e2a6de-b9fc-4b48-85c2-481e7457a220`, completada **2026-10-08T23:17:07.748Z**: firma válida, manifiesto descifrado, revisión `00511a1e1`, imágenes exactas y fuente bajo custodia comprobadas; 312 migraciones y 111 archivos. El primer sondeo encontró aún una copia anterior; se verificó la nueva cuando terminó. No se repitió restauración SQL.

Reversión de código: API y ambos workers a `sha256:047249efdfcecff8926509d70f236c87eaedc4aa7d8d25aad3c6738bd57cbe97`, web a `sha256:aba8644ee0fc64c0607f1cf46165b795f3f8f43fadb8d46e158201d1a16a777e`. Mantener registros y esquema; no restaurar encima de la base activa. No se repitió restauración SQL en esta publicación.


## 2026-10-09, 00:59 UTC — Paginación de Facturación y Comprobantes (PR #50)

Backend `cdeab2cf9a4611d1882adca64a0b6f897169a140` y web `a2999b3337d670e8572b033476f6c600aa97addb` (aclaración final del mensaje de selección), [PR #50](https://github.com/studiocamaleon/gdi/pull/50), dependiente de #49, sin fusionar. API y ambos workers: `sha256:b44b68c55b72254ace7bdcd21556f9e020cb91771da7ce7b2c0d18eb0d7fbada`; web: `sha256:42af339be2249afa3208db43fa6dd5261dcc9ff89ca87e347dcdd2c231b4f079`. Facturación y Comprobantes consultan páginas reales de 25, con búsqueda y filtros en SQL antes del límite. Indicadores globales sobre el filtro completo. Selección de hasta 100 OT entre páginas, reiniciada al buscar o aplicar filtros; navegación con estado de carga. Contratos de arrays anteriores conservados para otros consumidores.

Local: **35 casos API y 15 de interfaz**, tipos, lint dirigido, formato y guard de CSS aprobados. CI exacto: [permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37864988013) y [contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37864987949) aprobados. Sin nuevas dependencias ni migraciones: 312 aplicadas. Recursos de los servicios conservados; PDF y copiador conservan sus imágenes.

Publicación autorizada por Lucas después de validar staging. Las mismas imágenes se copiaron al registro de producción con manifiestos idénticos, sin recompilar. Se comprobó ausencia de lotes activos antes de actualizar worker, worker PDF, API y web. Seis máquinas saludables, tamaños conservados, HTTPS 200/200, API directa 403 y BFF sin sesión 401. Revisión exacta y Sentry habilitado comprobados; navegación de Facturación y Comprobantes verificada en Chrome sobre datos existentes, sin emitir facturas ni enviar avisos de prueba. Los controles de página se ocultan cuando hay como máximo 25 resultados.

Preflight fiscal automático aprobado con token, ambiente y cifrado coherentes; consulta de sólo lectura desde el worker de un comprobante autorizado devolvió autorización coincidente. No acredita una nueva emisión real. Base conservada y rol de aplicación sin DDL. Sentry no registró incidencias de las revisiones publicadas en el sondeo posterior. Los registros de web contenían cierres de stream anteriores a esta publicación; API y workers no mostraron errores en las líneas revisadas. El primer respaldo posterior falló; se ejecutó un reintento conservando el diagnóstico privado y se verificó la copia nueva. No se confirmó la causa del primer fallo.

Fuente exacta cifrada y retenida por 31 días; inventario del copiador actualizado. Copia previa `b0c2d8d7-b8d3-40e9-8824-6adee5dc5cb6` (2026-10-09T00:01:36.310Z); posterior `673be19e-9c69-4067-8997-9ad066d644c9` (2026-10-09T00:58:17.553Z), con firma, descifrado del manifiesto, fuentes, digests, 312 migraciones y 111 archivos comprobados. **No se repitió restauración SQL.** Los primeros sondeos todavía encontraron la copia anterior; se comprobó la nueva al completar. Evidencia privada fuera de Git.

Reversión de código: API/ambos workers a `sha256:0830c8a90f925fd36bcc6b7d615538f38b449c7443db213a0a2c6da022cc681a`, web a `sha256:7e351d75af3987132d995aa099a51d9a16339ce5ca867c329c3a370af760145f`. Sin reversión de esquema; restablecería los límites anteriores. Antes de revertir, comprobar lotes en curso y actualizar también el inventario de recuperación.


## 2026-10-09, 01:31 UTC — IVA congelado y redondeo comercial (PR #51)

- Versión backend `afd1148ea09338c31a3f0d01b7b1e162f0b67313`, imagen `sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad` en API, worker principal y worker PDF. Web conserva `a2999b3337d670e8572b033476f6c600aa97addb`. PR #51 depende temporalmente de #50; no se fusionó la cadena ni se modificó la web comercial.
- Se elimina la comparación con tolerancia fija para una alícuota válida congelada en la cotización: el pricing comercial redondea por unidad y acumula diferencias en tiradas grandes o precios enteros. La base fiscal se obtiene del bruto pactado y conserva el total. Tasas inválidas o varios impuestos externos se rechazan; sólo las órdenes históricas sin alícuota usan inferencia por importes.
- Regresión reproducida antes de corregir; 52 pruebas locales aprobadas y compilación Nest correcta. En la imagen desplegada, API y worker pasaron 33 comprobaciones cada uno con datos ficticios: A/B, detalle, resumen, parciales, redondeos y rechazo de tasas inválidas. No se emitieron comprobantes ni se enviaron avisos como parte del ensayo.
- CI de la versión: contenedores y permisos/separación de empresas aprobados. Seis máquinas iniciadas, tamaños conservados y HTTPS/salud/accesos comprobados. Sin nuevas migraciones: 312 aplicadas.
- Respaldo posterior `f7713361-a00b-4201-bb4b-74a6566b2b70`, terminado `2026-10-09T01:30:07.998Z`: firma y descifrado del manifiesto comprobados, 312 migraciones, 112 archivos y fuentes/imágenes exactas incluidas. Fuente nueva cifrada y custodiada por 31 días. No se repitió la restauración SQL aislada en esta publicación.
- Los errores de lotes existentes conservan su historial; este despliegue no reintenta las emisiones fallidas ni vuelve a enviar las facturas autorizadas. Los avisos programados mantienen su ventana horaria.


## 2026-10-09, 18:39 UTC — Colas de trabajo compactas y tabla ampliada (PR #52)

Revisión web `50e069b082c9a24ff2efe647ae2eb7310bb2a4b9`, imagen `sha256:d6d06dc4d88a34640a65bfd01684e939d603981353e86bc2f0002b28998a131e`. [PR #52](https://github.com/studiocamaleon/gdi/pull/52), dependiente de #51, sin fusionar. La rama incorporó la base ya desplegada para conservar las correcciones anteriores de facturación, IVA, autoregistro, teléfonos e historial/paginación. El cambio funcional frente a esa base se limita a los dos archivos de Colas de trabajo.

La vista reduce encabezados en pantallas pequeñas, reemplaza la lista lateral de máquinas por un selector cuando falta ancho y oculta las acciones de selección cuando no se necesitan. «Ampliar tabla» abre la cola en un modal que ocupa el viewport y mantiene filtros, búsqueda, página y selección. Cierre con botón o Escape; foco de vuelta en «Ampliar tabla». Se conserva la tabla con desplazamiento horizontal y vertical.

- Local: 35 pruebas existentes de colas, selección, helpers y simulación aprobadas; ESLint dirigido, guard de CSS y `git diff --check` correctos. Interfaz comprobada a 1134×647, 1440×900, 390×844 y 320×568; formulario de tiempos anidado y Escape ensayados con datos ficticios, sin confirmar operaciones.
- CI del código publicado: [contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37970610262), [permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37970610302), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37970610350) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/37970605012) aprobados.
- Sólo se actualizó la web. API y ambos workers conservan `afd1148ea09338c31a3f0d01b7b1e162f0b67313`, digest `sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad`; PDF y copiador conservan sus imágenes. Una máquina por servicio, mismos tamaños, HTTPS web/API 200, API privada 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en la web.
- Sin nuevas migraciones ni cambios de datos, dependencias o configuración fiscal. No se emitieron comprobantes ni se enviaron avisos de prueba. Evidencias de navegador y operación guardadas fuera de Git.

Publicación expresamente autorizada después de validar staging. Se copió al registro de producción la misma imagen y se verificó su manifiesto por SHA-256, sin recompilar. Se renovó el acceso temporal al registro antes de la copia. Fly reemplazó la máquina web durante el despliegue; quedó una sola máquina saludable con el tamaño anterior. API y workers no se reiniciaron para esta publicación.

Chrome en producción: modal comprobado a **390×844**, con datos existentes, búsqueda y tabla visibles; cierre con Escape y foco de vuelta al botón correctos. Consola sin advertencias ni errores. Las comprobaciones de filtros/selección se completaron antes en staging; no se ejecutaron acciones de producción sobre trabajos reales.

Fuente exacta cifrada y custodiada por 31 días e inventario del copiador actualizado. Copia previa `4f355d07-8b17-43ec-b212-eaaf049c9eee` (2026-10-09T18:01:42.446Z). Copia posterior `855ba8c9-8c7a-48f4-8a8c-98f215a128aa` (2026-10-09T18:39:37.248Z): firma válida, manifiesto descifrado, revisión, fuentes y digests exactos comprobados; 312 migraciones y 125 archivos. El primer sondeo todavía encontró la copia anterior. **No se repitió restauración SQL.** Constructor temporal eliminado; inventario final de apps igual al inicial.

Reversión sólo de web: `registry.fly.io/grafoprint-production-web@sha256:42af339be2249afa3208db43fa6dd5261dcc9ff89ca87e347dcdd2c231b4f079` (`a2999b333`), sin modificar esquema ni registros. Actualizar también el inventario del copiador si se revierte.

## 2026-10-10, 00:33 UTC — Análisis, seguimiento y reprogramación (PR #56)

Código `15014c4645fcbbc3a0d4191cbfe1f68715783c29`, [PR #56](https://github.com/studiocamaleon/gdi/pull/56), dependiente de #54 y su cadena de planificación. Incorpora también la corrección de seguimiento de #55. El usuario autorizó publicar Análisis/seguimiento después de staging y confirmó expresamente incluir la reprogramación unificada. No se fusionaron PR ni se modificó `main` o la web comercial.

- API y ambos workers: `registry.fly.io/grafoprint-production-api@sha256:c769f370c500ba40706b110a543c51691886f9b5b6cdaa143ab95fd519e6cc5f`.
- Web: `registry.fly.io/grafoprint-production-web@sha256:e6aaaebc6c7194bc81d24303bac0da7185633a2325e41f9df087bca80a6272d0`.
- Se copiaron las imágenes probadas en staging y se verificó la igualdad de sus manifiestos por SHA-256, sin recompilar para producción. Orden: worker, worker PDF, API y web. No había lotes fiscales activos en la comprobación previa. PDF y copiador conservan sus imágenes.
- Seis máquinas iniciadas con tamaños originales, incluida API con 1 CPU performance / 2 GB. HTTPS web/API 200, API privada 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en los cuatro servicios actualizados. Sin nuevas migraciones: 312 aplicadas.

### Validación

Pruebas locales sobre el conjunto: 41 casos web y una integración de IVA en PostgreSQL aprobados, además de las suites de cada cambio. Compilaciones completas de API/web con tipos en Fly. [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/38005967111) y [CI permisos/aislamiento/fiscal](https://github.com/studiocamaleon/gdi/actions/runs/38005967115) aprobados. Los recorridos de las siete vistas de Análisis, seguimiento y los tres modos de reprogramación se completaron en [staging](../staging/VALIDACION.md).

Comparación antes/después de los reportes reales mediante transacciones explícitamente de sólo lectura: 45 órdenes del período fijo, incluida una con cargos. Los cálculos existentes de ventas netas, costos y márgenes de rentabilidad/comercial/producto/embudo se mantuvieron iguales; la referencia con IVA coincidió con una suma independiente de los productos. Los cargos siguen excluidos de ventas/márgenes. No se modificaron registros para hacer la comprobación.

Chrome autenticado en producción: Resumen ejecutivo muestra «No incluye cargos extra» y el bruto de referencia bajo las ventas y sus tablas. El seguimiento del pedido de talonarios muestra «Abrochado» en el paso manual. Planificación abre el formulario unificado desde una colocación: Fecha con el cliente, Automático, Elegir inicio y Conservar visibles. Se canceló sin modificar fechas. Consolas de las tres pantallas sin errores ni advertencias. Persistencia y concurrencia de reprogramación están probadas localmente; **no se guardaron reprogramaciones reales como prueba de despliegue**.

Control fiscal posterior: `deploy/verificar-worker-fiscal.mjs produccion` aprobó modo automático y configuración coherente entre API y worker. Desde el worker actualizado se consultó en ARCA un comprobante existente; autorización/CAE e importes coinciden con el registro previo. La consulta fue de sólo lectura: no se emitieron facturas ni se reenviaron avisos.

Sentry: sin incidentes de esta revisión al verificar después del recorrido. Los errores encontrados en las últimas líneas de logs corresponden a momentos anteriores al despliegue (conexiones Redis/base y solicitudes web abortadas); no se presentan como errores nuevos ni como corregidos por esta publicación. Evidencias operativas y capturas privadas fuera de Git.

### Recuperación y reversión

Fuente exacta cifrada y custodiada por 31 días; inventario del copiador actualizado con fuentes e imágenes activas. Copia previa `d33f6bd6-2e12-4818-a774-0a0274e6dc88`, completada `2026-10-10T00:01:51.596Z`; posterior `9db3031f-52d3-4ece-aecb-80ec8b4b51f7`, completada `2026-10-10T00:33:48.797Z`: firma válida, manifiesto descifrado, revisión, fuentes y digests exactos comprobados; 312 migraciones y 136 archivos. El primer sondeo encontró todavía la copia anterior. **No se repitió restauración SQL.** Constructor temporal propio retirado e inventario de apps igual al inicial; sin cambios en Docker local ni otros proyectos.

Reversión de código a API/ambos workers `registry.fly.io/grafoprint-production-api@sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad` (`afd1148ea`) y web `registry.fly.io/grafoprint-production-web@sha256:d6d06dc4d88a34640a65bfd01684e939d603981353e86bc2f0002b28998a131e` (`50e069b08`). No requiere revertir esquema. Conservar fechas e historial confirmados y revisar el tratamiento del inicio mínimo antes de volver al motor anterior; no restaurar la base para deshacer código. Actualizar también el inventario del copiador si se revierte.


## 03/10/2026 — Deshacer tomo (PR #19)

Web **`061a7587379f22c8af228d00419f3fc0461474de`**, dependiente de #18. Publicación solicitada por Lucas, primero en staging y después en producción con idéntica imagen. Sin fusionar PR, tocar la web comercial ni modificar migraciones o tamaños.

| Servicio | Imagen vigente |
| --- | --- |
| Web | `registry.fly.io/grafoprint-production-web@sha256:adf8dfd9f5b386b6cea2bd785c4cad2fa4fd465303ab3edbd7a948d49d2d3b9f` |
| API / ambos workers | `registry.fly.io/grafoprint-production-api@sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6` |

Backend conserva `e11e431b3`; PDF conserva `2fee01704` y su digest anterior. 305 migraciones. Para revertir sólo web: digest anterior `5e4c38bf4eb45b2cb4b845e66bf05a48ac02c99384970a612b11c8ec3e6eb971`; no borrar documentos ni restaurar la base.

- Botón visible **Deshacer tomo**; los juegos actuales pasan a ser copias de cada original. El ensayo de staging encontró un rechazo al guardar por campos internos de `contextoMateriales`; la proyección de transporte los excluye y tiene regresión.
- 23 pruebas locales (16 formulario, 4 originales, 3 transporte), lint, compilación remota con tipos. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37092088659) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37092088678) aprobados para la revisión publicada.
- Chrome staging: reabrir tomo guardado, pasar de diez juegos a siete, separar, guardar el formulario y la OT, recargar. Dos documentos con rangos `1,3,5` y `2`, doble faz y siete copias; 21 hojas, 28 carillas, total ficticio $2.137,38. Preparaciones individuales activas. Ambos PDF originales de cinco páginas descargados mediante el acceso normal y comparados byte por byte.
- Empresa, operador y archivos ficticios retirados de staging. Producción: nueva orden y opciones del Centro de copiado cargan sin guardar datos comerciales. Salud web/API 200, acceso directo protegido 403 y BFF sin sesión 401; seis máquinas iniciadas y tamaños conservados.
- La máquina temporal de compilación no pudo reactivarse por capacidad. La promoción se completó copiando el manifiesto en el registro, verificando el mismo digest, sin recompilar. Builder temporal eliminado. Docker local y otros proyectos intactos.
- Fuentes exactas cifradas y protegidas 31 días; copiador actualizado al inventario mixto web/backend. Copia **`5fd75754-bfff-48c4-b173-6545b5d1c3fe`**, completada **2026-10-03T03:42:09.912Z**, 305 migraciones y 2 archivos: firma, huella, descifrado del manifiesto y referencias de código/imágenes comprobados. No se repitió una restauración SQL completa.

Sentry se prepara en otra rama y no forma parte de esta publicación.

## 2026-10-10, 05:42 UTC — Regularización de main y pendientes #21, #57 y #58

Revisión ejecutada **`bbc881d4d704189fd69b8d0a45f22fac669b07f5`**, agrupada en [PR #59](https://github.com/studiocamaleon/gdi/pull/59). El titular autorizó integrar y cerrar la cadena de PR y aprobó la prueba del #58. Misma imagen por digest entre staging y producción, sin recompilar durante la promoción. Los commits documentales posteriores no cambian el código ejecutado.

| Servicio | Imagen |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-production-api@sha256:a28ee9c0bbd573f646cda5ad9310a4125f2c6c107b045674c0ff26238561c126` |
| Web | `registry.fly.io/grafoprint-production-web@sha256:d9ea0620d4f9d30bd29353a1d29ff2379e20ed90b4c00259b8c39c708ab9fc99` |

**312 migraciones; ninguna nueva.** Se conservan las seis máquinas y sus tamaños, incluida la API performance de producción, y las imágenes de PDF y respaldo. Salud web/API 200, API privada directa 403 y BFF sin sesión 401. Revisión y Sentry comprobados en los cuatro procesos. Sin seeds, resets ni emisiones o comunicaciones de prueba. Antes de publicar, producción tenía cero lotes fiscales activos.

### Alcance y comprobaciones

- Revisión de CodeQL: destino de Graph validado también antes de la petición, claves reservadas comprobadas junto a cada acceso anidado, recorte de separadores sin cuantificadores y parser DOM en la prueba de botones. 73 pruebas de API y 7 de interfaz adicionales aprobadas; las fronteras de Meta y escaneo se agregaron al CI. Tres alertas dejaron de señalarse; la #6 de Meta se revisó y cerró como falso positivo: origen literal, IDs/rutas restringidos, parámetros codificados, guardia explícita de destino y redirecciones prohibidas. Cinco pruebas rechazan destinos no permitidos sin tráfico de red. No se desactivó CodeQL ni se quitaron protecciones.
- #21: la sesión de Plataforma rechazada pasa por `/salir?acceso=plataforma`, elimina la cookie y vuelve a `/backoffice`. «Acceso de empresa» realiza navegación completa por `/salir`. Verificación HTTP real con cookie sintética inválida: sin bucle, destinos relativos, cookie borrada, `no-store` y rechazo de destino externo. Se conserva la sesión real del navegador.
- #57: carga general de hasta 500 MB (524.288.000 bytes). Ambos entornos carecían de un override `ARCHIVOS_MAX_BYTES`. Comprobada la frontera inclusiva y el rechazo de un byte adicional en la interfaz y el servicio local; reserva/multipart con almacenamiento en memoria. La API desplegada confirma el mismo máximo y rechazo. No se transfirió un archivo real de 500 MB. Se conservan cuotas y límites independientes de WhatsApp y procesamiento de tomos PDF.
- #58: Planificación compacta y ampliada, con la prueba de staging aprobada por Lucas; nueva comprobación visual del calendario y su ampliación sin guardar reprogramaciones.
- Pruebas locales: 80 de web/sesión/archivos/Planificación, 20 de archivos de API, 18 de marketing y 429 de Grafo3D. ESLint enfocado, guardia CSS y diff correctos. Grafo3D requirió instalar sus dependencias locales antes de ejecutar su suite; el intento previo sin ellas no se considera aprobado.
- CI del candidato: [HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38025743900), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/38025743913), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/38025743904) y check de alertas CodeQL aprobados. Build remoto completo con tipos. Preview Vercel correcta: marketing y Grafo3D abren, generan el modelo y no registran errores de consola.
- La primera subida de la imagen web al registro de Fly falló después de compilar; el reintento reutilizó la caché y terminó correctamente. Se publicó únicamente el digest final. Constructor temporal `fly-builder-serene-summit-8307` retirado al terminar la promoción; ningún recurso de otro proyecto fue modificado.

### Respaldo y reversión

Fuentes exactas cifradas y protegidas 31 días; copiador actualizado. Copia posterior **`9cb27987-4c85-436a-8fc2-7971fef49618`**, completada **2026-10-10T05:42:17.632Z**, 312 migraciones y 133 archivos: firma, huella, descifrado del manifiesto y referencias de código/imágenes comprobados. No se repitió una restauración SQL completa. Evidencia privada fuera de Git.

La revisión anterior de producción era `15014c464`: API/workers `sha256:c769f370c500ba40706b110a543c51691886f9b5b6cdaa143ab95fd519e6cc5f`, web `sha256:e6aaaebc6c7194bc81d24303bac0da7185633a2325e41f9df087bca80a6272d0`. En staging la web anterior era `53ba3fc53`, digest `sha256:5e847ce622cca4eba049457adac608685f334e19c7513a6ca210998d4cfbf521`; backend igual a producción anterior. Revertir imágenes conserva la base y vuelve a introducir los límites/comportamientos previos; no revertir migraciones ni borrar archivos.

El cierre de la cadena y su evidencia de inclusión se registran en [regularización de PR](../../docs/regularizacion-prs-2026-10-10.md) y en #59. No confundir los merges del historial con PR cerrados por equivalencia.

Control fiscal del worker y consulta ARCA de sólo lectura aprobados después de publicar. No se emitieron comprobantes ni se reintentaron envíos a clientes.
