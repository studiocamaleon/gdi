# Validación de staging — historial

## 2026-12-21 — OT y cobros desde WhatsApp Web

La web, la API y ambos workers ejecutan `8efc85bb0fdf1fffb8bd30f5d18282e7599afa45` del [PR #157](https://github.com/studiocamaleon/gdi/pull/157), que incorpora los dos commits del [PR #155](https://github.com/studiocamaleon/gdi/pull/155). La extensión 0.7.1 abre ventanas centradas y ajustables para las órdenes y los cobros. La web permite incrustar únicamente la ruta privada `/panel-whatsapp` desde los ID autorizados para este entorno en `GRAFO_WHATSAPP_EXTENSION_IDS`. Los ID se mantienen fuera del repositorio. Al recrear la web, conservar la lista del entorno.

Pasaron los diez controles de [la revisión comprobada](https://github.com/studiocamaleon/gdi/commit/1fc8a0ad319729b98976031816396b00bdebb218), incluidos [permisos](https://github.com/studiocamaleon/gdi/actions/runs/50879960631/job/157048857226), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50879960553/job/157048865757) y [CodeQL](https://github.com/studiocamaleon/gdi/runs/157049205057). Sólo se agregó la guía de ensayo entre las imágenes y esa revisión. En local pasaron 44 pruebas de extensión, 157 de web y 17 de API. Se verificaron la salud de la web, la API y la base, las 329 migraciones sin pendientes, las colas y las versiones de los cuatro procesos. Sin sesión, el formulario redirigió al ingreso, las consultas de la extensión recibieron 401 y la API directa rechazó el acceso con 403.

La prueba usó el panel lateral nativo de Chrome con un chat simulado y la web, API y base de staging. Se generó una variante aislada para ese origen. El cliente ficticio no tenía correo y rechazaba WhatsApp. La ruta predefinida de embalaje sin estación activa bloqueó el cálculo como correspondía. Se eligió un paso manual con la estación de ensayo. No se modificó la configuración del taller.

Se emitió desde la ventana una sola OT de 100 con canal WhatsApp. Un cobro de 40 desde la orden dejó 60 pendientes. Otro de 60 desde la ficha saldó la cuenta del cliente. Mientras la OT estaba pendiente el segundo importe quedó a cuenta. Al finalizarla desde la API normal, se aplicó automáticamente. El panel mostró 100 pagados, 0 pendientes y ocultó el cobro de esa OT. Se contrastaron la orden, la cuenta corriente y las dos entradas de caja en una consulta independiente de solo lectura. Cambiar de chat descartó el formulario. La OT finalizada y los dos pagos quedan en la empresa de ensayo. No se enviaron mensajes ni se imprimieron documentos.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:5fe852c1e4ce345dda926c50a35c18c2d8cc28b9727806870f83ba1060fb1580` | `sha256:515f5143af97ea305d647c80a6019ae30b7eb3cc5c7b9b4807a96efd175e64d6` | 1 vCPU shared, 1024 MB |
| API | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:97344b315b6493ffa732e5c7738ec75c0ce10eb578f74f03fc3ddbb81a8bb563` | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Se comprobó la copia anterior de 2026-12-21T19:02:11.850Z. Se custodió la fuente cifrada por 31 días. Se actualizó el inventario del copiador y se verificaron la firma, el manifiesto cifrado y el cierre de la copia de 2026-12-21T19:57:47.293Z. La verificación cubre la integridad de los archivos.

Para revertir, recuperar el panel 0.5.0 en su carpeta original, recargar Chrome y volver a los digest anteriores de la web y del backend en la API y ambos workers. Restaurar la configuración anterior de la web y el inventario del copiador. No se modificó el esquema.

## 2026-12-21 — Consulta de clientes desde WhatsApp Web

La web, la API y ambos workers ejecutan `5439efc0024e6e5b194c6137c2927a22e0d4a5a8` del [PR #154](https://github.com/studiocamaleon/gdi/pull/154). El panel 0.4.0 muestra el saldo de toda la cuenta corriente. Para cada OT emitida entre las últimas diez indica el total, lo pagado y lo que falta pagar. También incluye presupuestos pendientes, avance de producción y accesos a una nueva OT o presupuesto con el cliente seleccionado.

Pasaron las 147 pruebas locales y los diez controles de la revisión de código, incluidos [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50844428694/job/156925035900), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50844428737/job/156925014642) y [CodeQL](https://github.com/studiocamaleon/gdi/runs/156925242953). Las 329 migraciones ya estaban aplicadas. Se comprobó la revisión de los cuatro procesos, el funcionamiento de la web, la API y la base de datos, la carga de la página de inicio de sesión y el rechazo de consultas anónimas en el panel y en la API directa.

Se probó el controlador desplegado con el plan de demostración y permisos de prueba. La cuenta corriente de una ficha ficticia con más de diez órdenes coincidió con el saldo global. La vista de la extensión procesó la respuesta del servidor. Para una OT de 100 mostró 40,25 pagados y 59,75 pendientes, con una de dos operaciones terminada y avance ponderado del 25 %. Se distinguieron la aprobación interna y la del cliente, se verificaron los dos accesos de creación y el selector por ID. También se probaron el crédito a favor, el número compartido y la restricción de importes. Se revirtió la transacción y se confirmó la ausencia de los datos de prueba.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:515f5143af97ea305d647c80a6019ae30b7eb3cc5c7b9b4807a96efd175e64d6` | `sha256:7b81499588aa121fb08ca5b47fa173454f03b569ac890ca5f7f30c1d416bb32b` | 1 vCPU shared, 1024 MB |
| API | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:ff67c10d9396b93c64514e33a19e50a7f180018331abe658ff83a8250f012fe9` | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Se conservaron los recursos, el generador PDF y la imagen del copiador. Se protegió el código fuente con cifrado independiente por 31 días y se verificó el comprobante anterior de 2026-12-21T17:02:09.540Z. Se verificaron la firma y la integridad del manifiesto y el cierre de la copia posterior de 2026-12-21T17:18:00.576Z con el nuevo inventario. Estos controles no incluyen una restauración.

Para revertir, usar los digest anteriores de web y API en el mismo entorno, incluido el de API en ambos workers, y actualizar el inventario del copiador. No hay cambios de esquema. En Chrome se puede recuperar la versión 0.3.1 del panel.

## 2026-12-20 — Comprobación conjunta antes de publicar

La web, la API y ambos workers ejecutan `0abc9edceaf28eca526935934b68a3c352d83755` con Node 24.24.0. El lote autorizado incluye las dependencias de seguridad y la espera de materiales de los [PR #151](https://github.com/studiocamaleon/gdi/pull/151) y [PR #152](https://github.com/studiocamaleon/gdi/pull/152). La integración `8d81c7ab4` conserva la revisión ejecutada. Sólo difieren los registros operativos. Pasaron [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50710048640/job/156478298727), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50710048667/job/156478298567), [Grafo3D](https://github.com/studiocamaleon/gdi/actions/runs/50710048640/job/156478298445), [CodeQL](https://github.com/studiocamaleon/gdi/runs/156478451186) y [Vercel](https://vercel.com/camaleon/grafoprint-web/rEKwv6fxhMkNMxs1soFdtEgGuadv).

Se repitió la prueba en la API desplegada. Las tres OT ficticias mantuvieron sus contadores y la alerta de [Resumen](https://staging.grafoprint.com.ar/reportes/resumen) identificó el faltante de seis placas. Con un proveedor ficticio y un plazo de tres días hábiles se asignaron las tres fechas y desapareció la alerta. Se comprobaron los límites de lectura de órdenes e inventario. En otro ensayo, el octavo fallo técnico pasó a revisión y un reintento manual reactivó sólo esa OT. Un segundo intento devolvió 409. Se revirtieron ambas transacciones y se verificó el estado original. Las esperas permitieron el reposo. Redis y PostgreSQL informaron cero pendientes ejecutables.

Se verificaron las versiones en los cuatro procesos, 329 migraciones sin pendientes, 13 disparadores de reactivación, permisos, conexión, acceso anónimo, búsqueda por teléfono principal y secundario, separación de empresas, clientes recurrentes, costos, plantillas y grupos, SVG, PDF en memoria y transporte MCP. Se comprobó el contenido de la interfaz compilada y el servicio de alertas. No se usó una sesión interactiva ni se hicieron envíos ni cobros.

| Servicio | Imagen verificada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:7b81499588aa121fb08ca5b47fa173454f03b569ac890ca5f7f30c1d416bb32b` | `sha256:41b1a64bf0ffa3911a8bd98c21a58cd7432b2e78a26c77cf39b2df75d2bba19b` | 1 vCPU shared, 1024 MB |
| API | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Se mantuvieron las imágenes existentes. El control previo a la promoción validó la firma y la integridad del comprobante del copiador de staging de 2026-12-21T01:02:09.246Z. La reversión de staging está descrita en el registro de espera de materiales que sigue.

## 2026-12-20 — Órdenes en espera de materiales

La web, la API y los dos workers ejecutan `0abc9edceaf28eca526935934b68a3c352d83755`. Este candidato de staging combina la revisión `b9b78762612211191fb4e77667573aa066d2e4a2` del [PR #152](https://github.com/studiocamaleon/gdi/pull/152) con la revisión de seguridad `cbec98918659ff5eecc363c2f3fb4a2454f85610` del [PR #151](https://github.com/studiocamaleon/gdi/pull/151). Ambos PR conservan su base independiente en main. La revisión combinada se guardó cifrada en la custodia de staging con retención de 31 días. Producción quedó sin cambios.

Se aplicó una sola vez la migración aditiva `20261221001000_espera_emision_ot`. Se comprobaron las 329 migraciones, los permisos de la cola y sus 13 disparadores. El controlador de ocupación de la API usa el archivo `deploy/staging/demanda/ocupacion.cjs` de esta revisión. Las esperas no impiden el reposo. Los turnos activos y los reintentos técnicos programados sí lo impiden.

El procesador clasificó tres conversiones ficticias de PVC del 1 de diciembre que superaban 1.800 reintentos. Una llegó a su turno original y se adelantó la próxima comprobación de las otras dos. Las tres quedaron en espera sin incrementar los contadores. Se verificó la alerta de [Resumen](https://staging.grafoprint.com.ar/reportes/resumen) en el servicio desplegado, con tres números de orden y dos placas por orden, seis en total. Sin permiso de inventario se ocultó el material y sin acceso a órdenes se omitió la alerta. Se comprobó la interfaz compilada y el acceso anónimo. La prueba de la alerta usó el servicio de la API y el renderizado local de la vista.

En una transacción aislada de staging se vinculó un proveedor ficticio con plazo de tres días hábiles. El disparador reactivó las tres tareas, el procesador calculó las tres entregas y la alerta desapareció. Se sustituyeron los avisos, la publicación de eventos, la asignación de personal y el registro de pronósticos. Se revirtió la transacción y se verificaron el proveedor original, la ausencia de fechas, la alerta y los contadores. La comprobación de ocupación indicó cero pendientes tanto en Redis como en PostgreSQL.

En la revisión combinada pasaron 71 pruebas de emisión y alertas, 96 del panel y 64 controles de dependencias. También pasaron 12 pruebas del controlador de staging. Al ampliar la regresión de API a 305 casos, seis de reportes requirieron una empresa y un producto ficticios y pasaron al repetirlos. Los cuatro fallos de cambios concurrentes de plan se reprodujeron también en main con otra base aislada. Los controles de tipos de la aplicación pasaron. El chequeo ampliado a los archivos de prueba de la API conservó errores anteriores sin introducir diagnósticos nuevos.

Pasaron [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50701179922/job/156450194914), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50701180015/job/156450194570), [CodeQL](https://github.com/studiocamaleon/gdi/runs/156450429595) y la vista previa. Fly compiló las imágenes con tipos activos. El registro rechazó la primera transferencia de la web. Se reutilizó la misma imagen y se verificaron ambos digests y la revisión de cada proceso. Se retiró el constructor temporal. La web y la API respondieron correctamente. Sin sesión, la web redirigió al ingreso, el proxy respondió 401 y la API directa 403.

| Servicio | Imagen publicada | Imagen anterior |
|---|---|---|
| Web | `sha256:7b81499588aa121fb08ca5b47fa173454f03b569ac890ca5f7f30c1d416bb32b` | `sha256:41b1a64bf0ffa3911a8bd98c21a58cd7432b2e78a26c77cf39b2df75d2bba19b` |
| API y ambos workers | `sha256:51e021a123a82575e29ad4472c7a296316716608c42149a764642d4679fd21cb` | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` |

Se actualizó el inventario del copiador. Antes y después del despliegue se validaron la firma del comprobante y la integridad del manifiesto y el cierre cifrados. El comprobante posterior es de las 00:58:44 UTC del 21 de diciembre. No se realizó una restauración en este ciclo.

Para revertir, restaurar las imágenes y el control de ocupación de `cbec98918`. Conservar la cola y la migración. La versión anterior vuelve a reintentar sin límite. Verificar salud, ocupación, alertas y respaldo después del cambio.

## 2026-12-20 — Actualización de Node y dependencias

La web, la API y ambos workers de staging ejecutan `cbec98918659ff5eecc363c2f3fb4a2454f85610` del [PR #151](https://github.com/studiocamaleon/gdi/pull/151). Se confirmó en los cuatro procesos Node 24.24.0 con Undici 7.30.4 y se contrastaron las versiones de los módulos actualizados con los archivos de dependencias. La autorización se limita a staging. La promoción a producción y la integración en main quedan pendientes de la prueba de usuario.

El control de regresiones detectó versiones anteriores en los archivos de bloqueo y en Node. Tras actualizar el lote, pasaron 869 comprobaciones locales, incluidas 95 de dependencias y configuración, 150 de API, 130 de interfaz, 447 de Grafo3D, 18 de Marketing y 29 de la extensión. También pasaron los controles de TypeScript de Marketing y Grafo3D. Se contrastaron los rangos de los avisos con las copias anidadas y se verificaron las 93 correcciones previstas. Dependabot volverá a revisar la rama principal tras la integración.

Pasaron los controles de [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/50693911921/job/156427218996), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/50693911896/job/156427218825), [Grafo3D](https://github.com/studiocamaleon/gdi/actions/runs/50693911921/job/156427218758), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50693911877/job/156427218410), [análisis completo](https://github.com/studiocamaleon/gdi/actions/runs/50693911938/job/156427219032), [alertas de CodeQL](https://github.com/studiocamaleon/gdi/runs/156427429721), [vista previa de Vercel](https://vercel.com/camaleon/grafoprint-web/EqdNDQu9c4voiBiWTTeNzdjDVM5w). La vista previa requiere acceso de Vercel y no se navegó su contenido. Fly compiló las imágenes en remoto con comprobación de tipos. Se contrastaron los digests con el registro antes de actualizar los servicios, conservando máquinas, tamaños y configuración. Se retiró el constructor temporal de Fly. Las 328 migraciones ya estaban aplicadas. No hubo cambios de esquema.

Antes y después del cambio se compararon el resumen de clientes recurrentes y las fechas de la empresa de demostración con una consulta independiente de solo lectura. Se probó la búsqueda por teléfono principal con prefijo y número parcial. Se usó un contacto ficticio para comprobar teléfono secundario, formato local y separación entre empresas. Se comprobó un SVG a escala con hueco, la generación en memoria de un PDF de prueba y el inicio y cierre del transporte MCP. Las verificaciones no emitieron órdenes, pagos ni mensajes.

Se verificaron salud de web, API y base, costos de trabajos a medida y lectura de plantillas y grupos. Sin sesión, Nueva OT y Resumen redirigieron al ingreso. El proxy respondió 401 y la API directa respondió 403.

Antes de la actualización se detectaron tres órdenes del 1 de diciembre con fecha de entrega diferida y más de 1800 reintentos por orden. Se actualizó en un intervalo sin trabajos activos. Al terminar seguían pendientes las tres, sin alterar la cola ni forzar reintentos. Queda por investigar el motivo de la espera y su impacto en el reposo automático de staging.

Se archivó el código cifrado con retención de 31 días y se actualizó el inventario de staging. Se verificaron la firma del comprobante y la integridad del manifiesto y del cierre cifrados antes y después de la publicación. El comprobante posterior es del 2026-12-21T00:00:53.043Z. No se realizó una restauración.

| Servicio | Imagen publicada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:41b1a64bf0ffa3911a8bd98c21a58cd7432b2e78a26c77cf39b2df75d2bba19b` | `sha256:c1c52a72b381f13a90c9319cc219c0d4cb203cce6c11b3442d347cde87ad14db` | 1 vCPU shared, 1024 MB |
| API | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:99afe8397ed53772aa26517f9e5d7f9726a66e932ab02fa918104aa9743fcad1` | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, restaurar las imágenes anteriores de web, API y ambos workers de `19b62bb2c`. Mantener los datos y las colas. Verificar versiones, accesos y salud, actualizar el inventario y comprobar el siguiente respaldo.

## 2026-12-20 — Nueva OT, trabajos a medida y clientes

La web, la API y ambos workers ejecutan `19b62bb2cdcc1451e117582624acdf1d9e567d29` del [PR #150](https://github.com/studiocamaleon/gdi/pull/150). El lote autorizado reúne los cambios de Nueva OT, trabajos a medida y clientes. [Nueva OT](https://staging.grafoprint.com.ar/comercial/crear-propuesta) incluye búsqueda por teléfono, controles de emisión, costos, materiales, grupos, plantillas y planificación. [Resumen](https://staging.grafoprint.com.ar/reportes/resumen) identifica a los clientes recurrentes que superan el plazo sin compras.

En local pasaron 665 pruebas de interfaz y 408 de API. La revisión pasó [permisos y separación de empresas](https://github.com/studiocamaleon/gdi/actions/runs/50649039798), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/50649039717), [análisis completo](https://github.com/studiocamaleon/gdi/actions/runs/50649039847) y el [control de alertas de CodeQL](https://github.com/studiocamaleon/gdi/runs/156286322673) sin hallazgos nuevos. La prueba del resumen financiero usa el texto del DOM. La vista previa de Vercel pasó. No cambiaron marketing ni Grafo3D.

Se aplicó la migración `20261214163000_grupos_ot_plantillas_medida` una vez. Las 328 migraciones están completas. Se comprobó la columna opcional de agrupación de ítems y el acceso de la aplicación y del lector de respaldo a las plantillas. Las órdenes anteriores conservan su comportamiento.

Se compilaron las imágenes en Fly con el control de tipos activo. El registro confirmó los identificadores de las dos imágenes. Se retiró el constructor temporal. En la empresa de demostración se comparó la lista de clientes del resumen con una consulta independiente de órdenes emitidas, en una transacción de solo lectura. Los nombres y días sin compras coincidieron. Se verificó la búsqueda por teléfono principal con prefijo y por los últimos dígitos. No había un teléfono de contacto utilizable en la empresa de demostración. Se probó la consulta SQL con un teléfono secundario ficticio en formatos local, internacional y parcial. La misma consulta desde otra empresa no devolvió el cliente. La consulta no guardó registros.

Se comprobó la revisión de los cuatro procesos y la salud de la web, la API y la base. Se verificaron la búsqueda y el resumen con datos ficticios, el cálculo de horas y soporte sin duplicarlos y la lectura de grupos y plantillas. Se comprobó la presencia de los cambios en la web compilada. Sin sesión, Nueva OT y Resumen redirigieron al ingreso, el proxy devolvió 401 y la API directa devolvió 403. Las pruebas no incluyeron emitir una orden ni registrar un cobro en este entorno.

Se archivaron las fuentes con cifrado propio y retención de 31 días. Se actualizó el inventario del copiador. Se verificaron la firma del comprobante y la integridad del manifiesto y del cierre cifrados antes y después de la publicación. El comprobante posterior es del 2026-12-20T16:48:42.173Z. No se hizo una restauración en este ciclo.

| Servicio | Imagen publicada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:c1c52a72b381f13a90c9319cc219c0d4cb203cce6c11b3442d347cde87ad14db` | `sha256:9aa8d4f3ac807c3d27f0bb61e6718794487fefc5331c4cd1d9450adc187e9d79` | 1 vCPU shared, 1024 MB |
| API | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:ddccfcfc71d9fa701f5563966d86d3c649aa4c59116f2c4101be924781dddf8b` | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, usar las imágenes anteriores de web, API y workers de `2ade86eb0`. Mantener la columna opcional y la tabla de plantillas. La versión anterior no utiliza esos datos. Verificar salud, accesos y respaldo después del cambio.

## 2026-12-14 — Prioridades de taller en PDF desde Planificación

La web, la API y los dos workers ejecutan `2ade86eb07f46b191b1a06fe44ece3f5bf8c4684` del [PR #149](https://github.com/studiocamaleon/gdi/pull/149). Las imágenes se compilaron en remoto con comprobación de tipos. Se mantuvo el controlador de reposo de staging. [Abrir Planificación](https://staging.grafoprint.com.ar/produccion/planificacion).

El botón **PDF de prioridades** incluye todas las OT pendientes y en producción de la empresa, independientemente del período y los filtros del calendario. Las ordena por entrega y deja al final las OT sin fecha. Cada producto muestra cantidad, entrega, avance, estado y paso actual o siguiente.

Se generó una hoja A4 con 9 OT y 13 ítems. Los totales coincidieron con dos consultas independientes de solo lectura. En local se verificaron 127 ítems sin duplicados en ocho hojas, incluida una OT de 68 ítems. Pasaron 42 pruebas de API y 37 de interfaz. La descarga requiere el permiso de lectura de Planificación y las capacidades de planificación avanzada y documentos PDF. Se probó el rechazo cuando falta el permiso o alguna de las dos capacidades.

La revisión ejecutada pasó los controles de [permisos y separación entre empresas](https://github.com/studiocamaleon/gdi/actions/runs/49325166010), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/49325166078) y [análisis de código](https://github.com/studiocamaleon/gdi/actions/runs/49325160242). CodeQL no detectó alertas nuevas. Las 327 migraciones coincidieron con el repositorio. Se conservaron los recursos y el esquema de datos.

La web y la API respondieron HTTP 200 en sus controles de salud. Se comprobó la conexión a la base, la revisión de los cuatro procesos actualizados y la presencia del botón y la ruta de descarga en la web compilada. Sin sesión, Planificación redirigió al ingreso, el proxy rechazó la descarga con 401 y la API directa con 403.

Se guardaron las fuentes cifradas con retención de 31 días. Se actualizó el inventario del copiador. Se validaron la firma del recibo y la integridad del manifiesto y del cierre cifrados antes y después del despliegue. El comprobante posterior es del 2026-12-14 a las 16:09:40 UTC. Esta comprobación no incluyó una restauración.

| Servicio | Imagen publicada | Imagen anterior | Recursos |
|---|---|---|---|
| Web | `sha256:9aa8d4f3ac807c3d27f0bb61e6718794487fefc5331c4cd1d9450adc187e9d79` | `sha256:9dcfc85a46f9b916f53767705a484e5e144a5c5e552d575304eec1feeb69453b` | 1 vCPU shared, 1024 MB |
| API | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:c65cfdb65ddcb4534810ef713fade9ee479852bedaf139638159beb4c9a00b4d` | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | 1 vCPU shared, 1024 MB |
| Generador PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` | 1 vCPU shared, 512 MB |

Para revertir, volver a las imágenes anteriores de la web, la API y ambos workers de `4075525e7`. No se requieren cambios de base de datos.

## 2026-12-03 — Ventas por canal, categoría y producto y eventos de precio

La web, la API y los dos workers ejecutan `4075525e7348a4590242f717de375d091f74eb91` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147). Se aplicó `20261203190000_cambios_precio_producto` en staging. Se comprobaron las 327 migraciones, el trigger y los permisos para registrar los cambios y respaldar la tabla.

- **Canal.** La venta neta, su porcentaje, la cantidad de órdenes y su porcentaje coincidieron con las OT de los dos grupos, mostrador (96,04 % de la venta neta) y OT sin canal registrado (3,96 %).
- **Categoría.** Los importes y porcentajes de las 4 categorías coincidieron con los renglones de las OT emitidas. Los porcentajes visibles sumaron 100,01 % por el redondeo a dos decimales.
- **Producto.** Se recorrieron 10 páginas y se conciliaron los 93 productos con venta. La búsqueda por código conservó el porcentaje sobre el total del período.
- **Precios.** En un producto temporal de ensayo se subió el precio fijo, se volvió a guardar el mismo importe, se bajó el precio y se cambió la regla. Se verificaron tres eventos en la base y en la API por día, semana y mes. Chromium mostró las marcas en líneas y barras y el detalle de las fechas locales. Se retiró el producto al terminar.

La conciliación de solo lectura abarcó 131 OT desde 2026-09-01 hasta 2026-12-03. Chromium comprobó los tres desgloses de Comercial, la búsqueda y la paginación. [Abrir Comercial con el período verificado](https://staging.grafoprint.com.ar/reportes/comercial?desde=2026-09-01&hasta=2026-12-03#ventas-por-canal).

Se verificaron la salud de los servicios, el archivo Git cifrado en el depósito de staging con retención de 31 días, la firma del comprobante posterior y la integridad del manifiesto cifrado.

| Servicio | Imagen publicada | Imagen anterior |
|---|---|---|
| Web | `sha256:9dcfc85a46f9b916f53767705a484e5e144a5c5e552d575304eec1feeb69453b` | `sha256:a75abc494c46c7d46c7f6093fa22503668b554987e9ec20edac6d1616ae628c9` |
| API y workers | `sha256:786030c2cde42776180ed2923f39f94bf101a1ab98056103267705b1666a50d6` | `sha256:65fce1666c29043e9bf426fc0530a9e5d91c6f57fda23ebbf6ef07eedfb757fb` |

Para revertir la aplicación, usar las imágenes anteriores y conservar la migración aditiva y su historial.

## 2026-12-03 — Rendimiento de productos, canales y equilibrio mensual

Web, API y los dos workers de staging ejecutan `77629ac0c6d21a58ad22f14d214e3c7474f52a31` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147). El esquema conserva las 326 migraciones aplicadas.

- **Rendimiento de productos.** La consulta por día, semana y mes coincidió con las OT en ventas sin IVA, cantidades por unidad de medida y órdenes distintas. Chromium comprobó la búsqueda por código y el cambio de agrupación.
- **Comercial.** Los porcentajes de ventas y pedidos de los 2 canales coincidieron con los importes y las 131 OT de la empresa de ensayo en el rango del 1 de septiembre al 2 de diciembre.
- **Equilibrio mensual.** Finanzas y Resumen coincidieron con el cálculo independiente de los 4 meses. En una empresa ficticia, la API calculó el primer cruce el 12 de noviembre y conservó esa fecha después de una pérdida de $100. La transacción se revirtió al terminar.

Pasaron 134 pruebas locales de interfaz y 50 de API. El ingreso a staging, la base y la generación de PDF respondieron correctamente. Se verificaron la referencia del código cifrado para staging con retención de 31 días, la firma del comprobante posterior y la integridad del manifiesto cifrado.

| Servicio | Imagen publicada | Imagen anterior para reversión |
|---|---|---|
| Web | `sha256:a75abc494c46c7d46c7f6093fa22503668b554987e9ec20edac6d1616ae628c9` | `sha256:10e7ff2790ba79c9736b436a358afe617865f0ab156768befb2ab7f1157fd517` |
| API | `sha256:65fce1666c29043e9bf426fc0530a9e5d91c6f57fda23ebbf6ef07eedfb757fb` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` |
| Worker | `sha256:65fce1666c29043e9bf426fc0530a9e5d91c6f57fda23ebbf6ef07eedfb757fb` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` |
| Worker PDF | `sha256:65fce1666c29043e9bf426fc0530a9e5d91c6f57fda23ebbf6ef07eedfb757fb` | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` |
| Generador de PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` |

## 2026-12-01 — Recarga del tablero y conversión de PVC

Staging ejecuta `100ffeccc54626bbc8e4887333159b1f911abd10` de los [PR #145](https://github.com/studiocamaleon/gdi/pull/145) y [PR #146](https://github.com/studiocamaleon/gdi/pull/146). Hay 326 migraciones aplicadas y ninguna pendiente.

Chromium recargó la lista dos veces con 322 pasos. En una recarga se demoró la respuesta del cálculo 850 ms. Los 32 trabajos mantuvieron sus estados y fechas desde la primera fila visible. La OT ficticia bloqueada conservó el grupo y la entrega del 15/12. Una tercera recarga abrió directamente Kanban. Se retiró la OT de carga tras verificarla.

El presupuesto guardado `QA-PVC-145146` reprodujo el error de máquina en la versión anterior. En el candidato, «Convertir en orden» sobre la muestra histórica completa `QA-PVC-145146-C` abrió la ficha de `OT-2026-0113`. Se verificó una sola conversión y un paso de material sin máquina. Se comprobó también que la hora del tipo de cambio coincide entre el servidor y el navegador tanto en Argentina como en UTC.

Pasaron 2.876 pruebas locales de la aplicación y 177 de la API. El ingreso, la base, la lectura de una OT, un cobro y un archivo, y la generación de un PDF respondieron correctamente.

| Servicio | Imagen publicada | Imagen anterior para reversión | Recursos por máquina |
|---|---|---|---|
| Web | `sha256:10e7ff2790ba79c9736b436a358afe617865f0ab156768befb2ab7f1157fd517` | `sha256:d7d2712d3f27d57b7f73a1831f409f32b01c3163b61fb4fe72695180ce7754b1` | 1 vCPU shared, 1024 MB |
| API | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:8f1f8ee9fc1f2a802c60fa04df938878e5a8c609ca0666b65f44307e6263221b` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:8f1f8ee9fc1f2a802c60fa04df938878e5a8c609ca0666b65f44307e6263221b` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:b0bca4e68ba6418a10cb33f755452d8b0a58d8e9e84ec7a42dec3f69547f8b7e` | `sha256:8f1f8ee9fc1f2a802c60fa04df938878e5a8c609ca0666b65f44307e6263221b` | 1 vCPU shared, 1024 MB |
| Generador de PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |

Se verificaron la firma del comprobante `965c4abc-c460-4e0c-b70e-e73a22943bee` y la integridad del manifiesto cifrado en B2. El código del candidato tiene retención de 31 días.

## 2026-12-01 — Tipos de React y dependencia cross-spawn de la API

Web, API y los dos workers ejecutan `0271799c1633bfc43313e8aa156b562a3c4987cb` de los [PR #143](https://github.com/studiocamaleon/gdi/pull/143) y [PR #144](https://github.com/studiocamaleon/gdi/pull/144). La aplicación, marketing y Grafo3D usan `@types/react` 19.3.3 y React 19.3.1. La API confirmó `cross-spawn` 7.1.2 en ejecución. La fecha de captura del tipo de cambio de la ficha se representa en la zona de la empresa durante la primera carga. El esquema tiene 326 migraciones aplicadas y ninguna pendiente.

En Chromium se inició sesión con la cuenta de pruebas, se abrió el tablero, se pasó de lista a Kanban y se abrió una ficha de OT. El primer candidato `02a5a4cf5` mostró una diferencia de tres horas en la fecha del tipo de cambio entre el servidor y el navegador argentino. Con el candidato corregido se repitió el recorrido en Argentina y UTC y se verificó Punto de entrega en la pestaña Datos. El navegador terminó sin excepciones de JavaScript. En la preview autenticada de Vercel se abrió la portada y Grafo3D generó las tres piezas del ejemplo Isologo Grafoprint.

El ingreso respondió HTTP 200, la API informó base disponible y se verificó la lectura de una OT, un cobro y un adjunto listo. Gotenberg convirtió una página ficticia en un PDF válido (8837 bytes).

| Servicio | Imagen publicada | Imagen anterior para reversión | Recursos por máquina |
|---|---|---|---|
| Web | `sha256:c58fa537bd8e66ec0d0e9713132be4cfd91f146105f941eec2947f46c0ac92be` | `sha256:95c016f1ea3b4bf9920aecfbf413f0e86d94fcb40d456da616ab6b8a2fc32851` | 1 vCPU shared, 1024 MB |
| API | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:8f4f5c7547483702326e5644b89846e7375c3bf2fcd92968529bc034af026f5d` | 1 vCPU shared, 2048 MB |
| Worker | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:8f4f5c7547483702326e5644b89846e7375c3bf2fcd92968529bc034af026f5d` | 2 vCPU shared, 4096 MB |
| Worker PDF | `sha256:d585ed6e2054d95a97555a9be69e4ba357df30025d2ad250ef5ba017b82b8b06` | `sha256:8f4f5c7547483702326e5644b89846e7375c3bf2fcd92968529bc034af026f5d` | 1 vCPU shared, 1024 MB |
| Generador de PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | 1 vCPU shared, 1024 MB |

La columna de imagen anterior corresponde al primer candidato. Para volver a la publicación validada previa al lote, usar los digests de la revisión `448fe77aa` en la entrada siguiente.

El código Git se cifró con la clave del entorno y se guardó en el depósito privado de B2 con retención de 31 días. Se comparó el hash del archivo original en ambos entornos. El copiador quedó configurado con las imágenes y las fuentes de la versión publicada. Se verificaron la firma del comprobante posterior `3d9ed6f5-04a9-4cc6-820f-1e954bb100ed` del 2026-12-01T19:24:01.313Z, el tamaño y el SHA-256 del manifiesto cifrado.

Pasaron 2870 pruebas de aplicación, 18 de marketing, 447 de Grafo3D, 109 de órdenes y producción y 6 de dependencias de la API. La auditoría de ejecución de la API terminó sin hallazgos altos ni críticos. [Contenedores](https://github.com/studiocamaleon/gdi/actions/runs/46722534379/job/142911548700) · [Accesos HTTP](https://github.com/studiocamaleon/gdi/actions/runs/46722533413/job/142911547951) · [Auditoría npm](https://github.com/studiocamaleon/gdi/actions/runs/46722533490/job/142911548663).

## 2026-12-01 — Emisión de OT con cobro y recuperación automática del archivo

Web, API y ambos workers ejecutan `448fe77aaf5190966472fba0bfd48e47d1304698` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). El generador de PDF ejecuta Chromium `156.0.8078.114` de Debian. La aplicación abrió el ingreso, la API leyó una OT, un cobro y un adjunto, y Gotenberg convirtió una página ficticia a PDF. Hay 326 migraciones aplicadas y ninguna pendiente.

Se compararon las revisiones `71f26e50a` y `448fe77aa` en el mismo staging. Se midieron cinco emisiones por revisión después de una de calentamiento, con un trabajo a medida, un cobro ficticio de ARS 100 y un PNG de 1.080.993 bytes. El reloj empezó al pulsar **Emitir OT** y terminó al seleccionar **Datos** en la ficha y ver **Punto de entrega**.

| Mediana desde el clic, salvo el tiempo de la petición | Staging previo | PR corregido |
|---|---:|---:|
| Ficha utilizable | 2,42 s | 1,67 s |
| Duración de la petición del cobro | 0,66 s | 0,44 s |
| Confirmación del archivo | 4,44 s | 4,91 s |
| Cobros únicos / archivos con descarga idéntica | 5/5 y 5/5 | 5/5 y 5/5 |

Se hicieron dos emisiones adicionales con fallos inducidos en el navegador. En una se interrumpió el primer PUT. En otra se descartó la primera respuesta exitosa de confirmación. En ambos casos el navegador reintentó automáticamente, conservó un solo adjunto y un solo cobro, y la descarga coincidió con los bytes originales por SHA-256. En las 14 OT de la comparación y de recuperación se comprobaron el cobro, su aplicación a la orden, la entrada de caja, el archivo listo y la asignación de fechas. Las cinco mediciones habituales del candidato permitieron usar la ficha mientras el archivo seguía en curso.

| Imagen | Digest desplegado | Digest anterior para reversión |
|---|---|---|
| API y workers | `sha256:ba2584994808f1b90f8be5530830424655b2595f94127273deb2155ae3aed2bc` | `sha256:bff8a19b750e1002d6ca26824280b1b5f9a8d3c95e43525b55f7fe6778405c2f` |
| Web | `sha256:bf1f33a7d83a498ca62689a951bb6422174731fea9238996c03e22d825394464` | `sha256:87b2bd615981b4242e4932d08ee5fedfaf6137a94350bdc37cef001503db07ce` |
| PDF | `sha256:202cccf50639fc390b06535e98f322daba0f09dbbf7a4b6691f567eea23130bc` | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |

El inventario del copiador incluye las imágenes y el código exactos de la revisión. El código versionado se cifró con la clave propia de este entorno y se custodió en B2 con retención de 31 días. En el copiador se verificaron la firma del comprobante posterior `4d6e90fb-c8be-451e-acc7-622e24b0bee0` del 2026-12-01T17:33:32.387Z y el tamaño y el SHA-256 del manifiesto cifrado.

Pasaron 22 pruebas locales del flujo de archivos, emisión y consultas. La compilación remota validó los contenedores y la conversión a PDF. [Contenedores y PDF](https://github.com/studiocamaleon/gdi/actions/runs/46700034350/job/142830673526) · [Pruebas HTTP](https://github.com/studiocamaleon/gdi/actions/runs/46700034307/job/142830673037).

## 2026-11-29 — Emisión de OT con cobro y archivo en staging

La web, la API y los dos workers ejecutan `71f26e50a97c52efd9f7360bb0d4ea7ad6fa0da1` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). La API respondió con la base disponible, la web abrió la pantalla de ingreso y el servicio de PDF convirtió una página de prueba. Se comprobaron las 326 migraciones aplicadas y los recursos de cada servicio.

La ficha quedó utilizable en **2,27 s de mediana**, frente a 2,48 s antes del PR. La mejora fue de 216 ms (8,7 %). Se mantiene pendiente la promoción a producción por un fallo en la carga automática de un adjunto.

Se hicieron cinco emisiones por versión en Chromium, después de una emisión de calentamiento por versión. Staging estuvo encendido durante toda la comparación. El reloj empezó al hacer clic en **Emitir OT** y se detuvo al seleccionar **Datos** y ver **Punto de entrega** en la ficha. Cada OT incluyó un trabajo a medida, un cobro ficticio de ARS 100 y un PNG de 1.080.993 bytes.

| Prueba | Versión anterior | PR #142 |
|---|---:|---:|
| Clic hasta usar la ficha, mediana | 2,48 s | 2,27 s |
| Clic hasta usar la ficha, mínimo–máximo | 2,255–2,648 s | 2,171–2,489 s |
| Petición del cobro, mediana | 0,67 s | 0,62 s |
| Cobros y movimientos de caja únicos | 5/5 | 5/5 |
| Adjuntos guardados en segundo plano al primer intento | 5/5 | 4/5 |
| Clic hasta confirmar el archivo, mediana de las cargas automáticas exitosas | 5,02 s (5) | 4,56 s (4) |

En la tercera emisión medida del PR, el cobro quedó aplicado y la ficha respondió en 2,42 s. La pestaña **Archivos** mostró **Reintentar carga**. La API devolvió cero archivos visibles y la base registró la reserva cancelada. La prueba había cerrado su perfil temporal de Chromium al detectar el fallo. Al seleccionar nuevamente el PNG desde el ítem de la misma OT, la descarga coincidió en tamaño y SHA-256 con el original. El cobro y el movimiento de caja siguieron siendo únicos. Queda por determinar qué interrumpió la primera carga.

Se hicieron tres emisiones adicionales con el PR y las tres guardaron el archivo automáticamente. En otra OT se simuló un corte en la primera transferencia del navegador. Con el mismo perfil, **Reintentar carga** guardó el archivo correcto una sola vez y conservó el cobro. Estos cuatro casos se registraron por separado de la comparación de tiempos.

Tras recuperar el adjunto, se verificaron las doce OT de la comparación, incluidas las dos de calentamiento. Cada una tenía un único cobro de ARS 100, una aplicación a la orden, una entrada de caja y un archivo confirmado con el contenido esperado. El worker completó la asignación de fechas y la cola de emisión quedó vacía para esas OT.

| Imagen | Digest de staging |
|---|---|
| API y ambos workers | `sha256:bff8a19b750e1002d6ca26824280b1b5f9a8d3c95e43525b55f7fe6778405c2f` |
| Web | `sha256:87b2bd615981b4242e4932d08ee5fedfaf6137a94350bdc37cef001503db07ce` |

Se verificó el SHA-256 del archivo de imagen generado por GitHub y el digest publicado en Fly. [Compilación remota de la web](https://github.com/studiocamaleon/gdi/actions/runs/46330323298).

Se comprobó la firma del recibo previo y la integridad del manifiesto cifrado dentro del servicio de respaldo. La custodia del código de esta revisión y el comprobante posterior siguen pendientes.

Para revertir el despliegue de staging, usar la revisión `573428967301ada397310dfa057175be5fec341e`, la imagen `sha256:9b97f6781f1cd0a4324421823dd2fac004fffc09d867a8b2407835ef86dbacc4` para API y workers y `sha256:002da44c60f3844ece63807a1af48587117271c567cca96504a82496898ad813` para la web. Ambas versiones usan el mismo esquema.

## 2026-11-26 — Carga de archivos en segundo plano al emitir la OT

Web, API y los dos workers ejecutan `573428967301ada397310dfa057175be5fec341e` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). El historial tiene 326 migraciones, incluida `20261126190000_trabajo_emision_ot`. La carga de archivos usa el almacenamiento local del navegador y el servicio de archivos existente. Se verificaron los permisos de las tablas nuevas y la lectura de OT.

| Servicio | Digest |
| --- | --- |
| API y ambos workers | `sha256:9b97f6781f1cd0a4324421823dd2fac004fffc09d867a8b2407835ef86dbacc4` |
| Web | `sha256:002da44c60f3844ece63807a1af48587117271c567cca96504a82496898ad813` |

La comparación con el registro anterior usa tres emisiones completas por escenario y versión en Chromium, con staging ya despierto. El reloj arrancó al hacer clic en **Emitir OT**. Se detuvo al seleccionar **Datos** en la ficha emitida y ver **Punto de entrega**. Cada OT contenía un trabajo a medida con un paso manual. El cobro ficticio fue de ARS 100. Para los adjuntos se usó un PNG de 1.080.993 bytes. Se verificaron la asociación del cobro con la OT, el importe, la asociación del archivo con el ítem y el SHA-256 de la descarga.

| Emisión | Antes de desacoplar el adjunto | Con carga en segundo plano | Mínimo–máximo |
| --- | ---: | ---: | ---: |
| Solo OT | 1,11 s | 2,02 s | 2,00 s–2,17 s |
| Con cobro | 1,37 s | 3,04 s | 2,91 s–3,12 s |
| Con archivo | 4,52 s | 2,05 s | 1,89 s–2,23 s |
| Con cobro y archivo | 4,79 s | 2,84 s | 2,73 s–2,85 s |

Con cobro y archivo, la confirmación del archivo llegó a los 5,32 s de mediana desde el clic. En dos pruebas el usuario salió a otra pantalla mientras seguía la carga y volvió a ver el archivo en la OT. En la restante apareció en la pestaña Archivos ya abierta. Además se interrumpió la transferencia de una decimotercera OT de prueba y se recargó la página. La carga se reanudó y se comprobó un solo archivo y un solo cobro. Este ensayo de interrupción se excluyó de los tiempos. Se verificaron las fechas y el fin del procesamiento de las trece órdenes. En local también pasaron 54 pruebas de regresión. En Chromium se ensayó la pérdida de la respuesta de confirmación y el reintento de una transferencia fallida. Si el navegador no puede conservar la copia local, el formulario espera a que termine la transferencia.

En otras dos emisiones se registró el clic y se verificaron después el cobro y el contenido descargado. El navegador de pruebas había interrumpido la comprobación al volver a abrir la ficha. Tomando las cinco emisiones naturales con cobro y archivo, la mediana hasta poder usar la ficha fue de 2,85 s.

En la misma sesión de pruebas se desactivó la carga en segundo plano en el navegador para ejercitar el flujo que espera al almacenamiento. Con el mismo cobro y archivo la ficha tardó 5,33 s de mediana (tres emisiones). La tabla compara también los controles sin adjuntos con la sesión histórica de staging. En esta sesión, la petición de emisión y la de cobro tardaron más, incluso cuando no había una transferencia en curso.

Para comparar bajo condiciones equivalentes, se alternaron las dos versiones web en la misma máquina de staging, con el mismo backend, base, cliente, archivo y recorrido. Se hicieron tres emisiones por escenario para cada versión y se verificó el contenido en ambos casos. La tabla muestra las medianas desde el clic hasta usar la ficha.

| Escenario | Web anterior | Web publicada |
| --- | ---: | ---: |
| Solo OT | 2,00 s | 1,99 s |
| Con cobro | 2,82 s | 2,68 s |
| Con cobro y archivo | 5,64 s | 2,96 s |

En la comparación consecutiva, con la web nueva, la ficha se pudo usar entre 2,63 y 3,10 s. El almacenamiento terminó de confirmar el archivo a los 5,62 s de mediana desde el clic.

La publicación conservó los recursos de las máquinas. Se verificaron la firma y el manifiesto descifrado del comprobante posterior `1973b9b4-424c-4f64-9f83-b595b6065b32` del 2026-11-26T19:24:50.959Z, junto con las fuentes y las imágenes desplegadas. El último ensayo de restauración integral figura en el registro anterior.

Antes de revertir, terminar o reintentar las cargas pendientes desde el navegador de origen y drenar la cola de emisión. Conservar las dos tablas y restaurar la web `sha256:aa3844ec14d5f11d90468d7811ffb0b94637093113f7a06a30d921f4a5f9bfc4` y el backend `sha256:40c4fa0e2f5edc84d4dcc29f2c036f2d0f25367b8453ba2ab93ff400cab6de5c` en este entorno. La configuración de control de actividad ya contemplaba la cola de emisión.

## 2026-11-26 — Emisión de OT y cálculo de fechas en segundo plano

Web, API y los dos workers ejecutan `c96ba2fe4bb335e6d439f10faf457c6553218f6b` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). La migración aditiva `20261126190000_trabajo_emision_ot` llevó el historial a 326. Se verificaron los permisos de las tablas nuevas y la lectura de OT.

| Servicio | Digest |
| --- | --- |
| API y ambos workers | `sha256:40c4fa0e2f5edc84d4dcc29f2c036f2d0f25367b8453ba2ab93ff400cab6de5c` |
| Web | `sha256:aa3844ec14d5f11d90468d7811ffb0b94637093113f7a06a30d921f4a5f9bfc4` |

Se midieron tres emisiones por escenario y por versión, con Chromium sobre el dominio de staging ya despierto. El reloj arrancó al hacer clic en **Emitir OT**. Se detuvo al seleccionar **Datos** en la ficha emitida y ver **Punto de entrega**. Cada OT contenía un trabajo a medida con un paso manual. El cobro ficticio fue de ARS 100. Para los adjuntos se usó un PNG de 1.080.993 bytes. Se verificaron la asociación del cobro con la OT, el importe, la asociación del archivo con el ítem y el SHA-256 de la descarga.

| Emisión | Anterior, mediana | Candidata, mediana | Candidata, mínimo–máximo |
| --- | ---: | ---: | ---: |
| Solo OT | 1,37 s | 1,11 s | 1,06 s–1,15 s |
| Con cobro | 1,68 s | 1,37 s | 1,33 s–1,48 s |
| Con archivo | 3,81 s | 4,52 s | 3,29 s–4,85 s |
| Con cobro y archivo | 3,70 s | 4,79 s | 3,93 s–5,01 s |

**Producción en espera.** La versión redujo la mediana de las emisiones simples y con cobro. En ambos escenarios con adjuntos, la mediana subió respecto de la referencia y superó cuatro segundos. La traza de red muestra que la ficha espera la transferencia al almacenamiento y su confirmación antes de navegar. La petición que creó la OT bajó de 666 a 351 ms de mediana en las doce muestras de cada versión. Desde iniciar la carga hasta confirmar el archivo pasaron 2,29 s de mediana en la versión anterior y 3,42 s en la candidata, con variación en el tiempo de transferencia. Las doce OT de la candidata conservaron su fecha y el procesador terminó el trabajo de las doce. La muestra corresponde a una empresa de QA con el entorno despierto.

La publicación conservó los recursos de las máquinas. Se verificaron la firma y el manifiesto descifrado del comprobante posterior `85c18ac1-3b52-4433-8945-1ba96a4ecf65` del 2026-11-26T18:26:25.646Z, junto con las fuentes y las imágenes desplegadas. La restauración integral corresponde al ensayo anterior.

Para volver a la versión anterior se debe drenar el trabajo de emisión pendiente, conservar las dos tablas y usar la web `sha256:1365485109290971eae955fceb37aedf7ae5218e5fba19e2b005f94c8547fa1b` y el backend `sha256:dbfd74f4e0aba840152c2ffc43f80444ed182ed55313432b29eaad0376677a55` en este entorno. La API de staging recibió también la nueva versión del control de ocupación que consulta la cola durable.

## 2026-11-26 — Punto de entrega y despacho por localidad

La web, la API y ambos workers ejecutan `ddcb0a8399932b1aa78ceb4711822650337ad19f` del [PR #139](https://github.com/studiocamaleon/gdi/pull/139). El cambio usa el campo de despacho que ya tenían las OT y la misma serie de 325 migraciones. Las máquinas conservaron sus recursos.

| Servicio | Digest verificado |
| --- | --- |
| API y ambos workers | `sha256:dbfd74f4e0aba840152c2ffc43f80444ed182ed55313432b29eaad0376677a55` |
| Web | `sha256:1365485109290971eae955fceb37aedf7ae5218e5fba19e2b005f94c8547fa1b` |
| Generador PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Retiro en el local

En la OT ficticia `OT-2026-0011`, el comercio apareció seleccionado por defecto. Abrir el camión y cancelar conservó el retiro. La API devolvió la orden sin despacho. La OT figuró como retiro tanto en el listado como en el panel de producción, sin el icono de camión.

### Despacho

En la OT ficticia `OT-2026-0012`, el camión abrió el modal con la localidad del cliente, Río Gallegos. Se cambió a Puerto Deseado y se guardó con domicilio y transporte vacíos. Al volver a abrir la OT se conservó el destino. El camión apareció junto al número en el listado y el panel de producción. El servicio de impresión generó la etiqueta horizontal de 150 × 100 mm.

### Respaldo y reversión

La API respondió con la base disponible y el generador PDF convirtió el documento de prueba. Las fuentes están cifradas bajo custodia. Se verificaron la firma, el manifiesto descifrado, la revisión y las imágenes del comprobante `800c7b91-dd75-462a-a54c-f648bbdfb33c`, completado el 2026-11-26T14:06:42.799Z. La restauración integral corresponde al ensayo anterior.

Para revertir esta publicación, volver a la web `sha256:5403118e6634e4be845020b67536aba3c0ecc8242114e1a3d5a84580a5e54c43` y a API/ambos workers `sha256:a5fa71bbdcf7ac43093301863a3bf9704cdb004229f3800f4e9555c21fcf0ec5` en el registro de este entorno. Conservar el esquema y los destinos ya cargados. La versión anterior exige domicilio al editar un despacho.

## 2026-11-26 — Rendimiento de OT, producción y despachos

[PR integrador #138](https://github.com/studiocamaleon/gdi/pull/138), con los PR #134, #135, #136 y #137. Web, API y ambos workers ejecutan `aa75cf6248ffc7205376fe4015b48c07f82767b1`. La API consultó la base y el servicio PDF convirtió una página ficticia. El historial pasó de 324 a 325 migraciones y se conservaron los recuentos de control.

| Servicio | Digest vigente |
| --- | --- |
| API y ambos workers | `sha256:a5fa71bbdcf7ac43093301863a3bf9704cdb004229f3800f4e9555c21fcf0ec5` |
| Web | `sha256:5403118e6634e4be845020b67536aba3c0ecc8242114e1a3d5a84580a5e54c43` |
| PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Emisión y edición de producto

En Chrome se emitió la orden ficticia `OT-2026-0010`. Desde agregar el producto hasta habilitar **Emitir OT** transcurrieron 0,66 s. El clic en emitir abrió el detalle en 2,12 s. La edición abrió directamente las especificaciones en 0,32 s. Son mediciones de una emisión. [Comparación con tres emisiones por versión y carga multiempresa](../../docs/rendimiento-ordenes-2026-11-25.md).

### Fecha de entrega

Con el cálculo automático retenido, una fecha manual habilitó la emisión en 25 ms. Al liberar el cálculo se conservó la fecha elegida.

### Producción y despacho

La orden indicaba despacho por Expreso QA a Puerto Deseado. La petición que completó el paso tardó 675 ms. Al completar el último paso apareció «OT terminada · Para despachar», con el destino y la opción de etiqueta. Se descargó y revisó una etiqueta horizontal de 150 × 100 mm, con remitente, destinatario, sucursal y campos manuscritos para los bultos. Se verificó el PDF en pantalla.

### Trabajo a medida, pagos, archivos y notas

La orden ficticia chilena `OT-2026-0001` conservó el trabajo a medida de CLP 10000, su cobro de CLP 2500 y el archivo original de 59 bytes. La nota tuvo el mismo fondo amarillo en el detalle de la orden y en el panel de producción. En la nueva OT de despacho se registró otro pago ficticio en efectivo y se adjuntó un CSV desde la orden, sin entrar en «Editar orden». Al descargar el archivo se comprobaron sus 44 bytes contra el original.

### Controles locales y de GitHub

844 pruebas locales aprobadas. Los controles del candidato incluyeron permisos HTTP, contenedores, CodeQL y Grafo3D. La preview de Vercel permitió preparar un modelo para exportar.

### Respaldo y reversión

Comprobante posterior `c55cad39-3aa5-4853-acd9-cdd9200d1e08`, completado el 2026-11-26T05:44:13.997Z (UTC). Se verificaron la firma y el manifiesto descifrado, incluida la revisión y las imágenes. La última restauración integral corresponde a un ensayo anterior.

Para volver a la aplicación anterior, restablecer web `sha256:f41799bfadb76483fab137c873c2fd7f98eb508c52f1f01bc8a840d0596dbb8d` y API/ambos workers `sha256:9e7a9e2f23ff0ba194c88c8edd6219ade86eccd69dad65d6d22f886152d191a0` en los registros propios del entorno. El índice y el campo opcional son aditivos. Conservar los datos de despacho capturados y el esquema al revertir el código.

## 2026-11-25 — Rendimiento de las órdenes de trabajo

[PR #135](https://github.com/studiocamaleon/gdi/pull/135), revisión funcional `9264c668b1a9937a18b2530bd9ddc821239b37f9`. La web, la API y ambos workers ejecutan esa revisión en staging. Cada máquina conservó su configuración y recursos. El índice parcial de medianas por empresa está listo y válido. Staging pasó de 323 a 324 migraciones aplicadas y conservó los recuentos de control. Gotenberg respondió y generó el PDF ficticio.

| Componente | Imagen activa |
| --- | --- |
| Web | `sha256:f41799bfadb76483fab137c873c2fd7f98eb508c52f1f01bc8a840d0596dbb8d` |
| API y dos workers | `sha256:9e7a9e2f23ff0ba194c88c8edd6219ade86eccd69dad65d6d22f886152d191a0` |

En Chrome se compararon tres emisiones por versión, con el mismo producto, cliente de prueba y fecha manual. La mediana del clic en Emitir OT al detalle visible pasó de 4,60 s a 2,06 s. Al editar el renglón, el catálogo apareció en las tres repeticiones anteriores. La nueva versión abrió directamente la configuración en las tres. Con el cálculo de taller retenido en el navegador, la fecha automática mantuvo deshabilitado el botón y la fecha manual lo habilitó en 27 ms. La fecha siguió siendo la elegida al liberar el cálculo.

Se hizo una emisión adicional por versión mientras dos empresas ficticias consultaban sus listados y tableros. Cada versión completó 80 lecturas. Las ocho OT se verificaron por API con número único, producto y fecha correctos, visibles en el listado de la empresa que las emitió. La ficha administrativa abrió el producto elegido y sus conteos por categoría coincidieron con los 5 productos del listado. Las mediciones de capacidad con 20 empresas, el costo del cálculo de fechas y el efecto sobre otras sesiones están en el [informe de rendimiento](../../docs/rendimiento-ordenes-2026-11-25.md).

La copia posterior se completó el 25/11 a las 21:33 (Argentina). Se verificó el comprobante firmado con la clave pública del kit de custodia y se cotejaron las imágenes del manifiesto con las desplegadas. Tras recuperar y descifrar la fuente de `9264c668b` desde B2, su tamaño y SHA-256 coincidieron con los del archivo generado por Git.

La base se restauró con PostgreSQL 16.16 en una instancia temporal aislada. El primer intento con 16.13 se detuvo al encontrar el atributo de columna `pg_attver`. La restauración con 16.16 usó el dump original. Coincidieron las 324 migraciones y sus huellas, el índice de medianas y las ocho OT de prueba con sus productos y fechas. Se recuperaron 37 archivos con sus huellas y las 6 versiones de código del manifiesto. Las claves de custodia descifraron los datos protegidos de MFA e integraciones. Sólo se inició PostgreSQL en el entorno de restauración.

Para volver a la aplicación anterior, usar las imágenes de la revisión `101ed9327` del registro siguiente, conservando el índice aditivo. Alcance de esta publicación limitado a staging.

## 2026-11-25 — Cierre integrado de PR y avances locales

[PR #133](https://github.com/studiocamaleon/gdi/pull/133), autorizado para integrar, publicar y cerrar el lote. Incluye #63, #64, #71, #72, #73, #105, #116, #123, #124, #125, #126 y #127, los avances locales de Chile y el plan/prototipo de GrafoCommerce. La revisión de ramas históricas queda en [el registro de cierre](../../docs/cierre-ramas-2026-11-25.md).

Revisión funcional **`101ed93273837bfbbb96a60497f3d9f33f9c4563`**, confirmada dentro de web, API y ambos workers, con Node 24.21.0. Los commits posteriores conservan historial y documentación. Compilaciones de producción realizadas en remoto. 323 migraciones: se agregaron únicamente piloto desde invitación y RUT de clientes; recuentos previos conservados, sin seed ni reset. Se preservaron tamaños, configuración, secretos propios y encendido bajo demanda.

| Servicio | Digest verificado |
| --- | --- |
| API / worker / worker-pdf | `sha256:26b9b76b74650bfbd1d8e5ede96efcbbb68fb720207df551aee738c1d153126f` |
| Web | `sha256:c7b317564907cdeee05cb193db163ca0c8a853e4561a71451d4b29c167311452` |
| PDF | `sha256:c0fa0448556408845ed177f395e8b054c488b96e024c4420e55b5182cfff03fd` |
| Copiador | `sha256:d7fea1e72a9742a8f33df5296983be41ac30012dafbd878361b9fd737a8ef258` |

### Trabajo a medida — aprobado

Recorrido por navegador con la empresa independiente «QA Cierre Chile 25/11» y el cliente aprobado desde alta pública. Se emitió `OT-2026-0001`, trabajo «QA cierre: cartel a medida», una unidad y un paso manual en «Terminación QA ficticia». Costo total CLP 6.000; venta neta mostrada 8.403, impuesto 1.597 y total CLP 10.000. El formulario rechazó configuración incompleta de estación, alícuota y horas sin centro de costo. El ensayo final usa costo total y no asigna horas. No se inició ni completó producción.

### Pago desde la orden — aprobado

Pagos → Registrar pago parcial o total, **sin entrar en «Editar orden»**. Cobro ficticio de CLP 2.500 en efectivo a Caja mostrador, recibo `REC-2026-0001`. Regresó a la orden y mostró un cobro, 25 % cobrado y saldo CLP 7.500. La caja inicial usa CLP; el catálogo chileno ofrece efectivo y transferencia. No hubo transferencia de dinero ni cobro externo.

### Archivo desde la orden — aprobado

Archivos → cargar referencia, **sin entrar en «Editar orden»**. `qa-archivo-orden.csv`, 59 bytes, quedó guardado con su autor y enlace de descarga. La descarga autenticada coincide byte a byte con el original ficticio. TXT no forma parte de los formatos admitidos; se usó CSV, contemplado en la lista permitida.

### Notas de producción — aprobado

La misma nota aparece en Productos → Flujo de producción de la orden y en el sheet de Operación diaria. En ambas vistas se comprobó el elemento «Nota de producción» y su estilo efectivo: fondo amarillo `oklch(0.973 0.071 103.193)`, borde `oklch(0.852 0.199 91.936)`.

### Chile y pilotos — aprobado con límites explícitos

Alta pública reconoce Chile, rechaza un RUT de verificador inválido y acepta/normaliza el válido. Reenviar la solicitud no crea un duplicado; su aprobación creó un cliente chileno con RUT canónico. Suites de API y web comprueban búsqueda por RUT/CUIT, paginación, aislamiento de empresa, permisos, invitación y comienzo del piloto al aceptar. La configuración pública de Paddle se comprueba por entorno; no se activaron ventas ni webhooks de cobros reales.

### Dependencias, producción y recuperación

CI aprobado en `7eec79add`: HTTP con base efímera, contenedores, auditoría npm y análisis CodeQL; sin alertas abiertas en el PR. Las regresiones de respuesta JSON y Effect fueron reproducidas antes de corregirlas. La auditoría de ejecución no encontró alertas altas ni críticas; conserva avisos menores. [Comprobaciones del PR](https://github.com/studiocamaleon/gdi/pull/133/checks).

En el worker desplegado, OpenNest procesó tres veces la muestra ficticia de ocho piezas en dos placas; DXF y medios se comprobaron en CI. Gotenberg con Chromium `156.0.8078.108` produjo un PDF válido de 15.304 bytes en 2,5 segundos. Las pruebas de condiciones/orden de pasos, teléfono, cotización, facturación y permisos están incluidas en las suites del lote.

El copiador actualizado completó una copia real y los reintentos 503 están cubiertos por pruebas. Pasaron además las dos pruebas optativas de PostgreSQL en un cluster aislado: lector sin escritura, dos empresas ficticias, cuatro archivos y restauración cifrada; B2 simulado. GrafoCommerce conserva plan y prototipo, con recorridos simulados de tarjeta y transferencia; no es una tienda publicada.

### Respaldo posterior — verificado

Comprobante `aee09d84-6526-4927-965c-f5e22f336062`, terminado el 25/11 a las 20:06 UTC: firma, huellas y manifiesto descifrado correctos; 323 migraciones, 37 archivos y fuentes de `101ed93273837bfbbb96a60497f3d9f33f9c4563`, con los cuatro digests de esta tabla. Esta verificación no repitió una restauración de la base de staging.

### Promoción y reversión

La promoción autorizada usa estos mismos digests, sin reconstrucción, y configuración propia de producción. Su resultado se registra en [producción](../produccion/VALIDACION.md). Las imágenes b411 del registro anterior se conservan para volver atrás; las dos migraciones son aditivas. Revertir imágenes no borra columnas ni revierte datos. La preview de Vercel quedó comprobada tras el ingreso autorizado: portada y navegación correctas; Grafo3D generó diez componentes del ejemplo GRAFO, preparó su mesa de producción y descargó un STL binario válido de 1.197.084 bytes y 23.940 triángulos. El acceso comercial continúa en «Próximamente».

## 2026-11-20 — Trabajo a medida, pagos, archivos y notas

Publicado **sólo en [staging](https://staging.grafoprint.com.ar)** por pedido expreso de Lucas. Revisión de aplicación **`b4118ccfc952b3fcd36bd4157334b6e0ba9ed64d`**, comprobada dentro de web, API y ambos workers. Se verificó e importó el bundle entregado: 12 commits sobre `565f4e24f96ff68f45c56ff0c9b05bdfb835430c`, dependiente del [PR #131](https://github.com/studiocamaleon/gdi/pull/131). Se usó un worktree aislado; el checkout y los procesos locales originales se conservaron. No se fusionaron PR ni se publicó en producción. La consulta final confirmó que #131 y #127 continúan abiertos e independientes; ninguno se cerró ni se actualizó con estos commits. Este registro posterior no cambia la revisión ejecutada. Lucas autorizó posteriormente promover estas mismas imágenes a producción e integrar el lote mediante #132; ver [el registro de producción](../produccion/VALIDACION.md).

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:9b66843c8bed87b90da0d1673767bf62526a673d3b23694fe6d933bfff12cb0e` |
| Web | `sha256:01b6b5ab7f32662038fe95e14d4719036c8ee48cd0d9bd5e3a614ba5dc2ea5be` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

### Trabajo a medida — aprobado

Recorrido autenticado por navegador: nueva orden → Agregar producto → Crear trabajo a medida → emitir OT. Empresa independiente de ensayo, cliente ficticio y trabajo «QA b4118ccfc · Exhibidor a medida», dos unidades. Costo total ARS 4.000, neto 10.000, IVA 2.100 y total 12.100. La orden `OT-2026-0001` conserva la identificación de trabajo a medida y el costo estimado. En Operación diaria aparece en Armado QA, con ruta de un paso, dos unidades y una hora estimada. No se inició ni completó el paso de producción.

### Registro de pago desde la orden — aprobado

Desde Pagos → Registrar pago parcial o total, **sin entrar en «Editar orden»**, se registró un cobro ficticio en efectivo por ARS 2.100 en la caja exclusiva del ensayo. La confirmación devolvió a la misma orden: un cobro, 17 % cobrado y saldo de ARS 10.000. Recibo `REC-2026-0001`. No se usaron proveedores de cobro ni se movió dinero real.

### Carga de archivo desde la orden — aprobado

Desde Archivos de la orden, **sin entrar en «Editar orden»**, se cargó `QA-b4118ccfc.svg`, gráfico ficticio de 315 bytes. La vista mostró el archivo guardado, tamaño y autor. Al abrir después el sheet desde Operación diaria, apareció también en Archivos generales. La descarga no forma parte del resultado aprobado: la espera automatizada del evento de descarga agotó su tiempo, sin impedir la carga solicitada.

### Fondo amarillo de las notas — aprobado

La misma nota ficticia aparece dentro de un bloque amarillo en Productos → Ver detalle → Flujo de producción de la orden y en el sheet de Operación diaria. Ambas vistas se inspeccionaron visualmente; el elemento «Nota de producción» utiliza `bg-yellow-100`, borde amarillo y fondo calculado `oklch(0.973 0.071 103.193)` en ambas. Capturas de pago, archivo y las dos notas conservadas fuera de Git.

### Validación técnica y operación

- **147 pruebas locales aprobadas:** 110 de web, 25 unitarias de API y 12 de integración de Trabajo a medida. Integración sobre una base local nueva y exclusiva, con las 321 migraciones; sin seeds ni resets. No se copiaron credenciales de staging a desarrollo ni se activaron tareas externas locales.
- API y web compiladas en remoto, con sus comprobaciones completas de TypeScript. No se compiló la web de producción ni contenedores en la Mac; no se reinició Docker ni se cambiaron recursos. El SHA importado no tiene una ejecución de CI de GitHub acreditada por este ensayo; no se publicó la rama ni se confundió el CI de la base con el de esta revisión.
- Aplicadas en staging `20261118120000_trabajos_a_medida` y `20261120120000_estacion_paso_a_medida`: 319 → 321 migraciones, sin pendientes y con checksums históricos intactos. Antes/después de migrar, iguales cantidades y huellas de identificadores en Tenant, User, Producto, MateriaPrima, MateriaPrimaVariante, OrdenTrabajo y Archivo. Los datos sintéticos de las pruebas de navegador se agregaron después.
- Actualizadas sólo las imágenes de los cuatro procesos mediante Machines API, conservando servicios, recursos, archivos y comandos del controlador del [PR #127](https://github.com/studiocamaleon/gdi/pull/127). El constructor remoto usado terminó suspendido y sin máquinas activas. Web/API respondieron 200; API protegida directa 403 y BFF anónimo 401. Los seis servicios de producción conservaron configuración e imágenes.
- Al despertar staging se detectó un problema previo al despliegue: Chromium de Gotenberg agotaba su espera de arranque de 20 segundos. Sólo en staging se fijó `CHROMIUM_START_TIMEOUT=60s`, manteniendo imagen, memoria, CPU, red privada y bloqueos de acceso. Gotenberg arrancó y pasó salud. El manifiesto refleja el ajuste; ver [configuración de Gotenberg](https://gotenberg.dev/docs/8.x/configuration).
- Empresa, orden, cobro y archivo ficticios conservados como evidencia. El usuario temporal y su única membresía quedaron inactivos; su sesión fue revocada. No se alteraron empresas existentes. La retención temporal de mantenimiento quedó liberada y vuelve a regir el encendido/apagado por demanda.

### Respaldo y reversión

Comprobante previo `b78c7c57-e480-4735-bbfa-1e6c8087b422` verificado. Fuentes exactas cifradas bajo custodia e inventario del copiador actualizado. Copia posterior **`3fe72a35-8913-49d7-b537-d65258bd93c4`**, completada **`2026-11-20T22:56:40.452Z`**, con firma, huellas y manifiesto descifrado comprobados: revisión e imágenes coincidentes, 321 migraciones y 33 archivos. Esta copia precede a la carga del archivo de ensayo del navegador. No se repitió una restauración SQL completa; la comprobación del recibo no equivale a una restauración.

Revisión anterior: `821dd09e5e1d785e5f76a3e3690f056448104267`. Imágenes de reversión: API y ambos workers `registry.fly.io/grafoprint-staging-api@sha256:ad915f6a7d534d549187eb90dfc17c079562539a3e5e101f17953822532e7b74`; web `registry.fly.io/grafoprint-staging-web@sha256:cfb47440bcfe191cd6861770510f35bbe399c00e911f7b7f5b67cd20a02c9c8b`. Antes de volver, evaluar compatibilidad con los trabajos a medida creados: la versión anterior no implementa ese modelo. Preservar las migraciones aditivas y los datos, no ejecutar resets. Conservar íntegra la configuración bajo demanda y actualizar el inventario del copiador al estado realmente ejecutado.

## 2026-11-17 — Clientes completos y nota de crédito para refacturar

Revisión funcional **`821dd09e5e1d785e5f76a3e3690f056448104267`**, [PR #130](https://github.com/studiocamaleon/gdi/pull/130), desde `main` actualizado. Lucas pidió corregir la lista incompleta de clientes y preparar una nota de crédito para poder refacturar con los datos actuales. Este ensayo se realizó en staging, sin comprobantes reales. Lucas autorizó posteriormente promover el mismo lote a producción; ver [su registro y reversión](../produccion/VALIDACION.md).

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ad915f6a7d534d549187eb90dfc17c079562539a3e5e101f17953822532e7b74` |
| Web | `sha256:cfb47440bcfe191cd6861770510f35bbe399c00e911f7b7f5b67cd20a02c9c8b` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Resultado:** búsqueda paginada sobre todos los clientes por nombre, razón social o CUIT; consulta expresa del cliente de una orden aunque quede fuera de la primera página. La corrección total prepara un borrador con receptor, letra, ítems, descuentos, impuestos, moneda y vínculos originales. Una nueva factura utiliza la ficha actual. Si esa ficha cambia después de preparar un borrador, su primer envío se rechaza antes de contactar al proveedor. Detalle y PDF conservan la identidad histórica. Ver [el circuito y sus límites](../../docs/correccion-fiscal-clientes.md).

**Validación local y CI:** 108 pruebas de API y 32 de interfaz, PostgreSQL temporal con datos ficticios, tipos y lint aprobados. Incluyen B pagada → NC B → nueva A, pagos, documentos agrupados, USD, alícuotas, crédito duplicado, permisos HTTP y separación entre empresas. Chrome comprobó la búsqueda fuera del límite anterior, identidad fiscal visible y corrección con datos originales; fixtures visuales retirados. [HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/44164584775), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/44164584708), CodeQL aprobados en la revisión funcional; cero alertas abiertas de CodeQL. Sin cambios de marketing ni Grafo3D. Compilaciones de producción realizadas en remoto.

**Ensayo con el backend desplegado:** empresa, cliente y orden ficticios dentro de una única transacción revertida al terminar. Factura B pagada por 121; cambio de razón social, CUIT y condición fiscal; NC B con receptor original; nueva A por 121 con receptor actual. Pago conservado y reimputado una sola vez, saldo cero. Rechazo de borrador desactualizado antes del envío; PDF con receptor histórico; búsqueda fuera del límite anterior, por ID y CUIT con guiones. Se usó exclusivamente el proveedor manual, sin CAE ni avisos externos; se confirmó que no quedó la empresa de ensayo. Esta prueba no equivale a una emisión contra ARCA.

**Operación:** revisión ejecutada comprobada en web, API y ambos workers. Web/API 200, búsqueda anónima 401 y API privada directa 403. Actualizadas sólo las cuatro imágenes mediante Machines API; configuración comparada antes/después. Archivos, arranque, recursos, servicios y encendido bajo demanda del [PR #127](https://github.com/studiocamaleon/gdi/pull/127) conservados. Retención temporal liberada; vuelve a regir el apagado por inactividad. Los seis servicios de producción conservaron configuración, imágenes y recursos y estaban saludables. Sin migraciones nuevas, seeds, resets ni cambios de catálogo.

**Respaldo:** comprobante previo verificado; fuentes exactas cifradas bajo custodia e inventario actualizado. Copia posterior completada **`2026-11-17T20:30:37.061Z`**, con firma, huellas y descifrado del manifiesto comprobados: revisión e imágenes coincidentes, 319 migraciones, 33 archivos y diez fuentes. No se repitió una restauración SQL completa.

**Reversión:** cambiar sólo las imágenes de API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c` y web a `registry.fly.io/grafoprint-staging-web@sha256:6d63e8a1b37b649ec2c8fbcc1e8a40b84690e4b1cd4204b9a81c2f4e8977fc38`, preservando íntegra la configuración bajo demanda. Restituir el inventario anterior del copiador. No revertir datos ni esquema.

## 2026-11-16 — Cotizador sin bloquear la pantalla al estimar entregas

Revisión **`e01215db942207a84f27bfa5616eca1b29ae6f52`**, [PR #129](https://github.com/studiocamaleon/gdi/pull/129). Lucas autorizó corregir las trabas al configurar/agregar productos, verificar cálculos y fechas y publicar en producción. Rama independiente desde `main`; no incorpora otros PR abiertos.

La simulación usa el mismo motor en un worker del navegador. La receta proyectada evita repetirla cuando sólo cambia una fecha o comentario; una edición nueva cancela el cálculo anterior. Las fichas vacías o sin recetas estimables no simulan todo el taller. Las fechas manuales conservan su protección; guardar o emitir espera el cálculo vigente, sin congelar la edición. No cambian fórmulas de precios, calendario, margen ni prioridades del taller.

| Servicio | Digest vigente |
| --- | --- |
| Web, actualizada | `sha256:6d63e8a1b37b649ec2c8fbcc1e8a40b84690e4b1cd4204b9a81c2f4e8977fc38` |
| API y ambos workers, conservados | `sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Validación:** 171 pruebas locales aprobadas de cotización, tóner, materiales, fechas, reservas, permisos, emisión y copiado. Los casos nuevos comprueban ausencia de simulación durante el render, cancelación/respuestas obsoletas, reutilización, errores y conservación de Date/Map/Set. Calendarios de Argentina y Chile, feriados, márgenes y abastecimiento cubiertos. Lint y comprobación de tipos del módulo aprobados; el chequeo global local agotó memoria, y pasó completo en remoto, sin omitir tipos. [HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/43950368932), [contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/43950368964), CodeQL y Vercel aprobados; cero alertas abiertas de CodeQL en el PR. Sin cambios de marketing o Grafo3D.

**Versión instalada:** salud 200, sesión anónima rechazada 401, revisión de ejecución y carga del worker y sus dependencias comprobadas. Se ejecutó el JavaScript compilado servido por staging contra una captura privada del taller, comparándolo con el motor anterior: mismos resultados y fechas para 0, 1, 3 y 5 productos y materiales pendientes. Esa captura permanece fuera de Git. El ingreso interactivo de staging no estuvo disponible; esta validación del artefacto es directa, no un recorrido visual autenticado. El recorrido visual se completa en producción sin guardar órdenes de prueba.

**Operación:** una sola actualización de la imagen web mediante Machines API. Configuración completa comparada antes/después; archivos del controlador, comando de arranque, recursos, servicios, secretos y encendido bajo demanda del [PR #127](https://github.com/studiocamaleon/gdi/pull/127) conservados. Retención temporal de mantenimiento liberada al finalizar el ensayo; vuelve a regir el apagado por inactividad. API/workers mantienen `0849d73dd06fe244c9ebcd8021c0a6504a8a10ff`. Sin migraciones, seeds, resets ni cambios de catálogo.

**Respaldo:** fuentes exactas cifradas bajo custodia e inventario actualizado. Copia posterior completada `2026-11-16T20:50:10.407Z`, con firma, huellas y descifrado del manifiesto comprobados: revisión e imágenes coincidentes, 319 migraciones, 33 archivos y nueve fuentes. No se repitió una restauración SQL completa.

**Reversión:** cambiar sólo la imagen web a `registry.fly.io/grafoprint-staging-web@sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211`, manteniendo íntegra la configuración bajo demanda, y restituir el inventario anterior del copiador. No revertir datos ni esquema.

## 2026-11-16 — Excepción urgente: tóner de talonarios sin staging

El [PR #128](https://github.com/studiocamaleon/gdi/pull/128) se comprobó en local y CI y se publicó directamente en producción por autorización expresa de Lucas. **No se desplegó ni probó esta revisión en staging.** Este registro no cambia el estado de staging ni incorpora el PR #127 de encendido bajo demanda. Evidencia, revisión, imágenes y reversión en [el registro de producción](../produccion/VALIDACION.md).
## 2026-11-10, 16:49 UTC — Staging con encendido y reposo automáticos

Lucas autorizó encender staging al abrir su dirección y apagarlo cuando no esté en
uso, conservando producción y respaldos. Control operativo **`80ab7dde8`**,
[PR #127](https://github.com/studiocamaleon/gdi/pull/127), desarrollado y probado en
una carpeta aislada desde `origin/main`. No se integraron otros PR ni se publicó
ningún cambio de aplicación o configuración en producción.

La web existente ejecuta un controlador que inicia API y Gotenberg, espera su salud
y después inicia ambos workers. Next escucha en loopback detrás del controlador;
el proxy conserva métodos, cuerpos, cookies, redirecciones y conexiones SSE. Una
página de espera permite abrir el entorno durante el arranque. Tras **900 segundos**
sin solicitudes de usuario ni conexiones abiertas, comprueba Redis y PostgreSQL,
drena los workers con SIGTERM, vuelve a comprobar los pendientes y apaga los cuatro
servicios y la propia web. Un error conserva/recupera el entorno; una visita nueva
cancela el reposo. No se modificaron las colas o datos para conseguir el apagado.

### Recursos y versiones

Los tres archivos de control se entregaron mediante `files` de Fly, sin reconstruir
ni reemplazar las imágenes funcionales. API sólo agregó el archivo de ocupación;
web agregó los archivos, comando de inicio, dos variables no secretas y autostart.
Autostop de Fly sigue desactivado; reinicio `on-failure` (3 reintentos del CLI).
Los cinco servicios conservan sus tamaños y sus imágenes del despliegue previo:

| Servicio | Digest conservado |
| --- | --- |
| Web | `sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211` |
| API y ambos workers | `sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c` |
| Gotenberg | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |

Se configuraron cuatro tokens de despliegue, cada uno exclusivo de una app de
staging, y un token de ejecución limitado al comando de ocupación. Secretos fuera
de Git y retirados del entorno del proceso Next. Caducidad a un año; renovación en
el manual operativo. Los cuatro tokens rechazaron lecturas de producción con 403;
el token de ocupación rechazó un comando distinto con 403.

### Comprobaciones

- 12 pruebas locales aprobadas: exclusión de producción, fallo cerrado, trabajos
  pendientes, visitas concurrentes, cancelación durante apagado, conexiones largas,
  descubrimiento de otras colas, PostgreSQL, proxy HTTP y pantalla de espera. Las
  mismas 12 pruebas pasaron en el trabajo de contenedores de GitHub Actions.
- Ambos manifiestos validados por Fly. Consulta real de ocupación: cero pendientes
  en Redis y PostgreSQL. No hubo seeds, migraciones, borrados ni ensayos fiscales.
- Ensayo con plazo temporal de 60 segundos: el 10/11 a las 16:43:05 UTC se registró
  la parada por inactividad; luego se observaron los cinco servicios `stopped` y el
  copiador de staging `started`.
- Abrir la URL en Chrome inició el conjunto, mostró la pantalla de espera y pasó
  automáticamente al formulario de ingreso. Después se fijaron los **900 segundos
  definitivos** y se comprobó la configuración remota. Salud pública 200 con
  `ready=true`, login 200 y ruta BFF sin sesión rechazada con 401.
- Retención temporal de mantenimiento comprobada y liberada. La prueba de estado
  se hace consultando Fly: sondear la URL pública despertaría staging.
- Comparación antes/después de las seis máquinas de producción y el copiador de
  staging: mismos identificadores, instancias, configuraciones e imágenes, todas
  iniciadas. Los dos workers y PDF de staging conservan exactamente su configuración.
  No se reinició ni reconfiguró ningún respaldo. Evidencia operativa privada fuera
  del repositorio.

La validación completa de CI se informa en el PR; ejecutar este control no equivale
a aprobar las propuestas independientes de dependencias o del piloto chileno. No
se repitió una restauración de backups en este cambio de operación. Los webhooks y
tareas programadas de prueba se interrumpen durante el reposo: abrir y mantener
staging antes de probarlos. Una pestaña con eventos o sondeos cuenta como uso.

**Reversión:** restaurar la configuración previa de la web, iniciar los cuatro
servicios y verificar salud; luego retirar y revocar sólo los cinco accesos del
controlador. Las configuraciones previas están bajo custodia privada. No borrar
apps, volúmenes, datos ni respaldos. [Procedimiento completo](demanda/README.md).

## 2026-10-27, 22:45 UTC — Backlight con tubos a 220 V comprobado

Revisión funcional **`0849d73dd06fe244c9ebcd8021c0a6504a8a10ff`** del [PR #122](https://github.com/studiocamaleon/gdi/pull/122), desplegada en API, ambos workers y web. Lucas autorizó publicar el Backlight en producción con bastidor de hierro 20 × 20, lona Backlight, tubos de 60 o 120 cm a 220 V sin fuente, fondo y cenefas. Este ensayo comprueba esa configuración antes de promover las mismas imágenes.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:382b7d01dc63c169578ff16434eb443660357f37efd03aa57faa10f761130d6c` |
| Web | `sha256:c490c20224d21f828c9fe5c3c97153929d6088bfc0542fc15ada77d48147b211` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Iluminación:** nueva familia `iluminacion_tubos_led` y ficha técnica para tubos. Compara variantes autorizadas, costo y orientaciones, utiliza tubos enteros de una misma variante por cartel y considera las medidas interiores del bastidor, el paso configurado y la holgura de montaje. No agrega fuente externa. Expone plano, cantidad y consumo; rechaza medidas incompatibles, tensión incorrecta o datos incompletos. Se conserva el cálculo de tiras zigzag y fuentes del mismo PR.

**Producto de ensayo:** `PRUEBA-TUBOS-CARTEL-BACKLIGHT`, «PRUEBA · Cartel Backlight», con cinco productos auxiliares y seis componentes (la cenefa se usa para horizontales y laterales). Se conservaron los ensayos anteriores. Tres materiales de prueba independientes reproducen las unidades y atributos necesarios sin modificar los originales. La lona original conserva su receta. El bastidor emite despiece, interior, lona, fondo y tiras; las cenefas tienen solapas de 2 cm por lado y nesting conjunto, con el fondo excluido.

| Medida en cm | Cantidad | Tubos por cartel | Consumo por cartel | Chapas totales de fondo y cenefas |
| --- | --- | --- | --- | --- |
| 240 × 120 × 15 | 1 | 12 de 60 cm | 108 W | 2 |
| 240 × 120 × 15 | 2 | 12 de 60 cm | 108 W | 3 |
| 240 × 120 × 15 | 3 | 12 de 60 cm | 108 W | 5 |
| 180 × 90 × 20 | 1 | 6 de 60 cm | 54 W | 2 |
| 300 × 150 × 20 | 1 | 10 de 120 cm | 180 W | 5 |

Los cinco casos verifican cantidades, precio por hoja sin duplicación, dimensiones heredadas, 20 minutos de plegado por cartel y ausencia de fuente. Se usan paso máximo de 30 cm y holgura de 2 cm; son parámetros del taller, no una certificación de uniformidad luminosa. No mezcla largos de tubo dentro de un mismo cartel.

**Chrome:** cotización de 240 × 120 × 15 cm completada con medidas y cantidad. Flujo muestra 12 tubos en cuatro filas, 108 W y conexión directa a 220 V. Aprovechamiento muestra fondo separado, cuatro cenefas en una chapa de 122 × 244 cm y bastidor 3D con 18 piezas, tres barras, dos refuerzos y 16 soldaduras. Sin guardar OT ni presupuesto.

**Controles:** 76 pruebas de API y siete de web relacionadas, cinco cotizaciones completas locales, compilaciones remotas con tipos y diff aprobados. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40593127344), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/40593127498), CodeQL sin alertas abiertas del PR y Vercel aprobados en esta revisión. El primer build de API detectó una unión de tipos incompleta; la revisión publicada la corrige y pasó la compilación completa. Constructor temporal propio retirado; sin builds de producción ni cambios en Docker local.

**Operación y respaldo:** 319 migraciones, ninguna nueva en staging, checksums intactos. Seis servicios saludables y tamaños conservados; web/API 200, API directa 403 y BFF anónimo 401. Fuentes cifradas custodiadas e inventario actualizado. Copia posterior completada **`2026-10-27T22:43:37.776Z`**, con firma, huellas, manifiesto descifrado, revisión, imágenes y fuentes verificadas; 319 migraciones y 33 archivos. No se repitió una restauración SQL completa.

**Reversión:** API/workers a `sha256:ce645cb5bc3ac6d765258bdf283adbb929eb7fd274711fc089106f091b0de222` y web a `sha256:3bce8b1388885698503e94873c0a632e8b0a192b71eef93da66ae4e526a25b60` en sus registros de staging. Desactivar el nuevo producto si se vuelve a una versión sin tubos; conservar el enum aditivo y los datos. Restituir también el inventario del copiador.

## 2026-10-27, 21:33 UTC — Backlight completo para pruebas en staging

Publicado por pedido de Lucas el [PR #122](https://github.com/studiocamaleon/gdi/pull/122), revisión funcional **`26065a161dfe3a5331a5f5e62af53600781cdb7d`**. API, ambos workers y web ejecutan esa revisión. El PR permanece abierto para aceptación; no se fusionó ni se publicó en producción.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ce645cb5bc3ac6d765258bdf283adbb929eb7fd274711fc089106f091b0de222` |
| Web | `sha256:3bce8b1388885698503e94873c0a632e8b0a192b71eef93da66ae4e526a25b60` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Producto preparado:** `PRUEBA-BACKLIGHT-COMPLETO`, «PRUEBA · Cartel Backlight completo», activo y con receta publicada en la empresa demo de staging. Incluye bastidor doble, lona con demasía, iluminación zigzag y cableado, fondo, cenefas horizontales y verticales, fijaciones y armado final. El nodo `estructura_bastidor` aporta geometría, despiece y visor 3D; sus outputs alimentan las medidas de los demás componentes. Las cenefas tienen solapas de 2 cm por lado, comparten nesting entre sí y el fondo queda excluido expresamente de esa agrupación.

En staging no había bastidor ni Backlight compuesto previos. Se crearon siete productos de ensayo y cuatro materiales con cinco variantes, sin seeds ni resets. La lona original y su configuración quedaron iguales; se utilizó una copia. El bastidor usa trabajo de taller con ritmo de referencia de 30 ml/h, porque no había proveedor configurado. Los nuevos precios y tiempos son ficticios o de referencia. La configuración vive en la base de staging: integrar el código no crea esta receta en producción.

**Cotizaciones verificadas con el motor desplegado:**

| Medida en cm | Cantidad de carteles | Chapas de cenefas | Chapas de fondo | Fuentes por cartel |
| --- | --- | --- | --- | --- |
| 240 × 120 × 15 | 1 | 1 | 1 | 1 |
| 240 × 120 × 15 | 2 | 1 | 2 | 1 |
| 240 × 120 × 15 | 3 | 2 | 3 | 1 |
| 180 × 90 × 20 | 1 | 1 | 1 | 1 |
| 300 × 150 × 20, panelizado | 1 | 2 | 3 | 2 |

Se comprobaron las seis partes, sus medidas heredadas, todas las piezas del nesting, los tiempos de plegado y la proyección de stock sin duplicar lotes. La chapa de prueba declara una hoja = una unidad. La tira es de 12 V y 8 W/m, con corte cada 25 mm, separación de ensayo de 10 cm y margen de fuente del 30%. El caso base usa 27,6 m y 220,8 W; el mayor, 43,5 m y 348 W, con dos fuentes iguales de aproximadamente 29,17 A a 12 V.

**Chrome:** se cotizó el producto completo ingresando solamente 240 × 120 × 15 cm y cantidad uno. El detalle «Aprovechamiento» muestra lona, fondo independiente, cuatro cenefas en una chapa y bastidor 3D. Se verificaron las medidas de 240 × 19 cm y 120 × 19 cm, y el despiece de 18 piezas, tres barras de 6 m, dos refuerzos y 16 soldaduras. Se dejó abierta la vista 3D; consola sin errores. No se guardó ni emitió una OT.

**Controles y operación:** 60 pruebas locales relacionadas de nesting/materiales aprobadas, además de las verificaciones previas del PR. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40577109459), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/40577109654), CodeQL sin alertas abiertas del PR y Vercel aprobados en la revisión funcional. Compilaciones remotas con tipos; constructor temporal propio retirado. Seis servicios saludables y tamaños conservados, secretos de aplicación sin cambios, web/API 200, API directa 403 y BFF anónimo 401. Producción conserva sus seis imágenes y recursos.

Aplicada únicamente la migración aditiva `20261027160000_tira_led_carteleria`: **319 migraciones**, ninguna pendiente y checksums previos intactos. La migración no cambió los datos controlados; la preparación posterior conservó empresas, usuarios, órdenes y archivos. No se copiaron credenciales de staging al desarrollo local ni se modificaron los procesos locales.

**Recuperación:** fuentes exactas cifradas custodiadas, inventario actualizado y copia posterior completada **`2026-10-27T21:31:47.111Z`**. Firma, huellas y manifiesto descifrado verificados; revisión, imágenes, fuentes, 319 migraciones y 33 archivos coincidentes. **No se repitió una restauración SQL completa.** Evidencias y configuración de ensayo fuera de Git.

**Pendiente antes de producción:** aceptación de Lucas, validación de precios/unidades del catálogo comercial, ritmo de herrería, separación óptica de LED y largo máximo por alimentación. Este último continúa indicado como pendiente. No hay autorización de producción ni PR absorbidos.

**Reversión:** API/workers a `registry.fly.io/grafoprint-staging-api@sha256:23570178c1d0c9b4a80123199d0dfdbf1d54bc1712c82d7ae5e2b86cecaf12c0`; web a `registry.fly.io/grafoprint-staging-web@sha256:6f1fe0a935ddbbf59b3f82d94ca48dcaf8602e54aeaba0f5029c32c05e4c03e9`. Conservar el enum aditivo y los datos; desactivar los productos de ensayo si se vuelve a una versión sin la familia de tira LED. Restituir el inventario del copiador correspondiente.

## 2026-10-26 — Vinilo sin impresión con troquelado, junto con carteles compuestos

El [PR #121](https://github.com/studiocamaleon/gdi/pull/121) corrige el rechazo al cotizar **5.000 piezas de 4 × 4 cm** de Vinilo impreso blanco, eligiendo «Sin impresión» y troquelado. La preparación del material eliminaba los márgenes de impresión, pero el plotter necesitaba márgenes propios y rechazaba ese acomodo. El primer nesting ahora respeta los márgenes, separaciones y orientación del corte activo; el plotter conserva esas mismas posiciones. El material incluye el largo necesario y el modo sin impresión conserva tiempo y costo de impresión en cero. Los rollos que físicamente no entran en el plotter siguen rechazándose.

Trabajo independiente desde `main` en `codex/vinilo-sin-impresion-troquelado`, revisión funcional **`baedae037243821197d09ab1799b7cb01c298ef8`**. Para conservar las mejoras ya probadas del [PR #120](https://github.com/studiocamaleon/gdi/pull/120), staging combina ambos en **`codex/staging-carteles-vinilo`**, revisión **`dfa866cba1ee44326d8845419aef0b9385a49ac4`**. No hay dependencia funcional entre los PR ni merge a `main`. No se modificó producción ni marketing.

| Servicio | Revisión / digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `dfa866cba1` · `sha256:23570178c1d0c9b4a80123199d0dfdbf1d54bc1712c82d7ae5e2b86cecaf12c0` |
| Web, conservada | `7bd8703295` · `sha256:6f1fe0a935ddbbf59b3f82d94ca48dcaf8602e54aeaba0f5029c32c05e4c03e9` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo en Chrome:** el error de márgenes se reprodujo tanto en producción como en staging antes del cambio. Después, el mismo producto de staging cotiza las 5.000 piezas sin impresión con medio corte y corte profundo, y también con CMYK y corte profundo. Quitar el troquelado conserva el precio anterior del material sin impresión. El inventario de staging exige elegir el rollo a reponer; se usó la selección comercial existente de 1,06 m, sin modificar existencias ni la receta. Los nombres de niveles de corte difieren entre los catálogos de ambos entornos. Las cotizaciones no se guardaron como OT o presupuesto y no generaron cobros ni envíos.

**Carteles:** nueva cotización del SVG de prueba a 170 cm en Polyfan con frente de Metalex: 2 placas, 2 layouts y 78 piezas; una placa de 120 × 60 cm y 39 piezas por material. El visor de Metalex muestra las partes 1/2 y 2/2 de la pieza dividida. Se conservaron el diseño antes de los materiales, las tarjetas de placas y el resumen del plan. Archivo y evidencia privada fuera de Git.

**Controles:** 117 pruebas locales del cambio, tipos de API aprobados y 181 pruebas del lote combinado. Se incluyen conservación del registro, costo de material, opcional desactivado, herencia a través de laminado, papel y rechazo de anchos incompatibles. La regresión de 5.000 piezas fallaba con el error observado antes de corregirlo. CI del cambio: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/40413975543), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/40413975564) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/40413973179) aprobados, sin alertas abiertas de los PR. CI del lote exacto: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/40414078504) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/40414075824) aprobados mediante ejecución manual sobre su rama. CodeQL corresponde a los PR de origen.

**Operación:** API compilada en remoto y desplegada por digest en los tres procesos de backend; web y PDF reutilizados. Revisión comprobada en cada servicio, seis máquinas saludables y recursos conservados. HTTPS web/API 200, API directa protegida 403 y BFF sin sesión 401. Secretos de aplicación conservados y constructor temporal propio retirado. Las seis máquinas de producción conservan sus imágenes y recursos. Sin migraciones nuevas, seeds, resets ni cambios en Docker local.

**Respaldo:** fuentes cifradas custodiadas e inventario actualizado con ambas revisiones. Copia posterior completada `2026-10-26T22:54:21.038Z`: firma, huellas y descifrado del manifiesto comprobados; revisión e imágenes coincidentes, 318 migraciones y 33 archivos. **No se repitió una restauración SQL completa.** Evidencia y claves bajo custodia privada, fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:766169a599e8571d2131d898fb8e5b2c76312447f27d58569658774e8e656040` (`7bd8703295`); conservar web/PDF y restituir el inventario previo del copiador. No revertir datos ni esquema.

**Cierre posterior:** Lucas autorizó integrar y publicar ambos cambios el 26/10/2026. Se promovieron las mismas imágenes a producción y se comprobaron el vinilo de 5.000 piezas y el cartel compuesto. #120 se integró primero; #121 incorpora el registro del lote y completa el cierre tras su CI final. Ver [validación de producción](../produccion/VALIDACION.md). Los PR independientes quedan fuera.

## 2026-10-26, 22:22 UTC — Plan calculado y división del frente láser

Corrección del [PR #120](https://github.com/studiocamaleon/gdi/pull/120), solicitada durante la revisión del cartel compuesto. API, ambos workers y web ejecutan **`7bd8703295cd1d857fe1afb0c91bbaeff300c996`**. El commit documental posterior registra esta versión sin reconstruir imágenes. Producción conserva sus imágenes y recursos; no se fusionó el PR.

El resumen reconoce diseños completos y fuentes heredadas, además de colecciones, y muestra los layouts de cada material. El corte láser puede dividir piezas que excedan el área útil, con uniones rectas por defecto; Polyfan conserva sus encastres. La política explícita de máquina tiene prioridad, y vista previa y cálculo usan la misma configuración. El recorrido costeado incluye las uniones. CNC y mesa digital conservan su política anterior; sigue vigente la protección de piezas CAD con operaciones internas.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:766169a599e8571d2131d898fb8e5b2c76312447f27d58569658774e8e656040` |
| Web | `sha256:6f1fe0a935ddbbf59b3f82d94ca48dcaf8602e54aeaba0f5029c32c05e4c03e9` |
| PDF y copiador | Conservan los digests del registro anterior |

**Comprobaciones:** 129 pruebas API y 46 web aprobadas, TypeScript web y build de API, ESLint y diff correctos. Los dos archivos de diagnóstico se ensayaron también en local con el adaptador del worker: 38 piezas originales y 39 fragmentos por material, con una unión. El solver local de base comprueba geometría, sin certificar el acomodo óptimo. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40407588806), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/40407588804), CodeQL sin alertas abiertas del PR y Vercel aprobados para la revisión funcional. Los checks del commit documental se revisan antes de integrar.

**Chrome en staging:** ambos formatos cotizan el cartel de Polyfan con frente Metalex a aproximadamente 170 cm, con Polyfan blanco de 20 mm y Metalex Plata de 2 mm. Devuelven el mismo importe y habilitan agregar el producto. El resumen pasa a «Calculado»: dos placas, dos layouts y 78 fragmentos en total. Se abrieron ambos materiales: una placa de 120 × 60 cm y 39 fragmentos por material; el frente muestra las partes 1/2 y 2/2 de la pieza sobredimensionada. Reemplazar el archivo invalida el plan anterior y vuelve a calcular. La pestaña de prueba queda abierta con el layout de Metalex; la pestaña original del usuario se conserva. No se guardaron órdenes ni presupuestos. Archivos y evidencia privada fuera de Git; fixtures versionados ficticios.

**Operación y recuperación:** seis servicios saludables, tamaños y secretos de aplicación conservados; web/API 200, API protegida 403 y BFF anónimo 401. Sin migraciones nuevas, seeds ni resets. Imágenes compiladas remotamente con tipos. La primera subida de la web falló en el registro de Fly; el reintento reutilizó las capas y terminó correctamente. Constructor temporal propio retirado. Fuentes exactas cifradas custodiadas e inventario del copiador actualizado. Copia posterior completada **`2026-10-26T22:20:48.503Z`**: firma, huellas, manifiesto descifrado, fuentes e imágenes coincidentes; 318 migraciones y 33 archivos. **No se repitió una restauración SQL completa.**

**Pendiente antes de producción:** aceptación comercial de Lucas y autorización posterior de integración/publicación. Las dos incidencias de la validación anterior quedaron corregidas y comprobadas. Los otros PR abiertos son independientes; no hay PR absorbidos.

**Reversión de este bloque:** API/workers a `registry.fly.io/grafoprint-staging-api@sha256:f283b9444d39277b97aefd34ffd353f83718c0f7ffcc3f9cdd64371e31a8282e` (`b385ae84b`); web a `registry.fly.io/grafoprint-staging-web@sha256:8cdd799e65f3a355b36ee2a209543904c770e26a51277ad4c3db7a0534a9540f` (`6c146ee2e`). Restituir el inventario anterior del copiador sin borrar ni restaurar datos.

## 2026-10-26, 18:41 UTC — Diseño primero y placas visuales en componentes

Correcciones del [PR #120](https://github.com/studiocamaleon/gdi/pull/120) solicitadas durante la prueba de staging. API y ambos workers ejecutan **`b385ae84b6c79e54418e10027daf75250ae37d32`**; web **`6c146ee2edf54606b0494c8b68f2f420e1667602`**. El registro documental posterior no reconstruye imágenes. PR en borrador, sin fusionar ni publicar en producción.

El diseño compartido y las geometrías comerciales aparecen antes de los materiales. Los componentes reutilizan los selectores visuales del producto, con color, espesor y formato. La API completa las opciones ya publicadas con datos descriptivos de variantes activas de la misma empresa; no amplía opciones ni entrega costos/precios. No requiere editar ni republicar recetas. La diferencia anterior afectaba a todos los componentes, no sólo a Metalex.

La comprobación en staging detectó que una placa con un solo espesor quedaba como fila compacta y el estilo general reducía su dibujo. La revisión final conserva la tarjeta ilustrada también para una única variante, tanto en el producto como en el componente.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:f283b9444d39277b97aefd34ffd353f83718c0f7ffcc3f9cdd64371e31a8282e` |
| Web | `sha256:8cdd799e65f3a355b36ee2a209543904c770e26a51277ad4c3db7a0534a9540f` |
| PDF y copiador | Conservan los digests del registro anterior |

**Comprobaciones:** 32 pruebas web y nueve de API; 17 de las pruebas visuales repetidas y aprobadas tras el ajuste de tarjeta única. TypeScript web y build de API, ESLint y control CSS correctos. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40377288506), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/40377288562), CodeQL y Vercel aprobados para la última revisión funcional. Chrome autenticado en la empresa demo: diseño primero, selección de Metalex Plata, tarjeta de placa única con ilustración de 47 × 29 px y cotización exitosa del SVG. No se guardaron órdenes ni presupuestos. Se conserva la pestaña original del usuario; evidencia y archivos de diagnóstico fuera de Git.

**Operación y recuperación:** seis servicios saludables, tamaños y secretos de aplicación conservados; web/API 200, API directa protegida 403 y BFF anónimo 401. 318 migraciones, sin cambios de esquema, seeds ni resets. Imágenes compiladas remotamente con tipos y constructores temporales propios retirados. Producción conserva imágenes y recursos. Fuentes exactas cifradas custodiadas e inventario del copiador actualizado. Copia posterior completada **`2026-10-26T18:40:22.635Z`**: firma, huellas, manifiesto descifrado, fuentes e imágenes comprobados; 33 archivos. **No se repitió restauración SQL completa.**

**Pendientes antes de producción:** el resumen del plan sigue indicando «Pendiente de cálculo» aunque haya precio. En el frente Metalex también se reprodujo un rechazo de nesting por una pieza mayor que el área útil, sin rotación que permita acomodarla; la carga del SVG sí termina. Queda resolver la decisión de placa/división y presentar un mensaje comercial útil, además de la aceptación de Lucas. No se modificaron las políticas productivas ni se dividió automáticamente ese frente.

**Reversión de este bloque:** API/workers a `registry.fly.io/grafoprint-staging-api@sha256:7fa43afbcc0bacea1bcf5bbed0c6cb0a5e4fefc1ab0d528c0e456b55c6d55075`; web a `registry.fly.io/grafoprint-staging-web@sha256:9f25b09a55cf01c082bcfc9f68fdae56fb3d23c9b4a5df74d9bab7dad3354de2` (`5437fc96cc`). Restituir el inventario del copiador, sin borrar ni restaurar datos. Los otros PR abiertos son independientes; no hay PR absorbidos.

## 2026-10-26, 17:14 UTC — Carteles compuestos e importación DXF en staging

Lucas autorizó publicar el [PR #120](https://github.com/studiocamaleon/gdi/pull/120) en staging para hacer pruebas antes de decidir la promoción a producción. Revisión funcional **`5437fc96cc2d90f42a94159dfc5e2f33b4e2d122`**, desde `main` (`4507b64b1`). El commit documental posterior registra esta publicación sin reconstruir imágenes. No se fusionó el PR ni se modificó producción.

Los carteles compuestos permiten cargar un diseño SVG o DXF completo y definir un ancho con alto proporcional. Cada componente recibe esa fuente y calcula con su material y máquina; las opciones CAD por piezas quedan disponibles como alternativa avanzada. El DXF conserva huecos, islas, orientación vertical y cierres casi repetidos. La interpretación CAD que exige conservar recorridos explica por qué no puede dividir una pieza sobredimensionada.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:7fa43afbcc0bacea1bcf5bbed0c6cb0a5e4fefc1ab0d528c0e456b55c6d55075` |
| Web | `sha256:9f25b09a55cf01c082bcfc9f68fdae56fb3d23c9b4a5df74d9bab7dad3354de2` |
| PDF, conservado | `sha256:bdf9ac68ff4e2f440eadaad2da500f15b66640487ea51be3933c5cc73e870194` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo en staging:** sesión normal de una cuenta ficticia, API y worker reales. Ambos formatos se normalizaron con 38 piezas y 13 huecos. Para un ancho final de 170 cm, una placa de 120 × 60 cm requirió una división y devolvió 39 ubicaciones en una placa, usando OpenNest; una placa de 244 × 122 cm conservó las 38 piezas enteras en una placa. Los cuatro trabajos terminaron correctamente. Además, desde Chrome y con la cuenta de demostración se cargaron ambos formatos en el cartel compuesto de Polyfan con acrílico, a 170 cm y Polyfan blanco de 20 mm: los dos devolvieron el mismo precio y habilitaron agregar el producto, sin abrir opciones avanzadas. No equivale a la aceptación comercial del precio por parte de Lucas. No se crearon órdenes ni se guardaron presupuestos. Archivos del diagnóstico y evidencia privada fuera de Git.

**Controles:** 76 pruebas de API y 29 de web aprobadas en local, TypeScript de ambos, lint frontend y control CSS correctos. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/40360692199), [contenedores/tipos y recorrido](https://github.com/studiocamaleon/gdi/actions/runs/40360692037), CodeQL sin alertas abiertas del PR y Vercel aprobados para la revisión funcional. El primer intento de CI falló al descargar una tipografía existente; el reintento completo y la compilación remota pasaron sin modificar fuentes. El último commit documental vuelve a comprobarse antes del merge.

**Operación:** API, ambos workers y web ejecutan la revisión indicada. Seis servicios saludables, tamaños y secretos de aplicación conservados. HTTPS web/API 200, API directa protegida 403 y BFF sin sesión 401. Compilación remota con tipos; constructor temporal propio retirado. Sin migraciones, seeds ni resets, sin builds de producción en la Mac y sin cambios de Docker ni otros proyectos.

**Respaldo:** copia previa verificada, fuentes exactas cifradas custodiadas e inventario actualizado. Copia posterior completada `2026-10-26T17:10:23.996Z`, con firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 33 archivos. Verificación local con las claves bajo custodia. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:6ccd111fb3b890db07307cbbd3a38391b7d668111e9fdd37b761569d552865ae`; web a `registry.fly.io/grafoprint-staging-web@sha256:c047ca8b416ca8b64a7c232cd25cdb783a1d6b900fc1617b92ded479e63434a2` (`f94e85fa82`, #119). Restituir el inventario anterior del copiador. No revertir esquema ni borrar datos. Vuelven la importación previa y el editor de piezas del compuesto.

**Incidencia de interfaz:** después de cotizar correctamente el compuesto, el resumen «Plan de fabricación» sigue mostrando «Pendiente de cálculo» y no permite revisar desde ese bloque los layouts por material. Queda registrado para corregir y verificar antes de producción.

**Pendiente:** corregir esa presentación del plan y obtener la aceptación de Lucas del recorrido de cotización simple y compuesto con ambos formatos, incluyendo un frente Metalex y sus máquinas. Producción y merge quedan para después de esa validación. No hay PR absorbidos; los restantes trabajos son independientes.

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

**Respaldo:** fuentes exactas cifradas, inventario actualizado y copia posterior completada `2026-10-23T14:08:23.937Z`. Firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 33 archivos. Custodia y descarga cifradas mediante el copiador existente; verificación local sin transferir claves privadas al servidor. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:ce102c1db524ad8ed169f0ae33ade0142896590930b7c60f08f820f5f4c51b91`; web a `registry.fly.io/grafoprint-staging-web@sha256:784542e77ef1b1b56183b251ba390fb6fa5cfb00f65212a426da8a557050fc4b`; PDF a `registry.fly.io/grafoprint-staging-pdf@sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92`. Restituir el inventario del copiador; no revertir esquema ni borrar datos. La reversión vuelve a limitar la edición/importación vectorial a 30 diseños y puede impedir operar colecciones mayores ya guardadas.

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

**Pruebas:** 92 de API y seis del formulario aprobadas en local, incluida integración con base para vincular → OT → presupuesto → desvincular y conservar atribución histórica. Tipos del formulario y lint aprobados. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39603999242), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39603999115), análisis y check CodeQL sin alertas abiertas del PR y Vercel aprobados para el candidato. El último commit documental se comprueba nuevamente antes del merge. Marketing/Grafo3D y sus configuraciones no cambian.

**Operación:** compilación remota y promoción de los mismos manifiestos por digest, sin reconstruir entre entornos. Revisión comprobada en API, ambos workers y web; seis servicios saludables, HTTPS web/API 200, API directa protegida 403 y BFF sin sesión 401. Recursos, regiones y secretos de aplicación conservados. Configuración fiscal automática de producción comprobada entre API y worker; staging conserva su proveedor manual y no valida ARCA. No se emitieron comprobantes ni se hizo una consulta fiscal real. Constructor temporal propio retirado; Docker y otros proyectos locales intactos.

**Datos:** 318 migraciones completas, checksums intactos y ninguna pendiente. Sin migraciones, seeds ni resets. Las comprobaciones de producción fueron de sólo lectura. Evidencia detallada, nombres e identificadores privados permanecen fuera de Git.

**Respaldo:** fuentes cifradas custodiadas e inventario actualizado. Copia posterior completada `2026-10-21T16:41:39.756Z`, con firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 31 archivos. La custodia y descarga cifradas usaron el copiador existente; firma y descifrado se verificaron localmente, sin transferir claves privadas al servidor. **No se repitió una restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:ac048e8ce0996df59e8ec6c253a4630abed180bee14ca202367e8d251d3e0925`; web a `registry.fly.io/grafoprint-staging-web@sha256:e7f96c433a8538f0c927026af93b2a10bae976ae6528aae67b6765a64b8c9207` (`92b49288c7`, #117). Restituir el inventario del copiador; no revertir esquema ni borrar datos. Se pierde el nuevo control de vinculación, pero las asociaciones y atribuciones ya guardadas permanecen.

El cierre integra #118 en `main` conservando la revisión funcional y este registro. Se consultan otra vez los PR abiertos; no se cierran propuestas independientes ni se borran sus ramas o carpetas.

## 2026-10-20, 23:13 UTC — Refilado condicionado al estado de Troquelado

Lucas autorizó publicar y probar en staging el [PR #117](https://github.com/studiocamaleon/gdi/pull/117) y, si funcionaban las condiciones activo e inactivo, promoverlo a producción. Rama independiente desde `main` (`9683c9c2d`), sin incorporar el PR #116 de WhatsApp ni dependencias automáticas. Revisión funcional **`92b49288c7df43d801c964a82647947801fce316`**; el commit documental posterior registra esta publicación sin reconstruir imágenes.

El selector «Estado de otro paso» incluye los pasos base y los extras de la misma alternativa, con sus nombres y orden visibles. La API valida referencias y ciclos sobre esa misma secuencia; rechaza retirar un extra todavía referenciado. Duplicar producto o alternativa conserva extras y remapea sus condiciones.

| Servicio | Digest ejecutado |
| --- | --- |
| API / worker / worker-pdf | `sha256:ac048e8ce0996df59e8ec6c253a4630abed180bee14ca202367e8d251d3e0925` |
| Web | `sha256:e7f96c433a8538f0c927026af93b2a10bae976ae6528aae67b6765a64b8c9207` |
| PDF, conservado | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Ensayo:** producto y empresa ficticios, con Refilado y Troquelado como extras; Troquelado aparece después de Refilado para probar también referencias a pasos posteriores. Desde Chrome se guardó primero «Troquelado es Activo» y luego «Troquelado es Inactivo». Ambas guardaron correctamente; tras recargar se comprobó la persistencia. Las cuatro cotizaciones HTTP usaron la configuración guardada por la interfaz:

| Condición de Refilado | Troquelado seleccionado | Refilado se ejecuta | Minutos / costo de Refilado |
| --- | --- | --- | --- |
| Activo | No | No | 0 / 0 |
| Activo | Sí | Sí | 10 / 166,67 |
| Inactivo | No | Sí | 10 / 166,67 |
| Inactivo | Sí | No | 0 / 0 |

Los importes son del centro ficticio del ensayo, no tarifas reales. No se crearon OT, cobros ni facturas. Las notificaciones de la empresa ficticia continuaron pausadas. La cotización no se guardó como documento comercial.

**Validación:** 58 pruebas de API y 55 de frontend, comprobación de tipos y prueba de regresión del selector que fallaba con el código anterior. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39509911000), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/39509910907), análisis y check CodeQL sin alertas abiertas del PR y Vercel aprobados. El registro documental final vuelve a pasar CI antes del merge. Marketing/Grafo3D y sus configuraciones no cambian.

**Operación:** compilaciones remotas con tipos, sin builds de producción ni cambios de Docker en la Mac. Revisión comprobada en API, web y ambos workers; seis servicios saludables, recursos y secretos conservados. Constructor remoto propio retirado al finalizar la publicación. Web/API 200, API directa protegida 403 y BFF sin sesión 401. Se conservan login y permisos, el acceso sin Basic de staging y la configuración de WhatsApp. Base con 318 migraciones completas, checksums intactos y ninguna pendiente; sin migraciones, seeds ni resets.

**Respaldo:** fuentes cifradas custodiadas e inventario actualizado. Copia posterior completada `2026-10-20T23:12:18.317Z`, con firma, huellas y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 31 archivos. Ante cortes de conexión B2 desde la Mac, la descarga cifrada y custodia se hicieron mediante el copiador existente; la firma y el descifrado se comprobaron localmente con las claves bajo custodia, sin transferirlas al servidor. No se cambiaron permisos, retención ni cifrado. **No se repitió una restauración SQL completa.** Evidencia detallada, accesos e identificadores privados fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:a5b602b6d201b19824a49a2ecf8f1a878231d1b90b9da0c44e458fe037d61e30`; web a `registry.fly.io/grafoprint-staging-web@sha256:c48f6b7fe2776537f7443ee1c780166ce83cc79a2d5a2067e1373b9bd7582732` (revisión `e5244c3c7`, #115). Restituir el inventario del copiador; no revertir esquema ni borrar datos. La reversión vuelve a ocultar los extras en el selector y puede impedir guardar condiciones que ya los referencien.
## 2026-10-20, 22:00 UTC — Vuelta a sandbox sin conectar un número propio

El titular decidió no usar un número propio para el ensayo. La lectura previa comprobó dos intentos `COEXISTENCIA` en estado `CANCELADA`, sin verificación ni token retenido, y cero vínculos, altas, conversaciones, mensajes y envíos en la empresa usada para preparar la conexión. No fue necesario borrar registros ni revocar un número.

API y worker restauraron `META_CONEXION_MODO=sandbox` y la lista privada original de la empresa del ensayo del 17/10. Se conservan la revisión funcional `e5244c3c756b93382c14e2a82538b6165e37aeae`, las imágenes, los recursos y las demás variables. Coexistencia queda deshabilitada. Las cinco suscripciones de la app al callback de staging permanecen configuradas; no implican por sí solas una autorización de un número real. No se modificaron producción ni el canal independiente de prueba.

El sandbox permite repetir autorización, retorno y verificación, pero su número no intercambia mensajes. El número de prueba de Cloud API es una alternativa distinta para mensajería y requiere un destinatario real autorizado; no conecta ese destinatario a Grafo ni importa su historial. Ese canal necesita renovar su credencial antes de otro ensayo. Si no se utiliza ningún teléfono real, las pruebas de conversaciones deben ser simuladas y no acreditan mensajería real ni coexistencia. No se realizó un nuevo intercambio de mensajes ni se pidió al titular conectar su teléfono.

Referencias verificadas en la documentación oficial: [limitaciones del sandbox](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview#sandbox-account-limitations) y [prueba de Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started).

## 2026-10-20, 20:28 UTC — Preparación del ensayo real de coexistencia de WhatsApp

El titular pidió retomar Embedded Signup en staging y confirmó que el teléfono de prueba ya usa WhatsApp Business. Se habilitó el modo `coexistencia` exclusivamente para una empresa ficticia existente, con notificaciones automáticas pausadas. La autorización sandbox del 17/10 se conserva como antecedente; no demuestra intercambio de mensajes ni importación de un número real.

**Configuración comprobada:** API y worker principal cambiaron sólo `META_CONEXION_MODO` y la lista privada `META_CONEXION_TENANT_IDS`. Recepción, lectura, envíos y configuración del canal independiente de prueba mantienen sus valores anteriores. La empresa inició con cero vínculos, autorizaciones, altas, conversaciones, mensajes y envíos de Inbox. Los recuentos de otras empresas no cambiaron durante la preparación. Credenciales e identificadores privados permanecen fuera de Git.

La suscripción de la app Meta conservó el callback `https://api-staging.grafoprint.com.ar/api/webhooks/whatsapp` y el campo `messages`. Se incorporaron `account_update`, `history`, `smb_app_state_sync` y `smb_message_echoes`; una lectura posterior de Graph confirmó la suscripción activa y los cinco campos. No se suscribió todavía una WABA real ni se concedieron permisos sobre un número por esta operación.

**Versión conservada:** API y worker ejecutan `e5244c3c756b93382c14e2a82538b6165e37aeae`, imagen `sha256:a5b602b6d201b19824a49a2ecf8f1a878231d1b90b9da0c44e458fe037d61e30`. Sin builds, migraciones, seeds, resets ni cambios de recursos. Salud HTTPS de API 200; configuración de ambos procesos verificada. Web, worker PDF, Gotenberg, copiador y producción no se modificaron.

**Recorrido y límite actual:** Chrome mostró «Conectar WhatsApp» habilitado para la empresa de ensayo. Se preparó el intento y «Continuar con Meta» abrió el popup. La política de seguridad del navegador impidió al agente leer esa ventana; se solicitó al titular completar allí el registro. Al cierre de esta preparación todavía no están comprobados el retorno, la creación del vínculo, las solicitudes de contactos/historial, los eventos de coexistencia ni un intercambio de mensajes. No presentar esta preparación como una integración terminada. El historial sólo debe compartirse mediante la elección del titular en Meta.

**Reversión:** antes de una autorización real completada, restaurar en API y worker el modo `sandbox` y su lista privada anterior, conservando todos los registros. Para detener nuevas altas y el avance del worker de alta, vaciar modo y lista en ambos servicios. Esto no revoca permisos en Meta ni desconecta por sí solo un vínculo ya autorizado. Si el titular completó el alta, comprobar primero su estado y acordar el cierre del canal; no borrar datos ni retirar suscripciones que ya use otra cuenta. El callback y el inventario anterior de suscripciones están custodiados fuera de Git. No se realizó una nueva restauración ni comprobación de respaldos en esta preparación.

Referencia: [incorporación de usuarios de WhatsApp Business](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users), consultada el 20/10/2026; [recorrido y límites de Grafo](../../docs/meta-conexion-empresas.md).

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

**Respaldo:** fuentes exactas cifradas y custodiadas, inventario actualizado y copia posterior completada `2026-10-20T19:10:42.521Z`. Firma, huella y descifrado del manifiesto comprobados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 31 archivos. **No se repitió una restauración SQL completa.** Claves, identificadores privados y evidencia detallada permanecen fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:6d45001a28a9155b28cea0fded75aa4e0dfdf645abe1e7f4841561f0347ed483`; web a `registry.fly.io/grafoprint-staging-web@sha256:fa218c19a013a7f2b3b275cf1b170279ce34ec647740afc42ffe1d736f2aabed` (revisión `c98872af8`, #114). Restituir el inventario del copiador; no requiere revertir esquema ni borrar registros. Esa reversión reintroduce las diferencias de unidades y mantiene tarjetas listas en TV.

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

**Respaldo:** fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior completada `2026-10-20T17:30:32.348Z`: firma, huella y manifiesto descifrado verificados; revisión, fuentes e imágenes coincidentes, 318 migraciones y 31 archivos. Las copias horarias de las 16:00 UTC fallaron antes de esta publicación; el ciclo siguiente volvió a completar ambos entornos y se verificaron copias recientes antes del despliegue. No se cambió la configuración para superar ese fallo. **No se repitió restauración SQL completa.** Evidencias y claves fuera de Git.

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:64c308ad713c1716d4038be83e939205c5de7c8a711703df6ea7cb04aab5d910`; web a `registry.fly.io/grafoprint-staging-web@sha256:080067d3ced86b030ce39252399fbd41c7c94c99a0ecc6f51cfd8d03392f0151` (revisión anterior `6ee6dee98`). Restituir también el inventario del copiador. No hay esquema que revertir ni datos que borrar; volver a esas imágenes reintroduce la clasificación errónea de TV.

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

**Respaldo:** fuentes exactas cifradas y custodiadas; inventario del copiador actualizado a las imágenes activas. Copia posterior completada `2026-10-20T05:08:12.602Z`: firma válida, huella y manifiesto descifrado, revisión/fuentes/imágenes comprobadas, 318 migraciones y 30 archivos. Evidencia detallada y accesos fuera de Git. El comprobante de staging precede a la última OT ficticia y su PDF; las copias horarias siguientes recogerán esa prueba. **No se repitió restauración SQL completa.**

**Reversión:** API y ambos workers a `registry.fly.io/grafoprint-staging-api@sha256:6e7be8e9d5a8be85202b54cfcaa85c5e530b752ad27e5a130a35177ddf3158b1`; web a `registry.fly.io/grafoprint-staging-web@sha256:df20e36fa86014960930bd1c08d4109d8ae386ad1edcd021f5d0649482c8e96b`. Conservar la tabla de pantallas, los recibos y su unicidad por empresa; no borrar datos ni revertir el esquema para deshacer imágenes. Revisar compatibilidad antes de volver al código anterior y restituir el inventario del copiador. Esa reversión vuelve a introducir los comportamientos corregidos. PDF y copiador conservan sus imágenes.

La integración final de #113 conserva todas las fuentes del lote. Los PR absorbidos se fusionan o cierran por inclusión comprobada; el estado final se registra en el PR integrador. No se eliminan worktrees que utiliza el desarrollo local.

## 2026-10-19, 21:01 UTC — Staging sin contraseña HTTP Basic adicional

Pedido explícito de Lucas para facilitar la prueba del Raspberry. [PR #111](https://github.com/studiocamaleon/gdi/pull/111), dependiente de #110: rama creada desde `origin/main` actualizado, incorporando el lote desplegado; base temporal `codex/lote-produccion-staging`. Al resolver la dependencia, ajustar la base a `main`. No se modificó el PR #110 listo para revisión ni se fusionaron propuestas.

**Sólo web actualizada:** fuentes `34b206698a91dfda6b1288a386b3fbf437b309eb`, imagen `registry.fly.io/grafoprint-staging-web@sha256:df20e36fa86014960930bd1c08d4109d8ae386ad1edcd021f5d0649482c8e96b`. API y ambos workers conservan `acb576be008205570c906dd0545c30a41b027823` y `sha256:6e7be8e9d5a8be85202b54cfcaa85c5e530b752ad27e5a130a35177ddf3158b1`. PDF y copiador conservan sus imágenes. Sin migraciones, cambios de esquema, seeds ni resets; el manifiesto del respaldo registra 318 migraciones.

`STAGING_BASIC_AUTH_ENABLED=false` quita únicamente la contraseña de entrada. `STAGING_PRIVATE=true` permanece activo para autenticar web→API, validar el origen y conservar las cabeceras privadas/noindex. Se mantienen la sesión y los permisos de Grafo y la credencial de cada TV. Las credenciales Basic existentes se conservan para poder reactivar ese control; ninguna huella de los secretos de API, workers y web cambió.

**Comprobaciones:** seis regresiones reprodujeron el bloqueo antes del cambio; luego pasaron 93 pruebas locales de acceso, origen, proxy, sesión, BFF y pantalla, además de ESLint y diff. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/39320376447), [contenedores/tipos/migraciones/login](https://github.com/studiocamaleon/gdi/actions/runs/39320376397) y Vercel aprobados para las fuentes desplegadas. El commit de registro incorpora las suites de acceso/origen/sesión/BFF al CI HTTP; no cambia el código de las imágenes. Compilación remota con tipos, sin builds de producción ni reinicios de Docker en la Mac.

Ensayo real con clientes HTTP nuevos **sin encabezado Basic**: login y `/pantalla/produccion` responden 200; la gestión sin sesión redirige al login. BFF sin sesión y datos de TV sin vincular devuelven 401 sin desafío Basic. API directa rechaza con 403; escrituras sin Origin o con origen ajeno rechazan con 403. Robots y noindex/no-store se conservan. Una cuenta administradora ficticia pudo iniciar sesión, vincular una TV temporal, consultar entregas y revocarla; la lectura posterior se rechazó. La TV no pudo usar la sesión de usuario. Se revocó sólo ese dispositivo de ensayo; no se revocaron otras TVs ni se modificaron datos comerciales.

Los seis servicios de staging están iniciados y saludables con sus tamaños anteriores. Las seis imágenes y recursos de producción coinciden con el inventario previo; `main` permanece sin cambios. Constructor remoto propio retirado tras la compilación. El Raspberry físico y la aceptación del lote #110 siguen pendientes.

**Recuperación:** fuentes cifradas y custodiadas, inventario mixto del copiador actualizado. Copia `9ae3d996-6ca3-476b-a06d-b80817794b33`, completada `2026-10-19T21:00:25.427Z`: firma válida, manifiesto descifrado y referencias exactas de fuentes/imágenes, 318 migraciones, 30 archivos y 9 fuentes. La clave privada se usó sólo en la Mac. **No se repitió restauración SQL completa.**

**Reversión:** volver a `STAGING_BASIC_AUTH_ENABLED=true` y publicar la misma imagen web; `STAGING_PRIVATE` debe seguir en `true`. Alternativamente, restaurar sólo la web anterior `sha256:7f0e0acfdd0cd9ed87ef7e68b5186eb273ad616e34b5023b71580dbd90c82966`. Conservar datos y vinculación de TVs, y ajustar el inventario del copiador a las versiones reales. No implica publicar producción.

## 2026-10-19, 19:55 UTC — Lote de producción, cobros y reportes

Lucas autorizó reunir los cambios locales y probarlos juntos **sólo en staging**, antes de decidir producción. [PR integrador #110](https://github.com/studiocamaleon/gdi/pull/110), creado desde `origin/main` (`5b1ee5c0e`), conserva los commits de #106 (TV), #107 (cobros/edición de OT), #108 (períodos de reportes), #109 (En espera colapsado) y el registro del sandbox #104. Las propuestas de dependencias quedan fuera. **No se fusionó `main` ni se publicó producción.** Los PR fuente siguen abiertos hasta la aceptación e integración del lote.

**Revisión funcional ejecutada:** `acb576be008205570c906dd0545c30a41b027823`. Pasaron 108 pruebas locales del conjunto en ocho archivos. [CI HTTP, permisos y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/39309712375), [contenedores, tipos, migraciones y login](https://github.com/studiocamaleon/gdi/actions/runs/39309712582), [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/39309702095) y Vercel aprobados antes del despliegue; cero alertas CodeQL abiertas del PR. Las imágenes backend y web se compilaron remotamente con tipos. El commit documental posterior registra estos resultados sin reconstruir imágenes.

| Servicio | Revisión de fuentes | Digest |
| --- | --- | --- |
| API / worker / worker-pdf | `acb576be008205570c906dd0545c30a41b027823` | `sha256:6e7be8e9d5a8be85202b54cfcaa85c5e530b752ad27e5a130a35177ddf3158b1` |
| Web | `acb576be008205570c906dd0545c30a41b027823` | `sha256:7f0e0acfdd0cd9ed87ef7e68b5186eb273ad616e34b5023b71580dbd90c82966` |
| PDF, conservado | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, conservado | Imagen previa | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Migraciones:** `20261019120000_pantallas_produccion` y `20261019160000_recibos_numero_por_empresa`; 318 completas, ninguna pendiente y checksums previos intactos. Rol de ejecución actualizado mediante el procedimiento existente. Sin seeds, resets ni borrados. Las seis tablas de control conservaron sus recuentos y huellas tras migrar; al finalizar el ensayo también coinciden al excluir los datos ficticios nuevos.

**Ensayo HTTP y de navegador en la empresa aislada «Ensayo del lote · Staging»:**

- Vendedor con cuentas restringidas sólo a su caja de efectivo: Banco aparece para cobrar, sin permitir operar Tesorería. Transferencia a efectivo rechazada (400), caja no asignada rechazada (403), Tesorería denegada (403). Débito y crédito de $1.000 cada uno registrados a Banco; reintentos devuelven el mismo cobro.
- El formulario comienza sin medio elegido y con registro deshabilitado. Transferencia de $5.000: confirmación muestra monto, medio, banco, fecha y referencia. Abrirla no genera movimientos; «Volver a corregir» conserva los datos. Confirmar registra una sola vez. Resultado: tres cobros, $7.000 cobrados y tres recibos PDF accesibles para el vendedor. Las tarjetas conservan su circuito de acreditación pendiente.
- OT en producción, sin facturar: vinilo pendiente de $20.000 reemplazado por PVC de $30.000; agregado otro PVC de $30.000. Total final $70.000, tres productos, estado producción conservado. El banner iniciado mantiene exactamente su ID, paso, estado e inicio; no ofrece edición ni eliminación en la interfaz. El intento directo de modificarlo devuelve 409.
- Operación diaria: «En espera» aparece colapsado, admite expansión manual y vuelve a colapsarse al recargar. «Con retraso» permanece expandido.
- Reportes: Hoy = 19/10/2026; Esta semana = lunes 19 a domingo 25/10/2026, usando la zona de la empresa. Cambiar de Resumen ejecutivo a Comercial conserva el período en la URL y en pantalla. Los nueve reportes comparten el selector comprobado en CI/local.
- TV: vinculación por código desde Pantallas; 17 entregas (7 atrasadas, 10 de hoy, 4 listas para entregar), ordenadas por atraso. Rotación observada entre páginas de nueve cada diez segundos, pausa sin avance y recarga conservando la autorización. Revocar elimina las entregas en la siguiente consulta. Nueva vinculación comprobada y demo disponible. En staging, Chrome volvió a solicitar HTTP Basic después de revocar; los intentos de nuevo código vencieron mientras ese diálogo estaba pendiente. Completar la protección existente permitió generar y vincular otro código, sin cambiar el código ni reducir controles.

Los datos y cuentas son ficticios, con notificaciones pausadas y sin números ni integraciones. Cero envíos Inbox/WhatsApp del ensayo. Se conservaron las empresas demo y sandbox anteriores. La empresa, sus dos usuarios y la TV demo quedan disponibles para la aceptación de Lucas; sus accesos privados y capturas permanecen fuera de Git. Retirar esa muestra al cerrar el ensayo, conservando su auditoría. **Pendiente:** aceptación del lote y prueba en el Raspberry/TV físico; la adaptación vertical/horizontal se había comprobado en local. No se ensayó un número real de WhatsApp.

Seis servicios de staging iniciados y saludables, tamaños originales; revisión comprobada en API, ambos workers y web. HTTPS de API/web 200, accesos anónimos protegidos. Huellas de todos los secretos de API, workers y web sin cambios, incluida la configuración de Meta. Las seis imágenes y los recursos de producción coinciden con el inventario previo. Constructor temporal de este lote retirado; desarrollo local conservado.

**Respaldo:** fuentes exactas cifradas y custodiadas, inventario del copiador actualizado. Copia posterior `b24d9150-223f-4670-99a0-a4fff7d45605`, completada `2026-10-19T19:52:27.749Z`: firma válida, manifiesto descifrado, revisión e imágenes exactas, 318 migraciones, 30 archivos y ocho fuentes. El comprobante y manifiesto cifrado se descargaron desde el copiador y se verificaron localmente con la clave de custodia; la clave privada no salió de la Mac. **No se repitió restauración SQL completa.**

**Reversión:** API y ambos workers al digest previo `sha256:d44ec43ed9d170772251409e2d548a68f8d4d73d7b4e45ebefe95ff99c6eb11b` (`2a65d4c26`); web a `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a` (`fc6277ff7`). Conservar configuración, PDF, datos y el esquema posterior a las migraciones. No restaurar el índice global de recibos: las empresas pueden compartir numeración. Restituir el inventario compatible del copiador y custodiar cualquier revisión de corrección. Producción requerirá una autorización posterior y la promoción de estas mismas imágenes verificadas.

## 2026-10-17, 20:36 UTC — Autorización real con el sandbox de Meta

Ensayo autorizado por el titular, realizado desde Chrome y el Inbox de staging. Meta confirmó el estado de Tech Provider y la creación de su cuenta sandbox. Se autorizó exclusivamente `https://staging.grafoprint.com.ar` para el SDK de JavaScript; el titular confirmó ese cambio, las condiciones presentadas por Meta y el acceso final a los activos del sandbox.

**Resultado:** un único intento `SANDBOX`, creado a las 20:32:50 UTC, canjeado a las 20:36:46 UTC y `VERIFICADA` a las **20:36:48 UTC / 17:36:48 Argentina**. La interfaz mostró «Autorización de prueba verificada». El servidor canjeó el código y comprobó la aplicación, los permisos y la cuenta configurada mediante Graph; terminó sin código de fallo y retiró el token cifrado del intento.

Se creó **Ensayo Meta Sandbox — Staging**, una empresa ficticia separada, con suscripción manual y acceso del administrador de ensayo existente. Se seleccionaron únicamente el número de prueba de Sandbox Business y Sandbox Messaging Account. El perfil de ensayo utilizó `example.com`; no se conectaron números ni cuentas de clientes.

**Configuración:** API y worker principal conservan sus imágenes y reciben `META_CONEXION_MODO=sandbox`, la lista limitada a esa empresa y los identificadores de configuración y sandbox en el almacén de secretos de Fly. Los identificadores privados y las capturas permanecen fuera de Git. La autorización no habilita coexistencia para otras empresas. El worker mantiene la limpieza de intentos vencidos.

| Componente | Fuente conservada | Digest conservado |
| --- | --- | --- |
| API / worker principal | `2a65d4c26350ce53a250ab356fb098666855befd` | `sha256:d44ec43ed9d170772251409e2d548a68f8d4d73d7b4e45ebefe95ff99c6eb11b` |
| Web | `fc6277ff7013053d638e26b6cd4c11dbaa8d6890` | `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a` |

Actualización de configuración sobre las máquinas existentes, sin builds, cambios de tamaños, migraciones, seeds ni resets. La API pasó su control de salud tras reiniciar; el worker volvió a `started`. Durante el reinicio de la API, una navegación mostró el error recuperable de carga de vista; recargar después de recuperar la salud permitió continuar con la misma sesión. Worker PDF, Gotenberg, copiador y producción no se modificaron.

**Conservación comprobada:** recuentos y SHA-256 de las seis tablas de Meta/Inbox de la demo anterior coinciden antes y después: un vínculo, cero autorizaciones, una conversación, 31 mensajes, 16 envíos y 12 adjuntos. La empresa sandbox terminó con cero vínculos operativos, altas de sincronización, conversaciones, mensajes y envíos. No se conservó el token temporal ni se solicitó historial. La creación de empresa y la autorización fueron comprobaciones sobre el código ya publicado; este cambio documental no modifica la aplicación.

**Límites:** acredita el registro insertado real, el retorno al navegador y la verificación del servidor. El sandbox de Meta dura 30 días y no intercambia mensajes; no acredita coexistencia, historial ni mensajería de un número propio. La conexión sandbox queda habilitada sólo para la empresa ficticia indicada. Para apagarla, vaciar `META_CONEXION_MODO` y `META_CONEXION_TENANT_IDS` en API y worker principal, conservando los datos del ensayo. No borrar el sandbox ni revocar permisos de otras cuentas como parte de esa reversión. Esta operación no incluyó una restauración ni una verificación nueva de respaldos.

Referencias: [cuentas sandbox de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview#sandbox-accounts) y [recorrido de Grafo](../../docs/meta-conexion-empresas.md).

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

Antes de publicar se encontró el host de la API inaccesible y el worker detenido. El despliegue reemplazó la máquina sin estado de la API y se inició el worker existente, conservando imagen, red y recursos previstos. La salud y el recorrido se comprobaron después de recuperar ambos servicios.

**Respaldo:** fuentes exactas cifradas y custodiadas e inventario actualizado. Copia posterior `b9191c83-d635-4379-8521-dbe65e08f193`, completada `2026-10-16T23:08:06.185Z`: firma válida, manifiesto descifrado, revisión e imágenes comprobadas, 316 migraciones, 27 archivos y 8 fuentes. **No se repitió restauración SQL completa.**

Reversión: API y ambos workers al digest anterior `sha256:59e1a73beb04a9a68953345628ec7e7a04c24fd20250381247ce8ffa3cd211bc` (`9d2cf372a`), en el registro de su entorno; restituir también el inventario previo del copiador. No hay esquema que revertir ni datos que borrar. El merge final de #103 conserva la revisión funcional; los commits posteriores sólo registran la publicación.

## 2026-10-15, 20:22 UTC — Avisos WATI sin reenvío ambiguo y lote aceptado

El titular aceptó el lote #101 y autorizó publicarlo junto con la corrección de avisos duplicados. [PR integrador #102](https://github.com/studiocamaleon/gdi/pull/102), que conserva los commits de #101, #100, #99, #98, #97, #94, #93 y #92. Las propuestas automáticas de dependencias siguen fuera.

API y ambos workers ejecutan `9d2cf372a96037fe7e92cd2fe637409c8e69bee7`, digest `sha256:59e1a73beb04a9a68953345628ec7e7a04c24fd20250381247ce8ffa3cd211bc`. Web y PDF conservan las imágenes comprobadas del lote anterior: revisión `fc6277ff7013053d638e26b6cd4c11dbaa8d6890`, web `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a`, PDF `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92`. Se comprobó que sus fuentes no cambiaron. Compilación backend remota; constructor temporal retirado.

**Diagnóstico y corrección:** WATI confirmó tres pares duplicados en consultas de sólo lectura. Grafo conservaba una fila por aviso y dos intentos, sin reintentos manuales. Los cuerpos HTTP originales no estaban disponibles: se corrigió el camino reproducible que consideraba un 200 ambiguo o contradictorio como rechazo seguro y volvía a enviar. Ahora preserva el identificador del destinatario y consulta la entrega; una respuesta incierta no genera otro POST. Ver [detalle técnico y límites](../../docs/notificaciones-whatsapp-catalogo.md#corrección-de-duplicados--15102026).

**Pruebas:** 114 casos locales de avisos/concurrencia/permisos/extensión; nueve regresiones fallaron antes del cambio. Después de integrar el lote, 58 casos de avisos, permisos de vendedor y LIQ pasaron juntos. [CI HTTP y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/38799483302), [contenedores, tipos, migraciones y login](https://github.com/studiocamaleon/gdi/actions/runs/38799483160), CodeQL sin alertas abiertas del PR y Vercel aprobados.

En los servicios realmente compilados de staging se ejecutaron tres casos: respuesta contradictoria con ID, respuesta negativa sin ID y corte después de aceptar el envío. Cada caso mantuvo un solo intento, incluso al reiniciar el despachador; el seguimiento recuperó el ID y confirmó entrega. **Tres POST simulados, cero mensajes externos.** Empresa ficticia dentro de una transacción revertida; se comprobó su ausencia y la conservación de recuentos/huellas de las seis tablas de control. Las pruebas visuales de vendedor, LIQ y copiado del registro anterior siguen siendo aplicables y fueron aceptadas por el titular.

Seis servicios saludables, tamaños originales, HTTPS 200 y rechazos anónimos 403/401. 316 migraciones completas y checksums intactos, ninguna nueva. Fuentes cifradas e inventario del copiador actualizados. Copia posterior `7528459d-4070-4e66-89f3-9e579846bed1`, completada `2026-10-15T20:22:07.927Z`: firma y manifiesto descifrado comprobados, revisión y cuatro imágenes exactas, 27 archivos y ocho fuentes. No se repitió restauración SQL completa.

**Reversión de esta corrección:** API y ambos workers a la imagen `fc6277ff7` registrada en la entrada anterior; web, PDF y datos se conservan. Actualizar también el inventario del copiador. La promoción y el cierre del conjunto se registran en [producción](../produccion/VALIDACION.md).


## 2026-10-15 — Cobros y entregas del vendedor; acreditación por LIQ

[PR #101](https://github.com/studiocamaleon/gdi/pull/101), dependiente de #100. La rama incorpora #100 y conserva #99/#97/#98 y #94/#92/#93. Publicación autorizada sólo en staging. Producción, aceptación e integración pendientes. Las seis propuestas automáticas de dependencias quedan fuera.

**Revisión funcional:** `fc6277ff7013053d638e26b6cd4c11dbaa8d6890`. [CI de permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38785828170), [contenedores, tipos, migraciones, login y PDF](https://github.com/studiocamaleon/gdi/actions/runs/38785828423) y comprobación de PR aprobados antes del despliegue. Tras incorporar el lote previo pasaron 84 regresiones locales: 42 API y 42 interfaz.

El bloqueo de Chromium provenía de un paquete retirado del repositorio de seguridad de Debian. Se actualizó el pin de `155.0.8059.39` a `155.0.8059.79`, manteniendo la base por digest, el usuario sin privilegios y el aislamiento. CI compiló el PDF; después falló transitoriamente una descarga de `age` con HTTP 504. El reintento de la misma revisión pasó. Compilación de imágenes en Fly, sin compilar producción en la Mac ni aumentar recursos.

**Cambios:** gestionar órdenes comerciales permite entregar; consultar órdenes permite escanear. La reversión continúa reservada a Producción. El cobro exige su propio permiso y una cuenta autorizada de la moneda correcta. La entrega rápida evita un destino predeterminado no asignado al vendedor, informa errores al cargar catálogos y usa la fecha local de la empresa. La transacción de entrega admite 20 segundos; si vence después de cobrar, lo comunica para evitar volver a registrar el pago. El antecedente observado en Sentry fue `P2028`, sin información suficiente para atribuirlo a un vendedor concreto.

Tesorería permite seleccionar hasta 50 cobros, revisar sus comisiones y retenciones y acreditarlos con una fecha y LIQ comunes. La operación es atómica y un reintento idéntico conserva un único movimiento por cobro. Una LIQ distinta provoca conflicto. Se conservan los límites por empresa, permisos y cuentas; los cheques mantienen su circuito separado.

**Ensayo de staging:** empresa y usuarios ficticios exclusivos, sin integraciones ni envíos. El vendedor accedió con su rol y cuentas restringidas. Se rechazó una caja no asignada (403); dos pagos electrónicos de $10.000/$20.000 se registraron una sola vez aun repitiendo sus solicitudes. Datos preexistentes preservados; el ensayo conserva su propia auditoría.

**Navegador Chrome:** la acción de entrega apareció para el vendedor. «Cobrar $12.000 y entregar 1 producto» dejó la OT entregada, con un cobro y saldo cero; el formulario ya no permite otro pago. Se usó una cuenta autorizada aunque el destino predeterminado del método no estaba asignado al vendedor. Administración seleccionó los dos pendientes y los acreditó con `LIQ-QA-20261015`, fecha 15/10. El extracto mostró exactamente dos entradas conciliadas con esa referencia: $9.879 y $19.758. Sin errores ni advertencias de consola en los recorridos finales. Capturas privadas conservadas.

**Confirmación HTTP y PostgreSQL:** OT entregada y cobrada al 100%; pago extra rechazado (400), vendedor sin permiso de acreditación rechazado (403), reintento de la misma LIQ sin duplicados y otra referencia rechazada (409). En total: tres cobros, tres movimientos, saldo $41.637 ($12.000 del mostrador más $29.637 de la LIQ), tres recibos PDF y cero envíos de WhatsApp. Las dos cuentas de usuario ficticias y su empresa se desactivaron al terminar, revocando sesiones y conservando los registros. El navegador quedó en el acceso normal.

| Componente | Revisión / digest |
| --- | --- |
| API / worker / worker-pdf | `fc6277ff7` · `sha256:10ee2842c4d20dc1357363182510d6344eec12c6be25609b6ded288e9aa70785` |
| Web | `fc6277ff7` · `sha256:08a10da0a3bc7cb0be50824a6c55b48be32906b4d6fbc0dabcb730499941e62a` |
| Gotenberg / Chromium | `fc6277ff7` · `sha256:ba8741f852324cc52fc1a7e3cde1d0c4910a5abedc790894ea00962933dfcb92` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Operación:** API, ambos workers y web confirman `GRAFO_RELEASE=fc6277ff7013053d638e26b6cd4c11dbaa8d6890`. Chromium informa `155.0.8059.79` y generó un PDF real por la red privada. Seis máquinas saludables, mismos tamaños, 316 migraciones y ninguna nueva. Salud HTTPS 200/200, acceso anónimo rechazado 403/401. Los IDs y cantidades previos de empresas, usuarios, Inbox y archivos se conservaron, excluyendo las altas de la empresa QA. Las seis imágenes y tamaños de producción permanecen sin cambios. Se retiró únicamente el constructor remoto creado para este despliegue.

Fuentes cifradas e inventario del copiador actualizados. Copia posterior `78c72a2e-5d65-4ea8-ac3f-8513d2539d96`, completada `2026-10-15T19:17:14.790Z`, con la revisión desplegada, cuatro imágenes, 316 migraciones, 27 archivos y ocho fuentes. Firma y manifiesto descifrado comprobados. **No se repitió restauración SQL:** esta comprobación no equivale a restaurar completamente la copia.

El commit documental posterior registra lo ya desplegado; las imágenes mantienen la revisión funcional indicada. #101 y sus dependencias quedan abiertos, pendientes de aceptación de staging y autorización de producción/integración.

**Reversión:** restaurar API y ambos workers a `sha256:cd47def9e7661f758655b7cf95788b479a69608a2cf0423c2d8d409a8a73c298`, web a `sha256:70ee70b16a4a6838a0980dfb094ebb4a61fba33e1d0a487310e8108b1be4c65d` y PDF a `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d`, en sus repositorios de staging. Restituir el inventario previo del copiador. No hay migraciones que revertir; los cobros y la auditoría se conservan.


## 2026-10-15 — Fila manual en Planos CAD

[PR #100](https://github.com/studiocamaleon/gdi/pull/100), dependiente de #99. Conserva los lotes #99/#97/#98 y #94/#92/#93. Autorización limitada a staging; producción y merge pendientes de aceptación. Dependencias automáticas fuera.

«Fila manual» permite ingresar nombre, ancho y alto en mm, copias y perfil CAD sin adjuntar PDF. Varias medidas manuales y PDF pueden convivir en la misma carga. Las medidas incompletas o no positivas bloquean cotización y agregado. La OT conserva medidas y copias al reabrir.

**Regresión detectada durante esta publicación:** el ensayo del servicio real encontró `archivoNombre: undefined` en el contexto de un plano manual; el motor lo rechazaba aunque los tests con motor simulado pasaban. Se omite la propiedad ausente. La nueva aserción usa el validador real y reprodujo tres fallos antes de corregirlos; después pasó con 1/5/10 copias.

**Pruebas locales:** 159 casos en ocho suites (124 API y 35 interfaz/helpers). Tras la corrección se repitieron las cuatro suites API afectadas: 97 casos aprobados; ESLint enfocado y diff correctos. La suite manual está incluida en CI.

**Revisión funcional:** `a6a27e08a856f5394bba61adb131e72f2df9df69`. [CI HTTP y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/38766420687), [contenedores/tipos/migraciones/login](https://github.com/studiocamaleon/gdi/actions/runs/38766420723) y Vercel aprobados. CodeQL sin alertas abiertas del PR. Compilación remota con tipos. El primer build web dejó de avanzar durante la instalación de dependencias; se detuvo sólo ese cliente de compilación y se reintentó en el mismo constructor remoto. No se reinició Docker local ni se aumentaron recursos.

**Servicio compilado de staging:** transacción PostgreSQL de sólo lectura, usando la lista QA ya existente y seleccionándola sólo en memoria. No se cambió la política de canales ni el tarifario vigente. Para 594 × 841 mm, rollo de 914 mm y lista de ensayo de $5.000/ML con IVA, sin redondeo:

| Copias | Consumo | Total | Cantidad preparada para OT |
| --- | --- | --- | --- |
| 1 | 0,604 ML | $3.020 | 1 |
| 5 | 3,02 ML | $15.100 | 5 |
| 10 | 6,04 ML | $30.200 | 10 |

Los tres casos igualan al PDF equivalente. Validación del contrato de entrada, vista previa, construcción de carga, reconstrucción desde el snapshot y preparación de persistencia de la cotización correctas. Tres filas juntas de 594 × 841, 300 × 600 y 420 × 594 mm también producen sus tres ítems, con 1/5/10 copias e importes de $3.020/$7.750/$21.500. Son precios ficticios de ensayo. No se guardó ni emitió una OT, ni se registraron pagos, producción o archivos nuevos.

**Navegador completado — 15/10, 17:21 UTC:** el bloqueo inicial de la herramienta (`ERR_BLOCKED_BY_CLIENT`) dejó de presentarse al retomar Chrome. En la empresa demo, se abrió una OT nueva con canal Presencial y se creó «QA plano manual A1» sin archivo, 594 × 841 mm, B/N, rollo de 914 mm. Se verificó en la interfaz la lista QA: $5.000/ML desde 0 hasta menos de 10 ML, IVA incluido, sin cargo adicional de preparación, mínimo ni redondeo. Se asignó temporalmente esa lista al canal Mostrador; los otros canales conservaron el motor.

La fila mostró $3.020/$15.100/$30.200 para 1/5/10 copias, con el nombre y versión del tarifario visibles. Al pulsar «Agregar a la OT» con diez copias, la tabla mostró **cantidad 10, unitario $3.020 y total $30.200**. El resumen identificó el tramo 0–<10 metros y $5.000 por metro; las especificaciones conservaron origen «Carga manual», una página, diez copias, A1 y escala 100 %. Sin errores ni advertencias de consola durante el recorrido. Capturas de antes/después conservadas fuera de Git.

Se restituyó exactamente la selección comercial previa: política general Motor, cinco canales heredados y asignación en preparación; comprobado en PostgreSQL y nuevamente en Chrome. No se modificaron valores ni versiones de ningún tarifario. La restitución usa bloqueo de concurrencia, verifica que la política siga siendo la del ensayo, incrementa revisión y deja auditoría. La interfaz no ofrece desactivar una asignación ya activada, por lo que ese retorno se hizo mediante la operación técnica acotada a staging. La OT de prueba queda sólo en la pantalla de creación; **no se guardó ni emitió**, ni se registraron pagos o producción. No hubo nuevos despliegues.

| Componente | Revisión / digest |
| --- | --- |
| API / worker / worker-pdf | `a6a27e08a` · `sha256:cd47def9e7661f758655b7cf95788b479a69608a2cf0423c2d8d409a8a73c298` |
| Web | `a6a27e08a` · `sha256:70ee70b16a4a6838a0980dfb094ebb4a61fba33e1d0a487310e8108b1be4c65d` |
| Gotenberg, conservado | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Operación:** seis máquinas saludables con los mismos recursos; revisiones y Sentry comprobados en API, ambos workers y web. Salud HTTPS 200/200 y rechazos anónimos 403/401. Se mantienen las 316 migraciones, sin nuevas ni pendientes; las seis tablas contrastadas conservan recuentos e identificadores. Producción mantiene sus seis imágenes y tamaños originales. Constructor remoto temporal retirado.

Fuentes cifradas e inventario del copiador actualizados. Comprobante posterior `52891bb6-bfbd-4598-beef-678f7c1e5f02`, completado `2026-10-15T16:33:20.503Z`: revisión final, cuatro imágenes, 316 migraciones, 24 archivos y 9 fuentes. Firma y manifiesto descifrado verificados; **no se repitió una restauración SQL**, por lo que esta comprobación no acredita por sí sola una restauración completa de la copia.

**Reversión:** API y ambos workers al digest previo `sha256:c58a13fc11da70a07bf85c2d64d26e6d366a702bbfa1f8bf7f5b688df4bb5310` (`d72343615`, #99); web a `sha256:43f6d5d35a9aaf580ed91476ae9129447f72d63b50b759ac12a4cb110b233cfe` (`5a1128328`, #94). Conservar PDF/copiador y restituir su inventario previo. No hay migraciones que revertir.

El registro documental se guarda después de compilar; las imágenes conservan la revisión funcional indicada. #100 tiene la prueba visual completada y espera aceptación; sus dependencias mantienen sus pendientes de aceptación/producción/integración. No se fusionó ni cerró ningún PR de ese lote.

## 2026-10-15 — Importación de planos y precios de tomos

Lote del [PR #99](https://github.com/studiocamaleon/gdi/pull/99), con [#97](https://github.com/studiocamaleon/gdi/pull/97) y [#98](https://github.com/studiocamaleon/gdi/pull/98). Conserva #94 y sus dependencias #92/#93, que ya estaban en staging. Autorización limitada a staging; producción, aceptación y merge pendientes. Las actualizaciones de dependencias quedan fuera.

La importación CAD normaliza la precisión del consumo en ML antes del cálculo comercial, sin modificar las medidas ni la escala del PDF. Los tomos resuelven el grupo mediante el identificador del ítem compuesto y aplican la matriz del canal a todos sus documentos; anillado aparte.

El primer ensayo del navegador descubrió un segundo bloqueo al pasar un plano a la OT: el motor guardaba su cantidad comercial en ML como cantidad del ítem (5,96 en lugar de 10 planos). La corrección adicional guarda la cantidad de planos y sus importes unitarios, conservando el costo total, las medidas originales y los ML productivos en el snapshot. No cambia la cotización por ML de esos productos fuera de Centro de copiado. Un plano guardado con la representación anterior debe reconstruirse desde Centro de copiado; no se reescribieron documentos históricos.

**Pruebas locales:** 220 casos en siete suites. Las tres nuevas regresiones de persistencia fallaron antes y pasaron después; incluyen cantidad 1/5/10, conservación de totales y geometría, y rechazo de una cantidad diferente durante la revisión. Se añadieron a CI estas pruebas y las de vista previa de tomos. El análisis ESLint con tipos alcanzó el límite local de 1,5 GB; no se amplió memoria ni se repitió en la Mac. Compilación completa con tipos en remoto y CI.

**Chrome staging, datos ficticios:** lista de precios QA independiente del borrador Mostrador. Dos PDFs de cuatro y seis páginas A4, papel obra, B/N, simple faz: 1/5/10 juegos usan 10/50/100 hojas a $150/$100/$80 por hoja con IVA. Impresión $1.500/$5.000/$8.000; el espiral plástico Ø9 mm se suma aparte. Totales con terminación visibles, redondeados a pesos: $4.276/$18.880/$35.760. La OT recibe el mismo total y muestra el rango y precio final por hoja. Wire-O no tiene material con precio en esta empresa de prueba y se rechaza con su mensaje de configuración; el ensayo usa el espiral disponible.

Plano PDF ficticio con ambas dimensiones fraccionarias: 594,0036944444444 × 841,0010555555555 mm. Cotiza al 100 %, en rollo de 914 mm, con 1/5/10 copias. Precios de ensayo $5.000/ML con IVA, sin redondeo comercial: importes visibles aproximados $3.020/$15.100/$30.200. Importación comprobada mediante el selector de archivos; selector y arrastre comparten `onArchivos`. No se realizó arrastre físico ni impresión física.

**Revisión funcional:** `d72343615a0403f3594da0511d262c172552c014`. [CI HTTP y regresiones](https://github.com/studiocamaleon/gdi/actions/runs/38753807601), [contenedores/tipos/migraciones/login](https://github.com/studiocamaleon/gdi/actions/runs/38753807468), CodeQL sin alertas abiertas y Vercel aprobados. El primer intento de CI de #98 falló por ECONNRESET descargando paquetes y pasó al reintentar sin cambios de código. El primer envío de la imagen final a Fly falló en una capa; el reintento reutilizó la compilación.

| Componente | Revisión / digest |
| --- | --- |
| API / worker / worker-pdf | `d72343615` · `sha256:c58a13fc11da70a07bf85c2d64d26e6d366a702bbfa1f8bf7f5b688df4bb5310` |
| Web, conservada | `5a1128328` · `sha256:43f6d5d35a9aaf580ed91476ae9129447f72d63b50b759ac12a4cb110b233cfe` |
| Gotenberg, conservado | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Resultado final en la OT:** diez tomos y diez planos conservan la cantidad y los rangos del tarifario, sin alerta de revisión ni errores de consola en el recorrido final. Importes exactos persistidos: $35.759,82 de tomos y $30.200,18 de planos; total $65.960. La pantalla redondea cada fila a pesos. No se guardó ni emitió la OT ficticia, ni se registraron pagos o producción.

La configuración temporal se restituyó al terminar: política general Motor, cinco canales heredados y sin asignación activa, confirmado también en Chrome. El tarifario original Mostrador permanece idéntico al previo; la lista QA queda sin asignar y rotulada «NO USAR». La restitución conserva revisión y auditoría. Evidencia y archivos ficticios fuera de Git.

**Operación:** seis máquinas saludables, mismos tamaños, 316 migraciones sin nuevas. Salud HTTPS 200/200 y accesos anónimos rechazados 403/401. Revisión y Sentry activos comprobados en API, ambos workers y web. Se actualizaron las fuentes cifradas y el inventario del copiador. El comprobante posterior `10fa17d3-1b7f-4b45-9064-450bbb87dcbf`, completado `2026-10-15T15:00:58.503Z`, contiene la revisión funcional final, las cuatro imágenes, 316 migraciones, 24 archivos y nueve fuentes. Firma y manifiesto descifrado verificados; **no se repitió una restauración SQL**, por lo que esto no acredita por sí solo una restauración completa de esta copia. Ambos builders temporales fueron eliminados.

El registro se añade en un commit documental posterior; las imágenes conservan la revisión funcional indicada y no se recompilan por ese registro. #99, #97 y #98 quedan pendientes de aceptación/publicación en producción e integración. #94 y sus dependencias conservan su pendiente de aceptación; las propuestas automáticas de dependencias siguen fuera del lote.

**Reversión:** reinstalar en API y ambos workers `registry.fly.io/grafoprint-staging-api@sha256:481e539b61961498b31051726daef7f16bc8cf67fdec234381c273e967cedf59` (lote #94 previo), conservar web/PDF/copiador y restituir el inventario de fuentes e imágenes de ese lote. No hay migraciones que revertir. Producción conserva las seis imágenes y recursos anteriores.

## 2026-10-15, 13:21 UTC — Ensayo temporal del desbloqueo de borradores

**Revisión web:** `15600992fdbfbb476793e362a53fe3b43f894ccb`, [PR #96](https://github.com/studiocamaleon/gdi/pull/96), sobre `main` después de #95. Corrige el bloqueo de «Cambiar a presupuesto» al entrar a editar una OT en borrador sin modificar datos. Los cambios sin guardar, pagos preparados y operaciones pendientes siguen bloqueando la conversión; durante la solicitud no se permite editar ni agregar pagos. Un error recupera la edición sin perder el documento. Misma autorización de publicación del cambio de tipo; #92–#94 y dependencias automáticas fuera del lote.

**Pruebas:** 54 casos web en tres suites, ESLint y tipos enfocados aprobados. La prueba nueva reprodujo el bloqueo antes de corregirlo. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38737464703), [contenedores/tipos](https://github.com/studiocamaleon/gdi/actions/runs/38737464586), CodeQL sin alertas abiertas y Vercel aprobados. Compilación remota completa con tipos; sin cambios de marketing, backend o migraciones. El registro documental posterior vuelve a comprobarse antes del merge.

**Chrome staging:** una OT ficticia guardada, sin cliente, permitió OT → presupuesto desde «Finalizar edición» → OT. Consultas de sólo lectura confirmaron total exacto $76,25, entrega 22/10/2026, cantidades, precios, costos, canal y snapshots conservados. Un cambio temporal de canal deshabilitó la conversión; cancelarlo recuperó la acción. Sin emisión, cobros ni producción; documento final archivado por la interfaz. El aviso React #418 de hidratación al cargar ya estaba documentado antes de este cambio y no se presenta como corregido; la conversión no produjo errores nuevos. Evidencia privada fuera de Git.

**Imagen web comprobada:** `sha256:30391c7708a6d08bbffdb0007e5646a4f5f18d47c7e7b649cf4795f23b0959a9`. API/ambos workers conservan `4c73bcb767497225a671412e64b9791971d071ba`, digest `sha256:3ac7aec47283a7dbb612949a60876c117bc7a1566f6c8d26d6745bcfa2aa7b3b`. PDF y copiador mantienen sus imágenes. Seis máquinas y tamaños originales; 316 migraciones, ninguna nueva. Sin seeds ni resets.

La primera subida al registro de Fly falló después de compilar; el reintento aprovechó la caché y completó la imagen. Se comprobó el mismo digest al copiarla a producción, sin recompilar. Constructor temporal `fly-builder-wild-thunder-663` retirado; Docker local y otros proyectos sin cambios.

Durante el ensayo se instalaron temporalmente la web candidata y el backend de #95. Salud de los seis servicios y revisión por proceso correctas. Copia candidata `d01453e2-12f5-49d1-87ee-c3477b8da2fa`, completada `2026-10-15T13:13:38.349Z`, verificada con firma, manifiesto y fuentes de la revisión.

**Estado final restituido:** lote #94, `5a1128328ba95c2cd08acc3773b19e2afd575627`. API y ambos workers: `sha256:481e539b61961498b31051726daef7f16bc8cf67fdec234381c273e967cedf59`; web: `sha256:43f6d5d35a9aaf580ed91476ae9129447f72d63b50b759ac12a4cb110b233cfe`. Seis imágenes, tamaños e inventario del copiador iguales a los anteriores. Salud HTTPS y controles anónimos correctos. Copia posterior `1e8a3a24-0e5c-4c1e-8a06-22a4794d1b6e`, completada `2026-10-15T13:20:25.707Z`, con firma y manifiesto verificados: 316 migraciones, 24 archivos y fuentes de #94. No se repitió restauración SQL. El lote #92–#94 sigue pendiente de aceptación del titular.

## 2026-10-15, 02:24 UTC — Ensayo temporal y promoción del cambio de borradores

**Revisiones ejecutadas:** web `a7d34a80beefba6b80e7312b81a64b703a424bea`; API y ambos workers `4c73bcb767497225a671412e64b9791971d071ba`, con código backend idéntico al candidato final ([PR #95](https://github.com/studiocamaleon/gdi/pull/95)). Permite cambiar OT en borrador ↔ presupuesto sin emitir, conservando importes, costos, snapshots, descuentos, fechas, adjuntos, reservas y planificación. Valida empresa, permisos, funciones contratadas y versión; reintentos idempotentes. No incluye cantidad manual ni exclusión de pasos (#92–#94), todavía pendientes de aceptación de staging, ni propuestas automáticas de dependencias.

**Validación:** 28 pruebas API en cuatro suites y 54 web en cuatro suites en local. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/38668020257), [contenedores/tipos/login](https://github.com/studiocamaleon/gdi/actions/runs/38668020104) y CodeQL aprobados para la revisión funcional, sin alertas abiertas del PR. Compilaciones remotas con tipos; marketing/Grafo3D sin cambios. El registro final vuelve a pasar CI antes del merge.

**Regresión de cabecera:** el primer ensayo de navegador detectó que la acción de OT dependía del modo edición, que a la vez la deshabilitaba. Se corrigió la condición de visibilidad y se agregó a CI una prueba sobre la ficha real que falló antes y pasó después, junto con los otros 15 casos del modo consulta. La web inicial no se promovió a producción.

**Staging:** el servicio compilado pasó OT → presupuesto → OT, conservación de precios, costos y fecha, reintento, rechazo sin permisos y de versión vencida. Empresa y documentos ficticios dentro de una transacción revertida; se comprobó su ausencia al terminar. Chrome probó el recorrido real con un borrador QA de cinco A4, sin cliente, total exacto $381,25, conservado en ambos sentidos. Sin emisión ni producción; el borrador final quedó cancelado y los documentos de origen archivados con trazabilidad. No se enviaron presupuestos, pagos, facturas ni mensajes. Evidencias privadas fuera de Git.

| Servicio | Digest comprobado en staging y promovido sin recompilar |
| --- | --- |
| API / worker / worker-pdf | `sha256:3ac7aec47283a7dbb612949a60876c117bc7a1566f6c8d26d6745bcfa2aa7b3b` |
| Web | `sha256:44e890368ab40ed832b3b280d5946d2ceee70b5c07386fc8185bd3fc342b69dc` |

316 migraciones completas, ninguna nueva ni pendiente, checksums intactos. Seis máquinas saludables con los mismos recursos; API de producción conserva CPU performance / 2 GB. Salud HTTPS 200 y rechazos anónimos 403/401. Revisión y Sentry comprobados en los cuatro procesos actualizados. Gotenberg y copiador conservan sus imágenes. Desarrollo local y otros proyectos intactos.

Al terminar se restituyó el lote #94 (`5a1128328`) con exactamente las imágenes y recursos anteriores, junto con el inventario de respaldo. La comprobación final de salud pasó. El comprobante posterior a la restitución `8f0c51af-0aa6-47fd-8e38-d02fcc980172`, completado `2026-10-15T02:23:11.960Z`, conserva `5a1128328`, 316 migraciones y 24 archivos; firma y manifiesto descifrado verificados, sin repetir restauración SQL. No se retiró su configuración ni se modificaron productos del titular. La revisión #95 está en producción; el lote de cantidad manual y exclusión permanece en staging esperando aceptación. Ver [registro de producción](../produccion/VALIDACION.md).

## 14/10/2026 — Cantidad propia al cotizar y exclusión por estado de otro paso

Publicado sólo en staging mediante el [PR #94](https://github.com/studiocamaleon/gdi/pull/94), que conserva los commits de [#92](https://github.com/studiocamaleon/gdi/pull/92) y [#93](https://github.com/studiocamaleon/gdi/pull/93). Cantidad por paso con nombre/unidad configurables, obligatoria y positiva cuando el paso está activo; condición de estado de otro paso para excluir, por ejemplo, pre-prensa al activar diseño. Producción y merge pendientes de la aceptación del titular. Dependencias automáticas fuera del lote.

**Revisión ejecutada y aprobada por CI:** `5a1128328ba95c2cd08acc3773b19e2afd575627` en API, ambos workers y web. [Permisos HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38655054778), [contenedores, tipos, migraciones y login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/38655054746), CodeQL sin alertas abiertas del PR y Vercel aprobados. Compilaciones de producción remotas, con chequeo de tipos.

La validación conjunta encontró y corrigió una interacción de interfaz: la cantidad propia de un paso condicionado por otro debe aparecer y exigirse solamente cuando ese paso está activo. El cotizador resuelve los estados para mostrar los campos; esos estados derivados no se envían ni persisten como datos confiables. El servidor vuelve a resolverlos. La regresión se reprodujo antes del arreglo y luego pasó.

**Local:** 54 pruebas web en cinco archivos, 38 pruebas API en cuatro suites y una integración de OT con PostgreSQL aislado; fixtures ficticios y rollback de la integración. Lint y diff comprobados. CI incluye las regresiones de cantidad, OT, exclusión e interacción entre ambas.

**Servicio compilado de staging:** ensayo con catálogos y tarifas ficticios en memoria, sin escribir base. Ploteo de 12 m²: material $24.000, tinta $1.200 y trabajo $6.000/60 min; desploteo de 5 m² a 8 m²/h: 37,5 min, redondeados a 38 min, costo $3.800. Total $35.000 y 98 min. Dificultad alta: 75 min de desploteo, conservando los 12 m² de material. Cantidad ausente rechazada sólo si el paso está activo. Al activar diseño, pre-prensa cuesta cero y no se materializa como operación de OT; desploteo conserva 38 min. La combinación de cantidad propia y exclusión también pasó. Estos importes son datos del ensayo, no precios de venta propuestos.

**Chrome en staging:** se preparó un producto QA separado, con su ruta y versión completa, sin cambiar el catálogo vigente. En el editor se guardó el nombre «Superficie a desplotear (QA)», unidad m² y ritmo 8 m²/h; pre-prensa muestra «Estado de otro paso → Diseño gráfico → Es → Inactivo». La cantidad vacía bloquea el paso activo. Se cotizaron 12 m² de producto y 5 m² de desploteo, primero sin diseño y luego con diseño. Totales de ensayo con los impuestos y tarifas de staging: $198.224 y $234.932 respectivamente. La preparación de OT muestra tres operaciones —ploteo, desploteo y diseño— y 128 minutos en Costos; pre-prensa está excluida. Los 5 m² figuran en las especificaciones y se conservan al reabrir la edición. Sin errores ni advertencias de consola en el recorrido final.

No se guardaron ni emitieron órdenes, pagos, facturas ni mensajes. Se desactivaron sólo el producto y la ruta QA, conservando sus registros y revisiones. El ensayo del servidor comprueba materiales con una fixture de impresión; el producto del navegador usa pasos de trabajo sin materiales para comprobar la interfaz y la exclusión. No hubo impresión física.

| Componente | Digest publicado |
| --- | --- |
| API y ambos workers | `sha256:481e539b61961498b31051726daef7f16bc8cf67fdec234381c273e967cedf59` |
| Web | `sha256:43f6d5d35a9aaf580ed91476ae9129447f72d63b50b759ac12a4cb110b233cfe` |
| Gotenberg, conservado | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

316 migraciones completas, ninguna nueva ni pendiente. Recuentos e identificadores de las seis tablas contrastadas conservados. Seis servicios saludables con los mismos recursos; salud HTTP 200 y rechazo anónimo 403/401. Versiones de API, web y ambos workers comprobadas por proceso. Las seis máquinas de producción conservan imágenes y recursos. El primer envío web al registro de Fly falló en una capa; el reintento reutilizó la compilación y terminó correctamente. Constructor temporal retirado; desarrollo local y otros proyectos sin cambios.

**Copia posterior:** copia `9e7a6398-8d37-4515-8283-e235c0d6b46f`, completada `2026-10-15T00:22:07.588Z` y verificada `2026-10-15T00:23:11.187Z` (UTC; 14/10 en Argentina). Firma válida, manifiesto descifrado, 316 migraciones, 24 archivos, nueve fuentes —incluida la revisión ejecutada— y las cuatro imágenes exactas. El producto QA ya estaba desactivado al iniciar esta copia. No se repitió una restauración SQL completa.

**Reversión:** API/workers `sha256:9661dd139d87f3a86b36ce4db0bea1692b9b2f9dedd99e37ed2545600136a4c7`; web `sha256:8b0f99cd99f120f2d98857900034f07c9161d03ec25542e16e6c43bc22e49957`. No hay migraciones que revertir. Antes de volver al código anterior, retirar de los productos las cantidades y condiciones nuevas, que esa versión no interpreta, y actualizar el inventario del copiador.

**Pendiente explícito:** aceptación de Lucas en staging antes de promover las imágenes verificadas a producción, integrar #94 en `main` y cerrar #92/#93 como absorbidos. Los tres PR permanecen abiertos por ese pendiente. Las seis propuestas de dependencias siguen fuera de este lote.

## 14/10/2026 — OT, cobros, conciliación y margen de entrega por producto

Publicado inicialmente en staging mediante el [PR #91](https://github.com/studiocamaleon/gdi/pull/91), que conserva los commits de #84–#90. Incluye presentación de tandas, aviso de descuento de copiado, control de cobros duplicados y superiores al saldo, conciliación consecutiva, Polyfan rectangular y por placas, fechas y precios de copiado al elegir cliente, emisión y entrega inmediata con pago completo, columna **Creada** y exclusión de días hábiles de margen por producto. El titular aprobó las pruebas y autorizó la promoción del mismo lote el 14/10/2026; ver [el registro de producción](../produccion/VALIDACION.md). Dependencias automáticas y TPV fuera del lote.

**Revisión ejecutada:** API, ambos workers y web `23fd03eec37cd5b224e371d6deb226781d43ea0b`. **CI aprobado:** `02455f9f8c39db14d5be8bec0b0e4e15bcfda2aa`, cuya única diferencia con las fuentes de esas imágenes es la conexión de Redis de una prueba de integración. Se comprobó ese diff: ningún archivo funcional difiere. La prueba tenía fijo el puerto local; ahora respeta el Redis aislado de CI. No se omitió ningún control. La ejecución anterior fue cancelada y reemplazada por la aprobada.

Validación: 119 pruebas web y 109 de API del conjunto en local, con datos ficticios; las 17 pruebas de planificación se repitieron con Redis aislado en el puerto de CI. [Permisos HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38607454678), [contenedores, tipos, migraciones y login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/38607454402), CodeQL sin alertas abiertas del PR y Vercel aprobados. Builds de producción remotos con tipos. El primer envío de la API al registro de Fly falló; su reintento reutilizó las capas y terminó correctamente.

**Chrome en staging:**

- La columna Creada está antes de Entrega y muestra la fecha de emisión de la OT QA existente.
- Cinco A4 de papel obra, B/N simple, canal Presencial: total de $381 en la ficha, conservado al elegir después el cliente ficticio y al completar la revisión automática de precios. Es la configuración propia del entorno, no una referencia comercial nueva.
- Al marcar producción finalizada aparece «Emitir y entregar», muestra hoy (14/10/2026) y bloquea la emisión hasta cargar el 100% del pago. No se emitieron órdenes ni se registraron cobros en este recorrido.
- En el producto inactivo de ensayo se guardó la exclusión del margen, se recargó y se comprobó que seguía activada; después se guardó desactivada y se verificó nuevamente al recargar. No se publicó ese producto ni se cambiaron precios vigentes.
- Sin errores ni advertencias de consola en estos recorridos. Los cobros concurrentes, la entrega completa, Polyfan y la conciliación consecutiva se comprobaron automáticamente; no se repitieron con movimientos reales en el navegador.

| Componente | Digest publicado |
| --- | --- |
| API y ambos workers | `sha256:9661dd139d87f3a86b36ce4db0bea1692b9b2f9dedd99e37ed2545600136a4c7` |
| Web | `sha256:8b0f99cd99f120f2d98857900034f07c9161d03ec25542e16e6c43bc22e49957` |
| Gotenberg, conservado | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

316 migraciones completas, ninguna nueva ni pendiente. Se conservaron recuentos e identificadores de las seis tablas contrastadas. Seis servicios iniciados y saludables, mismos recursos; salud HTTP 200 y rutas protegidas con rechazo anónimo 403/401. Las seis máquinas de producción conservan imágenes y recursos. Constructor temporal retirado; desarrollo local y otros contenedores sin cambios.

**Comprobante posterior:** copia `9d9e7e9b-b52c-4a84-ad8f-9e5375c41b25`, completada a las `18:01:46.936 UTC`, comprobante y manifiesto verificados a las `18:03:22 UTC`: firma válida, manifiesto descifrado, 316 migraciones, 24 archivos, nueve fuentes y las cuatro imágenes exactas. El ensayo final del check se realizó después de esa copia. No se repitió una restauración SQL completa.

**Reversión de código:** API/workers `sha256:ffb98489bfcf1210ebeb332e7c27a8e7ae8332bf709affe1f4ff6bdde56212dc`; web `sha256:189719be961310724ad43b76543e6231917ed77f5d981bbd9fed5af2c30ddfb2`. No hay migración que revertir. Actualizar el inventario del copiador si se vuelve a esas imágenes.

**Promoción autorizada:** Lucas aceptó staging y el lote se publicó en producción el 14/10/2026 con los mismos digests. El cierre de #91 registra la integración a `main` y de los PR #84–#90; las seis propuestas de dependencias siguen en otro lote.

## 13/10/2026 — Publicación conjunta de Centro de copiado, hidratación y Canvas

Candidato `69698c3eb83162c0d6a0cf06281630346c1c74b0`, integrado en el [PR #83](https://github.com/studiocamaleon/gdi/pull/83). Conserva íntegros los commits de #75–#82. El titular autorizó promover el lote funcional después de comprobar staging; dejó las seis propuestas automáticas de dependencias para otro lote. TPV y CORS local siguen pendientes explícitos.

**CI del candidato:** [permisos HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38457490474), [contenedores, tipos, migraciones y login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/38457490781), dependencias, CodeQL sin alertas nuevas en el diff y Vercel aprobados. La rama aislada #82 usaba el pin anterior de Chromium, ya retirado de Debian; el conjunto incorpora el pin disponible que había sido verificado en Centro de copiado. No se desactivó ningún control. Regresiones locales del conjunto: 87 pruebas API en ocho suites y 30 de interfaz en cinco archivos, además de las pruebas específicas registradas en los PR originales. Compilación de producción remota.

**Chrome:** el catálogo de staging no tenía el compuesto Canvas. Se preparó un producto QA, una copia de su tela y un listón ficticio con precio confirmado, sin modificar productos ni precios existentes ni copiar datos de producción. Primero se reprodujo el error de la segunda medida. Tras publicar API y web se cotizaron 30 × 40 y 50 × 60 cm, y luego se agregó 70 × 90 cm, una unidad de cada medida. Totales QA con impuestos: $93.678 y $154.014, respectivamente; margen configurado del 40 % y «Agregar a la OT» habilitado. Estos valores son datos de ensayo, no precios comerciales. El recorrido final no registró errores ni advertencias de consola. No se guardaron órdenes, pagos, facturas ni envíos. Al terminar se desactivaron únicamente los dos productos, la ruta y el material/variante QA; se conservaron sus registros.

| Componente | Digest verificado |
| --- | --- |
| API y ambos workers | `sha256:ffb98489bfcf1210ebeb332e7c27a8e7ae8332bf709affe1f4ff6bdde56212dc` |
| Web | `sha256:189719be961310724ad43b76543e6231917ed77f5d981bbd9fed5af2c30ddfb2` |
| Gotenberg/PDF, imagen existente de `9ff0ba2ee` | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, imagen conservada | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

API, web y ambos workers informan la revisión `69698c3eb`. Seis máquinas saludables, mismos recursos; HTTP 200 de salud y rechazos 403/401 para acceso anónimo a rutas protegidas. Las 316 migraciones estaban completas y sus checksums coinciden; no se aplicaron migraciones nuevas en staging. Se conservaron recuentos e identificadores de las seis tablas comprobadas.

**Copia posterior:** `a628b3f4-de88-46db-8a40-e75d672abbec`, completada a las `20:07:00.716 UTC` y verificada a las `20:07:14 UTC`. Firma válida, manifiesto descifrado, 316 migraciones, 24 archivos, ocho fuentes custodiadas y cuatro imágenes exactas. La desactivación final del QA fue posterior al inicio de esta copia. No se repitió una restauración SQL completa.

**Reversión de código:** API/workers `sha256:0bd33eb1eb66dbd37171a30eb9f513f00863827d842939f67e74d7d2b411255a` y web `sha256:f09bd7cbef5f9a085cfc5ede13f522a6a9ac2450c896e809a14641d2078e5e27`; PDF/copiador sin cambio. Conservar el esquema aditivo. La promoción y su cierre se registran en [producción](../produccion/VALIDACION.md).

## 13/10/2026 — Anillados activos y diámetro del material cotizado

Publicado sólo en staging, dentro del PR #81 y su cadena de dependencias. API y ambos workers ejecutan `a787e9ab929d8c37f2fb92759b93baf89aabd8bc`; la web conserva `967ababf56fd07a5b9638c91296b57f52652cdad` y Gotenberg `9ff0ba2ee9d9a94bc9327b6bede482f7692067cc`. Producción y merges siguen pendientes de aceptación del titular.

La plantilla de Centro de copiado resuelve los candidatos de anillos y tapas desde el inventario activo en memoria, sin reparar ni guardar configuración al cotizar. No altera las recetas de catálogo ajenas. La vista previa y las especificaciones del ítem, tanto en documentos sueltos como en tomos, muestran el diámetro del material realmente elegido y costeado por el motor. Esto también contempla candidatos descartados por una equivalencia de compra incompleta.

**Validación local:** regresión del material reemplazado y regresión del diámetro menor sin conversión reproducidas antes de sus arreglos. 33 pruebas aprobadas en tres suites; tipos de cinco archivos sin errores. Fixtures ficticios en la base local aislada; sin cambios en datos de desarrollo. **CI de la revisión ejecutada:** [permisos HTTP](https://github.com/studiocamaleon/gdi/actions/runs/38449587740) y [contenedores, tipos y acceso BFF](https://github.com/studiocamaleon/gdi/actions/runs/38449587849), ambos aprobados. Compilación de producción remota.

**Servidor y Chrome:** cuatro cotizaciones A4 B/N simple, con espiral plástico y tapas, para 50, 100, 130 y 150 hojas. Coinciden el diámetro mostrado, la variante consumida y las especificaciones preparadas para la OT. El ensayo del servidor usa una transacción de sólo lectura y el tipo de cambio existente: comprueba costo normalizado del anillo, cantidad de anillos, costos de ambas tapas y total. Incluye un tomo de 130 hojas. El navegador muestra los cuatro resultados y «Agregar a la OT» habilitado, sin errores ni advertencias en consola. No se emitieron órdenes, pagos ni mensajes externos; no se modificaron precios ni conversiones de inventario durante esta publicación.

| Componente | Digest vigente |
| --- | --- |
| API y ambos workers | `sha256:0bd33eb1eb66dbd37171a30eb9f513f00863827d842939f67e74d7d2b411255a` |
| Web, sin cambio | `sha256:f09bd7cbef5f9a085cfc5ede13f522a6a9ac2450c896e809a14641d2078e5e27` |
| Gotenberg/PDF, sin cambio | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, misma imagen | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

316 migraciones completas, ninguna nueva ni pendiente. Seis servicios saludables con los mismos tamaños; API/web responden 200 y mantienen el rechazo de acceso anónimo. Recuentos e identificadores de las tablas comprobadas coinciden antes/después; las seis máquinas de producción conservan imágenes y recursos. Constructor temporal de esta tarea retirado. Reversión de código: restaurar en API y ambos workers el digest `sha256:83589540d9c19a3ef76dbf44e42e8a12838bec19dc4acf1ee02ab0d833fd402f`; no hay migraciones que revertir. Ese retorno perdería la selección automática y las correcciones de diámetro.

**Respaldo posterior:** `e1d4f181-466b-4751-80da-cef89b5cd47f`, completado `2026-10-13T19:00:39.329Z`, verificado a las `19:02:17 UTC`. Firma válida y manifiesto descifrado; incluye 316 migraciones, 24 archivos, ocho fuentes custodiadas —entre ellas la revisión ejecutada— y las cuatro imágenes exactas. No se repitió una restauración SQL completa.

## 13/10/2026 — Diagnóstico y reparación de candidatos de anillado

Sin despliegue ni cambios de imágenes: continúa la revisión `967ababf5` registrada abajo. La plantilla técnica conservaba un espiral retirado y no incorporaba su reemplazo activo, aunque éste tenía precio y conversión por paquete válidos. La reparación explícita de Centro de copiado incorporó el material actual y registró el evento; se comprobó que la configuración comercial persistida quedó idéntica. Las unidades de precio de las dos tapas A4 se confirmaron por unidad con el usuario.

Chrome verificó cotización de 50 y 100 A4 B/N simple con espiral y botón «Agregar a la OT» habilitado. No se emitieron órdenes ni pagos. Wire-O sigue necesitando confirmar su unidad de precio; algunas medidas de espiral carecen de precio o coeficiente. No se inventaron esos datos. La etiqueta de diámetro de la versión vigente todavía puede considerar variantes de un material retirado.

Corrección de código preparada en el PR #81, pendiente de la siguiente publicación del lote: candidatos de anillos y tapas resueltos desde el inventario activo en memoria, sin escrituras al cotizar y sin ampliar recetas de catálogo ajenas. El contexto de copiado excluye materiales retirados para la oferta y el diámetro. Prueba de regresión local: el reemplazo reproduce el rechazo con la selección anterior y cotiza correctamente con la corrección; 33 pruebas aprobadas, incluida conversión paquete/unidad y construcción del ítem completo. Revisión de tipos de cinco archivos sin errores. Producción no se modificó.

## 13/10/2026 — Centro de copiado: papel derivado, objetivos por rango, entrega, pouch y producción finalizada

Lote de #77 a #81, dependiente de #76 ya publicado. Alcance autorizado: staging. Producción y merges pendientes de aceptación. No se importan datos de local.

Candidato API/workers/web: `967ababf56fd07a5b9638c91296b57f52652cdad`. Gotenberg conserva `9ff0ba2ee9d9a94bc9327b6bede482f7692067cc`.

Validación local: 98 pruebas API y 102 web; tipos de archivos afectados y lint. Se verifica emisión directa/borrador, impresión+pouch, OT mixta, reportes con tiempos estimados, conservación de precios/materiales, idempotencia, y rechazo de reapertura de los pasos finalizados al emitir. Chrome: OT de prueba con cinco A4, $800/hoja, $4.000 total, fecha del día, paso Completo y 0,13 min estimados. No cobra ni entrega automáticamente.

La producción marcada al emitir conserva la vista habitual. Guarda los pasos hechos y tiempos con fuente estimada; no crea ruta activa, asignaciones, gates ni cronómetros. Los reportes incluyen operaciones y utilización; eficiencia y horas cronometradas siguen utilizando mediciones.

**CI y servidor:** aprobaron [permisos HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38435585632) y [contenedores completos, migraciones y login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/38435585756) de la revisión ejecutable. Builds remotos con tipos; sin builds de producción en la Mac.

Migración aditiva de tres columnas para la selección y firma de finalización: 316 migraciones completas. Sin seeds, resets ni importación de credenciales o datos de local. Se conservaron IDs y recuentos de empresa, usuarios, conversaciones, mensajes, envíos y archivos antes/después del ensayo remoto.

Ensayo en servicios compilados de Fly y base propia de staging, con empresa y operador ficticios temporales: selección de tarifario por canal, publicación y borrador aislados, rechazo de referencias de otra empresa y cotización sin autorización por contribución negativa. Mostrador: 100/90/80 por hoja para 1/5/10; Web: 120/110/100. Son fixtures de prueba, no precios comerciales. Costo derivado ficticio de 40/A4 en opalina 650×950 (9 A4) y SRA3 325×475 (2 A4), con sobrantes enteros conservados.

Impresión+pouch: dos pasos, 15 minutos estimados, 0,25 h de utilización, cero trabajos en cola, sin aristas ni cronómetros y sin duplicación al repetir. Los reportes reales incluyeron los pasos con fuente estimada. PDF compatible: 14 páginas, cinco reversos en blanco, subida/descarga firmadas con SHA-256 coincidente, CORS y Gotenberg real aprobados. Se retiraron sólo los datos/objeto del ensayo; ningún cobro o mensaje externo.

| Componente | Digest vigente |
| --- | --- |
| API y ambos workers | `sha256:83589540d9c19a3ef76dbf44e42e8a12838bec19dc4acf1ee02ab0d833fd402f` |
| Web | `sha256:f09bd7cbef5f9a085cfc5ede13f522a6a9ac2450c896e809a14641d2078e5e27` |
| Gotenberg/PDF, sin cambio | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, sin cambio de imagen | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

**Chrome staging:** cliente QA ficticio sin contactos; cinco A4 de papel obra 75 g, B/N simple, canal Presencial, entrega 13/10/2026. Se marcó «Marcar producción finalizada» y se emitió OT-2026-0008 sin autorización por margen. Quedó Finalizada, con la tarjeta habitual de impresión Completo, 100% y 0,06 min estimados. Total persistido $381,25 con la configuración propia de staging. Sin errores ni advertencias de consola en el recorrido. No se registró cobro, factura, entrega ni contacto externo. Se conserva el cliente y la OT ficticios para revisión del titular.

En Tarifarios se verificó el asistente con objetivos de contribución por rango y preparación productiva desactivada. El tarifario propio «Mostrador» permanece en borrador, sin versión vigente (156/312 precios cargados); la OT visual usó el motor. La matriz por canal se verificó con fixtures aislados en el servidor. No se alteraron ni publicaron los precios del titular.

Se comprobó la sección configurable de plastificado pouch. En esta empresa está desactivado y requiere cargar sus sobres de inventario; no se inventaron materiales ni precios para habilitarlo. El ensayo remoto de impresión+pouch usa fixtures aislados y no sustituye esa configuración.

**Operación:** seis máquinas iniciadas, controles saludables, mismos tamaños y regiones. API/web responden 200 y las rutas protegidas rechazan acceso anónimo. Las seis máquinas de producción conservan imágenes y recursos. Constructor temporal de esta tarea eliminado al terminar; Docker y desarrollo local intactos.

**Respaldo posterior:** `465dc613-3fba-49c6-9647-6961757716c9`, completado `2026-10-13T17:45:46.145Z`, verificado `17:47:12 UTC`. Firma válida y manifiesto descifrado, 316 migraciones, 24 archivos, ocho fuentes custodiadas y las cuatro imágenes exactas. La fuente funcional `967ababf5` está incluida. Esta lectura no repitió una restauración SQL completa; la OT de navegador se emitió después de esta copia.

**Reversión:** API/workers `sha256:1ce96735e32d9473443a3cf93f0f3742bc27e5609f11f1fbc9d1285c6fe0af59` y web `sha256:7090cb82616398f1893d3e40c344b6a4a67e7ceb5652d5dc43974d6a728a5f1d` en sus repositorios de staging. Conservar la migración aditiva y actualizar inventario de respaldo y salud si se revierte.

**Pendiente explícito:** aceptación del titular en staging antes de promover a producción e integrar #75–#81. La cadena de PR mantiene sus bases temporales documentadas. CORS del bucket local continúa pendiente por decisión del titular. No hubo impresión física.


## 13/10/2026 — Centro de copiado: tarifarios, contribución y tandas (#76)

**Alcance autorizado:** staging para pruebas del titular. [PR #76](https://github.com/studiocamaleon/gdi/pull/76), con la corrección de hidratación de #75 incorporada preservando sus commits. TPV queda fuera del lote. Producción y merge a `main` esperan la validación de Lucas; #75/#76 permanecen abiertos por ese pendiente explícito. Los PR independientes de Dependabot no forman parte de esta publicación.

El lote incorpora oferta por papel/formato, tarifarios publicados por canal y vigencia, costos y sugerencias por contribución, respeto del check de preparación, limpieza de valores y recálculo de tramos. En OT se conserva el tarifario del canal y se agrupan archivos compatibles en un PDF por tanda con una sola preparación. Staging conserva sus propios datos y configuración: no se importan precios ni clientes de local.

**Revisiones:** API y ambos workers `4a6986e77484fe401dfd4586a323fa7c553614fd`; web `fa78725e984c661da5d0ed5cb543aa0dfd8cd608`; Gotenberg `9ff0ba2ee9d9a94bc9327b6bede482f7692067cc`. Las revisiones difieren sólo por el ajuste de una prueba de configuración web y del pin de Chromium, sin diferencias funcionales de API entre ellas. La evidencia de CI corresponde al candidato completo `9ff0ba2ee`.

| Componente | Digest de staging |
| --- | --- |
| API y ambos workers | `sha256:1ce96735e32d9473443a3cf93f0f3742bc27e5609f11f1fbc9d1285c6fe0af59` |
| Web | `sha256:7090cb82616398f1893d3e40c344b6a4a67e7ceb5652d5dc43974d6a728a5f1d` |
| Gotenberg/PDF | `sha256:4af1226f30e93ab4dc5d8aa51f4d14e21e7fc03adc5938835cde2f7fa5d5099d` |
| Copiador, sin cambio de imagen | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

Se aplicaron tres migraciones aditivas: `20261010120000_copiado_tarifarios`, `20261010140000_copiado_politica_borrador` y `20261011100000_copiado_pedidos_margenes`. Quedan **315 migraciones completas**, sin pendientes, seeds ni resets. El rol de aplicación conserva DML y carece de DDL y acceso al historial Prisma. Tras el ensayo se conservaron IDs y recuentos de las seis tablas contrastadas: empresa, usuarios, conversación, mensajes, envíos y archivos.

**Validación:**

- Local: 174 pruebas de interfaz/motor, 14 de integración PDF, dos de cabeceras en las fases desarrollo/producción y 24 de tandas, unificación, canal y contribución. Se corrigieron dos fixtures antiguos: el mock de validación previa a emisión y la resolución asíncrona de `next.config.ts`. No se debilitó ninguna aserción de negocio.
- CI del candidato: [permisos HTTP y cálculos](https://github.com/studiocamaleon/gdi/actions/runs/38395873592), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/38395873812), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/38395873786) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/38395869609) aprobados. Consulta de alertas abiertas de CodeQL del PR: cero. Builds remotos con comprobación de tipos; no se compiló producción en Docker de la Mac.
- Servicio compilado de staging: empresa y operador ficticios temporales, publicación y activación de tarifarios, conservación de versión publicada al editar borrador, rechazo de referencia de otra empresa y selección por canal. Mostrador aplicó precios unitarios ficticios de 100/90/80 para 1/5/10 hojas; web 120/110/100. Con costo variable 40 por hoja e IVA incluido, las contribuciones resultaron 51,60/46,22/39,50 % y 59,67/56,00/51,60 %, respectivamente. Los tiempos internos separados como estructura no dispararon la autorización. Estos valores son fixtures, no precios propuestos ni datos del tarifario comercial.
- PDF real: dos documentos compatibles con copias e impresión dúplex generaron una tanda de 14 páginas, incluidos cinco reversos en blanco. Subida y descarga firmadas de R2 coincidieron por SHA-256; preflight CORS del origen de staging aprobado. Gotenberg convirtió HTML ficticio a PDF válido por la red privada. Se retiraron únicamente los fixtures y el objeto creados por el ensayo; no hubo envíos de mensajes ni cobros.
- Para reconstruir Gotenberg fue necesario fijar Chromium `155.0.8059.39-1~deb13u1`, versión disponible de [Debian trixie](https://packages.debian.org/trixie/chromium); el pin anterior ya no se encontraba en el repositorio. CI y generación real de PDF aprobaron con el nuevo pin.

**Interfaz y operación:** en Chrome, sesión de la empresa demo de staging: carga de General, cotización real del motor, apertura del editor de Tarifarios con «Limpiar valores» y «Reglas y contribución», y vista previa de los cinco canales. Sin errores ni advertencias de consola en el recorrido comprobado. El editor de prueba no se guardó. La empresa demo conserva preparación activada a tres minutos y canales por motor; necesita sus propios tarifarios publicados y asignados para ensayar precios comerciales. No se copió la configuración local.

Las seis máquinas están iniciadas y pasan sus controles; API y web responden 200, y las rutas protegidas rechazan el acceso anónimo. Sin cambios de tamaños, redes ni credenciales de aplicación. Lectura de las seis máquinas de producción: imágenes y recursos sin cambios. El builder temporal de esta tarea fue eliminado después de completar las tres imágenes; desarrollo local y Docker permanecieron intactos.

**Respaldo posterior:** `0ac84069-05eb-439e-974f-cf8c4b0ef018`, completado `2026-10-13T12:40:38.967Z` y verificado a las `12:40:45 UTC`. Firma válida y manifiesto descifrado con 315 migraciones, 24 archivos, fuentes cifradas custodiadas y las cuatro imágenes exactas del inventario. Se actualizó únicamente el copiador de staging. Esta verificación no repitió una restauración SQL completa.

**Límites:** las pruebas no sustituyen la aceptación del titular ni una impresión física. La configuración CORS del bucket local de desarrollo sigue pendiente por decisión del titular. El almacenamiento de staging se probó por separado.

**Reversión:** volver a las imágenes anteriores de API/workers `sha256:8d0323160ae2294449c57c7b4aa3431f26ec9839ecca774ed917bd3d5699d209`, web `sha256:922d3719b203818e1dbd101ea9320efb671790d087b588a3ab249d5b62c44ff6` y PDF `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`, en sus respectivos repositorios `registry.fly.io/grafoprint-staging-*`. Mantener las tablas aditivas; no revertir el esquema mediante borrados. Actualizar el inventario del copiador y repetir salud si se revierte.


## 10/10/2026 — Mantenimiento de dependencias (#70)

**Revisión ejecutada:** `9efc08ffe89afa9a833cf04970e1018ad1939550`. PR incluidos: #60, #61 y #67, con sus commits conservados. El titular autorizó el lote, las pruebas, staging y producción.

| Servicio | Digest |
| --- | --- |
| api | `sha256:8d0323160ae2294449c57c7b4aa3431f26ec9839ecca774ed917bd3d5699d209` |
| web | `sha256:922d3719b203818e1dbd101ea9320efb671790d087b588a3ab249d5b62c44ff6` |
| respaldo | `sha256:124697d47f9c585bfe4091736108b225790bf046c8e419ec90205461a4f3718f` |

La imagen de API se comparte con los workers general y PDF. Gotenberg conserva su imagen anterior. Seis máquinas iniciadas y saludables, sin cambios de tamaños, redes ni credenciales; 312 migraciones, sin migraciones nuevas ni seeds.

Pasaron 1.224 pruebas locales (incluidas 429 de Grafo3D), CI HTTP, dependencias de ejecución, CodeQL, Vercel y contenedores completos. Se corrigió un escenario antiguo de prueba de WhatsApp con teléfono ficticio inválido y se agregó su plan explícito; no cambió el comportamiento comercial de la aplicación. La restauración aislada comprobó PostgreSQL, rol lector, cifrado, recuperación y cuatro archivos ficticios.

El worker de staging ejecutó una cola sintética con BullMQ 6.3.11, fallo provocado, reintento y confirmación del segundo intento; se retiraron los recursos de ensayo. En Chrome se comprobó Planificación normal y ampliada, carga de Facturación y su enlace al historial, y el formulario de cliente con Argentina y limpieza de un teléfono ficticio pegado con separadores; no se guardaron registros.

Staging mantiene el proveedor fiscal manual: ese recorrido no prueba ARCA. La consulta fiscal real de sólo lectura se comprueba en el worker de producción.

**Respaldo posterior:** `6189d834-2751-4372-b12f-b8f120865bbb`, completado `2026-10-10T07:06:10.773Z`; firma y manifiesto descifrado comprobados, 312 migraciones y 24 archivos. Incluye fuentes custodiadas y referencias exactas a las imágenes. Esta lectura del respaldo real no repite una restauración SQL completa; la restauración con datos sintéticos se probó por separado.

**Límites:** la extensión se actualiza y comprueba en el repositorio; no se instala en navegadores de clientes. Las pruebas automáticas no equivalen a todas las interacciones posibles. Los PR #63, #64, #68 y #69 conservan verificaciones independientes; #62, #65 y #66 se cerraron sin incorporar por incompatibilidad o política de soporte.

**Reversión:** sin cambios de esquema, volver a las imágenes previas registradas:

- api: `registry.fly.io/grafoprint-staging-api@sha256:a28ee9c0bbd573f646cda5ad9310a4125f2c6c107b045674c0ff26238561c126`.
- web: `registry.fly.io/grafoprint-staging-web@sha256:d9ea0620d4f9d30bd29353a1d29ff2379e20ed90b4c00259b8c39c708ab9fc99`.
- respaldo: `registry.fly.io/grafoprint-staging-respaldo@sha256:766e1ba841ffc48c6ca2425ae02c385a2fbded3942083aed3abcf1a30107b2b4`.

Actualizar el inventario de respaldo y comprobar salud si se revierte. El merge final podrá diferir de la revisión ejecutada sólo por documentación, limpieza del escenario de prueba y el commit de integración.


## Primer ingreso e impresión rígida con corte — 01/10/2026, 16:20 UTC

- Publicación conjunta autorizada. API y ambos workers ejecutan `b378ae41ead10c5a6ad08b0432aabecb660a5859`, imagen `registry.fly.io/grafoprint-staging-api@sha256:f4171c0f2035177c75d8794a52a0cbfc526687f1b9897726a9e57088ab8e0319`. Web conserva `c42d6d506`; PDF y copiador conservan sus imágenes. Mismas máquinas y tamaños; sin nuevas migraciones, seeds, resets ni cambios de DNS.
- Primer acceso: una clave provisoria puede consultar `/tenants/current` para mostrar «Elegí tu clave». La excepción está limitada a ese método; las operaciones de empresa continúan bloqueadas hasta cambiar la contraseña. El alta de Usuarios continúa entregando clave provisoria al administrador, sin envío automático de correo.
- Impresión rígida: considera el área de los cortes posteriores activos sobre el mismo material antes del acomodo. Conserva placa física, posiciones compartidas y consumo impreso; mantiene las optimizaciones existentes si el corte no agrega restricciones.
- Validación local del conjunto: 207 casos aprobados en diez suites. La revisión ejecutable aprobó [permisos HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36889386716) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36889386717). Compilación remota con tipos; no se compiló en Docker de la Mac.
- Ensayo HTTPS con una empresa y operador ficticios: login, cookie segura, contexto de sesión y página SSR de cambio de clave, rechazo de operaciones con clave provisoria, cambio personal, revocación de cookie anterior, conservación del rol, rechazo de la clave anterior y reingreso con la nueva. Sólo se retiraron los fixtures creados por el ensayo; sin correo ni proveedores externos.
- Motor compilado en Fly: nueve piezas de 400 × 400 mm, dos placas físicas de 1220 × 1220 mm y área de corte de 1300 × 1000 mm; impresión y corte conservan las mismas posiciones y no exceden el área accesible. Cálculo en memoria, sin guardar presupuestos ni órdenes.
- Fuentes cifradas y retenidas en B2; inventario del copiador actualizado. Copia posterior `b053ccf7-9461-40ab-b25c-fd24be4b2514`, completada a las 16:16:59 UTC: firma y descifrado del manifiesto aprobados, 301 migraciones, 13 archivos y fuentes/imágenes correctas. No se repitió la restauración SQL. Constructor y túnel temporales retirados al finalizar.
- [PR #13](https://github.com/studiocamaleon/gdi/pull/13), dependiente de #12, sin fusionar. La misma imagen se promovió a producción; ver [su registro](../produccion/VALIDACION.md).

## Medios de pago y liquidaciones reales — 01/10/2026, 10:32 UTC

- API y ambos workers ejecutan `c0aa8cf46cf31a00c942afd9d99dc7f952475690`, imagen `registry.fly.io/grafoprint-staging-api@sha256:338ce43559d5d91558f32f52587d93cd8200206aa71b9175071b41157e3b2b0e`. La web ejecuta `c42d6d5063ce9cea23ae037475443edc0b6a6156`, imagen `registry.fly.io/grafoprint-staging-web@sha256:839e3c369a7c1a4643ce8bb8c876dd249cbbf223f1793d9cdbd5fdc77b9e827b`. PDF y copiador conservan las imágenes anteriores. Mismos tamaños, sin cambios de DNS ni credenciales de aplicación.
- Se aplicaron las migraciones aditivas pendientes, incluidas ARCA de Plataforma y `20261001100000_medios_pago_retenciones`: 301 completas. Sin seeds ni resets. Se conservaron los recuentos de empresa, clientes, cobros, métodos y movimientos; el rol de aplicación puede usar los nuevos campos y sigue sin DDL.
- Pasaron 50 pruebas de cálculo/vistas y 41 de integración con PostgreSQL en una base local exclusiva. Incluyen centavos, fechas y feriados, vigencias, duplicados, no duplicación del costo IIBB, histórico, permisos, aislamiento y confirmación concurrente con un único movimiento. Tipos y lint dirigidos correctos. La revisión web final pasó [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36847103416), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36847103408) y Vercel Preview en GitHub.
- Ensayo en la API compilada de Fly y PostgreSQL de staging: una empresa temporal verificó estimación, confirmación con importe real, concurrencia, conservación del histórico y rechazo de referencias ajenas. Proveedores externos reemplazados, sin correos, facturas ni mensajes; sólo los datos sintéticos del ensayo se retiraron al terminar.
- HTTPS de API/web devuelve 200. Chrome accedió a la empresa de staging y mostró calendario bancario, fechas adicionales y reglas con régimen, agente, jurisdicción, alícuota, base y vigencia. El formulario se cerró sin guardar. Los porcentajes del ensayo no se configuraron en empresas reales.
- Las fuentes de ambas revisiones quedaron cifradas y retenidas en B2. La copia posterior `de393966-b363-476e-a46b-e97a4249e93f`, completada a las 10:30:47 UTC, pasó firma y descifrado del manifiesto: 301 migraciones, 13 archivos, imágenes y fuentes exactas. **Esta comprobación no repitió la restauración SQL.** El constructor remoto de esta tarea y su túnel se retiraron; Docker local no se reinició.
- [PR #12](https://github.com/studiocamaleon/gdi/pull/12), dependiente de #11, sin fusionar. Guía de uso y límites: [medios de pago](../../docs/medios-pago-retenciones.md). El calendario incorporado cubre Argentina 2026; otros años/países advierten su cobertura parcial. No acredita una liquidación fiscal automática ni reglas particulares de todos los agentes.

## Límites de soporte y lectura DXF — 01/10/2026, 00:10 UTC

API y los dos workers ejecutan `f992d30c5ed18931596e4f8ef899e7b7f4fad01d`, imagen `registry.fly.io/grafoprint-staging-api@sha256:1ba9851de529095532fc10b23333c2cd02bae22c591d0d076bc16844a23d24af`. Web/PDF conservan `5cb1a5248` y el copiador `6d2c51a15`. Las seis máquinas están activas, conservan sus tamaños y API/web responden 200. Se retiró el builder temporal. No se modificó producción.

- Las sesiones de soporte pueden diagnosticar integraciones, pero no ejecutar nueve acciones de configuración/envío de notificaciones y WhatsApp. Pasaron 24 casos nuevos en 19 rutas con sesiones, guards, plan y SQL reales; 137 casos en ocho suites de regresión. Los proveedores de mensajería se sustituyeron: no hubo envíos reales.
- El lector DXF comprueba tamaño y complejidad antes de expandir bloques o interpolar curvas. Los ensayos aislados reprodujeron referencias circulares y trabajo excesivo; después se rechazan sin expandir. Pasaron 37 casos nuevos dentro de 80 en seis suites, tipos y lint. Se conservaron medidas y fabricación de dibujos válidos. El primer lote de fabricación necesitó seleccionar el intérprete CAD local existente; luego aprobó sin cambiar aserciones.
- La imagen final con Node 24.21.0 pasó tres rechazos DXF, un SVG válido y comprobación de las nueve protecciones de soporte en un proceso sin red. CI de esa revisión aprobó [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36793251602), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36793251591), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36793251470), [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/36793246880) y Vercel Preview. Los intentos iniciales de construcción clásica no resolvieron la arquitectura; la compilación correcta usó BuildKit remoto.
- El postflight de sólo lectura conservó los mismos IDs/recuentos en las seis tablas comprobadas, las 299 migraciones y cero cruces en 270 relaciones entre empresas. Sin migraciones nuevas.
- La configuración del copiador registra las cuatro imágenes activas y tres fuentes exactas. La copia `49d8c66f-a1eb-40c2-a2fb-ab1be65da336`, completada a las 00:08:48 UTC, pasó firma, descifrado e integridad de base, 13 archivos y fuentes a las 00:10:43 UTC. El monitor recibió el éxito real. También terminó la copia horaria de las 00:00 UTC.

Esta comprobación de la nueva copia no repitió su importación SQL: la última restauración funcional completa sigue siendo la del 30/09 a las 21:12 UTC. Continúan la cobertura restante, el correo de recuperación y las condiciones del futuro entorno de producción. No acredita auditoría integral, resistencia a toda carga ni conmutación completa entre proveedores. PR #10 en borrador, sin fusionar #8/#9/#10.

## Copiador seguro, versiones custodiadas y copia comprobada — 30/09/2026, 23:14 UTC

El refuerzo del arranque `6d2c51a15f58e42743af38d056642df28efe1636` está desplegado en el copiador. API, dos workers, web y PDF mantienen `5cb1a52488d8a8918c70ebb2182a44cdc7f3292b`. Se conservaron las seis máquinas y sus tamaños; el servidor temporal de compilación fue retirado. No hubo migraciones ni cambios en producción.

- La imagen real del copiador pasó el arranque con UID 10001, carpetas privadas, bloqueo exclusivo, siete rechazos de rutas manipuladas y conservación del estado/inode entre reinicios. En Fly se comprobaron padre root sin escritura para el usuario, estado/configuración privados y bloqueo retenido. Los seis servicios pasaron el control de utilidades sin elevación; un PDF real y salud de API/web también aprobaron.
- El postflight de sólo lectura conserva las 299 migraciones y los mismos IDs/recuentos de empresa, usuarios, conversación, mensajes, envíos y archivos. No hay cruces entre empresas en las 270 relaciones comprobadas.
- CI de `6d2c51a15` aprobó [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36789058688), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36789058722), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36789058806) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/36789058658), incluido el check de resultados. Vercel Preview también aprobó. Esto corresponde a esa revisión ejecutable, no a futuros commits documentales.
- Copia `2ff47abd-0019-402a-86f1-6efeee0593aa`: inició 23:11:50 y terminó 23:12:42 UTC. El copiador notificó éxito real al monitor. Con el material de custodia del titular se verificaron firma, descifrado e integridad de la base, los 13 archivos y las dos fuentes exactas que contienen los cuatro componentes. El manifiesto coincide con las cuatro imágenes desplegadas; verificación terminada a las 23:14:08 UTC. La retención sigue siendo de al menos 30 días.

| Componente | Imagen fijada |
| --- | --- |
| API y workers | `registry.fly.io/grafoprint-staging-api@sha256:5cf57fa2289707cecb8ce7bf5eca6c28df832a0535a8a9337ad61593c9e79118` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:df56b9ba00fc70b7b3a0af725bb774945d3446834cf852c6d3f55a3092a8213e` |
| PDF | `registry.fly.io/grafoprint-staging-pdf@sha256:c04d34a4ee5612eb085dde7183d683248f08eaeced025b70b16fe5a2c9aca4c8` |
| Copiador | `registry.fly.io/grafoprint-staging-respaldo@sha256:766e1ba841ffc48c6ca2425ae02c385a2fbded3942083aed3abcf1a30107b2b4` |

La descarga de esta nueva copia no repite su importación SQL ni el recorrido funcional completo. La última restauración SQL/API comprobada sigue siendo la de las 21:12 UTC descrita debajo. Continúan la revisión restante de seguridad, el correo de recuperación deshabilitado, la resolución de dependencias entre PR y los ensayos del futuro entorno de producción. El PR #10 permanece en borrador.

## Imágenes reforzadas y preparación segura del copiador — 30/09/2026

Las seis máquinas ejecutan `5cb1a52488d8a8918c70ebb2182a44cdc7f3292b`. Se comprobaron sus usuarios sin root y la ausencia de setuid/setgid en las utilidades de consola revisadas. API/web responden 200; la API generó un PDF ficticio válido por la red privada. Se conservan máquinas, regiones, tamaños y las 299 migraciones. El postflight de sólo lectura conserva IDs y cantidades de seis tablas y no encuentra cruces en las 270 relaciones con empresa en ambos extremos. Todos los controles de CI de esta revisión aprobaron.

Se añade una protección de arranque del copiador: la raíz del volumen queda controlada por root, las carpetas de trabajo siguen privadas para UID 10001 y el bloqueo conserva su inode. Un ensayo aislado reprodujo antes el seguimiento de un enlace; después se rechazan siete variantes de rutas manipuladas y pasan dos arranques con estado existente. El ensayo se incorpora a CI; esta protección adicional todavía no está desplegada al escribir esta entrada. La regresión del copiador aprobó 97 pruebas, con 20 pruebas que necesitan herramientas/SQL adicionales omitidas en esa ejecución. No equivale a repetir la restauración integral ya documentada.


## Impresión: accesos y separación entre empresas — 30/09/2026

Sin nuevo despliegue. Se incorporan once casos HTTP con sesiones, permisos, servicios, plan persistido y PostgreSQL reales. Cubren el acceso a las 32 rutas de impresión/perfiles CAD, listados aislados, referencias ajenas, campos internos, documentos/historial, estados de envío, versiones de bandejas, entradas de firma y pérdida de capacidad del plan. Los rechazos conservan los datos originales; las operaciones propias autorizadas funcionan. Storage y motor rechazan llamadas no previstas: no hay certificados QZ, impresoras ni proveedores reales en el ensayo.

Pasaron **131 casos en once suites** de impresión, además de tipos y lint dirigidos del test nuevo. El control HTTP de PR incorpora la nueva suite. Quedan fuera de este ensayo la firma con certificado real, impresión física, carga máxima y los recorridos externos; no se identificó una nueva brecha en los casos comprobados.

## Permisos de utilidades en las imágenes — 30/09/2026

Preparado un refuerzo de las cuatro imágenes: retirar setuid/setgid de utilidades de consola en `/usr/bin`, `/usr/sbin` y `/usr/local/bin`. Se conservan los permisos ordinarios, el usuario de cada servicio y el helper de aislamiento de Chromium. El respaldo sigue preparando su volumen como root y baja a `respaldo` antes de ejecutar el servicio; `gosu` no depende del bit setuid de un archivo.

El verificador nuevo rechazó las cuatro imágenes vigentes por esos atributos; no se ejecutó un ataque ni se demostró escalada de privilegios. Sintaxis de los dos ensayos y diff local comprobados. CI ahora compila también el copiador y exige usuario sin root, ausencia de esos atributos y arranque del respaldo con directorios privados y bloqueo exclusivo, sin red. En `83160c948`, [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36783340329), [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36783340324) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36783340319) aprobaron. Las cuatro imágenes nuevas y el recorrido funcional remoto pasaron; todavía pendiente desplegar en Fly. La instalación vigente no cambia por este registro.

## Archivos locales y tipos de cambio — 30/09/2026

Sin nuevo despliegue: API/workers siguen en `119db9792`, web en `a93268414`, PDF y copiador conservan sus versiones custodiadas. El cambio `af2b1ca9c` afecta al almacenamiento de desarrollo: exige un objeto relativo dentro de su raíz, sin aceptar la propia carpeta ni reinterpretar rutas absolutas. Cuatro casos fallaron antes; las 14 pruebas de archivos, tipos y lint pasaron después. GitHub marcó como **Fixed** las cinco alertas del PR y su control de resultados CodeQL pasó, sin descartarlas ni desactivar reglas. Esto no elimina automáticamente las alertas históricas de `main` ni certifica todo el sistema.

Se agregan siete casos HTTP de tipos de cambio con sesiones, permisos, servicios y PostgreSQL reales: acceso en las cinco rutas, lecturas simultáneas aisladas, identificador ajeno denegado, configuración sólo para gestores, autor y empresa fijados por el servidor, entradas inválidas sin persistencia y destino externo fijo. Pasaron 67 casos de tres suites, tipos y lint. Sólo la lectura de suscripción y la respuesta de DolarAPI son fixtures; no hubo llamadas a proveedores ni cambios en staging. El control obligatorio del PR incorpora estas pruebas y las de archivos. Su resultado remoto debe comprobarse sobre la nueva revisión.

## Protección de main y recuperación de respaldos — 30/09/2026, 21:12 UTC

Los dos bloqueos operativos quedaron resueltos. GitHub confirma la regla activa de `main`: PR obligatorio, check `http` de GitHub Actions, rama al día, conversaciones resueltas y prohibición de borrado/force-push, sin bypass. No se fusionaron PR ni se cambió producción. Los cuatro workflows de `eea7e351` aprobaron: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36715486634), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36715486703), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36715486660) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/36715481015). Sus comentarios de análisis requieren revisión independiente del resultado de ejecución.

- Backblaze confirmó agotamiento del límite gratuito de 1 GB diario de descarga. El titular registró su medio de pago y se fijaron topes de USD 0,10/día para almacenamiento y USD 0,10/día para descargas, con alertas de 75 % y 100 %. Son límites por categoría, no un cargo fijo ni el presupuesto total de infraestructura. La retención sigue siendo de al menos 30 días; no se borraron versiones.
- Se custodió el código exacto de API/workers `119db9792`, web `a93268414`, PDF `28c94c673` y copiador `4d921268`. Se actualizó exclusivamente la configuración del copiador con las cuatro fuentes e imágenes vigentes. Las aplicaciones y tamaños no cambiaron.
- Nueva copia `77c9a668-cdad-4241-8e10-a4f58e707919`: iniciada a las 21:08:53.849 y completa a las 21:09:46.004 UTC. Trece archivos reutilizados; comprobante remoto firmado, descifrado y huellas de datos y cuatro fuentes verificados con el material de las notas del titular.
- Restauración en una base aislada: **216 tablas, 299 migraciones/checksums y 1.591 filas**. Se comprobó el descifrado de la clave MFA. La API de la fuente vigente pasó ingreso con MFA, consulta y alta de cliente, 401 sin sesión y denegación entre dos empresas. Un adjunto pasó por su ruta autenticada y los 13 objetos por el almacenamiento recuperado, con huellas correctas. Red externa denegada por el sistema operativo; sin cron, workers ni envíos. Al terminar se sellaron los roles SQL y se detuvieron sólo la API y Redis exclusivos del ensayo.
- El primer intento funcional encontró Redis de ensayo apagado y devolvió 503. Se corrigió el usuario del contenedor temporal; el recorrido pasó sin modificar la aplicación ni debilitar aserciones. No se reinició Docker ni se afectaron otros proyectos.
- Healthchecks volvió a **UP** por la señal real del copiador a las 21:09 UTC. Mantiene una hora de período, 30 minutos de gracia y correo activo. Entre copias completas hubo **10 h 27 min 19 s** sin un punto nuevo de recuperación. La nueva copia no reconstruye los puntos horarios que faltaron durante ese intervalo.

El incidente operativo de B2 queda cerrado. El PR #10 conserva su borrador y pendientes de revisión/dependencias; producción continúa pendiente. Este ensayo acredita recuperación aislada de datos y API, no interfaz web, workers, conmutación completa a otra nube ni un RTO garantizado. Los apartados siguientes son el historial y sus bloqueos anteriores no sustituyen este estado.

## Lote de entradas desplegado y comprobado — 30/09/2026, 12:32 UTC

API y ambos workers ejecutan `119db9792a47cae8d688b8d8ea49fbf6e9fee355`, imagen `registry.fly.io/grafoprint-staging-api@sha256:c93f4535bf689c261950726e3b24414c762ec4889c26a728f5d01e01254d280c`. Compilación remota con tipos aprobada. Web conserva `a93268414`; PDF y ejecutor de respaldos no cambiaron. Se conservaron las seis máquinas y sus tamaños, sin migraciones nuevas ni cambios de producción.

- Pasaron los 312 casos de las 16 suites del control local y remoto; los 12 casos del motor vectorial también aprobaron. Los cuatro controles de esta revisión terminaron correctamente: [HTTP y parsers](https://github.com/studiocamaleon/gdi/actions/runs/36714403949), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36714403873), [contenedores/login/BFF](https://github.com/studiocamaleon/gdi/actions/runs/36714403980) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/36714397780).
- El código compilado de la API en Fly rechazó claves reservadas, consultas con tipos incorrectos y atributos SVG inválidos; los controles positivos de cotización, filtros y escala decimal pasaron. Se ejecutaron en un proceso separado, con consultas sustituidas: no se usó la base real ni se llamaron proveedores externos en ese ensayo. No equivale a probar esos casos por HTTP en cloud.
- API y web responden 200 a salud; controles disponibles aprobados y workers iniciados. El control de sólo lectura de PostgreSQL conservó los mismos IDs/recuentos originales: una empresa, tres usuarios, una conversación, 31 mensajes, 16 envíos y 13 archivos. Las 299 migraciones coinciden; 270 relaciones con empresa en ambos extremos no tienen cruces. El usuario de ejecución continúa sin privilegios de superusuario, creación de roles/bases ni bypass de RLS.

**Pendientes:** guardar la protección de main después del segundo factor de GitHub y normalizar el límite de Backblaze para comprobar una copia nueva y la custodia de las fuentes vigentes. La última copia completa verificada sigue siendo la de las 10:42 UTC; no se declara protegido este lote en B2. El PR #10 continúa en borrador, con descripción actualizada. No se considera habilitado el despliegue a producción.

## Validaciones de entradas y motor vectorial — 30/09/2026

Lote preparado localmente, todavía sin nuevo despliegue al escribir esta entrada. Se rechazan claves reservadas en respuestas de cotización, tipos inesperados y fechas inexistentes en filtros, y cursores con campos que no sean texto. El parser del motor vectorial evita repetir búsquedas costosas ante atributos y longitudes malformados. Las pruebas de cada corrección reprodujeron antes el problema y comprobaron después su resolución.

Resultados locales: MCP 24 casos; consultas y regresión de egresos/panel 79; motor vectorial 12; controles existentes de Meta/archivos/recorridos/órdenes 50. Tipos dirigidos aprobados. El lint de las pruebas nuevas aprueba; el módulo MCP conserva doce avisos de tipos preexistentes fuera del cambio. CI incorpora los nuevos casos y el ensayo del motor. Se retira el lockfile de pnpm obsoleto; las instalaciones y despliegues siguen usando npm y sus package-lock.

La revisión previa `e156b208fd310ef62237702a3cfea22a20f9906c` aprobó los cuatro controles remotos: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36712110378), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36712110327), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36712110360) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/36712106451). CodeQL quedó activo para JavaScript/TypeScript, Python y GitHub Actions; un análisis completado no significa ausencia de alertas.

La protección de `main` continúa pendiente de guardar por la verificación personal de GitHub. Los respaldos conservan el incidente operativo descrito debajo. No se modifica producción ni se considera habilitada.

## Previsiones y controles automáticos de GitHub — 30/09/2026

Sin cambios ejecutables ni despliegue: API/web siguen en `a93268414c03b26013c181fe25e28281fad674b3`. Se añadieron nueve casos HTTP de ETA con sesiones, permisos, servicios y PostgreSQL reales: las cinco rutas exigen sus accesos correspondientes, separan contexto/colas/precisión/salud entre dos empresas y sólo permiten al supervisor publicar registros propios sin duplicarlos. Se usaron datos ficticios; únicamente la lectura del plan está sustituida. No se acredita carga máxima ni todas las entradas de negocio. Regresión dirigida de cuatro suites: 20 casos aprobados; tipos y lint aprobados. El lote de trece suites HTTP aprobó 273 casos localmente.

El check `http` ahora corre en todos los PR hacia `main`, sin filtros por archivos. La versión previa de ese cambio, `ca618cb6f415c79b2e811ae7b04f8144b2d6cfc6`, aprobó [fronteras HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36710587669), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36710587715) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36710587735). El resultado remoto de la incorporación de ETA se registra por separado.

Se activaron en GitHub el grafo de dependencias, las alertas de vulnerabilidades y las alertas de paquetes maliciosos. La protección de secretos y de pushes con claves ya estaba activa. Se solicitó la configuración inicial de CodeQL para JavaScript/TypeScript, Python y GitHub Actions; sus resultados deben comprobarse por rama y revisión. No equivale a una certificación de seguridad.

El incidente de respaldos continúa abierto; estas comprobaciones no normalizan las copias ni habilitan producción.

## Fronteras de producción y productos — 30/09/2026, 11:35 UTC

Sin cambios de código ejecutable ni nuevo despliegue: API/web conservan la fuente `a93268414c03b26013c181fe25e28281fad674b3`. Se añadieron 26 casos HTTP con PostgreSQL y dos empresas ficticias, usando sesiones, permisos, validación y servicios reales.

- Producción: listados aislados, recursos, familias, días y configuración; rechazo de edición/borrado ajeno y referencias a equipos, empleados, horarios, máquinas y pasos ajenos. Se comprobaron datos sin cambios después del rechazo, altas propias y concurrencia al asignar un paso a estaciones. Trece casos nuevos aprobados; tipos y lint aprobados.
- Productos: lectura, edición, duplicación y borrado; referencias cruzadas entre producto/ruta/alternativa/paso, migración mixta y campos internos rechazados sin escrituras parciales. Trece casos nuevos aprobados, con el interceptor real de publicación. Regresión dirigida: 33 casos en seis suites aprobados; tipos y lint aprobados. El plan y la entrega externa de eventos se sustituyen; no se ensayaron proveedores ni todos los tipos de configuración productiva.
- Planificación y producción: otras cuatro suites existentes, 42 casos aprobados. No equivalen a un ensayo completo de todo el taller.
- Se preparó un control de PR con PostgreSQL efímero, migraciones y doce suites HTTP explícitas, sin seeds ni accesos cloud. Su lote local aprobó 264 casos. El primer resultado de este workflow nuevo en GitHub se registrará al terminar; no se deduce del resultado local.
- Sobre el commit anterior `a1380019facc9c037a3d48af8ebcffbdf6f472dc` aprobaron [contenedores y HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36707647368) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36707647337).

El incidente de respaldos descrito debajo sigue abierto. Estas pruebas no normalizan las copias ni habilitan producción.

## Contratación vinculada y estado de respaldos — 30/09/2026, 11:08 UTC

API, ambos workers y web ejecutan la fuente `a93268414c03b26013c181fe25e28281fad674b3`. Backend: `registry.fly.io/grafoprint-staging-api@sha256:27859e1f7345e7232cb37fd2b61a07293af08cb6f9707420b9cd5a73b02c4fa6`; web: `registry.fly.io/grafoprint-staging-web@sha256:e974960a90585f7e4b6083143cee28b2d92c3778f6fb7c6b64aac4a3897e3026`. PDF y copiador conservan sus imágenes. Seis máquinas iniciadas y controles de salud disponibles aprobados. Sin nuevas migraciones, tamaños, fusiones ni cambios de producción.

- Las nuevas contrataciones usan la transacción preparada por el servidor. Los planes históricos conservan la gestión de suscripciones ya vinculadas y no ofrecen nuevas altas. Una notificación del proveedor no puede crear una suscripción histórica usando sólo los datos personalizados del navegador.
- Pasaron 62 casos API y ocho web, tipos/lint dirigidos y ambas compilaciones remotas. La API compilada en staging comprobó alta rechazada, renovación vinculada y catálogo limitado dentro de una transacción revertida. No se consultó Paddle ni se efectuaron pagos reales. El webhook firmado se ensayó localmente; no se declara validada una compra real.
- Postflight: 299 migraciones/checksums, mismos IDs y cantidades originales; 270 relaciones entre tablas de empresa sin cruces. Los datos del ensayo se revirtieron.
- **Respaldo pendiente de normalización:** la copia horaria de las 11:00 UTC falló y el monitor externo lo detectó. La última copia completa verificada sigue siendo la de las 10:42 UTC, detallada debajo. La custodia y copia posterior de esta nueva fuente aún no están verificadas. No considerar cerrado este control ni habilitar producción; el diagnóstico operativo permanece en el registro privado.
- El lote anterior `51ae83ba0d79def1a9fc42aa33a37eb9a5509d94` aprobó [contenedores y HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36704410307) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36704410632). Los resultados de este nuevo commit deben registrarse por separado.

Comprobaciones locales posteriores, sin nuevo despliegue: nueve casos HTTP con PostgreSQL y dos empresas para enlaces de presupuestos y órdenes. Se verificaron alcance del token, adjuntos públicos/privados/pendientes/ajenos, cabeceras, logos, campos internos, doble aprobación, revocación, caducidad y reemisión. Regresión de cuatro suites: 47 casos aprobados; tipos y lint del nuevo test aprobados. Firma de almacenamiento, notificaciones y lectura de plan sustituidas; no hubo proveedores externos. Otros diez casos existentes de aprobación de arte y concurrencia pasaron: incluyen revocación durante una decisión y cambios de capacidad entre lectura y escritura. No se acredita por estos ensayos el circuito completo de recibos/facturas ni la interfaz pública desplegada.

## Actualización de runtime y reportes — 30/09/2026, 10:44 UTC

API y ambos workers ejecutan la fuente `cf04d5773a52133e8d3479e6d7b4c20f6d8792c4`, imagen `registry.fly.io/grafoprint-staging-api@sha256:aab68158d8e357dc58f39963ef3231c698adfac4cea0f41dc71d4ec7db11f609`. La web usa `7a632da5bfbb83f059128153fd9755d783ee771a`, imagen `registry.fly.io/grafoprint-staging-web@sha256:241257c6d112c44c08fccb92e84b745944a708d5dc346ff4787a77ab96cb4a20`. PDF y copiador conservan sus imágenes. Se comprobaron las seis máquinas iniciadas, sus identidades/tamaños y controles de salud disponibles. Sin cambios de producción ni nuevas migraciones.

- Node 24.21.0 fijado por digest; compilaciones remotas con tipos aprobadas. Es una actualización del runtime, no una declaración de que desaparecieron todos los avisos nativos. Pasaron 73 pruebas locales dirigidas de configuración, accesos, sesiones, archivos y seguridad web. En la API desplegada se comprobó la versión real y conversión de audio con rechazo de formatos inválidos.
- Ensayo HTTP de staging repetido sobre la pareja nueva API/web: perímetro, origen, login, cookie protegida, aislamiento de empresas, permisos vigentes, MFA, rotación de contraseña y cierre de SSE tras revocación. Se retiraron únicamente los datos temporales del ensayo. Postflight: mismos IDs y cantidades originales, 299 migraciones/checksums y 270 relaciones sin referencias entre empresas.
- Reportes: 13 casos aprobados de planes/permisos, incluidos doce reportes de una empresa y un control positivo de otra, con nombres y montos distintos. Servicios, planes, permisos y SQL reales; identidad inyectada como fixture, sin acreditar nuevamente AuthGuard/JWT en esta suite. Tipos y lint dirigidos aprobados. Se corrigió el nombre de un rol de prueba sin cambiar código ejecutable.
- Copia posterior `d298d3c6-18c6-4ab3-8df7-aa5f9e7e2dc2`, completa a las 10:42:27 UTC: cuatro fuentes exactas y 13 archivos. Descarga, firma, descifrado y huellas aprobados. No se volvió a importar esta copia a PostgreSQL; el ensayo SQL/funcional completo sigue siendo el de las 09:17 UTC.
- El lote anterior `cab2aba197221dbf743d80ec74694b5b7fb22ab5` aprobó [contenedores y HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36702014840) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36702014768). El resultado de GitHub para esta actualización se registra por separado cuando concluya.


## Procesamiento de archivos y tesorería — 30/09/2026, 10:23 UTC

API y ambos workers ejecutan la fuente `45bf112cc9254403fc20ad2142715e92d525c547`, imagen `registry.fly.io/grafoprint-staging-api@sha256:1a51bda900534d3c6e6fcb77a0a07b2a6c9ada8da0809a0f3b840b408e4735aa`. Web, PDF y ejecutor de copias conservan sus versiones. Se verificaron las seis máquinas iniciadas, mismos tamaños y controles de salud disponibles aprobados. Sin migraciones nuevas ni cambios de producción. Los apartados inferiores conservan el estado histórico de cada ensayo.

- OpenNest, lector DXF y herramientas de audio reciben únicamente variables necesarias para su trabajo. Tres pruebas con secretos ficticios fallaron antes de la corrección; después pasaron 23 casos en cinco suites, incluidos procesos reales, cancelación, conversión AAC/Opus y DXF. Tipos y lint dirigidos aprobados. La compilación remota pasó con tipos y comprobación de audio como usuario sin privilegios.
- En la imagen desplegada se comprobó la lista permitida y un hijo real sin la variable secreta ficticia; también pasó conversión multimedia real y rechazo de archivos no válidos. Esto reduce la exposición por herencia de configuración, pero **no constituye un aislamiento del sistema operativo**: los hijos conservan UID y permisos de archivos del proceso padre.
- Copia posterior completa a las 10:16:01 UTC: cuatro fuentes exactas, 299 migraciones y 13 archivos. Descarga, firma, descifrado y huellas aprobados. Se conserva como ensayo SQL/funcional completo el de las 09:17 UTC detallado debajo; no se presenta esta descarga posterior como una nueva restauración SQL.
- Tesorería: diez casos nuevos y 37 solicitudes HTTP con PostgreSQL, sesiones y servicios reales. Se probaron permisos, cuentas/métodos/puntos de venta ajenos, transferencias entre empresas en ambos sentidos, imputaciones cruzadas y rechazo sin modificaciones parciales. La transferencia propia repetida conserva exactamente dos movimientos; la imputación propia y su reversión funcionan. Se sustituye la lectura del plan y las dependencias externas no utilizadas; no hubo emisión fiscal, correo ni llamadas a proveedores. Lint y tipos dirigidos aprobados.
- El commit anterior `ca8f45e1178e4ef6e3ddc6f1d32d1370b40b95e3` aprobó [contenedores y recorrido HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36699649192) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36699649179). La ejecución de GitHub sobre este lote nuevo se registra al finalizar; no se infiere de esos resultados anteriores.

## Permisos de Centro de Copiado y comprobaciones adicionales — 30/09/2026, 09:44 UTC

API y ambos workers ejecutan ahora la fuente `a949ba30571a7532c83c1f4a9087f6d3c3df79c7`, imagen `registry.fly.io/grafoprint-staging-api@sha256:4b4883f533a94cb8a3204f8420ce4d68b141bf19b255423361a65781831997d6`. Web y PDF mantienen las versiones de la tabla del apartado anterior. Mismos recursos y máquinas; builder temporal retirado al terminar. Sin nuevas migraciones, cambios de producción ni fusiones.

- Las dos operaciones de guardado de Centro de Copiado exigen `comercial.gestionar`; las vistas previas siguen disponibles con lectura. Reproducción local antes del cambio: cinco rechazos esperados fallaron. Después: 13 pruebas HTTP aprobadas con sesiones y roles reales. Los servicios de cálculo/guardado se sustituyen en esos tests; no acreditan el cálculo de una cotización completa.
- En staging, dos usuarios ficticios temporales probaron ambos guardados: lector 403, gestor 400 al alcanzar la validación de un cuerpo deliberadamente incompleto. No se guardaron cotizaciones. Las identidades temporales se eliminaron; postflight aprobó mismos datos históricos, 299 migraciones/checksums y 270 relaciones sin referencias entre empresas.
- Regresión Centro de Copiado: 73 pruebas aprobadas y una excedió cinco segundos; al repetir sólo su archivo, las cuatro pruebas pasaron sin cambiar código, timeout ni aserciones. Lint dirigido aprobado.
- Campañas, cupones, fidelización y desarrollo documental: 11 casos nuevos, 36 solicitudes HTTP con base y servicios reales; permisos, lecturas y referencias ajenas, rechazo sin escrituras parciales y altas propias comprobados. La lectura del plan se sustituye por un plan de prueba. Esto no cubre todos los recorridos ni acredita interacciones externas.
- CI anterior: dependencias aprobadas; contenedores compilaron y pasaron tipos, pero el ensayo HTTP conservaba una cookie anterior al cambio de contraseña. Se corrigió el ensayo para exigir revocación de la anterior y usar la cookie rotada, y se agregó arranque/espera explícitos del PDF. Sobre `170d04765ad52764f9b174a58c92031c7023a4b3` aprobaron [contenedores, tipos, migraciones y HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36698485609) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36698485608). No se omitieron controles.
- Respaldo posterior: copia completa a las 09:48:01 UTC con las cuatro fuentes vigentes, 299 migraciones y 13 archivos. Descarga, firma, descifrado y huellas comprobados. Esta copia no se volvió a importar a PostgreSQL: el ensayo SQL y funcional del mismo esquema se realizó con la copia anterior, como se detalla debajo.
- Inventario: 16 casos nuevos y 44 solicitudes HTTP con PostgreSQL, sesiones y servicios reales. Se comprobaron lectura por empresa, 14 operaciones denegadas al lector, rechazo de proveedor/variante/ubicación ajenos, lote mixto de precios sin escritura parcial y movimiento propio autorizado. Plan sustituido por un fixture; sin consultas de cambio ni modificaciones del inventario existente. Lint y tipos dirigidos aprobados. El intento de tipos de todos los tests juntos agotó la memoria disponible; no se aumentó la memoria de la Mac/Docker ni se cuenta ese intento como aprobado.

## Lote de seguridad y recuperación — 30/09/2026

**Estado actual:** API, web, ambos workers y generador PDF desplegados y saludables, en las mismas cinco máquinas y con los mismos recursos. No se modificó producción ni se fusionaron PR. Se conservan las mejoras del Inbox del PR #8 y la redirección del PR #9.

| Componente | Fuente | Imagen exacta |
| --- | --- | --- |
| API y ambos workers | `f78273ffa66fdb9d1216bf37bfe8309964b69a78` | `registry.fly.io/grafoprint-staging-api@sha256:4ff66704884319007798bb58a7140d75b72cb604f7cbed946ac8bde36cec8859` |
| Web | `6552177322633140bf5e5b53cc026f697b2d965b` | `registry.fly.io/grafoprint-staging-web@sha256:e29ab48c5e856e2056203714b9df34a67fa37ef75731463a464779133689a93d` |
| Generador PDF | `28c94c67381a69de85c94dfa12c176c67941004c` | `registry.fly.io/grafoprint-staging-pdf@sha256:db32ce06062ac320ce2b11b15e5b5b8ad2382455ec2462987a75e2d82cb87d75` |

- **Base:** migración aditiva `20260930020000_recuperacion_identidad`, total 299. Historial anterior y checksums conservados, cero migraciones pendientes. Se reaplicaron las concesiones del rol de ejecución y se verificó que el lector de respaldos puede leer las tres tablas nuevas sin escribir. No hubo seeds ni reinicio de datos. IDs y cantidades originales de empresas, usuarios, conversaciones, mensajes, envíos y archivos conservados después de limpiar los ensayos. Se verificaron 270 relaciones con empresa en ambos extremos, sin referencias cruzadas en los datos existentes.
- **Prueba HTTP real:** con dos empresas/usuarios ficticios temporales pasaron login, cookie Secure/HttpOnly/SameSite, rechazo de origen ajeno, perímetro de API, otra empresa rechazada, cabecera de empresa falsificada ignorada y permisos quitados efectivos de inmediato. Pasaron activación de MFA, revocación de sesiones anteriores, rotación al cambiar contraseña, nuevo login con segundo factor/código de recuperación y cierre del canal SSE al revocar su sesión. Datos temporales eliminados al finalizar.
- **Archivos reales:** después de vencer las firmas anteriores, la API emitió una subida de PDF con condición de creación única. Carga y confirmación 201 aprobadas, segundo confirmar sin duplicar cuota, reemplazo de bytes 412 y escritura con rol de sólo lectura 403. El driver también pasó multipart, hash de descarga, CORS exacto y rechazo sin firma. Se eliminaron únicamente los objetos y filas del ensayo.
- **Componentes:** FFmpeg 9.0.2 construido desde fuente verificada, con protocolos y formatos limitados; conversión AAC → Opus y rechazos de formatos no permitidos aprobados como usuario sin privilegios. pip 26.2.1 e importaciones de los motores verificadas. Etiqueta con texto/QR comprobada en la imagen final. PDF con Gotenberg 8.37.0 y Chromium 154.0.8037.57, actualizaciones de Debian aplicadas; documento real generado por red privada y solicitudes a URLs públicas/privadas rechazadas con 403. No tiene servicio público.
- **Dependencias:** auditorías de dependencias npm de producción sin avisos en los siete proyectos revisados. Se prepararon revisiones de Dependabot y un check de PR sin secretos, sin instalación de paquetes del PR ni fusión automática. Se activarán al integrar los archivos a `main`; todavía no acreditan una ejecución de GitHub. Esto no significa que todo aviso del sistema operativo haya desaparecido.
- **Interfaz:** sesión existente conservada y panel de la empresa demo cargado en Chrome tras recargar. Inbox muestra correctamente el vencimiento del acceso de prueba de Meta; no se enviaron mensajes ni se afirma haber repetido un intercambio real con ese token vencido.
- **Compilación:** tipos y builds remotos aprobados. Un primer push de la web falló en el registro después de compilar; el reintento final terminó correctamente. No se compilaron contenedores en la Mac ni se reinició Docker.

El ejecutor de copias se actualizó con las tres imágenes desplegadas y cuatro fuentes exactas (API, web, PDF y ejecutor). La copia posterior al cambio terminó; se descargó y descifró con firma válida, 299 migraciones, 13 archivos y cuatro archivos de fuentes con huellas correctas. Restauración SQL en base nueva aislada: 216 tablas y 1.591 filas, con dueño sin superusuario y sin login al terminar. La API del lote nuevo arrancó con esa base restaurada: login con MFA recuperada, lectura/alta de cliente, rechazo de otra empresa y de acceso sin sesión, y apertura de los 13 objetos con hash correcto. La red externa se bloqueó desde el sistema operativo; no se habilitaron cron, workers ni envíos. El rol del ensayo se dejó sin login. Healthchecks confirmó el cierre real. El builder temporal se retiró tras terminar las compilaciones.

**Límites:** estas verificaciones son evidencia de los recorridos indicados, no una certificación de las 675 rutas inventariadas ni garantía frente a cualquier ataque. Recuperación de cuenta por correo permanece deshabilitada hasta configurar y ensayar un transporte real. Coexistencia de Meta, carga sostenida, cambio completo a infraestructura de reemplazo y recuperación ante pérdida del teléfono requieren sus ensayos específicos. Los hallazgos y la cobertura detallada permanecen en el informe privado.


## Activación del respaldo y recuperación de la copia operativa — 30/09/2026

- El titular detectó que la nota larga de recuperación había sido recortada. Se invalidó aquella confirmación y se prepararon cuatro notas de 144–233 caracteres, con marcas de final. El titular confirmó las cuatro completas después de guardarlas. La llave privada de descifrado y la clave interna de Grafo permanecen fuera del ejecutor.
- Se activó un único ejecutor de 512 MB y una CPU compartida, región `iad`, volumen cifrado de 10 GB, red privada separada y sin servicios ni IP públicos. Imagen `registry.fly.io/grafoprint-staging-respaldo@sha256:c368bb3396bd49ef4f5a96228132a878c7e448cd40a551a773d198b43c099245`, código `4d9212683`. Proceso sin privilegios, configuración 0600, bloqueo exclusivo del volumen y reinicio `always`. No se ampliaron los cinco servicios de la aplicación.
- El primer intento no terminó y notificó fallo. Las comprobaciones de lectura a los tres proveedores y el siguiente intento completo aprobaron sin cambiar accesos; no se determinó la causa del primer fallo. Reiniciar el ejecutor produjo copias completas y reutilizó los 13 objetos sin cambios. No se publicaron éxitos manuales en el monitor.
- Interrupción controlada sólo del copiador a las 06:41:49 UTC, con respaldo y temporales en curso. Fly detectó `SIGKILL`, reinició automáticamente y completó otra copia a las 06:42:47, reutilizando los 13 archivos. No se reinició Docker ni ningún servicio de Grafo. El ensayo comprueba recuperación de ese proceso; no una pérdida del proveedor o del volumen.
- Se recuperó un comprobante operativo desde B2 con el lector y la firma pública reconstruidos de las notas. Descarga, firma, descifrado y huellas aprobados para el dump, los 13 archivos y las tres fuentes custodiadas. Restauración SQL nueva y aislada: 213 tablas, 298 migraciones/checksums, 1.588 filas. La descarga y restauración SQL del conjunto pequeño tomó unos 24 segundos; no representa el tiempo total de recuperación del servicio.
- Contra esa nueva copia, la API exacta desplegada pasó ingreso con MFA, ingreso de una segunda empresa, consulta/alta de cliente, rechazo entre empresas y acceso sin sesión denegado. Un adjunto se abrió por su ruta autenticada y los 13 archivos por el almacenamiento aislado con huellas correctas. Sin conexión externa, cron ni workers; accesos SQL del ensayo sellados y su Redis detenido al terminar. No se ensayó la interfaz web ni un proveedor cloud sustituto.
- Monitor externo activo: una hora de período y 30 minutos de gracia, correo habilitado y señales reales de fallo/éxito observadas. El ensayo previo de ausencia registró entrega del aviso por el proveedor; no se acredita lectura humana del correo.
- Horario observado sin intervención: inicio `2026-09-30T07:00:00.453Z`, cierre `07:00:49.761Z` y confirmación del monitor a las 07:00:50. Trece archivos reutilizados. Comprobante obtenido del catálogo B2 con lector separado y firma pública de las notas; descarga/descifrado verificados del dump, 13 archivos y las tres fuentes, incluida la revisión exacta del ejecutor `4d9212683`. Las fuentes se listaron sin extraer ni ejecutar. Se acredita este disparo horario; no es una garantía de que nunca fallen ejecuciones futuras.
- La configuración de reinicio pasó la validación de Fly. Continúan vigentes las 117 pruebas del paquete de recuperación; no se modificó su algoritmo en esta activación. Sin migraciones ni cambios de datos de staging, sin despliegue de la aplicación ni cambios en producción. La revisión integral de seguridad y el ensayo de recuperación completa en infraestructura sustituta siguen siendo trabajos separados.

## Preparación del ejecutor y ensayo funcional de recuperación — 30/09/2026

- API ensayada: `ce4e06fca19779ae4f7551f35a3e21e27734c523`, contra la copia restaurada de 213 tablas y 298 migraciones. Ingreso con MFA, consulta/alta de cliente y denegación entre dos empresas correctos. Identidades QA creadas únicamente en la recuperación; no se cambiaron claves de staging. Sandbox sin salida externa, cron y workers desactivados.
- Trece objetos recuperados abiertos y verificados por hash en el almacenamiento aislado; un adjunto de cliente comprobado además por su endpoint autenticado. Sin ensayo de interfaz web ni reconexión de Meta. Runtime SQL del ensayo sellado sin login al terminar.
- Código de backend y de web (`250b8643ab0ca6269c4d0e58a2d1ef45cf602d8e`) archivado, cifrado, protegido en B2 y recuperado con hashes correctos.
- Comprobante de ensayo firmado y protegido en B2; recuperación con lector separado y firma pública verificada. No se depende del recibo local para futuras copias.
- Aviso externo de ausencia ensayado: Healthchecks informó correo entregado. Umbral normal restituido a 90 minutos. La cuenta es gratuita; no recibe datos de clientes ni logs.
- Se crearon la app exclusiva de backups y su volumen de 10 GB dentro del presupuesto de backups acordado. Red privada separada, sin servicio HTTP público. Imagen construida en remoto; todavía **sin máquina operativa ni horario activado**. Falta confirmar la actualización de la firma pública en la custodia del titular y verificar arranque/ejecución programada.
- 117 pruebas del paquete de recuperación aprobadas, sin omisiones. Sin cambios al código, imágenes o tamaños de los cinco servicios habituales de staging ni a producción. Evidencia sensible y configuraciones fuera de Git.

## Recuperación del Inbox — validación local, 28/09/2026

Rama `codex/inbox-recuperacion`, basada en `main` después de integrar el PR #7 (`7e58b0735`). Este apartado no acredita todavía un despliegue nuevo.

- Una apertura durante una caída de la API muestra una pantalla de reconexión con la estética de Grafo. Espera hasta diez segundos por la sesión y vuelve a consultar automáticamente; conserva el control de acceso normal.
- Una interrupción con el Inbox abierto conserva en memoria el chat elegido, los filtros y los borradores. No reenvía mensajes automáticamente. Si el usuario reintenta un envío incierto, conserva su clave para evitar duplicados. Una revocación real de sesión/permisos descarta los borradores privados.
- Al apagar Nest se completan tanto los canales del Inbox como los de notificaciones generales. Se evita que sus conexiones HTTP impidan cerrar el servidor. Esto no convierte una única máquina en alta disponibilidad.
- Pruebas locales: 83 comprobaciones web (vista, editor, reconexión, ruta y transporte) y 34 de API/notificaciones; incluyen dos streams HTTP reales abiertos durante el cierre de Nest. ESLint de los archivos modificados y control de CSS. En Chrome, con la API local apagada apareció la pantalla de recuperación; al iniciar la API la misma pestaña volvió al Inbox autenticado sin recarga manual. Las integraciones y las tareas programadas locales permanecieron desactivadas.
- Los borradores sobreviven a la interrupción dentro de la pestaña; no se guardan en almacenamiento persistente del navegador. Cerrar o recargar completamente esa pestaña no está cubierto. No hubo envíos reales a Meta, migraciones ni cambios de recursos.

**Despliegue completado y comprobado a las 19:14 UTC / 16:14 Argentina.** La comprobación remota [CI 36468124321](https://github.com/studiocamaleon/gdi/actions/runs/36468124321) aprobó sobre `c64b203f776868808d2999450cebc77417a06574`: backend/web con tipos, migraciones, permisos y acceso HTTP en servicios desechables. El segundo commit agrega el manejo de un corte durante la lectura de la respuesta HTTP; no cambia el backend.

- Backend, API y ambos workers: código `ce4e06fca19779ae4f7551f35a3e21e27734c523`, imagen `registry.fly.io/grafoprint-staging-api@sha256:ec9736bf77cfda7795832df026cb0ce1731322cdfa2a4259c9e1889f8e6d135c`.
- Aplicación: código `c64b203f776868808d2999450cebc77417a06574`, imagen `registry.fly.io/grafoprint-staging-web@sha256:246e62ad433f32751838e5d148cec4e67775fd22b5b5ea2f2185731d1e1a132e`.
- Se publicó primero la aplicación para comprobar la pantalla de recuperación durante el reemplazo de la API anterior. En Chrome apareció el aviso; al terminar el despliegue la misma pestaña volvió a la sesión autenticada sin recarga ni login. La versión anterior aún demoró su cierre durante ese reemplazo.
- Con la versión corregida instalada, una segunda interrupción controlada envió `SIGTERM` manteniendo el límite de 120 segundos. La orden de detención terminó en **3,53 segundos**; el registro muestra salida por `SIGTERM`, sin `SIGKILL`. Se mantuvo apagada 25 segundos deliberadamente y el comando de arranque terminó en 3,30 segundos. Estas duraciones de comandos no son una garantía de disponibilidad. La pestaña mostró el aviso y volvió automáticamente otra vez.
- Los cinco servicios quedaron iniciados, con los mismos IDs, región y recursos; controles de salud aprobados e imágenes esperadas. Gotenberg no cambió. Salud web/API/base, protección Basic, restricción de la API directa, página de login y rechazo de webhook sin firma aprobaron.
- Comparación de base en transacciones de sólo lectura: **298 migraciones** y sus checksums intactos, ninguna pendiente, mismos IDs/cantidades de empresas, usuarios, conversaciones, mensajes, envíos y archivos. No se aplicaron migraciones ni seeds y no se renovaron secretos.
- El token temporal de Meta ya había vencido a las 15:00 Argentina. La recuperación en staging se acreditó hasta la vista autenticada con el aviso de vencimiento; no se presenta como una nueva prueba de envío ni de chat activo. Borradores y reintento sin duplicados se acreditan con las pruebas locales; los ensayos reales previos del PR #7 siguen documentados abajo.
- Builder temporal `fly-builder-graceful-haze-5428` retirado después de publicar ambas imágenes. No se aumentaron recursos ni se desplegó producción. El [PR #8](https://github.com/studiocamaleon/gdi/pull/8) conserva el arreglo separado; el [plan de producción](../../docs/preparacion-produccion.md) registra el siguiente orden de trabajo.


## Ensayo con dos operadores distintos — 28/09/2026

Continúa el lote funcional `d2677ff2a7bafcff648ee70d5258d3fb5c0692e1`, con las mismas imágenes, 298 migraciones y tamaños contratados. Se usaron dos sesiones independientes de Chrome (normal e incógnita), no dos pestañas de un único usuario.

- **Accesos:** el titular eligió personalmente la clave del segundo usuario ficticio. Su rol contiene únicamente `inbox.atender`: puede entrar al Inbox, pero el panel general y el contexto comercial están restringidos y no aparece el control para administrar la conexión. El administrador conserva sus permisos.
- **Responsables:** transferencia del administrador al operador reflejada en ambas vistas sin recargar, con evento privado que identifica origen, destino y autor. Al finalizar, el operador transfirió la conversación de vuelta al administrador. Responder con otra cuenta no cambió al responsable.
- **Autoría y entrega:** con el operador a cargo, el administrador respondió a las 17:06:42 UTC; luego respondió el operador a las 17:06:55 UTC. Ambos envíos fueron `ACEPTADO` y `DELIVERED`, con autores distintos conservados en los mensajes y visibles internamente. No se agregó una firma al texto enviado al cliente.
- **Notas privadas:** una nota del operador apareció automáticamente en la sesión del administrador, conservó su autor y no creó un envío a Meta ni cambió la fecha del último mensaje de la bandeja.
- **Lectura compartida:** con los chats desplazados hacia mensajes anteriores, una entrada real apareció en el filtro Sin leer del administrador. Al desplazarse el operador hasta los mensajes nuevos, ese filtro quedó vacío también para el administrador, sin recargar. Las revisiones persistidas de entrada y lectura coincidieron al finalizar. No se enviaron confirmaciones de lectura a WhatsApp como parte de esta acción interna.
- **Filtros:** Mías quedó vacío para el administrador después de transferir, aunque había respondido; Participé mantuvo la conversación. El operador combinó Mías + Activas y luego Sin responder. Resolverla desde el operador la quitó de Activas y la mostró en Resueltas en la otra sesión. Una nueva entrada real a las 17:08:38 UTC la reabrió, conservó al responsable y actualizó ambas listas. Sin responder incluyó esa última consulta. La transferencia de vuelta quitó la conversación de Mías del operador. Se limpiaron los filtros de ambas cuentas al finalizar.
- **Credencial de prueba:** el primer intento del operador, a las 16:56:29 UTC, fue rechazado por Meta con `131005`, antes del vencimiento informado de las 17:00 UTC. No se lo reintentó ni se lo presentó como entregado. El titular generó otro token, Graph confirmó aplicación/permisos/perfil y se activó para el mismo canal; vence a las 18:00 UTC / 15:00 Argentina. Tras una nueva entrada real, los dos nuevos envíos mencionados arriba fueron entregados. Renovar resolvió este ensayo; no demuestra la causa exacta ni una solución permanente del rechazo de Meta.
- **Reinicio observado:** al cargar el secreto, Fly demoró unos dos minutos en reemplazar la máquina API. Durante ese intervalo una apertura del Inbox mostró una excepción de servidor y las vistas anteriores cerraron el acceso al vencer/cambiar el canal. Recargar con la API y la nueva autorización activas recuperó ambas sesiones sin volver a ingresar ni perder historial. Mejorar esa pantalla transitoria y el drenaje del reinicio queda como seguimiento operativo; no se amplió infraestructura.
- **Revisión final focalizada:** se revisaron autorización de operadores, aislamiento por empresa/canal, autores, transferencia y conflictos, notas sin envío, lectura por revisión, consultas de filtros, entrega de archivos privados y propagación de eventos. No se identificó un bloqueo nuevo en esos recorridos. La revisión no equivale a auditar todos los endpoints de Meta ni a probar coexistencia. El diff no modifica la web comercial/Grafo3D/Vercel; se retiró de una nota histórica un identificador privado de la empresa de prueba. No se editaron migraciones aplicadas.

Los checks funcionales sobre `0b016d534a7939d1d91b182424735aeba1430fe6` aprobaron, incluidos contenedores, tipos, migraciones y login; los cambios de este ensayo son documentación. Se conserva como antecedente el aviso de espacio en blanco al final de una migración ya aplicada, sin alterar su checksum. Las pruebas reales de archivos del apartado siguiente siguen vigentes. La grabación con micrófono y formatos/navegadores adicionales requieren ensayos separados. No se fusionó el PR ni se modificó producción durante esta comprobación.

## Ensayo real previo al cierre del PR #7 — 28/09/2026

Mismo lote funcional desplegado `d2677ff2a7bafcff648ee70d5258d3fb5c0692e1`, 298 migraciones. No se recompilaron ni desplegaron imágenes, se cambiaron tamaños o se modificó producción durante este ensayo.

- **Acceso:** token temporal renovado personalmente por el titular, verificado con Graph (aplicación, permisos, número, suscripción y perfil HTTP 200), importado únicamente en la API y activado cifrado para la misma empresa/destinatario de prueba. Vence el 28/09 a las 17:00 UTC / 14:00 Argentina. El reinicio de API quedó saludable; se conservó el historial. No se copiaron secretos a la aplicación local ni a Git.
- **Texto:** entrada real desde WhatsApp de escritorio y respuesta desde el editor del Inbox a las 15:21 UTC. Meta aceptó y confirmó `DELIVERED`. El rechazo anterior `131005` no se reprodujo con esta credencial. La primera respuesta aceptada asignó automáticamente la conversación al autor y dejó el evento interno correspondiente.
- **Archivos salientes:** PDF, PNG, audio M4A de tres segundos, video MP4 de tres segundos y sticker WebP sintéticos, cargados y enviados desde la interfaz de Grafo. Los cinco llegaron al WhatsApp receptor, con `DELIVERED` acreditado y copias privadas en estado `LISTO`, sin error. Junto al texto hubo seis envíos aceptados, sin duplicados ni reintentos.
- **Archivos entrantes:** imagen, audio, video y sticker devueltos desde el mismo chat de WhatsApp, más el PDF adjuntado desde el equipo. Los cinco aparecieron sin recargar el Inbox y terminaron `LISTO` con archivo privado. La imagen reenviada llegó como JPEG; se conservó el formato recibido. No se usaron webhooks fabricados.
- **Visores y reproducción:** imagen saliente de 640 × 360 abierta dentro de Grafo; ambos stickers cargados a 512 × 512; audio entrante reproducido hasta el final (tres segundos, sin error); video entrante cargado y reproducción iniciada. PDF entrante de una página renderizado por el visor incrustado. Su descarga desde Grafo mide 1176 bytes y coincide por SHA-256 con el original. El observador automatizado de descarga venció, pero el archivo efectivamente guardado en Descargas acredita la descarga.
- **Validación de entrada:** archivo de texto inerte con extensión no admitida rechazado por el selector de documentos antes de abrir la revisión/envío. No se envió ese archivo a WhatsApp.
- **Notas y estados:** `/nota` guardó una nota privada con autor; no creó un envío a Meta ni cambió el último mensaje de la lista. Cerrar como Resuelta y recibir una nueva entrada real reabrió la conversación automáticamente, conservó al responsable y dejó historial interno. La lectura observada sigue siendo del único usuario existente; no se presenta como prueba entre operadores distintos.
- **Infraestructura:** salud web/API y base correctas, protección privada requerida, API directa restringida y webhook sin firma rechazado. Se mantuvieron los recursos contratados y las cinco aplicaciones.
- **Segundo operador:** tras la autorización del titular, se crearon desde Configuración un rol con sólo `inbox.atender` y un usuario ficticio de la empresa de prueba. El acceso habitual del administrador se conserva; la segunda sesión se preparó en una ventana incógnita y llegó al cambio obligatorio de clave, que debe completar el titular. Todavía no acredita transferencias ni lectura entre usuarios distintos.
- **CI con base actualizada:** `main` se incorporó sin conflictos a la rama; las comprobaciones del PR y del push sobre `0b016d534a7939d1d91b182424735aeba1430fe6` terminaron correctamente ([PR CI](https://github.com/studiocamaleon/gdi/actions/runs/36444669821), [push CI](https://github.com/studiocamaleon/gdi/actions/runs/36444655286)). El diff contra `main` no incluye cambios de la web comercial, Grafo3D ni configuración de Vercel. Esto no modifica la versión funcional instalada en staging.
- **Pendiente para cerrar:** ensayo en dos sesiones con usuarios distintos y revisión final del diff. La grabación con micrófono real y la matriz completa de navegadores/formatos no se acreditan con los archivos sintéticos. No se marcó el PR listo ni se fusionó.
- **Límites de Meta:** el receptor conserva desactivadas sus confirmaciones de lectura; no se infiere `read` de una respuesta. La aprobación/alta pública, coexistencia e importación real de historial siguen siendo ensayos separados. El aviso de facturación de la cuenta de prueba continúa; no impidió estos mensajes dentro de la ventana de atención y no se cambió facturación.

Evidencia detallada, archivos de prueba, claves y capturas permanecen fuera del repositorio. Se omiten números e identificadores privados.

## Diagnóstico de rechazo de envío — 28/09/2026

Mismo código desplegado `d2677ff2a7bafcff648ee70d5258d3fb5c0692e1`, sin cambios de imágenes, migraciones, recursos ni producción.

- **Incidente:** la entrada real de las 07:26:55 UTC se recibió y abrió la ventana de atención. Dos respuestas del usuario fueron rechazadas por Meta con `131005`, sin WAMID. Una única prueba técnica directa expresamente autorizada reprodujo HTTP 403 / `131005`, con detalle de problema de token o permisos. No fue aceptada ni entregada; no se reintentó automáticamente.
- **Autorización anterior:** Graph declaraba token vigente, aplicación correcta, ambos permisos de WhatsApp concedidos, usuario administrador, número perteneciente a la cuenta y app suscripta. La cuenta tenía revisión `APPROVED` y el panel no exigía acciones por restricciones. Sin embargo, la consulta de perfil del mismo número devolvía código `10` (falta de permiso). No se identificó por qué Meta rechazaba esa credencial pese a declararla válida.
- **Credencial nueva:** el nuevo token disponible en el panel conserva aplicación y permisos y permite consultar el perfil (HTTP 200). Se activó a las **07:47:20 UTC**, cifrado en la misma base, conservando el historial; vence a las **09:00 UTC / 06:00 Argentina**. Se actualizó sólo el secreto del operador de API. El reinicio temporal de su única máquina interrumpió la conexión del Inbox; Fly confirmó recuperación saludable. No se copiaron secretos a la configuración de la aplicación local.
- **Pantalla:** después de recargar muestra la nueva vigencia y conserva los mensajes. La renovación abre una generación nueva y exige otra entrada para habilitar respuesta libre; no se modificaron fechas para forzar la ventana. Los intentos rechazados se conservan en la base, sin ofrecerse como envíos de la nueva generación.
- **Verificación HTTP a las 07:47 UTC:** salud web/API y base disponibles; Basic requerido, API directa restringida, login accesible y webhook sin firma rechazado.
- **Aviso separado:** `health_status` informa `141006` de facturación para conversaciones iniciadas por la empresa en la WABA de prueba, tanto con el token anterior como con el nuevo. Eso no acredita la causa de `131005`; no se agregó un medio de pago ni se cambió facturación, publicación o revisión de la app.
- **Pendiente al registrar:** nueva entrada del destinatario y respuesta desde el Inbox, con aceptación y entrega acreditadas por Meta. La consulta de perfil exitosa no demuestra por sí sola que el envío esté resuelto. Resultados crudos y credenciales permanecen fuera de Git; se omiten teléfonos e identificadores privados.

Referencia consultada: [códigos de error y autorización de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes).

## Lote de Inbox, equipo y medios — 28/09/2026

Código `d2677ff2a7bafcff648ee70d5258d3fb5c0692e1`, [CI completo aprobado](https://github.com/studiocamaleon/gdi/actions/runs/36385216857), [PR #7 en borrador](https://github.com/studiocamaleon/gdi/pull/7), sobre el #5. No se fusionaron PR ni se modificó producción.

- **Alcance del lote:** apertura automática de medios privados, visor PDF e imágenes, audio/video/stickers compactos, grabación con cancelar/enviar, menú de adjuntos y revisión previa; orden por último mensaje, responsables y autoría, notas internas con `/nota`, estados Activa/Resuelta y lectura compartida. Filtros colapsados inicialmente, exclusivos por responsable/estado, combinables entre categorías y limpieza sin desplegarlos. Inbox independiente, sin cabecera duplicada ni botón de actualización manual.
- **Base de datos:** de 295 a **298 migraciones**: `20260928120000_inbox_cargas`, `20260928180000_inbox_equipo` y `20260928200000_inbox_estados_lectura`. Checksums históricos íntegros; migrador separado; permisos de datos de las nuevas tablas/columnas verificados sin DDL, privilegios elevados ni acceso al historial Prisma para el rol de ejecución. Sin seed/reset. Se conservaron los identificadores del tenant, 2 usuarios, 1 conversación, 12 mensajes, 5 envíos y 3 archivos existentes.
- **Backend instalado:** `registry.fly.io/grafoprint-staging-api@sha256:09236f6e89c37a886c42b2625ab1dbb4d306b9c07fb01972d84bde4415433496`, reutilizado por API y ambos workers. Los tres despliegues terminaron correctamente. Gotenberg no cambió.
- **Validación remota:** CI compiló backend y Next con tipos, comprobó las 298 migraciones y el rol limitado en una base desechable, pruebas Meta simuladas y login/BFF. En la API real de Fly se convirtió un audio sintético M4A a OGG Opus mono con el servicio de medios (11296 bytes). No se envió ese archivo a Meta ni se guardó como archivo de la empresa.
- **Canal de prueba:** token renovado personalmente por Lucas, verificado con Graph y activado como nueva generación conservando el historial. Vence el **28/09/2026 a las 08:00 UTC / 05:00 Argentina**. Se actualizó el secreto del operador de API y la credencial cifrada; no se copiaron credenciales de staging a la aplicación local. Esta publicación no envió mensajes nuevos a WhatsApp.
- **Web instalada:** `registry.fly.io/grafoprint-staging-web@sha256:1e756f53b4ddcc8eb9d21a2e4ad6ce5397e789020e5e15bb886c3d602790988f`. Compilación remota con tipos, instalación y controles de Fly aprobados. Las cinco máquinas conservan identificadores, región `gru` y recursos; las imágenes coinciden con el lote y todas están iniciadas con sus comprobaciones de salud aprobadas.
- **HTTP final (07:15 UTC):** web/API saludables, base conectada, Basic obligatorio en rutas privadas, API directa restringida, login accesible con la protección correcta y webhook sin firma rechazado. Se mantuvieron los accesos existentes de la empresa en Chrome.
- **Chrome real:** filtros inicialmente colapsados y sin criterios; responsabilidad y estado exclusivos; combinación Sin asignar + Activas + Sin responder aplicada y colapsada; × limpia sin abrir el panel. Autores históricos visibles para el equipo. Selector de responsables sin modal y presencia neutral, sin estados simulados en staging. `/nota` abre el editor interno y se puede salir sin guardar.
- **Visores:** PDF ficticio existente de una página renderizado dentro de Grafo desde un `blob:` privado, sin descargarlo al disco ni renovar manualmente. PNG histórico recibido como documento cargado automáticamente y ampliado en el visor, resolución comprobada de 1501 × 861. Capturas guardadas fuera de Git. No se subieron ni enviaron archivos nuevos durante esta verificación.
- **Actualización en vivo:** dos pestañas con la misma sesión real de la empresa. Resolver y reabrir cambió el estado en ambas sin recargar y agregó los dos eventos internos con autor y fecha. Se dejó la conversación Activa, sin responsable y sin filtros. La fecha de la lista siguió indicando el último mensaje de WhatsApp, no los eventos internos. Esta prueba no equivale a un ensayo con dos operadores distintos; la lectura compartida y los conflictos entre operadores se comprobaron en integración local.
- **Recuperación del build:** las primeras transferencias fallaron y el fallback HTTPS devolvió 500 de `h2c`. Recrear el builder durante los reintentos perdió la caché. El intento final conservó el builder, usó `--https-failover=false` y completó compilación y transferencia. No se demostró una causa única de las interrupciones. El diagnóstico de conexión de Fly aprobó; no se modificaron el código, TLS ni los recursos para sortearlas.
- **Cierre operativo:** builder temporal `fly-builder-solitary-hollow-7145` eliminado; el inventario final contiene sólo las cinco apps de staging y ningún builder. No se reinició Docker, no se compilaron contenedores en la Mac ni se ampliaron servidores.
- **Límites pendientes:** esta publicación no acredita un intercambio nuevo de audio/video, PDF entrante, grabación desde cada navegador, carga concurrente, Embedded Signup con número de cliente, coexistencia ni importación de historial. La presencia real de operadores, firma visible al cliente, llamadas y reportes son trabajo posterior. Después de renovar el canal, un mensaje entrante nuevo del destinatario habilitado permite probar respuesta libre y adjuntos; no se forzó artificialmente la ventana de atención.

## Adjuntos recibidos y tarjetas compactas — 27/09/2026

Interfaz y corrección de recepción `6e0ac9129402bae0f707aa7ff0f74fee9dde622e`, [CI aprobado](https://github.com/studiocamaleon/gdi/actions/runs/36368110136). Continúa en el [PR #7 en borrador](https://github.com/studiocamaleon/gdi/pull/7), sobre el #5. No se fusionaron PR ni se modificó producción.

- **Recepción:** el archivo real llegaba con tipo de mensaje `document` y MIME `image/png`; la comparación estricta lo enviaba a revisión con `FORMATO`. Ahora se admiten imágenes, audio y video de los formatos conocidos cuando WhatsApp los entrega como documentos. Se conservan tamaño por MIME, firma binaria, hash y descarga autenticada. No se habilitan formatos arbitrarios.
- **Recuperación real:** después de renovar el token y desplegar el worker, se reencoló exclusivamente el PNG afectado, comprobando empresa, canal, destinatario, formato y ausencia de archivo. Se conservó el contador de intentos y se registró en privado el estado anterior y la nueva generación autorizada. Terminó `LISTO`, `image/png`, **105081 bytes**, privado, y la cuota aumentó exactamente ese tamaño una sola vez. La conversación cambió a disponible sin recargar. Chrome abrió la copia de R2: imagen completa de **1501 × 861**.
- **Interfaz:** tarjeta de 300 px, icono, nombre limitado a dos líneas, formato/tamaño y acción en una fila; la vista previa aparece al abrir. También reconoce la imagen cuando el mensaje original es un documento. Revisión visual local con PDF/JPEG ficticios y en staging con el PNG real.
- **Validación local:** 29 pruebas unitarias de media, 15 integradas de adjuntos y 28 de interfaz aprobadas. ESLint y control de CSS aprobados. El chequeo completo de tipos local alcanzó el límite de memoria; las compilaciones remotas de API/web y CI aprobaron sin omitirlo. No se reinició Docker ni se ampliaron recursos.
- **Plantilla PDF:** el catálogo real y el MCP de Meta informan `APPROVED`. El primer intento desde Grafo se detuvo con `409` antes de reservar un envío: dos consultas reales devolvían distinta URL en `components[0].example.header_handle[0]`. La corrección excluye las muestras de la versión, conservando formato, texto, estado, categoría y acciones. Sus 17 pruebas unitarias pasan, y las dos respuestas reales ahora producen la misma versión. La corrección quedó desplegada en API y ambos workers desde `44cf17135fed87a0d61e4e7b1256190ff4c4ee2e`, con [CI completo aprobado](https://github.com/studiocamaleon/gdi/actions/runs/36369051527).

- **PDF real desde el Inbox:** el operador preparó un archivo ficticio de 1176 bytes mediante el servicio normal de archivos, asociado al cliente de prueba y privado; no se subió desde la ficha de cliente. En Chrome se eligió la plantilla aprobada, sus dos valores y ese archivo. Hubo un único envío efectivo: `sent` a las **02:22:12 UTC del 28/09** y `delivered` a las **02:22:13 UTC**, ambos correlacionados y procesados. La interfaz pasó a Entregado sin recargar. La copia saliente del Inbox quedó `LISTO` en R2, con SHA-256 idéntico al original. Lucas confirmó apertura correcta en el celular.
- **Apertura desde Grafo:** Chrome descargó el PDF desde la tarjeta del Inbox: 1176 bytes, idéntico al original por SHA-256. La descarga ocurrió aunque el observador automatizado no capturó el evento; se comprobó en Descargas y en los archivos guardados. La imagen tiene vista previa en el chat; el PDF se descarga, no tiene visor incrustado. Una nueva entrada real del destinatario apareció y abrió la ventana de respuesta. La muestra local de diseño se cerró para dejar a Lucas en el Inbox real de staging.
- **Versiones finales:** backend `registry.fly.io/grafoprint-staging-api@sha256:7a75429b65683ca4fdd62960fe7f6433951cac8eb8cfb435a91e53dedb69e343` (API y ambos workers, código `44cf17135`); web `registry.fly.io/grafoprint-staging-web@sha256:e3d649dfff8882879828d2a20ed47de5412eafeb4a72ed576b67a2aa326e19ab` (código `6e0ac9129`; el cambio posterior sólo afecta al backend). Salud web/API aprobada. Mismas máquinas, región y tamaños; 295 migraciones, sin cambios de esquema. Gotenberg y producción no se modificaron. Builder temporal `fly-builder-wistful-grass-5617` eliminado.
- **Credenciales:** token renovado por Lucas, guardado cifrado para la nueva generación y actualizado en el secreto del operador de API. Vencimiento **28/09/2026 03:00 UTC / 00:00 Argentina**. No se copiaron credenciales reales al entorno de la aplicación local. No se modificó la revisión de Meta.
- **Alcance:** se probaron PNG entrante como documento y PDF saliente por plantilla. Audio/video, PDF entrante nuevo, carga concurrente, coexistencia e historial necesitan sus propios ensayos. El usuario indicó que sus confirmaciones de lectura están apagadas; no se inventó un estado `read`. La carga manual de archivos en la ficha del cliente todavía no tiene interfaz; el selector sí acepta archivos preparados por el servicio y PDF comerciales emitidos. No se valida esa carga manual mediante la preparación de la muestra.

La referencia de [media de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/media) se consultó el 27/09 (actualización indicada: 16/06/2026). La combinación `document`/PNG se comprobó en el webhook y la descarga reales; no se deduce de la lista de formatos de envío.


## Ensayo de texto anterior — 27/09/2026

Código desplegado `246bf36b5203de4004ae8b007bfcbff47c649c9a`, [CI aprobado](https://github.com/studiocamaleon/gdi/actions/runs/36346485240), [PR #7 en borrador](https://github.com/studiocamaleon/gdi/pull/7), dependiente del #5. API, web y ambos workers corresponden al mismo lote. No se fusionaron PR ni se modificó producción.

- **Neon:** 295 migraciones; última `20260927210000_inbox_destino_prueba`. Aplicación aditiva, permisos del rol de ejecución comprobados, sin seed/reset. Se conservan conversaciones e intentos anteriores.
- **Backend:** `registry.fly.io/grafoprint-staging-api@sha256:8e90fad026a371c46fb85acdcd4242a5b54ce88f868c19006b93c5e43dc3826f` (API y ambos workers).
- **Web:** `registry.fly.io/grafoprint-staging-web@sha256:8cea2d18892299621041c9b9c108249627aa0cfe24aac73be3f7557a7dc002e6`.
- Las cinco máquinas conservan tamaños/región; Gotenberg sin cambios. Salud HTTPS de web/API aprobada y máquinas actualizadas iniciadas. El builder temporal fue eliminado al terminar. El primer build web en Fly falló en `next/font`; la repetición del mismo código aprobó, al igual que GitHub, sin omitir tipos.
- Corrección local: **119 pruebas API** entre la corrida y la repetición del spec ajustado; **30 pruebas web**, TypeScript API/web y ESLint aprobados. Comprueba destino explícito distinto del identificador, recepción/estados canónicos, cambios de configuración antes del POST, renovación y datos inválidos. No hace llamadas reales a Meta desde los tests.
- Token renovado personalmente por Lucas y comprobado con Graph. Canal PRUEBA activado, vencimiento **27/09/2026 22:00 UTC (19:00 Argentina)**. El aviso muestra la hora en formato de 24 horas. La relación exacta entre destino de envío e identidad del contacto queda sólo en configuración privada.
- **Ensayo real DEMO-0004 desde Chrome:** una plantilla de texto aceptada, `sent` y `delivered` recibidos por webhook. La entrada real del destinatario apareció en las dos pestañas sin recargar y abrió la ventana de 24 horas. Una respuesta libre desde Grafo también fue aceptada y entregada; ambas pestañas actualizaron el contenido y los checks automáticamente. Al recargar una de las pestañas se recuperaron los mensajes y estados conservados, sin reenviar.
- Los estados se verificaron por el WAMID y correlación del intento, cuenta, número y destinatario exactos; trabajos completados. El intento DEMO-0003 rechazado con 131030 se conserva en el registro: no se borró ni reintentó automáticamente. Al renovar la generación, los intentos de la generación anterior ya no se ofrecen como envíos actuales en la pantalla.
- **No se recibió `read` al cierre del ensayo:** no se infiere lectura de una respuesta. Los crudos de esta cuenta se revisaron también sin filtrar por empresa: cuatro estados `sent`/`delivered` para los dos envíos del ensayo, sin `read`, sin estados descartados ni errores de procesamiento. El soporte de `READ` está validado en local; para comprobarlo realmente hace falta un receptor que comparta confirmaciones de lectura. Ver [referencia de estados de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status) y [privacidad de las confirmaciones](https://faq.whatsapp.com/665923838265756/). La plantilla PDF sigue `PENDING`, consultada también mediante el MCP oficial. Quedan aparte el ensayo de archivos, la conexión real por Embedded Signup, coexistencia y sincronización de historial con un número elegible.

Los apartados siguientes son registros históricos y pueden describir versiones o pendientes ya superados por este resultado.

## Inbox desplegado y primer ensayo — 27/09/2026

Versión `ca59f3a242d32d417cfc122791f4b40744a255b1`, [PR #7 en borrador](https://github.com/studiocamaleon/gdi/pull/7), dependiente del #5. [CI remoto aprobado](https://github.com/studiocamaleon/gdi/actions/runs/36344054206): backend/Next con tipos, migraciones, permisos y login/BFF. No se fusionaron PR ni se cambió producción.

- Neon: de 283 a **294 migraciones**, comprobados los checksums existentes y los permisos del rol de ejecución. Sin seed/reset.
- API y ambos workers: `registry.fly.io/grafoprint-staging-api@sha256:db1fa0efb94805cdb24e1bf294cba65bede09643837c335901a92df2f7ac26e1`.
- Web: `registry.fly.io/grafoprint-staging-web@sha256:d359fe6dafbf3f4771b968c3daa43f4cbadca16168ad5642083c91c233ff0977`.
- Las cinco máquinas conservan identificadores, región y tamaños; Gotenberg no cambió. Builder temporal eliminado. Salud web/API aprobada, Inbox abierto en Chrome con sesión real de la empresa demo.
- Canal PRUEBA activado tras verificar token, activos y suscripción en Graph; credencial cifrada y clave de cifrado concordante entre API/worker. No se crearon autorizaciones Embedded Signup, altas ni historiales ficticios. Piloto anterior apagado.
- Envío de plantilla de texto desde el Inbox: **rechazado, código Meta 131030, sin WAMID ni entrega**. El intento aparece en otra pestaña sin recargar. Se conserva el registro y no se reintenta automáticamente.
- Diagnóstico: Meta recibe en el webhook una identidad distinta del formato que aceptó en el envío anterior desde su lista de destinatarios de prueba. La corrección separa ambos campos sólo en PRUEBA, sin reglas globales por país ni cambios en la identidad de la conversación.
- **Pendiente:** desplegar la corrección y repetir el ensayo real. El token inicial vence el 27/09 a las 20:00 UTC; renovarlo antes del ensayo. Entrega, lectura y respuesta desde este Inbox todavía no están acreditadas. La plantilla con PDF sigue pendiente de aprobación.

Las secciones anteriores en el tiempo que siguen describen el estado de cada momento, no el despliegue actual.

## Lote Inbox y canal de prueba — local, 27/09/2026

Backend del canal `a248d97c6`, rama `codex/inbox-canal-pruebas`. Implementación y límites en [meta-inbox-canal-prueba.md](../../docs/meta-inbox-canal-prueba.md). **No desplegado ni activado todavía:** Fly conserva el piloto y Neon conserva las 283 migraciones registradas abajo.

- Desarrollo y tests: 294 migraciones, sin seed/reset; comprobados lectura y permisos de escritura de las columnas nuevas con el rol de ejecución local.
- Meta API: 464 pruebas aprobadas entre la corrida general y la repetición de los archivos ajustados. Incluye 19 pruebas nuevas del canal y un caso nuevo de adjuntos con destinatario permitido/ajeno. Graph simulado, PostgreSQL/Redis locales.
- Interfaz: 69 pruebas, TypeScript API/web, ESLint de los archivos modificados y control de CSS aprobados. Revisión en Chrome en temas claro y oscuro con datos ficticios; API y web locales saludables.
- Firma, cola, deduplicación, ventana de 24 horas, plantillas, entrega/lectura, dos suscripciones SSE con buses separados, vencimiento, permisos, aislamiento y renovación comprobados localmente.
- Falta compilación de contenedores en remoto y recorrido real completo en staging. El workflow se habilitó para esta rama; no recibe secretos cloud ni despliega. No confundir esta evidencia local con la prueba real del piloto documentada en [meta-prueba-plantillas.md](../../docs/meta-prueba-plantillas.md).

## Lote local posterior: recepción Meta (sin desplegar)

`codex/meta-recepcion-piloto` prepara la bandeja de recepción interna. La migración `20260925223000_meta_recepcion_piloto` se probó sólo en una base local desechable con 284 migraciones. Neon conserva las 283 migraciones y Fly conserva `7efabd87213e`; no se importó el interruptor de recepción. Ver pruebas y procedimiento de activación en [meta-recepcion-piloto.md](../../docs/meta-recepcion-piloto.md). El [CI remoto 36195604016](https://github.com/studiocamaleon/gdi/actions/runs/36195604016) aprobó API/Next con tipos, migraciones y permisos, ensayos Meta y login/BFF sobre `715c7084346cad30addc149fe0856bdb815a1b7d`. También pasaron 60 pruebas API, 4 de interfaz, TypeScript frontend y revisión visual local con datos ficticios. El código está en el [PR #5 en borrador](https://github.com/studiocamaleon/gdi/pull/5), dependiente del #4. Esta nota no acredita recepción real ni coexistencia.

Ensayos con el Compose aislado `grafoprint-staging-local`, en la Mac y en un ejecutor temporal de GitHub, y comprobaciones posteriores contra los proveedores de staging. Todos usaron datos sintéticos. Las credenciales cloud se usaron desde la Mac y desde las máquinas Fly a través de su almacén de secretos; no se incorporaron al repositorio ni al workflow.

## Comprobaciones locales

Comprobado:

- Compilación Nest con chequeo de tipos en Node 24 del host.
- TypeScript de la aplicación web con `--noEmit --incremental false`.
- ESLint de los archivos TypeScript modificados.
- En la preparación inicial: siete pruebas existentes del BFF, todas aprobadas. La ampliación de acceso privado se detalla debajo.
- Sintaxis de los cinco manifiestos TOML y de Docker Compose.
- Las **280 migraciones** aplicadas desde cero en PostgreSQL 16, como dueño de base sin superusuario.
- Rol de ejecución sin superusuario, creación de roles ni `BYPASSRLS`; permisos de DML sobre tablas actuales y futuras.
- Rechazo de creación de tablas y lectura de `_prisma_migrations` con el rol de ejecución.
- Bootstrap repetible sin cambiar contraseña/nombre; rechazo de un segundo administrador, elevación de usuarios y reactivación de usuarios inactivos.
- Bootstrap ejecutado sin entregar la variable de conexión del migrador.
- Rechazo de nombre de base/esquema distintos del destino explícito y exclusión de los archivos de secretos de Git.
- Imagen de backend Linux amd64 construida; carga de Node, Prisma, sharp y el módulo ESM de geometría comprobada dentro del contenedor.
- Python 3.12, compas_nest, SciPy y ezdxf importados correctamente en esa imagen.
- Repetición de migraciones (sin pendientes), creación/verificación del rol, bootstrap y ensayo de permisos también ejecutados dentro de la imagen Linux.
- API iniciada en modo producción: salud, autenticación directa del administrador, cierre de sesión y rechazo del registro público.
- Worker de geometría: trabajo de cinco piezas procesado con el motor `collision`, sin solapamientos y respetando la separación. No equivale a validar todos los motores de geometría.
- Worker PDF iniciado y conectado; Gotenberg produjo un PDF real con Chromium a partir de HTML sintético.
- Subida y descarga mediante URLs firmadas del driver R2 contra S3Mock, con eliminación del archivo de ensayo.

La imagen backend se construyó con `SKIP_TYPECHECK=true` después de los chequeos nativos anteriores, por el límite de 4 GB de Docker Desktop. El build habitual y los manifiestos Fly mantienen el chequeo de tipos habilitado.

Los intentos de compilación web en la Mac no se completaron; por indicación del usuario no se reinició Docker ni se aumentó su memoria. La Mac dispone de 8 GB físicos y Docker de 4 GB, compartidos con otros proyectos. La compilación y el ensayo HTTP pendientes se completaron posteriormente en GitHub, como se detalla abajo.

## Validación remota de contenedores

El workflow [staging-validation.yml](../../.github/workflows/staging-validation.yml) **aprobó** sobre el commit `231132d98079ac2a8ead5870763ec25a1a59ce9b`: [ejecución de GitHub Actions](https://github.com/studiocamaleon/gdi/actions/runs/36078608771).

- Backend Linux amd64 compilado con chequeo de tipos habilitado.
- Imagen Next standalone compilada con chequeo de tipos habilitado. La primera ejecución detectó que faltaba `scripts/postcss-heroui-scope.cjs` en el contexto y en la imagen de build; se incluyó específicamente ese archivo y la segunda ejecución aprobó.
- Base temporal PostgreSQL 16: migraciones, rol de ejecución, bootstrap y comprobaciones de permisos aprobados.
- Contenedores API y Next iniciados y saludables; `/login` respondió correctamente.
- Autenticación del administrador por HTTP directa y mediante Next/BFF, cierre de sesión y registro público cerrado: aprobados.
- Servicios temporales detenidos al terminar; no se cargaron claves cloud, publicaron imágenes ni desplegaron aplicaciones Fly.

La prueba HTTP inicial no recorría la interfaz en un navegador ni validaba cookies, MFA, SSE, proxy/IP o la integración con los proveedores reales.

La ampliación del acceso privado aprobó sobre el commit `4f0cfa25c76f727a985e09122888a0e5f435e4d7`: [ejecución de GitHub Actions](https://github.com/studiocamaleon/gdi/actions/runs/36082768460). Repitió ambas compilaciones con chequeo de tipos, las migraciones/roles y el arranque HTTP. Comprobó rechazo del acceso anónimo a páginas, archivos y BFF; `noindex` y robots; rechazo del acceso directo a la API sin la credencial interna; login interno/BFF con IP de Fly simulada y cabeceras falsas del cliente; logout y registro público cerrado.

Además aprobaron **42 pruebas unitarias web y 28 de API** del acceso de staging, BFF, ruteo y tratamiento de IP. TypeScript de la web y ESLint de los archivos modificados aprobaron localmente. El intento adicional de TypeScript de API en el host agotó el heap; no se amplió Docker ni se repitió allí: el build de API con chequeo de tipos en GitHub sí aprobó.

El ensayo de Compose simula `Fly-Client-IP`; la verificación posterior del proxy real se detalla debajo. El recorrido en navegador, MFA y SSE siguen pendientes.

La validación final de contenedores aprobó sobre el commit desplegado `9e2a67c2881f66346b9290f57271e7859fc8e848`: [GitHub Actions 36083820597](https://github.com/studiocamaleon/gdi/actions/runs/36083820597). Repitió ambas compilaciones con tipos, migraciones, roles y login/BFF. Agregó creación de cookie `Secure`, `HttpOnly`, `SameSite=Lax`, renderizado SSR de `/backoffice/seguridad` y eliminación de la cookie al salir.

También quedan pendientes el documento generado desde un flujo funcional de la aplicación, los demás motores de geometría y el recorrido completo en navegador. El ensayo de PDF anterior valida el servicio de renderizado, no toda la cola de documentos.

### Corrección del primer acceso del administrador

El commit `2f1d05b79a8efe20717db121e1bbe00fec8958eb` aprobó [GitHub Actions 36090326663](https://github.com/studiocamaleon/gdi/actions/runs/36090326663): ambas imágenes compiladas con tipos, 280 migraciones, rol limitado, bootstrap y ensayo HTTP en una base temporal con usuario ficticio.

El ensayo adicional comprobó la pantalla SSR `/backoffice/cambiar-clave`, las redirecciones desde `/cambiar-clave`, `/plataforma` y `/backoffice/seguridad`, el rechazo de una clave actual incorrecta y de reutilizar la provisoria, el cambio válido, el rechazo de login con la contraseña anterior y el reingreso con la nueva. Después del cambio, MFA siguió siendo obligatorio y la consola respondió `403`. La clave del administrador cloud no se cambió en estos ensayos.

También aprobaron 28 pruebas de proxy/acceso de staging y 13 del guard de plataforma/autenticación, TypeScript web y ESLint de los archivos modificados. El caso con MFA ya completa verifica que una clave provisoria siga bloqueando la consola; al cambiarla se vuelve a consultar el estado vigente del usuario. Las sesiones de plataforma siguen sin acceder a rutas de tenant.

## Conexiones a proveedores reales desde la Mac

Comprobaciones iniciales realizadas el 24 de septiembre de 2026, antes del despliegue Fly:

- **Neon:** base vacía confirmada antes de aplicar las 280 migraciones. Rol SQL `grafoprint_staging_app` sin superusuario, creación de base/roles, `BYPASSRLS` ni permiso `CREATE` en `public`. Conexión agrupada del rol de ejecución validada. Inserción, consulta, actualización y eliminación de un usuario ficticio dentro de una transacción revertida. Lectura del historial Prisma denegada realmente, sin datos de ensayo persistentes. No se ejecutó seed. Después se creó el administrador inicial con el rol de ejecución, sin entregar la conexión del migrador al bootstrap. Se comprobó que está activo, con rol `ADMIN` y cambio obligatorio de contraseña. Contraseña inicial guardada sólo en el directorio privado; primer ingreso, cambio de clave y MFA pendientes.
- **Redis Cloud 8.6.2:** conexión `rediss://` con certificado validado por Node 24, sin desactivar comprobaciones TLS ni agregar una CA privada. Queue, Worker y QueueEvents de BullMQ usaron las funciones de conexión compiladas de Grafoprint. Un trabajo sintético falló deliberadamente una vez, se reintentó y produjo el resultado esperado en el segundo intento. Cola exclusiva temporal eliminada; no se borraron otras claves. Esto no prueba caída de máquina, failover ni restauración.
- **R2:** driver compilado de Grafoprint contra bucket US privado, con token limitado a ese bucket. Subida PUT y descarga mediante firmas, HEAD de tamaño, multipart de dos partes (8 MiB + 1 KiB), exposición de `ETag`, preflight del origen de staging permitido, otro origen sin permiso CORS y descarga sin firma rechazada. Objetos temporales eliminados y su ausencia comprobada. La prueba envía las cabeceras HTTP de CORS; no sustituye el recorrido de la interfaz en navegador.
- **Fly:** cinco apps creadas, todas con lista de máquinas vacía. API tiene diez variables en estado `Staged`, ambos workers nueve cada uno y Next las tres variables de acceso privado. Gotenberg no recibe claves; ninguna app recibe la conexión del migrador. Todavía no se cargaron imágenes ni se asignaron IP/DNS.

Los accesos y el registro local de estas comprobaciones están en un directorio privado fuera de Git. Se cerraron los formularios temporales de captura y sus servidores locales.

La etapa cloud posterior activó las cinco máquinas Fly y Neon Launch con el [presupuesto autorizado](./PRESUPUESTO.md). No tomar el estado inicial anterior como inventario actual.

La documentación de [TLS de Redis Cloud](https://redis.io/docs/latest/operate/rc/security/database-security/tls-ssl/) incluye autoridades privadas antiguas y una raíz pública GlobalSign. La conexión probada aceptó la cadena con el almacén normal de Node; esa validación también aprobó posteriormente dentro de la imagen desplegada.

## Despliegue y pruebas desde Fly

Completados el 24 de septiembre de 2026 en Argentina (25 de septiembre en los registros UTC). Una máquina iniciada por app, región `gru`, sin escalado adicional:

| App | Máquina | CPU compartida / RAM |
| --- | --- | --- |
| grafoprint-staging-web | `683d195da310e8` | 1 / 1 GB |
| grafoprint-staging-api | `2863067f3ee498` | 1 / 2 GB |
| grafoprint-staging-worker | `811d35db955998` | 2 / 4 GB |
| grafoprint-staging-worker-pdf | `2874693f49d068` | 1 / 1 GB |
| grafoprint-staging-pdf | `080e9dddcd2608` | 1 / 1 GB |

Imágenes de backend y Next compiladas por un builder remoto Fly con chequeo de tipos habilitado, sin Depot ni Docker local. El contexto de compilación se acotó a los archivos necesarios y excluyó secretos y dependencias del host. El builder temporal `fly-builder-unfurling-raindrop-8617` fue eliminado al finalizar.

- Backend desplegado: `registry.fly.io/grafoprint-staging-api@sha256:9deac1ad0ea89d2fa3748cf0a96edefef1b276c0a12b8733f33b63c02025dccf`. Reutilizado en API y ambos workers.
- Web desplegada: `registry.fly.io/grafoprint-staging-web@sha256:277c5f31b2094e3acc8209bd5f121769c03fe00a2a2fca99aa61c0854b5154e7`.
- Gotenberg fijado por digest en su manifiesto. Su configuración no acepta las formas `::`/`[::]` ensayadas; se corrigió a `API_BIND_IP=0.0.0.0`, que permite el acceso probado por la red privada de Fly. `TINI_SUBREAPER=1` evita el aviso de recolección de procesos. Health check HTTP `/health` aprobado; no hay IP ni servicio público de PDF.

Resultados desde la máquina API usando sus secretos de ejecución, sin clave de migrador:

- **PostgreSQL:** conexión agrupada con TLS, DML sintético en transacción revertida y denegación de DDL/historial Prisma.
- **Redis:** TLS validado normalmente; Queue, Worker y QueueEvents de BullMQ completaron un trabajo sintético con fallo deliberado inicial, reintento y resultado esperado. Cola exclusiva eliminada.
- **R2:** PUT/GET firmados, HEAD, multipart de dos partes, CORS del origen permitido, rechazo de otro origen y de acceso anónimo; objetos sintéticos eliminados.
- **Gotenberg:** PDF real por dirección `.internal`, encabezado `%PDF-` y 14.868 bytes. No equivale a probar el flujo completo de documentos de Grafoprint.

Resultados HTTP contra las apps `.fly.dev` con certificados válidos:

- Salud web/API `200`; páginas, archivos y BFF sin Basic `401`, con `noindex`; rutas privadas de API sin credencial interna `403`.
- Login del administrador por BFF `201`, cookie `Secure`/`HttpOnly`/`SameSite=Lax`, pantalla SSR de seguridad `200`, contexto de plataforma `200` y logout con eliminación de cookie.
- Solicitud con origen ajeno rechazada `403`.
- Intentos de inyectar `Fly-Client-IP`, `X-Forwarded-For` y cabeceras internas con una IP ficticia no sustituyeron la IP observada por la API. Comprobación del registro correspondiente por identificador de solicitud: IP válida y diferente de la falsa, token interno eliminado y autorización redactada. No se publicó la IP real ni claves.

## DNS, acceso inicial y límites pendientes

Configuración actual en Donweb, TTL 900:

| Tipo | Nombre | Valor |
| --- | --- | --- |
| A | pruebas.grafoprint.com.ar | 66.241.125.194 |
| AAAA | pruebas.grafoprint.com.ar | 2a09:8280:1::19a:e4e7:0 |
| CNAME | api-pruebas.grafoprint.com.ar | rknkl93.grafoprint-staging-api.fly.dev. |
| A | staging.grafoprint.com.ar | 66.241.125.194 |
| AAAA | staging.grafoprint.com.ar | 2a09:8280:1::19a:e4e7:0 |
| CNAME | api-staging.grafoprint.com.ar | rknkl93.grafoprint-staging-api.fly.dev. |
| TXT | _fly-ownership.staging.grafoprint.com.ar | app-kjwj93o |
| TXT | _fly-ownership.api-staging.grafoprint.com.ar | app-rknkl93 |
| CNAME | _acme-challenge.staging.grafoprint.com.ar | staging.grafoprint.com.ar.kjwj93o.flydns.net. |
| CNAME | _acme-challenge.api-staging.grafoprint.com.ar | api-staging.grafoprint.com.ar.rknkl93.flydns.net. |

El CNAME inicial de la web se sustituyó por A/AAAA directos, modalidad recomendada por [Fly para conexión directa](https://docs.fly.io/networking/custom-domain/). No se cambiaron los registros de la web comercial, correo ni delegación del dominio.

Comprobaciones adicionales del 24 de septiembre, aproximadamente 23:25–23:40 de Argentina:

- Consultas directas a los DNS de Donweb/Hostmar respondieron con los registros actuales; también consultas con mayúsculas y minúsculas. Hubo algunos tiempos de espera TCP entre las consultas, sin respuestas con datos incorrectos.
- La delegación consultada en `e.dns.ar` apunta a `ns1.donweb.com` y `ns2.donweb.com`. Esos nombres resuelven a las mismas direcciones que `ns3.hostmar.com` y `ns4.hostmar.com`, que figuran en la zona. No se cambió la delegación por esa diferencia de nombres.
- Desde la máquina API, consultas explícitas a los dos DNS autoritativos y a Google devolvieron CNAME/TXT/ACME correctos. Una consulta CNAME a `1.1.1.1` dio `ENOTFOUND`, mientras otras consultas respondían correctamente. Se solicitó refresco en la herramienta pública de caché de Cloudflare para A, AAAA, CNAME, TXT de propiedad y ACME de ambos subdominios. Después, consultas DNS sobre HTTPS desde Fly devolvieron A/AAAA/CNAME correctos.
- El validador Fly reconoció la web como `configured=true`/`Awaiting certificates` y luego volvió a informar ausencia de registros. También se observó `http_configured=true` después de pasar a A/AAAA. No hay aún certificado emitido. La consulta `check` puede variar entre validadores o cachés; el resultado positivo aislado no demuestra que HTTPS esté listo.
- El diagnóstico externo recomendado por Fly, Let's Debug, informó `NoRecords` tanto antes como después del ajuste. [Resultado de la última consulta](https://letsdebug.net/staging.grafoprint.com.ar/3173274). Esta diferencia con los DNS consultados impide atribuir el problema exclusivamente a Fly o afirmar una causa definitiva.

### HTTPS resuelto en los dominios originales

**`staging.grafoprint.com.ar` y `api-staging.grafoprint.com.ar` quedaron Ready/active**, con certificados RSA/ECDSA de Let's Encrypt emitidos el 25 de septiembre a las 02:55 UTC y vencimiento el 24 de diciembre de 2026. Fly administra su renovación automática mientras se mantengan los DNS y la validación.

Como diagnóstico se publicaron primero los DNS de `pruebas.grafoprint.com.ar` y `api-pruebas.grafoprint.com.ar`, se comprobó su resolución y sólo después se agregaron a Fly. También obtuvieron certificados. Se ensayó temporalmente el acceso con esos nombres; al confirmar la emisión para los originales, se restauraron las URLs originales en web, API, workers y CORS de R2. Los registros/certificados auxiliares permanecen como evidencia de diagnóstico; no son las direcciones de acceso.

El dominio raíz pasó [Let's Debug](https://letsdebug.net/grafoprint.com.ar/3173295); el [nombre nuevo](https://letsdebug.net/pruebas.grafoprint.com.ar/3173301) resolvió sus direcciones en ese mismo servicio antes de emitirse el certificado, a diferencia del `NoRecords` de `staging`. El diagnóstico HTTP de ese instante todavía fallaba porque no había certificado; después se verificó HTTPS directamente con la validación TLS normal. La resolución de `staging` también se observó correcta desde múltiples países en What's My DNS.

Estos resultados son compatibles con caché negativa de los nombres originales; no prueban cuál de los componentes la conservaba ni que crear los nombres auxiliares haya causado su desbloqueo. No fue necesario migrar el DNS global ni comprar/importar un certificado. Según [Fly](https://docs.fly.io/networking/custom-domain/#use-your-own-certificate), la importación también exige validar propiedad.

Los ajustes temporales y la restauración reutilizaron las imágenes existentes y las mismas cuatro máquinas, sin compilar ni aumentar capacidad. Gotenberg conserva su configuración. R2 mantiene el bucket privado y sólo permite el origen original de staging.

Pruebas HTTP en los dominios auxiliares y repetidas en los originales después de restaurar la configuración, con TLS validado:

- Salud web/API `200`; acceso web/BFF sin Basic `401`; API sin credencial interna `403`.
- Login de plataforma `201`, cookie `Secure`/`HttpOnly`/`SameSite=Lax`, pantalla de seguridad SSR `200`, contexto de plataforma `200`, logout y eliminación de cookie correctos.
- Origen ajeno rechazado `403`.
- Preflight de R2 con el origen exacto devuelto y origen ajeno rechazado; el origen auxiliar se eliminó al restaurar la configuración. Este chequeo no repitió multipart ni el flujo de archivos completo desde el navegador.
- **Incidencia de primer acceso observada antes de la corrección descrita debajo:** `/cambiar-clave` con sesión de plataforma responde `307` a `/plataforma`. `src/proxy.ts` limita esas sesiones al backoffice/plataforma; la pantalla de seguridad ofrece MFA pero no cambio de contraseña. El verificador inicial falló esa aserción; el diagnóstico posterior conservó la limitación y completó los demás chequeos. No se cambió la contraseña ni se da por aprobado ese recorrido.
- **Bloqueo de Chrome observado antes del acceso descrito debajo:** la apertura del login devolvió `ERR_BLOCKED_BY_CLIENT`, incluso tras recargar. Ocurrió también al abrir `/api/health` en el dominio original, que responde `200` sin Basic en el ensayo HTTP; no se identificó la causa del bloqueo del navegador. No se desactivaron extensiones ni protecciones. Los ensayos HTTP anteriores sí usaron autenticación válida por HTTPS.

### Primer acceso corregido y comprobado en staging

El código `2f1d05b79a8e` se compiló remotamente con chequeo de tipos y se desplegó después de aprobar el ensayo de GitHub. Se mantuvieron las cinco máquinas, sus identificadores, región y tamaños. API y ambos workers usan el mismo backend; Gotenberg no se modificó. El builder temporal `fly-builder-noble-tree-8917` fue eliminado al terminar.

Imágenes del arreglo de primer acceso (la web fue actualizada posteriormente; ver última sección):

- Backend: `registry.fly.io/grafoprint-staging-api@sha256:5513e09cd1be961b5ae7497d245015f70a9a690f0faf19450b0137d9e5bd71d4`.
- Web: `registry.fly.io/grafoprint-staging-web@sha256:db1eb97acfefc52624c0ac597a41e77bd336beda989ca24d85cc3ba7a0257ee7`.

El verificador HTTP por los dominios originales aprobó salud, acceso privado, login de plataforma, cookie segura, pantalla de cambio de clave `200`, redirección de las tres entradas al cambio de clave, contexto con clave/MFA pendientes, consola `403`, rechazo de origen ajeno y logout con eliminación de cookie. Usó TLS normal y la clave inicial existente; no eligió una nueva contraseña para el usuario.

En Chrome, Lucas abrió manualmente la página y confirmó que aparecía el diálogo de usuario/contraseña. Tras completar HTTP Basic se vio el login de Grafoprint. Con la versión nueva se ingresó con la cuenta inicial y la pantalla «Elegí tu clave» apareció en `/backoffice/cambiar-clave`. Se dejó la clave provisoria cargada y se entregó el control a Lucas antes de introducir la nueva. No fue necesario desactivar extensiones ni protecciones del navegador. El fallo de automatización se superó; no se atribuye a una extensión específica.

Lucas confirmó que guardó su contraseña personal y la pantalla cambió a «Protegé tu acceso»; se verificó esa pantalla en Chrome. Luego Lucas completó MFA y accedió a la consola; se comprobó la fila del administrador con «MFA activada» y una sesión activa. Su nueva contraseña, QR y códigos de recuperación no fueron solicitados ni almacenados por el agente.

No se desactivó la validación TLS, no se enviaron credenciales por HTTP y no se cambiaron registros de la web comercial o correo.

Neon Launch quedó a 0,25 CU fijos tanto en el cómputo actual como en los valores predeterminados; historial de restauración de un día y notificación de gasto de USD 20. El administrador inicial existe; login HTTP y llegada al formulario de cambio de clave en Chrome comprobados. Lucas ya eligió su contraseña y completó MFA. El acceso privado y sus credenciales iniciales están en un archivo local fuera de Git.

Orden de continuación:

1. Con la empresa ficticia y su administrador activados, verificar archivos, PDF desde la aplicación, cálculos y eventos SSE.
2. Medir carga, memoria, conexiones y resultados grandes; probar interrupción y recuperación de trabajos y restauración de Neon antes de usar datos reales.
3. Al implementar WhatsApp, revisar la declaración de Redis como proveedor si recibe datos de Meta. Staging todavía no incorpora la integración directa de WhatsApp.

Las pruebas actuales validan el despliegue y componentes básicos; no acreditan disponibilidad de producción, capacidad por tenant ni recuperación ante desastres.

## Empresa ficticia de staging

Se creó desde la interfaz autenticada «Gráfica Demo — Staging», slug `grafica-demo-staging`. El directorio confirmó acceso operativo, plan Trial, suscripción activa/manual y cero usuarios habilitados. La ficha confirmó 3 usuarios, 50 órdenes al mes y 2 GB; facturación electrónica, WhatsApp, centro de copiado e impresión directa no incluidos. El correo elegido es sintético (`admin@grafoprint-demo.example.invalid`); la invitación está pendiente y no hay `RESEND_API_KEY` configurada en la API de staging, por lo que no se enviaron correos. No se conectó ningún medio de pago. El alta utilizó el aprovisionamiento normal y dejó la auditoría correspondiente.

La empresa ya existe; no repetir el alta ante el aviso de correo sin confirmar. El staff puede iniciar un acceso de soporte desde Plataforma. La activación del administrador ficticio se completó posteriormente mediante enlace manual, como se documenta en la última sección; todavía no se verificaron los flujos funcionales de esa empresa.

## Contraste, ícono e identificación del entorno

El commit `66dd4fb3e714e37673a78ca37a520fc5973f4ea8` aprobó [GitHub Actions 36091947240](https://github.com/studiocamaleon/gdi/actions/runs/36091947240), con ambas compilaciones, tipos, migraciones, permisos y ensayo HTTP. Localmente aprobaron 33 pruebas del proxy/acceso de staging, TypeScript web y ESLint de los archivos cambiados.

Se corrigió la tarjeta «Tu acceso a Grafo» mediante los tokens de superficie/borde del panel: el fondo compartido ya no puede sobreescribir el grafito por orden de carga del CSS. El rótulo de ambiente toma `STAGING_PRIVATE` y muestra Staging, aunque Next se ejecute en modo de producción. El SVG de marca existente se sirve en su ruta exacta `/icon.svg` con GET/HEAD sin redirección de sesión ni desafío Basic; las rutas parecidas, POST y el resto del entorno siguen protegidos.

La nueva web se desplegó en la misma máquina `683d195da310e8`, sin cambiar capacidad, con la imagen `registry.fly.io/grafoprint-staging-web@sha256:12d6bee6768edf85732854c76b993f2696b2587548ca9c1a0b43ecad256f6dd7`. Backend/workers conservan la imagen del arreglo de primer acceso. El builder temporal `fly-builder-withered-valley-3413` se eliminó al finalizar.

Después del despliegue aprobaron salud web y las peticiones GET/HEAD al ícono: `200`, SVG válido y sin redirección. POST al ícono, rutas con sufijos, backoffice y BFF sin Basic respondieron `401`. En Chrome se conservó la sesión MFA y se verificó la etiqueta Staging y la tarjeta corregida: fondo `rgb(16,18,20)`, título/botón `rgb(243,242,238)` y texto secundario `rgb(185,189,190)`, con captura visual. El control del navegador superpone temporalmente su propio indicador al favicon; no se modificó ese indicador. La ficha de Gráfica Demo se mantuvo disponible tras la actualización.

## Enlace manual de invitación

El commit `75493454a` corrige la ficha de empresa: al reenviar la invitación, conserva la URL devuelta por la API y la entrega al panel existente para mostrarla/copiarla. Antes sólo recargaba el detalle, que deliberadamente no contiene tokens, y perdía la URL. No cambia el servidor ni los permisos. El enlace sólo vive en memoria, se limita a la empresa actual y deja de mostrarse si el detalle identifica una renovación distinta, si el servidor no devuelve una URL vigente o si el usuario no puede gestionar la invitación.

Pasaron ocho pruebas de empresas/invitaciones, TypeScript web y ESLint. La regresión comprueba copia del enlace con correo fallido, conservación al actualizar la ficha, reemplazo al renovar, descarte al detectar otra renovación y aislamiento entre empresas/roles. La API de staging sigue sin `RESEND_API_KEY`; no se contrataron ni configuraron servicios de correo.

[GitHub Actions 36135335379](https://github.com/studiocamaleon/gdi/actions/runs/36135335379) aprobó sobre el mismo commit las dos compilaciones con tipos, migraciones, permisos y el ensayo HTTP completo.

La web se compiló remotamente con tipos y se desplegó en la misma máquina `683d195da310e8`, con la imagen `registry.fly.io/grafoprint-staging-web@sha256:31ffa14299e1d369b2f973be9f97c56aaa382dd2c6980a03df4c3709fd8de373`. Los controles de Fly aprobaron y `/api/health` respondió `200` con `status: ok`. No se modificaron API, workers, base de datos ni tamaños. Se eliminó el builder temporal `fly-builder-lilac-sound-6923` después del despliegue.

En Chrome se renovó una vez la invitación de Gráfica Demo y apareció «Compartir el enlace manualmente». El botón notificó «Enlace copiado» y, al pulsar «Actualizar» en la ficha, la opción se conservó. Abrir la URL mostrada llevó a «Activá tu acceso», con empresa, rol administrador y correo ficticio correctos, comprobados también visualmente. Lucas eligió y envió personalmente la contraseña, y confirmó su ingreso. Se verificó en la aplicación `admin@grafoprint-demo.example.invalid`, «Gráfica Demo — Staging · Administrador» y Trial; la pantalla de suscripción mostró activa y cobro no configurado. No se solicitó ni guardó su contraseña, no se registró el token en estos documentos y no se envió correo.

## Correcciones de la primera prueba funcional de empresa — 25 de septiembre

El commit `5c388e01234f` agrega el alta de plantas desde Nueva máquina y desde la ficha de maquinaria, completa la biblioteca global y corrige la disposición de Cuentas de cobro. El alta de planta conserva los campos de máquina, selecciona la planta creada y acepta planes con maquinaria o centros de costo; sigue exigiendo permiso de gestión.

La migración `20260925143000_completar_biblioteca_materiales` contiene un snapshot de los 112 materiales y 720 variantes del catálogo existente. Agrega sólo claves/SKU faltantes, preserva los IDs y ajustes existentes y no instala materiales ni stock en empresas. No usa el seed destructivo de desarrollo. El ensayo remoto comprueba también que se conserve el tornillo creado por una migración anterior.

Validación local aprobada: cinco pruebas de interacción del alta de planta (selección, conservación de datos, Enter sin envío del formulario padre, doble envío, conflicto y permisos), 32 pruebas de capacidades de API, TypeScript web y ESLint de los componentes modificados. Snapshot comparado con el catálogo fuente sin diferencias ni claves duplicadas. Antes del despliegue, Neon tenía 2 materiales globales, 7 variantes y la empresa demo no tenía plantas, máquinas ni materiales propios.

[GitHub Actions 36152318800](https://github.com/studiocamaleon/gdi/actions/runs/36152318800) aprobó sobre `5c388e01234f`: compilaciones de backend y web con tipos, 281 migraciones, catálogo global completo con referencias existentes intactas, permisos de ejecución y ensayo de acceso HTTP. La migración se aplicó luego en Neon; lectura con el rol de aplicación confirmó 112 materiales y 720 variantes, sin crear plantas, máquinas ni materiales de la empresa demo.

La API y los workers usan la imagen backend `registry.fly.io/grafoprint-staging-api@sha256:8b401da85ba89bbea1caaed14ec70f5258f553aa70a331756cb35e429b75ce19`. En Chrome se comprobó el contador de 112 materiales y el configurador del PVC espumado con sus 8 variantes; se canceló sin instalar material en la empresa.

La web se compiló con chequeo de tipos en el mismo builder remoto. La primera subida falló por un error de transporte de Fly; el reintento reutilizó íntegramente la caché y publicó la imagen `registry.fly.io/grafoprint-staging-web@sha256:ecc9349b08cf9545b462a83fd61ec0b6e03db189c54c3bdb68c6ea68e348153a`. No se reinició Docker ni se aumentó memoria o tamaños.

Web desplegada y saludable. Chrome confirmó el alta de `Taller de prueba — Staging` (`PLT-001`) desde Nueva máquina, selección automática y conservación del nombre y tipo ya completados. Se guardó `Router de prueba — Staging` como borrador inactivo y su ficha mostró la planta persistida; faltan los datos normales de configuración para activarla. Ambos registros sintéticos se conservaron para continuar las pruebas.

Se verificó visualmente Cuentas de cobro en escritorio: texto legible a la izquierda y botón Agregar cuenta a la derecha, sin la columna vacía previa. El botón abrió Nueva cuenta y se canceló sin guardar cuentas ni saldos. No se ensayó el guardado financiero ni un viewport móvil.

API, ambos workers y web conservaron una máquina cada uno, región gru y tamaños acordados. Gotenberg no se modificó. El builder temporal `fly-builder-thrumming-field-7164` se eliminó tras publicar las imágenes. No se fusionó el PR a main ni se cambiaron servicios de producción.


## Categorías comerciales, alta de centros y selector de egresos — 25 de septiembre

Corrección `311cbcd274bac7fff819c584eb9a66197ba33f63`, rama `codex/fix-configuracion-staging`, propuesta en [PR #3](https://github.com/studiocamaleon/gdi/pull/3) sobre `codex/staging-infraestructura`. El PR #2 sigue sin integrar a `main`.

- **Catálogo comercial:** la base tenía cero categorías y subcategorías. La migración `20260925190000_completar_catalogo_comercial` agrega las 11 categorías y 48 subcategorías de la fuente existente con sus atributos. Sólo inserta códigos faltantes; conserva IDs, configuraciones e inactivos existentes. No ejecuta seed ni crea productos de empresas.
- **Centro de costo:** alta y edición comparten Datos generales, Gastos, Ajustes e Historial. Las horas productivas se pueden cargar antes del primer guardado. Se conserva el comportamiento existente de guardar y publicar cuando hay datos válidos; no cambian reglas ni permisos de API.
- **Egresos:** las 35 categorías ya existían, pero la lista excedía su contenedor y se recortaba. Ahora tiene altura limitada y desplazamiento propio, con el buscador visible.

Validación local: ocho pruebas aprobadas (tres del formulario de centro y cinco de categorías de egresos), TypeScript web, ESLint y sintaxis del verificador. Las pruebas del alta cubren conservación entre pestañas, envío conjunto de gastos/horas, centro no productivo y error de API sin perder el formulario. El snapshot JSON coincide con su fuente.

[GitHub Actions 36166757028](https://github.com/studiocamaleon/gdi/actions/runs/36166757028) aprobó sobre ese commit: backend y web compilados con tipos, 282 migraciones sobre PostgreSQL temporal, permisos y acceso HTTP. El ensayo del catálogo modifica registros dentro de una transacción descartable y reaplica el snapshot, comprobando que conserva sus IDs y configuraciones. Este verificador no se ejecutó contra Neon persistente.

Después se ejecutó `migrate.cjs` con la credencial separada de migración y destino explícito `grafoprint_staging`. Salida cero; consulta posterior confirmó 282 migraciones terminadas, 11 categorías y 48 subcategorías accesibles con el rol de aplicación.

La web se compiló remotamente con tipos y se desplegó en la misma máquina `683d195da310e8`, región `gru`, 1 CPU compartida y 1 GB. Imagen: `registry.fly.io/grafoprint-staging-web@sha256:2aca392f9fcacf23d979c15ece3d43cc5855d3613ca76c1c9dc4166721d4d8b6`. Fly sufrió un timeout transitorio al cerrar el registro de la compilación; la imagen ya estaba subida y el despliegue posterior por digest terminó correctamente. Los controles de Fly y `/api/health` aprobaron. Se retiró el builder temporal `fly-builder-willow-tide-2612`.

API y workers mantienen la imagen `registry.fly.io/grafoprint-staging-api@sha256:8b401da85ba89bbea1caaed14ec70f5258f553aa70a331756cb35e429b75ce19`: no hubo cambios de lógica de backend. Gotenberg, tamaños y secretos no cambiaron. No se reinició Docker ni se compiló la web localmente.

Comprobación en Chrome con Gráfica Demo — Staging:

1. **Nuevo producto:** las 48 opciones comerciales aparecen; se seleccionó Impresión comercial en hoja · Tarjetas. No se guardó ningún producto.
2. **Nuevo centro:** las cuatro pestañas aparecen desde el alta. Se creó `QA — Alta completa — Staging` (`QA-ALTA-0925`) para `2026-10`, con un gasto sintético de $20.000 y 100 horas. El resumen mostró $200/hora antes de guardar. Un único guardado creó la tarifa; al consultar después el historial figuró `v1`, `publicada`, $20.000, 100 horas y $200/hora. No se necesitó completar datos ni publicar de nuevo. El registro se conserva identificado para pruebas; la planilla de septiembre del centro preexistente mantuvo $1.800.000, 120 horas y $15.000/hora.
3. **Registrar egreso:** scroll real hasta el final de las 35 categorías, selección de Ajustes de caja y búsqueda de Alquiler comprobados. El buscador permaneció visible. Se descartó el formulario sin crear egresos (registro sigue en cero).

La verificación visual se hizo en escritorio; no se ensayó un viewport móvil. No se fusionaron PR ni se cambió producción.

## Tarifa publicada del centro en maquinaria — 25 de septiembre

Corrección `e209c74d46ff2c38f42856ac962655b1d3785ca3`, incorporada al mismo [PR #3](https://github.com/studiocamaleon/gdi/pull/3). La ficha leía `ultimaTarifaTotal`, que puede pertenecer a un borrador, aunque el campo se describe como la última planilla publicada. Ahora utiliza `ultimaTarifaPublicada` y conserva «Sin tarifa publicada» cuando no existe publicación.

La lectura de staging confirmó que el centro de Impresión gran formato UV tenía una tarifa publicada de septiembre de $15.000/hora y un borrador de octubre de $0/hora. El recálculo del período al crear el centro QA de la prueba anterior había generado ese borrador. La máquina Impresora Hibrida UV conservaba el vínculo correcto con su centro: no guarda una copia de la tarifa y no había sobrescrito la publicación. El problema estaba en el importe mostrado. No se cambiaron datos, reglas de cálculo, API ni migraciones para corregirlo.

Pasaron cuatro pruebas del componente real: publicación de $15.000 frente a borrador posterior en cero, borrador sin publicación, máquina sin centro asignado y publicación válida de cero. También aprobaron TypeScript web y ESLint. [GitHub Actions 36170770793](https://github.com/studiocamaleon/gdi/actions/runs/36170770793) aprobó sobre ese commit las compilaciones con tipos, 282 migraciones, permisos y acceso HTTP en el entorno temporal.

La web se compiló remotamente con tipos y se desplegó por digest en la misma máquina `683d195da310e8`, con los mismos recursos. Imagen: `registry.fly.io/grafoprint-staging-web@sha256:d12ca9fe457c7b1266a952eab0f0ef1ad5b921960e9c1930861956ef285f769b`. Los controles de Fly aprobaron y `/api/health` respondió `200` con `status: ok`. API, workers, Gotenberg, secretos y migraciones permanecieron sin cambios. El builder temporal `fly-builder-russet-star-6762` se eliminó al terminar.

En Chrome se recargó la ficha guardada de Impresora Hibrida UV, sin cambios pendientes. Se confirmó visualmente el centro Impresion gran formato UV y «Tarifa / hora: $15.000,00», manteniendo «Sin cambios pendientes» y Guardar deshabilitado. No se volvió a guardar ni se modificó la configuración de la máquina. No se fusionaron PR ni se publicó el SaaS en producción.

## Nombre del vendedor y tipografía de etiquetas — 25 de septiembre

Correcciones `958e42012` y `0dc67c499`, incorporadas al [PR #3](https://github.com/studiocamaleon/gdi/pull/3).

- La OT de la empresa demo no tiene un empleado vendedor asignado. La ficha usa entonces a quien la emitió, cuya firma histórica era el correo aunque el perfil actual ya tenía nombre. El detalle ahora completa ese correo con el nombre actual del usuario asociado al evento. Conserva la prioridad del vendedor asignado, las firmas de soporte/sistema y el historial original. La primera emisión se lee fuera del límite de 200 eventos; no se asigna al lector actual como vendedor ni se modifican registros.
- La vista previa de la etiqueta mostraba cuadrados en todos los textos. El contenedor backend no tenía archivos de fuentes ni configuración Fontconfig. Se incluyen `fontconfig` y `fonts-dejavu-core`, y se elige DejaVu Sans en el SVG rasterizado. La vista previa, el PDF descargado y el raster TSPL comparten este generador. El tamaño sigue siendo 100 × 150 mm y no cambia el contenido del QR.

Validación local: 12 pruebas nuevas del detalle de vendedor, 97 pruebas existentes del ciclo de la OT y 20 de impresión aprobadas; compilación backend con tipos y ESLint del nuevo spec aprobados. El ensayo `verify-label.cjs` usa datos sintéticos, sin base ni red, y comprueba texto visible con anchuras de glifos distintas y QR conservado. Ejecutado contra el servidor anterior reproduce el fallo «Falta una fuente proporcional legible en las etiquetas». Se agrega al workflow para ejecutarlo dentro de la imagen Linux final, donde ocurre el problema; en macOS las fuentes instaladas podían ocultarlo.

Referencias de paquetes: [DejaVu en Debian](https://packages.debian.org/bookworm/fonts-dejavu-core) y [Fontconfig](https://packages.debian.org/bookworm/fontconfig).

[GitHub Actions 36180731864](https://github.com/studiocamaleon/gdi/actions/runs/36180731864) aprobó sobre `0dc67c49983574263d063cb0ef0dab9ec2a18233`: compilaciones backend/web con tipos, prueba del raster dentro de Linux, 282 migraciones en la base temporal, permisos y ensayo HTTP completo. La imagen backend se compiló remotamente con tipos y se publicó con digest `sha256:5604c934b96cf09a53613683fae86d2738573a8dbe97e05bdf29769c23ec9f5d`. El builder `fly-builder-sunlit-woodland-5964` se eliminó al finalizar la compilación.

API, worker de cálculos y worker PDF desplegados con esa misma imagen por digest en sus máquinas existentes, sin cambiar tamaños ni regiones. Fly aprobó los controles de los tres procesos. Salud API y web respondió `200`, con base disponible; el ensayo de tipografía también aprobó en la API real de Fly. La web conserva su imagen anterior, ya que ambas correcciones se resuelven en el servidor. No se cambiaron secretos, Gotenberg ni migraciones cloud.

Chrome confirmó en `OT-2026-0001` el vendedor «Lucas German», avatar LG y los cinco eventos originales. La vista previa de etiqueta pasó de cuadrados vacíos a texto legible. Se descargó el PDF desde la aplicación y se renderizó con Poppler: una página de 100 × 150 mm, con nombre de empresa y acento en «Gráfica», identificación interna, número de orden, cliente, fecha, producto, cantidad `4,04 m²` y pie legibles, sin superposiciones ni recortes. La impresión física no se ensayó. La orden siguió pendiente, con su mismo importe y fecha; no se guardó ni reemitió.

Por indicación de Lucas, materiales, reservas y fechas mantienen su comportamiento. No se fusionaron PR ni se cambió producción.


## Piloto interno de WhatsApp Cloud API — 25 de septiembre

Despliegue del código `7efabd87213e` del [PR #4](https://github.com/studiocamaleon/gdi/pull/4). Las compilaciones remotas conservaron el chequeo de tipos. Backend compartido por API y ambos workers: `registry.fly.io/grafoprint-staging-api@sha256:ccf65db71c98a649b36793aed49a4a264b39d81bf1902a0ac678f0dc0ccae4e0`. Web: `registry.fly.io/grafoprint-staging-web@sha256:f455af59fea4fa0ae76de41fa4e77b0ce898c4fc42e8cec323e997140c2cf97d`. Se mantuvieron las máquinas y tamaños; Gotenberg no cambió. El builder temporal `fly-builder-humming-bush-589` se eliminó al terminar.

Se aplicó en Neon `20260925210000_meta_cloud_piloto`: total 283 migraciones. Se verificaron las siete columnas nuevas y los permisos del rol de ejecución, sin DDL ni acceso a `_prisma_migrations`. No hubo seed, reset ni cambios en la base local.

El reemplazo de la única máquina API produjo una interrupción temporal del acceso mientras concluía su cierre. Fly terminó correctamente, y salud y las pruebas HTTP posteriores aprobaron. La arquitectura de una sola máquina no garantiza despliegues sin interrupción; no se contrataron réplicas adicionales.

Token, secreto y configuración del piloto se cargaron sólo en los secretos de la API. Meta confirmó el webhook de `api-staging` y la suscripción `messages`; la cuenta de prueba incluye Grafoprint entre sus apps suscriptas. El token temporal y los identificadores privados no se guardan en este documento.

Controles HTTP reales aprobados: salud 200; API general 403 sin credencial interna; backoffice web 401 sin Basic; ruta de webhook con sufijo 403; verificación incorrecta 403; POST sin firma 401; challenge correcto 200 con el texto exacto; POST con firma válida y lote vacío 200. No se crearon mensajes mediante ese lote sintético.

Gráfica Demo quedó en Founder mediante la acción normal de Plataforma, con motivo de auditoría; suscripción manual/activa sin cobros. La plantilla de prueba `hello_world` figura aprobada en Meta.

Lucas completó el ingreso normal a la empresa demo. Desde Configuración → Integraciones se envió una sola prueba a su destinatario previamente autorizado: registro creado a las 21:33:55 UTC, webhook real `delivered` a las 21:33:59 UTC, un intento y ningún error. La interfaz mostró primero «Aceptado por Meta» y, al actualizar, «Entregado · Confirmado por Meta». Se verificaron los datos persistidos y la presentación visual. No hubo reenvío ni se sustituyó la entrega por un webhook simulado.

Chrome repitió el desafío Basic durante el acceso manual. El ensayo HTTP con las credenciales privadas vigentes respondió 200; se recordó que la puerta usa `grafoprint`, distinto de los usuarios de empresa/Plataforma, y se dejó un archivo privado local para copiar la clave. Lucas confirmó después su ingreso. No se rotaron contraseñas ni se desactivó la protección.

La inspección del token informó vencimiento a las 23:00 UTC del 25/09 (20:00 de Argentina). Renovarlo antes de continuar pruebas posteriores. La app sigue sin publicar y no se cambiaron sus solicitudes de revisión. El ensayo verifica el número oficial de prueba, no onboarding de clientes, coexistencia ni inbox.

## Renovación del piloto y preparación de plantilla PDF — 26 de septiembre

El catálogo real rechazó el token anterior por vencimiento. Lucas renovó el identificador desde Meta. Se actualizó únicamente `META_PILOT_ACCESS_TOKEN` en los secretos de `grafoprint-staging-api`; la importación terminó correctamente y generó la release 9. La máquina existente volvió a `started`, con el control HTTP `passing`, mismos recursos y misma imagen `sha256:ccf65db71c98a649b36793aed49a4a264b39d81bf1902a0ac678f0dc0ccae4e0` del código `7efabd87213e`. No se desplegaron cambios de código ni migraciones. Los workers y la web no recibieron el token.

Comprobaciones posteriores: salud web `200`, salud API `200` con `database: up`; acceso anónimo a otra ruta de API rechazado. Graph confirmó que el número pertenece a la WABA configurada y que la app está suscripta. El webhook respondió correctamente al challenge privado. Las credenciales permanecen fuera de Git y no se copiaron al entorno de la aplicación local.

El cliente actual de Grafo consultó el catálogo real y reconoció texto, imagen y el carrusel no compatible. Al faltar una plantilla de PDF, se presentó `grafoprint_documento_pedido_v1`, `es_AR`, `UTILITY`, encabezado documental y dos variables. Meta devolvió `PENDING`; la consulta de las 22:29 UTC conservó ese estado. La muestra subida a Meta contiene únicamente datos ficticios y la indicación de que no tiene validez comercial. **No se envió ningún mensaje en este ensayo** mientras la plantilla está pendiente.

Procedimiento y límites en [meta-prueba-plantillas.md](../../docs/meta-prueba-plantillas.md). El ensayo preparado reutiliza el cliente de Meta en un proceso de operador independiente; no equivale a haber publicado ni validado el nuevo Inbox en staging. No se modificó la revisión de la aplicación, producción, tamaños ni presupuesto.

## Plantilla aprobada: entrega y respuesta reales — 27 de septiembre

Lucas renovó nuevamente el token temporal. Con el cliente de Grafo se comprobó el catálogo real: `grafoprint_pedido_listo_v1`, `es_AR`, continuaba aprobada y la plantilla de PDF seguía `PENDING`. También se verificaron pertenencia del número a la WABA, app suscripta y challenge del webhook. El nuevo token se guardó en los archivos privados existentes; no se copió a la configuración de la aplicación local.

Se envió **una sola plantilla de texto**, con nombre ficticio `Prueba Grafo` y pedido `DEMO-0002`, al destinatario ya autorizado. El intento privado quedó registrado antes del POST. Meta aceptó la solicitud y los webhooks de staging registraron `sent` a las 18:29:42 UTC y `delivered` a las 18:29:43 UTC, sin errores y con WAMID/canal/correlación coincidentes. Meta devolvió el identificador del destinatario con `549`, frente al `54` configurado en el piloto; se verificó esa correspondencia exacta, sin fusionar números ni cambiar reglas de la aplicación.

Lucas abrió el mensaje y respondió `PRUEBA GRAFO DEMO-0002`. Se comprobó en Neon, mediante una transacción de sólo lectura, el evento entrante de las 18:34:46 UTC, del mismo contacto y canal. No incluía referencia de respuesta citada. La consulta de las 18:37 UTC todavía no tenía evento `read`; sólo se acredita entrega. El normalizador del Inbox actual interpretó los dos estados y el texto entrante sin avisos. No se ejecutaron proyecciones ni se simularon webhooks.

Se importó exclusivamente `META_PILOT_ACCESS_TOKEN` en `grafoprint-staging-api`, release **10**, conservando la imagen del piloto `7efabd87213e` (`sha256:ccf65db71c98a649b36793aed49a4a264b39d81bf1902a0ac678f0dc0ccae4e0`). El reemplazo de la única máquina produjo una interrupción temporal observable; Fly terminó correctamente con control saludable. Comprobación final: API `200`, `database: up`, y web `200`. No cambiaron máquinas, recursos, workers, migraciones ni la versión del Inbox publicada.

El recorrido desde la interfaz nueva, sus checks en vivo y el PDF siguen pendientes. El [plan concreto del siguiente lote](../../docs/meta-prueba-plantillas.md#preparación-del-recorrido-completo-en-staging) identifica la necesidad de un canal de prueba explícito y las diez migraciones acumuladas. No se fusionaron ramas ni se modificó producción.
# Lectores de respaldo y primer ensayo de recuperación — 30/09/2026

Se creó un rol separado de sólo lectura en Neon, con acceso a las 213 tablas y a las tablas/secuencias futuras creadas por el dueño actual. La creación se probó primero en una base local ficticia, incluido el caso de dueño sin superusuario de PostgreSQL 16. Se verificó la conexión TLS y ausencia de escritura/DDL/funciones privilegiadas; no hubo migraciones, seeds ni cambios en datos de staging.

Se creó un token R2 con `Object Read only`, limitado al bucket de staging. Listado/descarga aprobaron; subir o borrar un objeto sintético fue rechazado con 403. Se creó un lector B2 independiente, limitado al bucket y prefijo de staging, con permisos exactos de lectura/verificación de retención. El acceso amplio temporal utilizado para aprovisionarlo fue revocado y eliminado del archivo local.

La primera copia real de ensayo quedó cifrada y protegida por la retención de 30 días. Se descargaron y verificaron los 13 archivos y el dump; restauración SQL en una base nueva aislada: 213 tablas, 298 migraciones/checksums y 1.588 filas. Los dos valores internos cifrados presentes pudieron descifrarse con la clave de staging. No se iniciaron servicios ni tareas externas; el dueño local de restauración quedó sin login. No se alteró la base de desarrollo. El titular confirmó el kit completo en una nota segura del teléfono. Ensayo de aplicación completa y dos empresas, programación/alertas y custodia automática de futuros comprobantes siguen pendientes; no se acredita recuperación total ni cierre de seguridad.

Versiones observadas durante el ensayo: backend `ce4e06fca19779ae4f7551f35a3e21e27734c523`, digest `sha256:ec9736bf77cfda7795832df026cb0ce1731322cdfa2a4259c9e1889f8e6d135c` en API y ambos workers; web `250b8643ab0ca6269c4d0e58a2d1ef45cf602d8e`, digest `sha256:5e2c1bf5640e2fab26cf5e5ff769bacdbb82bc5cb1a3345b6da5ef4460ae3ab6`. Las cinco máquinas siguieron iniciadas con los mismos recursos. No se desplegaron imágenes, no se fusionaron PR ni se modificó producción. Los cambios de seguridad de esta rama aún no están publicados.

El ejecutor corrigió una incompatibilidad de precisión entre fechas de ListObjectsV2 y GET/HEAD de R2, manteniendo ETag/tamaño exactos. La tentativa anterior abortó sin cierre válido. Pasaron 106 pruebas locales del respaldo; evidencias privadas fuera de Git. Ver detalles y límites en [recuperación](../recuperacion/README.md).

## 01/10/2026 — Permisos por vista, cajas asignadas y recorrido publicado

Revisión **`2fee017048b1ba529f579dc5820878f9cf1ce066`**, PR #14 sobre #13, sin fusionar los PR. Lucas autorizó comprobar local, publicar en staging y promover a producción sólo después del ensayo. API, ambos workers, web y generador PDF usan este lote.

| Servicio | Imagen inmutable |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:47db777a89768d5f989dd8443532e52ea73f8d0ab1bf1937bf7036e5a5e48674` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:eb5699889ae1629f57e9a37eeaeaa11e2af118c3b808b2154d38583f435d2271` |
| PDF | `registry.fly.io/grafoprint-staging-pdf@sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d` |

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

Copia previa válida de **2026-10-01T19:00:50.902Z**. Fuentes exactas cifradas y custodiadas en B2 con 31 días de protección. Copia posterior **`65dac61e-ffa8-44ef-9a07-119e3869aac4`**, completada **2026-10-01T20:17:16.027Z**, con 302 migraciones, 13 archivos y las imágenes de la tabla: firma y descifrado del manifiesto comprobados. No se repitió una restauración SQL completa en esta publicación.

El copiador no cerró correctamente dos intentos durante esta ventana; no se contaron como copias válidas. Se verificó el origen (13 archivos requeridos presentes), se repitió el ciclo tras retirar los datos de ensayo y se confirmó el comprobante nuevo firmado indicado arriba. Una lectura de B2 también agotó el plazo de conexión y pasó al repetirla; no se desactivaron los controles de integridad.

El recorrido usa una cotización y producto sintéticos de importe conocido; no reemplaza la validación industrial del catálogo a migrar. Centro de Copiado informa los requisitos faltantes: todavía debe incorporarse y verificar maquinaria/papel. Las restricciones de cuentas son opt-in por usuario. **No revertir a la API anterior después de asignar restricciones:** la versión vieja ignoraría las columnas nuevas; evaluar primero una corrección hacia adelante. El resto del plan de carga, recuperación cloud completa y facturación legítima mantiene los límites documentados anteriormente.


## 01/10/2026, 21:35 UTC — Cotizador y scroll de selectores (PR #15)

La API ejecuta **`fd7c20b88028d0445273ed310ab2edb5957854a0`** y la web **`5e6cffbab2bad64f6f8c4c5a2318c78d3186931b`**. PR #15 dependiente del #14; ninguno se fusionó durante esta corrección. Se comprobó local, luego staging y se promovieron las mismas imágenes por digest a producción.

| Servicio | Imagen vigente |
| --- | --- |
| API | `registry.fly.io/grafoprint-staging-api@sha256:f4e5e6df330da2c742415933afb064efe4be06bcc963aa77d0df7fb6979e8895` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:4d211c03e12cdca75ec1c468d6155b0390a9002d425ce401cb99bb2edb030da1` |

Los workers y PDF mantienen `2fee01704` y las imágenes de la entrada anterior. Permanecen **302 migraciones**, una máquina por servicio y los mismos tamaños. No hubo migraciones de esquema, seeds, cambios de permisos ni de secretos de acceso.

- Crear propuesta caía en el render del selector porque la proyección comercial omitía `atributosSchemaJson`. La API conserva ese esquema pasando por el filtro de datos económicos privados. La regresión reproduce el render real del selector; no se oculta el error con un catálogo vacío.
- El CSS optimizado aplanaba los selectores de HeroUI y el aislamiento de estilos anclaba incorrectamente toda la cadena a `:scope`. Los descendientes del portal perdían `max-height`, `min-height` y `overflow-y`. Se conserva la raíz y sus combinadores mediante el parser de selectores, incluyendo pseudo-elementos, sin ampliar estilos a las pantallas anteriores.
- El buscador de asignaciones no tenía la función de filtrado conectada. Ahora filtra por nombre/grupo con comparación de mayúsculas y acentos. Se mantienen las opciones bloqueadas y los avisos de traslado.
- Nueve pruebas focalizadas aprobadas (cinco API, dos de contrato API/interfaz y dos de aislamiento CSS), con fallos reproducidos antes de corregirlos. Tipos de web y compilaciones remotas completas sin omitir la validación. CI del código: [HTTP](https://github.com/studiocamaleon/gdi/actions/runs/36927855712), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/36927855707) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/36927855697), aprobados.
- Navegador local con componente real dentro de FormSheet, 35 opciones y CSS optimizado: lista de 320 px, desplazamiento hasta el final, selección de la última opción, teclado, búsqueda y ausencia de resultados comprobados. En staging se alcanzó el final del listado de pasos; en producción también el de máquinas. El cotizador abre el catálogo y la configuración del producto en ambos entornos. Formularios cerrados sin guardar asignaciones ni emitir órdenes.
- Controles de salud de Fly aprobados. Builder temporal retirado; no se reinició Docker ni se modificaron los servidores locales existentes.

### Recuperación de esta publicación

Fuentes de ambas revisiones cifradas y custodiadas con 31 días de protección. El inventario de recuperación conserva tanto la imagen de API nueva como la anterior que siguen usando los workers, además de la web, PDF y copiador. Copia posterior **`827677f1-2320-4806-9125-ac0fb26b7b4c`**, completada **2026-10-01T21:32:06.561Z**, con 13 archivos: firma, huella, descifrado del manifiesto y presencia de las fuentes/imágenes activas comprobados. Esta verificación de código no repitió la restauración SQL. Evidencia detallada privada fuera de Git.


## 02/10/2026, 18:15 UTC — Inicio sin stock y atajos comerciales (PR #16)

Revisión **`debada9153ce43ad2e4a00e8c043b5982d8e2fdf`**, dependiente de PR #15. Publicación autorizada por Lucas: primero staging, recorrido aprobado y promoción de las mismas imágenes inmutables a producción. Sin fusionar PR anteriores ni modificar la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:8acc4b8db24ee0a3ea9b7c01329ebe4dfc354a3241bbef430046c9a4cdfeca8f` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:8fd868a4a16a68afa9bda97027e0bd0b7f3bcee0692522d60ecf391da2030b03` |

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

Copia posterior **`2559694d-8a79-4f96-9b60-fcfcf1343312`**, completada **2026-10-02T18:08:21.060Z**: 303 migraciones, 13 archivos, fuente exacta cifrada con protección de 31 días e imágenes vigentes. Firma, huella y descifrado del manifiesto comprobados. No se repitió una restauración SQL completa en esta publicación. Evidencia detallada y accesos fuera de Git.

El modo queda **apagado por defecto**. Lo activa quien tenga Gestionar stock desde Inventario → Stock → Modo de inicio. Las nuevas órdenes no controlan ni consumen stock; conservan cantidades, costos y demás requisitos. Las anteriores mantienen su control y apagar el modo no provoca consumo retroactivo. Ver [guía](../../docs/inicio-sin-stock.md). **No revertir a código que ignore las marcas después de emitir OTs en este modo**; evaluar una corrección hacia adelante conservando columnas e historial.


## 02/10/2026, 22:00 UTC — Recorridos con permisos por vista (PR #17)

Código de ejecución **`088f92576ceb7bcbb4fbc73c53198c5f92ded19f`**. Rama dependiente del PR #16, sin fusionar la cadena. Primero se comprobó local y staging; después se promovieron a producción las mismas imágenes por digest. Los commits posteriores que registran esta evidencia no cambian el código desplegado.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:95f8b868c6b99b8bcb76d83308bd1b242d9c8f69647b1e7c9790a6d347748899` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:4067b9f5df484360ed938cd98e10177763501ba17110703dfcd141a5c74ca8e8` |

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

Copia posterior **`db5916c9-21b1-442e-b513-2e4aa7a22116`**, completada **2026-10-02T21:59:14.784Z**: 305 migraciones, 13 archivos y fuentes exactas cifradas con protección de 31 días. Firma, huella, descifrado del manifiesto y presencia de las imágenes vigentes comprobados. No se repitió una restauración SQL completa. Evidencia detallada y secretos fuera de Git.

El primer ciclo posterior de staging no completó; se repitió y se verificó el comprobante nuevo indicado arriba. La primera lectura posterior desde la Mac también falló al contactar B2 y pasó al reintentar; no se relajaron controles de seguridad ni se contó el intento fallido como respaldo válido.

Esta cobertura no asegura todas las combinaciones posibles de permisos, planes o rutas industriales. Ver [alcance detallado](../../docs/permisos-recorridos-validacion.md). Para revertir la interfaz, conservar las migraciones y archivos creados; la API debe seguir reconociendo `DISENO_COTIZACION`. No eliminar valores del enum ni diseños para revertir código.

## 02/10/2026 (Argentina) — Tomos PDF y avisos de la OT (PR #18)

Código de ejecución **`e11e431b368353fb12fd52fb6768c2ffbfa661b2`**, dependiente del PR #17. Publicación solicitada por Lucas, primero en staging y después en producción con las mismas imágenes por digest. Sin fusionar la cadena de PR ni cambiar la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:5e4c38bf4eb45b2cb4b845e66bf05a48ac02c99384970a612b11c8ec3e6eb971` |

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

Salud web/API 200, API directa protegida 403 y BFF sin sesión 401; seis máquinas iniciadas y tamaños conservados. Builder temporal retirado. Copia posterior **`1d96303b-6208-45a0-9237-cc19d4478672`**, completada **2026-10-03T00:01:12.874Z**, con 305 migraciones y 13 archivos: firma, huellas, descifrado de manifiesto, código exacto e imágenes desplegadas comprobados. El copiador terminó el ciclo automático y notificó éxito. No se repitió una restauración SQL completa en esta publicación.

Los intentos automáticos de las 23:01, 23:34, 23:42 y 23:54 UTC fallaron. Hubo además consultas B2 intermitentes que vencieron desde la Mac; no se demostró que todos los intentos tuvieran la misma causa. Una copia aislada a las 23:46 UTC fue verificada antes del despliegue. El ciclo horario de las 00:00 UTC volvió a completar con el servicio normal y el inventario actualizado, después de retirar las fixtures. No se redujeron retención, validación TLS ni controles de origen. Diagnóstico temporal retirado.


## 03/10/2026 — Sentry y monitor de Plataforma (PR #20)

Revisión de ejecución **`b030b6ab7a471bf41e55ff6f460a928c4b808b63`**, dependiente del PR #19. Publicación autorizada, comprobada primero en staging y promovida a producción conservando los digests. No se fusionaron PR ni se modificó la web comercial.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:804ae5218e78591c8629317eca1609998232e61c0a998d613ca7fabd0ea4839d` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:0d7ea346a5ee7da29931281f1e0f8f094b31d7f7145c63f246a2c265e8e02d42` |

Gotenberg conserva su imagen `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. **305 migraciones, ninguna nueva**. Seis máquinas iniciadas, mismos tamaños y controles de salud; web/API 200, API privada directa 403 y BFF sin sesión 401. Constructor temporal retirado, sin reiniciar Docker ni otros proyectos locales.

### Recorrido comprobado

- 36 pruebas enfocadas (28 backend, 8 interfaz), tipos y lint de los cambios. [CI de contenedores y tipos](https://github.com/studiocamaleon/gdi/actions/runs/37096268431), [HTTP y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37096268425) y [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37096268400) aprobados para la revisión exacta.
- Recepción de eventos ficticios desde API y navegador al pulsar **Probar monitoreo** en el panel. Eventos de transporte desde los contenedores de worker, worker PDF y Next servidor aceptados por Sentry, con servicio, entorno y versión correctos. No se hizo caer un proceso ni se provocó un fallo de una cola real para este ensayo.
- **Plataforma → Errores del sistema** muestra los grupos de ensayo, filtra entorno/estado/período y los incorpora automáticamente sin recargar. El acceso de lectura de Sentry es únicamente `event:read`; la API proyecta campos permitidos y no expone la credencial. Los ensayos se excluyen por defecto. Si falta el conteo del período, se muestra «—».
- Sesión personal de Plataforma y MFA obligatorios. Usuario de empresa rechazado en el monitor. En staging se verificó además el recorrido HTTP con un administrador ficticio y MFA; al finalizar se revocaron sus sesiones y permisos, conservando la auditoría. No se crearon accesos de ensayo en producción.
- Filtrado de datos sensibles e IP en Sentry; sin formularios, conversaciones, archivos, cookies, logs, Replay ni transacciones. Las pruebas locales cubren aislamiento y minimización; la vista recibida y el ensayo del emisor servidor corroboraron los datos técnicos permitidos.
- Dirección operativa de avisos verificada por el titular y configurada para los dos proyectos. Las reglas de alta prioridad notifican a un miembro explícito, sin depender de asignados sugeridos ni actividad reciente. Se solicitó una notificación de prueba por proyecto; Sentry confirmó «Notification fired!» para API. La recepción en la casilla tras cambiar el destinatario queda pendiente de confirmación del titular; no confundir envío con entrega.

### Copia y reversión

Copia posterior **`5e84a7c3-f258-4cc5-a06a-f475f8bd1cd1`**, completada **2026-10-03T05:05:17.738Z**, con 305 migraciones y 13 archivos. Firma, huellas, descifrado del manifiesto, fuentes exactas cifradas con protección de 31 días e imágenes vigentes comprobados. No se repitió una restauración SQL completa. Evidencias y secretos fuera de Git.

Para desactivar la captura, establecer `SENTRY_ENABLED=false` y reiniciar los servicios afectados. Para revertir el lote completo, conservar la base y usar API/workers `e11e431b3` (digest `sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6`) y web `061a75873` (digest `sha256:adf8dfd9f5b386b6cea2bd785c4cad2fa4fd465303ab3edbd7a948d49d2d3b9f`). No eliminar datos ni revertir migraciones.

Mapas de código fuente desactivados en esta primera etapa. No equivale a monitoreo completo de disponibilidad, rendimiento, errores absorbidos por integraciones ni a una prueba de caída de producción. Ver [alcance y operación](../../docs/monitoreo-sentry.md).

## 05/10/2026, 21:06 UTC — Cobros delegados y permisos transversales (PR #22)

Revisión de ejecución **`0d0b70509c706c6c33875ef5e8a35890ad03107f`**, dependiente del PR #20. Publicación solicitada por el titular, primero en staging y después en producción con las mismas imágenes por digest. No se fusionaron PR ni se modificó Vercel. Los commits documentales posteriores no cambian la revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:b0a3b812577cb52b709b3ce5f286ce6232f6d9d6eaf90b3d7c0b7422f983fd85` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:dd3c8eee47dca7f638d1822d5efb4279143aeee2b70174babccf6b81008a0c69` |

Gotenberg conserva `sha256:a86ea4b8aae6a9e4c45b5594840e216ce66847d232a8aab649694470ed4f547d`. **305 migraciones, ninguna nueva**; una máquina por servicio, seis iniciadas y mismos tamaños. Salud web/API 200, API privada directa 403 y BFF sin sesión 401. Constructor temporal de esta publicación retirado; Docker y otros proyectos locales intactos.

### Corrección y comprobaciones

- Cobrar desde una OT ya no exige entrar a Administración. Conserva los permisos de consulta del trabajo y del cliente, limita las cuentas a las asignadas y evita consultar deuda general sin autorización. El saldo usa el importe aplicado a la OT, aunque el recibo se reparta.
- Aprobación de presupuestos, gestión de empleados/comisiones, ejecución desde Estaciones/Colas y acciones de anulación se alinearon con los permisos extra y las vistas correspondientes. La matriz contrasta las 11 opciones actuales de «Aparte de los módulos» con autorización y rechazo en API.
- Regresión local: 234 pruebas de API y 116 de interfaz; ensayo HTTP con base desechable: 19. Ejecuciones enfocadas posteriores: 43 API y 42 interfaz, con solapamiento respecto de las anteriores. Tras corregir una declaración de tipo faltante, 39 pruebas de interfaz/navegación correctas.
- Compilaciones completas de backend y web en Fly, **con comprobación de tipos habilitada**. Los trabajos de GitHub de [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37371713733) y [HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37371713729) no consiguieron un ejecutor alojado y se cancelaron. **No se declaran aprobados**. La publicación se comprobó mediante builds remotos y ensayos directos; no se fusionó el PR.

- Antes de publicar se reprodujo el bloqueo del formulario. Después pasaron 20 comprobaciones HTTP/SSR con cobrador y lector ficticios: formulario, dos cuentas permitidas, cobro de prueba, recibo/enlace, saldo e idempotencia. Se rechazaron la tercera cuenta, el actor sin permiso, Tesorería, deuda general, configuración fiscal y anulación.
- Empresa, usuarios, cobro y demás filas sintéticas retirados por sus identificadores; eliminado también el PDF de ensayo en R2. Sin borrar ni reiniciar los datos persistentes de staging.

### Respaldo

Copia previa `a4561d81-239f-495e-a2e5-5140cf709822`, completada a las **20:01:07.826 UTC**. Copia posterior **`324c2881-933e-4670-ae94-5b03f16ae95e`**, completada **2026-10-05T21:02:16.279Z**, con 305 migraciones y 24 archivos. Firma, huellas y descifrado del manifiesto, revisión exacta e inventario de imágenes comprobados. Fuentes cifradas protegidas durante 31 días; referencias históricas conservadas. **No se repitió una restauración SQL completa**. Evidencia y accesos fuera de Git.

El ciclo automático de las 21:01 UTC registró un fallo antes de actualizar el inventario del copiador; no se determinó su causa. La copia posterior al reinicio completó y fue comprobada. No se redujeron controles ni retención.

### Reversión

Para revertir sólo este lote, conservar la base y usar la revisión anterior `b030b6ab7a471bf41e55ff6f460a928c4b808b63`: API/workers `sha256:804ae5218e78591c8629317eca1609998232e61c0a998d613ca7fabd0ea4839d` y web `sha256:0d7ea346a5ee7da29931281f1e0f8f094b31d7f7145c63f246a2c265e8e02d42`. Esto vuelve a introducir el bloqueo del cobro delegado. No revertir migraciones ni borrar operaciones comerciales.

## 05/10/2026, 22:36 UTC — Operadores habituales/de apoyo y acciones de la OT (PR #23)

Revisión de ejecución **`5837255089303538b7ec9cbe7f20d03c3b4ca5a7`**, dependiente del PR #22. Despliegue solicitado por el titular: staging, comprobación y promoción de las mismas imágenes a producción. Sin fusionar la cadena de PR ni modificar Vercel. Los commits documentales posteriores no cambian la revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:5a3b4b141345b67be3d97dd7cc6eca3d19a392ef8a344c933ae775dbd326e92e` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:e6baa8cb022b4d7483b52718411383a9fd6b54f721aeaf6f321a96dbb92fa137` |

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
- Datos y accesos ficticios retirados por sus identificadores; recuentos operativos de staging conservados. Producción recibió únicamente la migración y las imágenes; no se crearon órdenes, cobros, facturas ni comunicaciones de prueba allí.

### Respaldo y reversión

Copia previa `14771b4e-bf05-4f2b-be5a-537d68d719fe`, completada **2026-10-05T22:00:58.721Z**. Copia posterior **`1b0fae1b-7763-4975-922c-c9aa02b25fb3`**, completada **2026-10-05T22:34:18.796Z**, con 306 migraciones y 24 archivos. Firma, huella y descifrado del manifiesto, revisión exacta y referencias de imágenes/fuentes comprobados. Fuentes cifradas y protegidas por 31 días. No se repitió una restauración SQL completa. Evidencias y accesos fuera de Git.

Para revertir este lote, mantener las columnas nuevas y volver a API/workers `sha256:b0a3b812577cb52b709b3ce5f286ce6232f6d9d6eaf90b3d7c0b7422f983fd85` y web `sha256:dd3c8eee47dca7f638d1822d5efb4279143aeee2b70174babccf6b81008a0c69` (`0d0b70509`). No borrar datos ni revertir migraciones. La versión anterior no distingue apoyos y podría incluirlos en el reparto automático: revisar las habilitaciones creadas después del despliegue antes de volver atrás.


## 2026-10-06, 12:06 UTC — Avisos de órdenes finalizadas, reintentos y botones (PR #24)

Revisión ejecutada **`8053bcf0ee05c6d8575e967547fc2888b448e690`**, dependiente del PR #23. Publicación solicitada por el titular: staging, validación y promoción de las mismas imágenes a producción. Sin fusionar la cadena de PR ni modificar la web comercial de Vercel. Los commits documentales posteriores no cambian esta revisión de ejecución.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:9b7a956cb647b28440d449f9e61ac24f4413a0ca65ddebb1cba2e798850115a7` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:61b249babbb53792f2f9d9597497bd47c5854fc7fcc45a5805786e5c535603c1` |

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

Copia previa **`852d9cbc-7826-4834-ae39-d880dd854f71`**, completada **2026-10-06T11:01:02.529Z**. Copia posterior **`707028a1-7319-475b-aefe-f410c4ec7e2b`**, completada **2026-10-06T12:05:48.482Z**, con 306 migraciones y 24 archivos. Firma, huella y descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes comprobados. Fuentes cifradas protegidas por 31 días. **No se repitió una restauración SQL completa**. Evidencia privada fuera de Git.

Para revertir únicamente el código, conservar la base y volver a `5837255089303538b7ec9cbe7f20d03c3b4ca5a7`: API/workers `sha256:5a3b4b141345b67be3d97dd7cc6eca3d19a392ef8a344c933ae775dbd326e92e` y web `sha256:e6baa8cb022b4d7483b52718411383a9fd6b54f721aeaf6f321a96dbb92fa137`. Esto reintroduce la selección incorrecta de QR y quita el reintento. No borrar avisos ni operaciones y no revertir migraciones.
## 06/10/2026, 17:30 UTC — Niveles, planchas y descuentos en OT (PR #25)

Revisión ejecutada **`b89000446af1153ea720481c424a5eaad175a8f9`**, dependiente del PR #24. API y ambos workers se actualizaron primero y la web después de completar su compilación remota, con tipos habilitados. No se fusionó la cadena de PR ni se modificó Vercel. Los commits documentales posteriores no cambian la revisión ejecutada.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:006f62ffbbdc6456c37f72859c133f14d02146fcd7d55f4849e5c9e41ed9483f` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:a384f9677a0c2362db3179287f707fdd16ea11f9f75649e7398127dee96e8977` |

**306 migraciones, ninguna nueva.** Se mantienen las seis máquinas, sus tamaños, Gotenberg `2fee01704` y la imagen del copiador. Salud web/API 200, API directa privada 403 y BFF anónimo 401; revisión y configuración de Sentry verificadas en los cuatro servicios actualizados. Rol de aplicación sin DDL comprobado. No se reinició Docker ni se compilaron contenedores en la Mac.

### Alcance y comprobaciones

- Niveles con perfil por máquina para pasos de ruta, opcionales y nodos propios. Conserva elecciones anteriores, rechaza perfiles incompatibles y mantiene tiempos/dotación de los niveles manuales. No reescribe productos existentes al leerlos.
- El catálogo comercial conserva los márgenes físicos del pliego sin exponer costos. «Papel adhesivo / sticker troquelado» deriva **270,4 × 428,2 mm**: una plancha por pliego, coincidente con el motor.
- La ficha de una OT permite aplicar, reemplazar o quitar un descuento/cupón, incluso después de finalizar. Conserva pasos, costos y presupuesto original. Rechaza facturación preparada/emitida, total inferior a lo cobrado, permisos insuficientes, versiones desactualizadas y uso indebido de cupones.
- **320 pruebas dirigidas**: 107 API de niveles/plancha, 72 web, 127 API de descuentos/órdenes/cupones, 10 de integración con PostgreSQL aislado y 4 de interfaz de descuentos. [CI de permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37485067263) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37485066986) aprobados para el SHA ejecutado; compilaciones remotas Fly también aprobadas con tipos habilitados.
- **26 comprobaciones HTTP/SSR y de resultados en staging**: guardado de niveles y costos distintos según perfil; rechazo de perfil inválido, actor sin permiso y empresa ajena; cotización de tres planchas; descuentos manuales, cupón sin duplicar usos, quitar/reaplicar, invariantes de pasos/presupuesto y controles de cobros, facturación, concurrencia y campos inyectados. Un operador sin acceso a costos ajustó el precio sin recibir esos datos.
- Chrome: plancha SRA3 de **27,04 × 42,82 cm**, cotización correcta y botón Agregar a la OT habilitado; se cerró sin agregarla. En una OT ficticia finalizada: **$1.210 → $1.089** con 10%, quitar devuelve **$1.210**, cupón del 15% deja **$1.028,50**, conservado después de recargar. Evidencia visual privada guardada.
- Órdenes, revisiones de precio, cupón, usuarios y empresas propios del ensayo retirados por identificadores. No se alteró la configuración del producto demo ni se enviaron comunicaciones, cobros o facturas de prueba.

### Respaldo y reversión

Copia previa `9b7ba298-f525-4a49-958f-10b0f95b8a58`, completada **2026-10-06T15:01:03.428Z**. Copia posterior **`61d9fb55-663d-44c8-b2ef-5505be893ca1`**, completada **2026-10-06T17:29:16.218Z**, con 306 migraciones y 24 archivos. Firma, huella, descifrado del manifiesto, revisión exacta y referencias de imágenes/fuentes comprobados. Fuentes cifradas protegidas durante 31 días. **No se repitió una restauración SQL completa**. Evidencias y accesos fuera de Git. Constructor temporal propio retirado después de promover ambas imágenes al registro de producción.

Para volver al código anterior, mantener la base y usar `8053bcf0ee05c6d8575e967547fc2888b448e690`: backend `sha256:9b7a956cb647b28440d449f9e61ac24f4413a0ca65ddebb1cba2e798850115a7`, web `sha256:61b249babbb53792f2f9d9597497bd47c5854fc7fcc45a5805786e5c535603c1`. Esto elimina el ajuste de descuentos de la ficha y reintroduce la falla de plancha. Las revisiones de precio ya guardadas se conservan; antes de recotizar productos con niveles nuevos, revisar su compatibilidad. No borrar operaciones ni revertir migraciones.


## 06/10/2026, 22:03 UTC — OT, permisos del taller y caño estructural (PR #26)

Revisión ejecutada **`a9c2d563dae051d704b18bf71974a7c75b7517e8`**, dependiente del PR #25. Publicación solicitada por el titular para comprobar el lote antes de promoverlo a producción. Compilaciones remotas con tipos habilitados; no se fusionó la cadena de PR ni se modificó Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:c137b072cffaab608d02b9235effee55a9057478e0f3bb5a34b5b5c6fed25bd2` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:53cd120b3a43979fcd5bd11e4bae38d794412c1afefc80da16e3e5400f364608` |

**307 migraciones**: únicamente se agregó `20261006175000_unidad_barra`, sin seeds ni resets. Rol de ejecución sin DDL verificado. Se conservan seis máquinas y sus tamaños, Gotenberg y el copiador. Salud web/API 200, API privada directa 403 y BFF sin sesión 401. Los cuatro servicios actualizados informan la revisión esperada y Sentry configurado.

### Alcance y recorrido comprobado

- Caño estructural: largo comercial en metros, sección exterior en dos ejes y espesor de pared; unidad Barra para compra/stock y metro lineal para consumo. No se cambian automáticamente unidades, precios ni existencias de variantes existentes.
- Bastidor doble de **2,40 × 1,20 × 0,18 m**, caño **40 × 40 × 1,6 mm** y barras de **6 m**: **17,12 m** de piezas, **3 barras / 18 m comerciales**, material ficticio de $18.000 y precio de venta de $40.800. Cotización, guardado, reapertura, emisión, reserva de tres barras y consumo de tres barras comprobados. Se ensayaron bastidor simple, cantidades, largo decimal, orientación 20 × 30, geometría del visor y compatibilidad del precio antiguo por metro. Piezas mayores que la barra y secciones incompatibles rechazadas.
- Se detectó en el navegador que la orientación se enviaba como una lista. Se corrigió la elección única en pasos obligatorios y opcionales, con valor inicial y cadena enviada al motor. También se corrigió la compresión de la etiqueta. Reproducción local y 37 pruebas de controles/params aprobadas; 11 reejecutadas tras el ajuste visual, con solapamiento.
- Vinilo por metro: cotizaciones de 0,5 y 0,25 m; coma decimal y campo vacío en la interfaz. Plancha de papel adhesivo 270,4 × 428,2 mm. Niveles con perfiles de 8 y 4 m²/h y precios distintos; unidades visibles en ambas opciones.
- OT: copia del teléfono, ZIP de toda la orden y del trabajo abierto, nombres repetidos conservados, subidas incompletas/papelera excluidas y bytes descomprimidos comprobados. Descuento/cupón sólo en edición; cambios de importe sin modificar pasos y rechazo del lector sin autorización.
- Operario: consulta materiales, actividad operativa y archivos. No aparece «Ver OT» y la URL directa devuelve la pantalla sin acceso. Listado/detalle comercial rechazados por la API; contrato operativo sin importes ni snapshots, aislamiento entre empresas comprobado.
- **87 comprobaciones HTTP/SSR y de resultados del lote**, más revisión visual de los recorridos. Tras las correcciones se repitieron los rechazos de permisos y ambas orientaciones sobre la revisión final. Las suites locales anteriores están detalladas en `docs/ot-archivos-y-perfiles-20261006.md` y `docs/cotizacion-cantidades-decimales.md`.
- CI del SHA final: [permisos y aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37536433530) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37536433698), ambos aprobados.

Dos empresas, seis usuarios y archivos ficticios retirados por identificadores, incluidos los objetos propios en R2. Se conservaron los recuentos originales: una empresa, dos clientes, siete OT, 31 pasos, seis empleados y cuatro movimientos de fondos. Ningún cobro/factura ni mensaje externo de ensayo. Evidencias privadas fuera de Git.

### Respaldo y reversión

Copia previa **`2e87060f-c885-4bb3-bcc3-760c06f4dbb3`**, completada **2026-10-06T21:01:00.559Z**. Copia posterior **`65bc7b93-49b9-40d4-9c44-01104cb4fe5e`**, completada **2026-10-06T22:02:29.461Z**, con 307 migraciones y 24 archivos. Firma, huella y descifrado del manifiesto, revisión e inventario de imágenes/fuentes comprobados. Fuentes cifradas protegidas 31 días. **No se repitió una restauración SQL completa**.

La revisión anterior `b89000446` usa API/workers `sha256:006f62ffbbdc6456c37f72859c133f14d02146fcd7d55f4849e5c9e41ed9483f` y web `sha256:a384f9677a0c2362db3179287f707fdd16ea11f9f75649e7398127dee96e8977`. No revertir la base ni borrar operaciones. Antes de volver al código anterior, comprobar que no haya datos usando BARRA: esa versión no reconoce la unidad y reintroduce el acceso comercial indebido del operario. Priorizar una corrección hacia adelante.

Constructor remoto temporal de esta publicación retirado después de promover las imágenes; otros recursos de compilación y proyectos locales intactos.


## 07/10/2026, 00:36 UTC — Cliente de OT y precio de vinilo por metro (PR #26)

Revisión ejecutada **`53087e81c82d093876132a26f25af0b7533c038c`** (noche del 06/10 en Argentina). Correcciones agrupadas a pedido del titular: local, staging y promoción a producción de las mismas imágenes por digest. No se fusionaron PR ni se modificó Vercel. Los commits documentales posteriores no cambian esta revisión de ejecución.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:c2c7d1367060a051cdad6a24fafa33f7d7271aac8d19445bd82fd920499959e1` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:655b0becaa9507786368ac4aa088fc4d278773ac67821753e99fc56d556cdb93` |

**307 migraciones, ninguna nueva.** Se conservan seis máquinas, sus tamaños, Gotenberg y la imagen del copiador. Salud web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado comprobados en los cuatro servicios actualizados. Constructor temporal propio retirado al terminar; no se compiló en Docker local ni se alteraron otros proyectos.

### Correcciones y comprobaciones

- El selector inicial contiene 30 clientes. Ahora incorpora el cliente persistido de la OT aunque quede fuera de esa página, combina la búsqueda sin duplicados y conserva su nombre/teléfono en lectura y edición. Copiar no exige editar; si falta el número se muestra «Sin teléfono».
- Vinilo por metro directo: no gira la franja ni aplica demasía implícita derivada de separación entre piezas. Respeta demasía explícita y márgenes físicos; rechaza un corte en rollo sin layout válido antes de confundir área con metros. Mantiene preparación fija y mínimos comerciales explícitos.
- **172 pruebas API en ocho suites y 10 web en dos suites**, lint y diff correctos. Compilaciones completas API/web remotas con tipos habilitados. [CI de HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37549718127) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37549718140), aprobados para la revisión ejecutada.
- **25 comprobaciones HTTP/SSR y de resultados finales en staging**: cliente fuera de página, teléfono completo, guardar otro dato sin perder cliente/importe, lector sin escritura, operario rechazado y aislamiento entre empresas. Cotizaciones reales de 0,25 / 0,5 / 1 / 1,5 / 2 m con consumo 0,27 / 0,52 / 1,02 / 1,52 / 2,02 m y precios crecientes. Once controles API previos se solapan con esta pasada; no se suman como pruebas únicas.
- Chrome en staging: reproducido el selector vacío antes del cambio; luego conserva el cliente fuera de la primera página, permite buscar y cambiar, actualiza nombre/teléfono en el resumen y recupera el original al cancelar. Guardar otro dato conservó cliente e importe. Copia completa al portapapeles comprobada desde lectura, con aviso «Teléfono copiado». Usuarios, roles, órdenes y empresas ficticios retirados por sus identificadores.

### Respaldo y reversión

Copia previa **`05157525-93f5-407e-bb03-d85e94ff3586`**, completada **2026-10-07T00:01:28.477Z**. Copia posterior **`549df210-77be-48aa-b6a3-cd30c2d3f0bf`**, completada **2026-10-07T00:36:02.642Z**, con 307 migraciones y 24 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de fuentes/imágenes comprobados. Fuente cifrada protegida durante 31 días. **No se repitió una restauración SQL completa**. Evidencias y accesos privados fuera de Git.

Para volver a `a9c2d563dae051d704b18bf71974a7c75b7517e8`, conservar la base: API/workers `sha256:c137b072cffaab608d02b9235effee55a9057478e0f3bb5a34b5b5c6fed25bd2`, web `sha256:53cd120b3a43979fcd5bd11e4bae38d794412c1afefc80da16e3e5400f364608`. Reintroduce ambos defectos; no borrar datos ni revertir migraciones. Priorizar una corrección hacia adelante.


## 07/10/2026, 20:25 UTC — Facturar, flujos recuperables y archivos generales (PR #27)

Revisión ejecutada **`dd71567e38b81e573c0b9cba9a85020484d34624`**, dependiente del PR #26. Publicación y promoción condicionada a las pruebas autorizadas por el titular. Los commits documentales posteriores no cambian la revisión ejecutada. No se fusionó ningún PR ni se modificó Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:f3c54b59a098da9d6c9175b47bd2904f183ea95cecbb1bfbf44c80c445721b0c` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:d2ca245a1dd8dc54afd2d7c1d7ff52376f10c93f9112bba788d136e3575ea3b2` |

**307 migraciones, ninguna nueva.** Seis máquinas, tamaños originales y servicios PDF/copiador conservados. Web/API 200, API privada directa 403 y BFF anónimo 401; revisión exacta y Sentry configurado en los cuatro servicios actualizados. Compilaciones completas remotas con tipos habilitados, sin usar Docker local.

### Recorrido verificado

- **Facturar:** aparece en la cabecera de una OT sin entrar en edición. El usuario de prueba con permiso fiscal, pero sin editar órdenes, pudo abrir el modal con el saldo correcto de $2.420. El lector recibe 403 y no ve la acción; el acceso limitado a comprobantes exige la orden concreta. No se emitieron comprobantes.
- **Flujos:** desactivar conserva la alternativa, la receta y sus revisiones, la retira de nuevas cotizaciones y permite reactivarla. Se comprobaron la elección de otra preferida, las dos rutas HTTP de desactivación, 403 por permisos y 404 entre empresas. En Chrome se desactivó y recuperó el flujo ficticio sin error de referencia.
- **Archivos:** dos ítems con un archivo propio cada uno y un archivo general compartido. Ambos contadores muestran dos archivos; los ZIP contienen el general más el arte del propio ítem, nunca el del otro. Nombres y bytes descomprimidos comprobados. Chrome muestra las secciones «Archivos generales» y «Archivos del ítem» con el rol operario, sin enlace «Ver OT» ni acceso comercial por API.
- **35 comprobaciones HTTP/SSR y de resultados** (8 fiscal, 10 flujos, 17 archivos), más el recorrido visual. Dos empresas, cinco usuarios, una OT y tres objetos R2 ficticios retirados por identificador; sin cobros, facturas ni comunicaciones externas.
- Verificación local previa: último lote de 161 pruebas API en siete suites, pruebas web de facturación, lectura, permisos/archivos y flujos inactivos, publicación automática con base de ensayo y aislamiento HTTP de productos. Comprobación de tipos de archivos tocados sin errores. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37678423635) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37678423446), aprobados para el SHA ejecutado.

### Respaldo y reversión

Copia previa **`ae63b3f2-a8a3-498b-9da7-9f168e385395`**, completada **2026-10-07T19:00:58.018Z**. Posterior **`0700ec4d-e954-43a4-87f7-53fe05681487`**, completada **2026-10-07T20:23:59.016Z**, con 307 migraciones y 24 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de imágenes/fuentes verificados. Fuentes cifradas y protegidas 31 días. **No se repitió una restauración SQL completa**. Evidencias y accesos fuera de Git.

Reversión de código a `53087e81c82d093876132a26f25af0b7533c038c`: backend `sha256:c2c7d1367060a051cdad6a24fafa33f7d7271aac8d19445bd82fd920499959e1`, web `sha256:655b0becaa9507786368ac4aa088fc4d278773ac67821753e99fc56d556cdb93`. Conserva la base, pero reintroduce los tres defectos y quita la acción de recuperar flujos. No borrar datos ni revertir migraciones; priorizar una corrección hacia adelante.

### 07/10/2026, 20:41 UTC — Ajuste final del importe fiscal con centavos

En la comprobación posterior se detectó un redondeo anterior a pesos enteros en el modal fiscal. Podía bloquear la emisión si redondeaba por encima del saldo, o dejar centavos pendientes. Se reprodujo en staging con una OT ficticia de $2.420,66: proponía $2.421 y mostraba un exceso de saldo.

**Web final `0e2e013d7e99aa0bc0390cc96ee5e9fe539f1ddd`**, imagen `registry.fly.io/grafoprint-staging-web@sha256:fdeb342f2f47dacd3a7adc886932fc5f3f0411dc52c0af421ded49f40a33bee9`. **Backend sin cambios: `dd71567e3`**, digest de la tabla anterior. El campo y el saldo mostrado conservan dos decimales; 100% y 50% calculan centavos, no pesos enteros.

Tres casos de regresión fallaron antes de corregirlo y pasaron después. **41 pruebas web en cuatro suites**, lint y compilación remota completa aprobados. Ocho comprobaciones fiscales HTTP/SSR repetidas. En Chrome, sin permiso de editar la OT, se verificaron $2.420,66 iniciales, $1.210,33 al 50%, vuelta al total exacto y botón habilitado, sin pulsar emisión. Segunda empresa de ensayo y sus usuarios retirados, sin comprobantes ni cobros. [CI HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37682561420) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37682561432), aprobados para el SHA final.

Salud y tamaños nuevamente comprobados, Sentry activo en web. Copia final **`8e1a35a1-7703-417e-b07a-e7b9b9e25785`**, completada **2026-10-07T20:41:37.499Z**, con 307 migraciones y 24 archivos. Firma, descifrado del manifiesto, ambas fuentes e imágenes finales verificados; sin repetir restauración SQL. Constructor temporal propio retirado después de promover las imágenes finales. Para reversión, usar el conjunto anterior documentado arriba; volver sólo a la primera web de este lote reintroduce el error de centavos.


## 08/10/2026, 00:20 UTC — Lote de octubre: operación, precios, clientes e interfaz (PR #37)

Revisión ejecutada **`360037038ac17da69fa71b32c2fe3d864578c678`** en API, ambos workers y web. El PR #37 reúne #28–#36 y depende temporalmente de #27. No se fusionó `main` ni se modificó Vercel. El commit posterior `f89743bcd` sólo actualiza la lista esperada de permisos de una prueba; no cambia código ejecutable.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:f6270c0d57aba902942ea5571e0996c8e5eeb64b8c1af08e0dc67b409a8929ee` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af` |

**309 migraciones.** Se agregaron `20261007190000_notificaciones_lecturas` y `20261007210000_clientes_autoregistro`, sin seeds ni resets. Verificado el rol de ejecución sin DDL y con acceso a las tablas nuevas. Seis máquinas y mismos tamaños; PDF y copiador conservan sus imágenes. Salud web/API 200, API privada directa 403 y BFF anónimo 401; revisión exacta y Sentry configurado en los cuatro servicios actualizados.

### Alcance y verificación

- **Operación compartida:** un integrante habilitado de la estación completa el paso asignado automáticamente a otro; queda registrado el ejecutor real. La asignación manual conserva exclusividad. Fecha de entrega visible en la tabla, con preferencia por la del ítem y alternativa de la OT.
- **Precio fijo:** incluye pasos obligatorios; los opcionales agregan su costo y el margen configurable del producto. Ensayo con base $10.000, centro $6.000/h y margen 25%: $10.000 sin opcional, $14.000 / $18.000 / $26.000 con 30 / 60 / 120 minutos. Antes de publicar, el mismo caso daba $10.000 en todas las variantes. Comprobados cotización, cambio de minutos y agregado al formulario de OT en Chrome.
- **Notificaciones:** lectura explícita, autor y fecha; actualización SSE y lectores compartidos. Cada usuario conserva su estado de no leído. Se verificaron dos lectores, aislamiento y un registro histórico sin autor inventado.
- **Autoregistro de clientes:** formulario móvil con datos fiscales obligatorios, revisión, aprobación y rechazo bajo `crm.aprobar_altas`. Documento duplicado no genera un segundo cliente; teléfono compartido requiere revisión. API y navegador comprobaron envío, aprobación, rechazo, 403 y 404 entre empresas. En 390 × 844 no hay desborde horizontal. No crea usuarios ni emite comprobantes.
- **Permisos fiscales:** el permiso granular de Facturación/Comprobantes permite crear un borrador, y el lector recibe 403. Proveedor manual y datos ficticios; no se invocó emisión ARCA.
- **Estados:** las finalizadas aparecen en «Para retirar», aunque la fecha de entrega haya pasado; las pendientes vencidas siguen en «Atrasadas».
- **Interfaz:** operadores alineados por paso/estación, liquidación con cuerpo desplazable y pie con total/acciones siempre visible, e input de tiempo sin borde/sombra propios duplicados. Se comprobó foco, scroll real del modal y las opciones de personal; no se acreditó el cobro ficticio.
- **Pruebas:** 157 API en 12 suites, 39 de permisos transversales y 137 web en 12 archivos; guard de CSS y diff correctos. Compilaciones remotas completas con tipos. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37701409659) y [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37701409736) aprobados sobre `f89743bcd`, cuyo único cambio respecto de la imagen es la prueba mencionada.
- **33 comprobaciones funcionales HTTP/SSE/SSR**, además del recorrido visual. Dos empresas y siete usuarios ficticios retirados por identificador. Conteos finales iguales a los previos: una empresa, dos clientes, siete órdenes, 31 pasos, seis empleados y cuatro movimientos de fondos. Sin comprobantes emitidos ni comunicaciones externas.

### Respaldo y reversión

Copia previa `1d52cf7e-99ba-449a-9b7d-0fbcdc39d8c5`, completada 2026-10-07T23:01:02Z. Copia posterior **`8403b11e-d89f-4675-baf1-009932a7b73a`**, completada **2026-10-08T00:20:10.287Z**, con 309 migraciones y 24 archivos. Firma, huella, descifrado del manifiesto, revisión exacta e inventario de fuentes/imágenes verificados. Fuente cifrada protegida durante 31 días. **No se repitió una restauración SQL completa.** Evidencias y accesos fuera de Git.

La primera subida de API al registro falló por transporte y luego por una capa incompleta. Se recuperó la imagen ya construida y se verificó su digest, sin omitir compilación ni tipos. La promoción puede copiar los manifiestos con `docker buildx imagetools create --prefer-index=false`; comprobar el SHA-256 del manifiesto destino antes de desplegar. No necesita compilar ni iniciar Docker local. [Referencia de Docker](https://docs.docker.com/reference/cli/docker/buildx/imagetools/create/).

Reversión de código al conjunto previo: backend `dd71567e3`, imagen `sha256:f3c54b59a098da9d6c9175b47bd2904f183ea95cecbb1bfbf44c80c445721b0c`; web `0e2e013d7`, imagen `sha256:fdeb342f2f47dacd3a7adc886932fc5f3f0411dc52c0af421ded49f40a33bee9`. Conservar las tablas y registros nuevos: las migraciones son aditivas. El código anterior pierde estas mejoras; no borrar datos ni revertir migraciones, y priorizar una corrección hacia adelante.

## Cargos comerciales por zona — 08/10/2026

- [PR #38](https://github.com/studiocamaleon/gdi/pull/38), dependiente de #37. API y ambos workers ejecutan `d0645233b640dee694da09ff7ced50634055e0fb`, imagen `registry.fly.io/grafoprint-staging-api@sha256:aaf0f547ead6509b541488a5f90519f5d6a81339eeb6880833bb340f0362cbcb`. Web conserva `360037038ac17da69fa71b32c2fe3d864578c678` y digest `sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af`; PDF y copiador sin cambios de imagen. Sin migraciones ni cambios de tamaño.
- El catálogo comercial de cargos conserva zonas, tarifas e importes sugeridos. Mantiene separada la configuración interna de costos y márgenes; al emitir, la API vuelve a consultar el catálogo del tenant y recalcula el importe. La zona ausente o inexistente ahora tiene un mensaje preciso.
- 226 pruebas API y 34 web locales aprobadas; tipos API y contrato web aprobados. El chequeo web completo excedió 2 GB de heap local, pero la compilación remota completa con tipos aprobó en [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37714233747). También aprobó [HTTP y permisos](https://github.com/studiocamaleon/gdi/actions/runs/37714233676).
- Ensayo HTTPS/BFF sobre staging: fallo reproducido antes del despliegue; 13 comprobaciones aprobadas después. Vendedor ficticio sin permisos de costos: catálogo y página SSR con zonas/tarifas, acceso al catálogo administrativo rechazado, catálogo de otra empresa aislado, dos presupuestos emitidos con zonas distintas, rechazo de zona ausente/inexistente antes de numerar y OT guardada con el mismo cargo. Se alteró el importe de entrada y el servidor conservó la tarifa autoritativa. Sin correos ni WhatsApp; ambos PDF ficticios comprobados y eliminados de R2. Empresas, usuarios y documentos de ensayo retirados.
- Seis servicios sanos con tamaños originales, API/web 200, API directa protegida 403 y BFF sin sesión 401. Sentry activo y revisión exacta verificada en API, workers y web. Constructor remoto temporal retirado tras publicar la imagen.
- Fuente exacta cifrada y custodiada en B2. Copia posterior `d8576f4c-2835-4de9-90d7-497f50379fbc`, completada a las 01:55:06 UTC: firma, descifrado del manifiesto, 309 migraciones, 24 archivos, nueva imagen backend y ambas revisiones fuente verificados. No se repitió la restauración SQL.


## 08/10/2026, 12:38 UTC — Borradores y cargos de órdenes y presupuestos (PR #39)

Revisión ejecutada **`139ce05aba5e549973225e80e0b0c3ecc8433562`** en API, ambos workers y web. El [PR #39](https://github.com/studiocamaleon/gdi/pull/39) depende temporalmente de #38; no se fusionó la cadena ni se modificó Vercel. Los commits documentales posteriores no cambian las imágenes.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:ba08b41d5412f01c8aae5276038f8e4aecaac9dcd49c883ce6b739a73e8478d9` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:4a79710ab2591b081c8927663fdb51848f6ee131228b6c6169d89234899ff01a` |

**309 migraciones, ninguna nueva.** Seis máquinas y tamaños originales; PDF y copiador conservan sus imágenes. Salud web/API 200, API privada directa 403 y BFF anónimo 401. Revisión exacta y Sentry configurado en los cuatro servicios actualizados. Compilaciones completas remotas con tipos habilitados.

### Recorrido comprobado

- Dos borradores de OT no incrementan el contador y muestran «Borrador». Emitir uno asigna `OT-2026-0001`; repetir la emisión se rechaza sin consumir otro número. Los borradores históricos numerados conservan su número.
- El rol que sólo gestiona presupuestos puede guardar uno en borrador, sin crear OT, fecha de emisión, enlace público ni avisos externos. En Chrome se guardó otro presupuesto y se comprobó su persistencia con los mismos controles.
- Agregar y quitar cargos en una OT existente funciona en borrador, pendiente, producción, finalizada y entregada. Para ensayar los estados se modificó únicamente el registro ficticio; no se ejecutaron flujos de entrega ni comunicaciones externas. El servidor calcula la tarifa por zona: un cargo neto de $1.500 más IVA de $315 lleva el total de $12.100 a $13.915, aunque el cliente envíe un importe distinto.
- Rechazos comprobados: versión desactualizada 409, lector 403, otra empresa 404, orden facturada/cancelada y reducción por debajo de cobros 409. Las pruebas locales cubren también comprobantes en preparación y cargos históricos sin detalle.
- Chrome: «Editar orden» → «Agregar cargo» → zona → «Guardar cambios»; el cargo queda persistido y vuelve la vista de lectura. En creación de presupuesto, «Guardar borrador» abre el detalle en estado Borrador sin enviarlo. Comprobación posterior de base: número OT sin consumo adicional y cero correos/WhatsApp.
- **41 comprobaciones HTTP/SSR y de resultados**, más el recorrido visual y una comprobación compuesta de persistencia. Se retiraron por identificador las dos empresas y cuatro usuarios ficticios y sus dependencias. No se crearon archivos R2.
- **323 pruebas locales:** 267 API y 56 web. [CI HTTP/permisos](https://github.com/studiocamaleon/gdi/actions/runs/37718223090): 1.135 pruebas de API en 73 suites. [CI de contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37718223002): tipos API/web, imágenes PDF/respaldo, migraciones efímeras, arranque y login directo/BFF aprobados sobre la revisión ejecutada.

### Incidencia previa detectada

Un producto con `diseno_grafico` obligatorio exige completar un brief al agregarlo, pero el formulario sólo se monta dentro de los opcionales. Puede bloquear «Agregar» sin mostrar cómo resolverlo. `agregar-producto-sheet.tsx` es idéntico entre la base del PR y la revisión publicada: no es una regresión de este lote. Se reprodujo con datos ficticios y quedó pendiente fuera del alcance del PR listo. Para completar el ensayo de borradores se cambió exclusivamente el paso del producto ficticio a trabajo manual. Evidencia visual privada; no se alteraron productos reales para sortearlo.

### Respaldo y reversión

Copia previa **`737baa16-b80d-4533-98ff-3f24aeddaf36`**, completada **2026-10-08T12:00:58.555Z**. Posterior **`dbec96d2-6a32-41ed-8b28-d9c556a715ae`**, completada **2026-10-08T12:37:20.371Z**, con 309 migraciones y 24 archivos. Firma, huella, descifrado del manifiesto, revisión e inventario de imágenes/fuentes comprobados. Fuente exacta cifrada y protegida durante 31 días. **No se repitió una restauración SQL completa.** Evidencias y accesos fuera de Git.

Constructor remoto propio retirado al terminar la promoción. No se compiló en Docker local ni se cambiaron tamaños. Reversión de código disponible: API/workers `d0645233b`, imagen `sha256:aaf0f547ead6509b541488a5f90519f5d6a81339eeb6880833bb340f0362cbcb`; web `360037038`, imagen `sha256:d37cbae51058e88281e9a5a8bef3195f7da1623787929278d2613f1a90e8b7af`. **Los nuevos borradores guardan una referencia interna `BORRADOR-…` y el código anterior no sabe asignarles número al emitir:** priorizar corrección hacia adelante; si se revierte, conservar la base y bloquear la emisión de esos borradores hasta resolver su compatibilidad. No renumerar históricos, ejecutar seeds ni restaurar encima de la base activa.


## 08/10/2026, 17:44 UTC — Lote comercial, producción y entrega de QR (PR #47)

API y ambos workers ejecutan **`37917a28cad39349d09738818ac94179165b7433`**; web **`ead4447d594d525655f90aaf3a758e520f113cd6`**. La diferencia es únicamente el dato de vendedor de un fixture frontend. El [PR #47](https://github.com/studiocamaleon/gdi/pull/47) reúne #40–#46 y la corrección de Wati, con dependencia temporal de #39; permanece sin fusionar. No se modificó `main` ni Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:fc7449a7f2a7bada65822ef904dcd4c447dc77df5ceec3f165ea0de6b4e445a8` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:4025c88c130d97f5bff6ff2548ad55c06c900bf6762330cf22fb38d9b7dfb557` |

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

### Recuperación y límites

Antes de publicar se restauraron copias en bases locales temporales aisladas, con tareas externas apagadas: staging con 309 migraciones, 24 archivos de huella idéntica, una clave MFA y una integración descifradas; producción con 309 migraciones, 72 archivos, dos claves MFA y una integración descifradas. Las dos migraciones nuevas se ensayaron también sobre esos clones; se eliminaron al terminar. No se arrancó la aplicación restaurada ni se probó un cambio completo a infraestructura cloud de reemplazo.

Copia previa **`ce2e9a0a-9ee3-434c-aa31-a0814d6194da`**, completada **2026-10-08T17:00:58.375Z**. Posterior **`24c5fd94-98ab-498e-bfba-e7ba1f4ff5c5`**, completada **2026-10-08T17:41:42.813Z**, con 311 migraciones y 24 archivos. Firma y huella, descifrado del manifiesto, imágenes exactas y ambas revisiones fuente verificadas. El respaldo posterior no se restauró de nuevo. Fuentes cifradas y protegidas bajo custodia privada. El primer sondeo posterior aún encontró la copia anterior; se verificó la nueva al completarse.

El constructor remoto propio `fly-builder-lively-sun-8459` fue eliminado. Sin builds de producción en la Mac ni cambios en Docker u otros proyectos. La autenticación temporal del registro expiró durante la promoción: se renovó sin ampliar permisos y se verificaron los digests idénticos.

**Reversión:** la migración de versiones admite varias filas con el mismo número de presupuesto. El backend previo `139ce05ab` asume una sola: no restaurar su imagen sin revisar compatibilidad y bloquear las operaciones afectadas. Conservar historial y migraciones; priorizar corrección hacia adelante. Nunca restaurar encima de la única base activa. El problema previo del brief de diseño obligatorio sigue registrado por separado; este lote no lo corrige.


## 08/10/2026, 21:13 UTC — Facturación durable, cargos y consulta fiscal (PR #48)

API, ambos workers y web ejecutan **`f44aab7803487ed8f285d89b1ab508b0f37c6646`**. El [PR #48](https://github.com/studiocamaleon/gdi/pull/48) depende de #47; ambos siguen sin fusionar. No se modificó `main` ni se publicó la web comercial de Vercel.

| Servicio | Imagen vigente |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:7eb79bc7fc280a39eb7730b80f17f7b98ca36b2f97d17ee7c76f45fd3a9641ef` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:aba8644ee0fc64c0607f1cf46165b795f3f8f43fadb8d46e158201d1a16a777e` |

**312 migraciones.** Se agregó `20261008210000_facturacion_lotes_durables`, con tablas, índices y restricciones nuevos; sin seeds, resets ni cambios de datos comerciales existentes. Rol de aplicación con acceso al esquema nuevo y sin DDL comprobado. Seis máquinas, tamaños conservados y salud correcta. API/web 200, acceso directo privado 403 y BFF anónimo 401. Revisión y Sentry habilitado verificados en los cuatro servicios actualizados; sin incidencias de esta revisión en la consulta posterior. El único error visible en la muestra de logs web era un `aborted` anterior, de las 00:43 UTC.

### Comportamiento y pruebas

- El lote devuelve 202 sin esperar ARCA/PDF/avisos. PostgreSQL conserva la solicitud e idempotencia; el worker general existente procesa y recupera trabajo mediante reservas temporales. No se agregó un worker ni se aumentaron recursos. Una respuesta fiscal incierta se consulta antes de continuar; no habilita reenviar automáticamente el mismo comprobante.
- La web muestra «Mis lotes de facturación», avance por factura y resultado de los avisos. La campanita avisa sólo al iniciador al finalizar, incluyendo observaciones; una aceptación del proveedor de mensajes no se cuenta como entrega confirmada. Se corrigió el acceso a la bandeja personal sin exigir Panel, manteniendo restringidos sus eventos de negocio y las notificaciones ajenas.
- Los cargos aparecen como renglones en el presupuesto público, PDF y vista previa del correo. Ejemplo ficticio comprobado: trabajo $12.100, viático $1.815 y total $13.915. PDF real descargado, texto comprobado y página renderizada e inspeccionada; correo HTML comprobado sin enviarlo.
- Descartar un borrador lo archiva fuera del listado habitual y lo conserva en «Descartados». Se verificó el mensaje y su persistencia; no elimina el historial.
- «Consultar resultado» muestra espera, actualiza el comprobante al recibir la respuesta y deja visible el resultado o error. Chrome recuperó un comprobante ficticio manual preparado exclusivamente para ese ensayo; una segunda consulta no generó otra emisión. El proveedor manual no obtiene CAE de ARCA: el estado final «Sin CAE» del fixture es esperado. No se emitieron comprobantes fiscales reales ni se enviaron mensajes externos en staging.
- **38 comprobaciones HTTPS/BFF y de resultados del backend**, más presupuesto público, comprobaciones finales de bandeja/aislamiento, consulta repetida y recorrido Chrome. Dos lotes ficticios generaron tres facturas manuales y PDF; los envíos quedaron omitidos explícitamente por falta de CAE. Aceptación del lote en **266 ms** y salud/consulta de otro usuario durante su ejecución en **298 ms**. Muestra de ensayo, no prueba de carga ni garantía para picos reales.
- Validación final local: 45 casos API y 19 web, además de las suites del lote ejecutadas previamente. Auditoría de ejecución de los siete proyectos sin hallazgos y cuatro reproducciones de dependencias con rechazo corregido. [CI permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37841379429), [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37841379184) y [CI dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37841379230) aprobados sobre la revisión final.

Se retiraron por identificadores y claves exactos las dos empresas, siete usuarios y siete archivos ficticios. Base final: una empresa, dos clientes, siete OT, 31 pasos, seis empleados y 24 archivos. No se copiaron credenciales de staging a la configuración local ni se habilitaron tareas programadas locales.

### Recuperación y alcance

Copia previa `77397974-7760-4922-88e7-29b96784e6d0`, completada **2026-10-08T20:01:01.365Z**. Posterior `5fafea5d-e321-4ab0-8562-313f48fc0beb`, completada **2026-10-08T21:12:38.276Z**, con 312 migraciones y 24 archivos. Firma válida, manifiesto descifrado, revisión y digests exactos comprobados; fuente cifrada bajo custodia privada durante 31 días. **No se repitió una restauración SQL completa**; la restauración aislada anterior sigue registrada arriba. El primer sondeo posterior encontró aún la copia previa; se comprobó la nueva al terminar.

Las compilaciones completas se hicieron en remoto. Una conexión al constructor Fly se interrumpió; el reintento terminó correctamente con tipos habilitados. Se retiró únicamente el constructor propio `fly-builder-proud-meadow-7554`. Docker local y otros proyectos conservados.

Reversión de código: imágenes anteriores registradas en el apartado de PR #47. Conservar las tablas nuevas y los lotes existentes; el código anterior no procesa esa cola ni muestra su avance y vuelve al flujo síncrono. Detener nuevas solicitudes y resolver los lotes en curso antes de una reversión operativa. Priorizar corrección hacia adelante; no borrar registros ni restaurar encima de la única base activa.


## 2026-10-08, 21:36 UTC — Comparación exacta del saldo fiscal

API y ambos workers actualizados a **`7ff929fd7ab73d61d78d8725a3f2693ffdae4462`**, imagen `registry.fly.io/grafoprint-staging-api@sha256:047249efdfcecff8926509d70f236c87eaedc4aa7d8d25aad3c6738bd57cbe97`. La web conserva `f44aab780` y su imagen anterior. Sin migraciones ni cambios de recursos.

Se reprodujo que un importe `number` enviado como float8 podía quedar apenas por encima del saldo NUMERIC y hacer fallar el filtro `saldoPendiente >= monto`, aun con centavos iguales. La recuperación fiscal revertía su transacción al no poder imputar un cobro previo. Se usan `Prisma.Decimal` exactos para comparar y descontar, conservando la actualización condicional contra concurrencia. Se cubren cobros de OT y cobros generales del cliente.

- Local: dos regresiones fallaron antes; **37 pruebas en dos suites** aprobaron después, incluidos matching, recuperación fiscal y consulta repetida.
- HTTPS/BFF en staging: dos comprobantes ficticios manuales, cada uno con saldo e importe iguales y centavos. Antes quedaron por verificar; después quedaron emitidos, con saldo cero, una emisión, una imputación y un PDF por comprobante. Repetir la consulta no duplicó la emisión ni la imputación. Avisos externos cero.
- Se retiraron por identificadores exactos las dos empresas, siete usuarios y dos archivos generados; no se tocaron datos existentes.
- Seis máquinas saludables, tamaños conservados, API/web 200, acceso privado directo 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados por servicio; cero incidencias de esta revisión en staging.
- [CI permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37846635083), [CI dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37846635030) y [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37846635084) aprobados.

Fuente cifrada custodiada por 31 días e inventario actualizado. Copia posterior `85838584-71a8-45f8-9d15-81d52f506e90`, completada **2026-10-08T21:35:20.747Z**: 312 migraciones, 24 archivos, fuente y digest nuevos comprobados mediante firma y descifrado del manifiesto. El primer sondeo encontró aún la copia anterior; se verificó la nueva al terminar. **No se repitió restauración SQL.** Reversión disponible al digest API `7eb79bc7fc280a39eb7730b80f17f7b98ca36b2f97d17ee7c76f45fd3a9641ef`, que reintroduce este fallo decimal. Las evidencias privadas permanecen fuera de Git.


## 2026-10-08, 21:48 UTC — Alcance del ensayo manual y control de configuración

El incidente del primer lote fiscal real mostró una omisión que el proveedor manual no cubría: la API tenía la credencial del proveedor fiscal y el worker no. Se agregó `deploy/verificar-worker-fiscal.mjs`, con cinco pruebas que cubren token ausente/distinto, cifrado incompatible, ambiente incorrecto y el alcance explícito del modo manual. Las pruebas se incorporaron al CI de contenedores; el script se ejecuta contra Fly antes de habilitar facturación automática. No depende de secretos cloud en CI.

Staging comprobado con `--permitir-manual`: API/worker en `dev`, sin proveedor automático configurado, salida `modo: manual, arcaValidada: false`. No se copiaron credenciales de producción ni se cambió staging. Las verificaciones manuales previas siguen siendo válidas para lógica de lotes, permisos, PDF y UI, **no como prueba de la integración fiscal efectiva del worker en producción**.

## 2026-10-08, 23:09 UTC — Autoregistro, teléfonos e historial de lotes (PR #49)

Código `00511a1e1ed932fc23112b7e75ad4583809337ce`. API y workers: `sha256:0830c8a90f925fd36bcc6b7d615538f38b449c7443db213a0a2c6da022cc681a`; web: `sha256:7e351d75af3987132d995aa099a51d9a16339ce5ca867c329c3a370af760145f`. Sin migraciones nuevas: 312 aplicadas. Recursos conservados y seis máquinas saludables; revisión y Sentry habilitado comprobados por servicio, sin incidencias nuevas de esta revisión.

Autoregistro público con selector de país, país inicial del tenant, normalización al pegar y validación compartida con API. Chrome comprobó Uruguay por defecto, cambio a Argentina al pegar un número internacional, rechazo de prefijo repetido y solicitud ficticia persistida. La aprobación guardó código y número separados. El alcance fiscal argentino anterior del formulario se conserva.

Facturación oculta lotes terminados; historial separado con páginas de 20, detalle y enlaces desde campanita y enlaces antiguos. Chrome verificó navegación y diseño. El recorrido HTTPS/BFF completó 38 comprobaciones de regresión, 11 de teléfonos/historial, cinco de autoregistro y una de persistencia desde navegador. Dos lotes emitieron tres facturas manuales con PDF; avisos omitidos por falta de CAE. Aceptación en 187 ms y consulta de otro usuario durante el lote en 285 ms: ensayo funcional, no prueba de carga. Preflight fiscal manual con `arcaValidada: false`.

Local: 63 casos API, 11 de interfaz, tipos, lint y formato aprobados. CI sobre esta revisión: [permisos](https://github.com/studiocamaleon/gdi/actions/runs/37854136719), [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37854136823), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37854136887). Compilación remota y constructor propio retirado.

Retirados por identificadores exactos dos tenants, siete usuarios y cuatro archivos ficticios; base original conservada y 24 archivos. Fuente cifrada custodiada por 31 días. Copia previa `82d29a0a-8df8-4050-8c05-ec13c8531acf` (22:01:07.990Z); posterior `1497d17d-2924-4194-834e-410aefa6001d` (23:08:37.567Z), con firma, manifiesto, fuentes, digests, 312 migraciones y 24 archivos verificados. El primer intento posterior falló; el reintento pasó, sin causa confirmada del fallo inicial. No se repitió restauración SQL.


## 2026-10-09, 00:59 UTC — Paginación de Facturación y Comprobantes (PR #50)

Backend `cdeab2cf9a4611d1882adca64a0b6f897169a140` y web `a2999b3337d670e8572b033476f6c600aa97addb` (aclaración final del mensaje de selección), [PR #50](https://github.com/studiocamaleon/gdi/pull/50), dependiente de #49, sin fusionar. API y ambos workers: `sha256:b44b68c55b72254ace7bdcd21556f9e020cb91771da7ce7b2c0d18eb0d7fbada`; web: `sha256:42af339be2249afa3208db43fa6dd5261dcc9ff89ca87e347dcdd2c231b4f079`. Facturación y Comprobantes consultan páginas reales de 25, con búsqueda y filtros en SQL antes del límite. Indicadores globales sobre el filtro completo. Selección de hasta 100 OT entre páginas, reiniciada al buscar o aplicar filtros; navegación con estado de carga. Contratos de arrays anteriores conservados para otros consumidores.

Local: **35 casos API y 15 de interfaz**, tipos, lint dirigido, formato y guard de CSS aprobados. CI exacto: [permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37864988013) y [contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37864987949) aprobados. Sin nuevas dependencias ni migraciones: 312 aplicadas. Recursos de los servicios conservados; PDF y copiador conservan sus imágenes.

Staging: **41 comprobaciones HTTPS/BFF** con 502 OT y 202 comprobantes ficticios, recorriendo todas las páginas sin omisiones ni duplicados; búsquedas fuera de los límites antiguos, número completo, aislamiento, filtros y rechazos de parámetros inválidos. Chrome verificó selección entre páginas, búsqueda que vuelve a página uno y limpia selección, navegación y búsqueda histórica de Comprobantes. Se retiraron únicamente los dos tenants y dos usuarios del ensayo, sin archivos generados ni emisión o avisos externos. Base original conservada.

Comparación funcional de cuatro GET: OT 172501 → 8718 bytes (500 → 25 filas); Comprobantes 113697 → 14346 bytes (200 → 25). No constituye una prueba de carga ni garantiza latencias. Preflight fiscal explícitamente manual, `arcaValidada: false`.

La primera imagen web compiló pero no terminó su subida: el constructor remoto sufrió cortes y luego Fly informó host inaccesible. Un constructor remoto nuevo completó la compilación con tipos y publicación. La aclaración final del mensaje de selección requirió otra web; su primer envío de capas falló y el reintento con la caché completa y sin fallback HTTPS publicó la imagen correcta, sin recompilar. Se retiraron los recursos temporales propios; Docker local y los servicios de producción no se reiniciaron para compilar.

Fuente exacta cifrada y retenida por 31 días; inventario del copiador actualizado. Copia previa `1497d17d-2924-4194-834e-410aefa6001d` (2026-10-08T23:08:37.567Z); posterior `369c3bd4-caa6-4826-912e-9ffc9f7ef627` (2026-10-09T00:54:42.511Z), con firma, descifrado del manifiesto, fuentes, digests, 312 migraciones y 24 archivos comprobados. **No se repitió restauración SQL.** Los primeros sondeos todavía encontraron la copia anterior; se comprobó la nueva al completar. Evidencia privada fuera de Git.

Reversión de código: API/ambos workers a `sha256:0830c8a90f925fd36bcc6b7d615538f38b449c7443db213a0a2c6da022cc681a`, web a `sha256:7e351d75af3987132d995aa099a51d9a16339ce5ca867c329c3a370af760145f`. Sin reversión de esquema; restablecería los límites anteriores. Antes de revertir, comprobar lotes en curso y actualizar también el inventario de recuperación.


## 2026-10-09, 01:31 UTC — IVA congelado y redondeo comercial (PR #51)

- Versión backend `afd1148ea09338c31a3f0d01b7b1e162f0b67313`, imagen `sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad` en API, worker principal y worker PDF. Web conserva `a2999b3337d670e8572b033476f6c600aa97addb`. PR #51 depende temporalmente de #50; no se fusionó la cadena ni se modificó la web comercial.
- Se elimina la comparación con tolerancia fija para una alícuota válida congelada en la cotización: el pricing comercial redondea por unidad y acumula diferencias en tiradas grandes o precios enteros. La base fiscal se obtiene del bruto pactado y conserva el total. Tasas inválidas o varios impuestos externos se rechazan; sólo las órdenes históricas sin alícuota usan inferencia por importes.
- Regresión reproducida antes de corregir; 52 pruebas locales aprobadas y compilación Nest correcta. En la imagen desplegada, API y worker pasaron 33 comprobaciones cada uno con datos ficticios: A/B, detalle, resumen, parciales, redondeos y rechazo de tasas inválidas. No se emitieron comprobantes ni se enviaron avisos como parte del ensayo.
- CI de la versión: contenedores y permisos/separación de empresas aprobados. Seis máquinas iniciadas, tamaños conservados y HTTPS/salud/accesos comprobados. Sin nuevas migraciones: 312 aplicadas.
- Respaldo posterior `8fa44166-6f8a-4b4d-92e6-0162a782207e`, terminado `2026-10-09T01:28:37.465Z`: firma y descifrado del manifiesto comprobados, 312 migraciones, 24 archivos y fuentes/imágenes exactas incluidas. Fuente nueva cifrada y custodiada por 31 días. No se repitió la restauración SQL aislada en esta publicación.
- Los errores de lotes existentes conservan su historial; este despliegue no reintenta las emisiones fallidas ni vuelve a enviar las facturas autorizadas. Los avisos programados mantienen su ventana horaria.

Nota operativa de esta publicación: el primer respaldo automático posterior no terminó. Un reintento manual con la misma configuración finalizó y su firma/manifiesto se comprobaron. El diagnóstico del reintento no produjo error; la causa del fallo inicial no quedó confirmada. El respaldo automático posterior de producción sí terminó correctamente.


## 2026-10-09, 18:39 UTC — Colas de trabajo compactas y tabla ampliada (PR #52)

Revisión web `50e069b082c9a24ff2efe647ae2eb7310bb2a4b9`, imagen `sha256:d6d06dc4d88a34640a65bfd01684e939d603981353e86bc2f0002b28998a131e`. [PR #52](https://github.com/studiocamaleon/gdi/pull/52), dependiente de #51, sin fusionar. La rama incorporó la base ya desplegada para conservar las correcciones anteriores de facturación, IVA, autoregistro, teléfonos e historial/paginación. El cambio funcional frente a esa base se limita a los dos archivos de Colas de trabajo.

La vista reduce encabezados en pantallas pequeñas, reemplaza la lista lateral de máquinas por un selector cuando falta ancho y oculta las acciones de selección cuando no se necesitan. «Ampliar tabla» abre la cola en un modal que ocupa el viewport y mantiene filtros, búsqueda, página y selección. Cierre con botón o Escape; foco de vuelta en «Ampliar tabla». Se conserva la tabla con desplazamiento horizontal y vertical.

- Local: 35 pruebas existentes de colas, selección, helpers y simulación aprobadas; ESLint dirigido, guard de CSS y `git diff --check` correctos. Interfaz comprobada a 1134×647, 1440×900, 390×844 y 320×568; formulario de tiempos anidado y Escape ensayados con datos ficticios, sin confirmar operaciones.
- CI del código publicado: [contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37970610262), [permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37970610302), [dependencias](https://github.com/studiocamaleon/gdi/actions/runs/37970610350) y [CodeQL](https://github.com/studiocamaleon/gdi/actions/runs/37970605012) aprobados.
- Sólo se actualizó la web. API y ambos workers conservan `afd1148ea09338c31a3f0d01b7b1e162f0b67313`, digest `sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad`; PDF y copiador conservan sus imágenes. Una máquina por servicio, mismos tamaños, HTTPS web/API 200, API privada 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en la web.
- Sin nuevas migraciones ni cambios de datos, dependencias o configuración fiscal. No se emitieron comprobantes ni se enviaron avisos de prueba. Evidencias de navegador y operación guardadas fuera de Git.

Compilación remota con TypeScript habilitado. La primera subida al registro falló después de compilar; se conservó el diagnóstico y el reintento reutilizó la caché remota y completó la publicación. Constructor temporal eliminado al finalizar.

Chrome autenticado en la empresa demo: a **1134×647**, el área visible de la tabla pasó de **34 a 330 px** de alto; en el modal mide **452 px**, con el diálogo exactamente en 0,0 y 1134×647. Filtro «En espera», búsqueda, selección, apertura/cierre y retorno de foco comprobados. El intento de preparar el completado de un trabajo en espera mostró la validación correspondiente, sin modificarlo. No se afirmó un ensayo de completado real en staging. Consola sin advertencias ni errores durante el recorrido.

Fuente exacta cifrada y custodiada por 31 días; inventario de recuperación actualizado con las imágenes realmente activas. Copia previa `068751b3-cf4e-4c53-b330-103c4a844807` (2026-10-09T18:01:02.465Z); posterior `c0c3731a-bdb9-4829-a34c-837c33e4d614` (2026-10-09T18:33:38.941Z): firma válida, manifiesto descifrado, revisión, fuentes y digests comprobados; 312 migraciones y 24 archivos. El primer sondeo todavía encontró la copia anterior. **No se repitió restauración SQL.**

Reversión sólo de web: `registry.fly.io/grafoprint-staging-web@sha256:42af339be2249afa3208db43fa6dd5261dcc9ff89ca87e347dcdd2c231b4f079` (`a2999b333`), sin modificar esquema ni registros. Actualizar también el inventario del copiador si se revierte.


## 2026-10-09, 20:50 UTC — Reprogramar producción y entrega desde Planificación (PR #53)

Código `4697aafee656d90a96cdc945b37d9a8cdef71f05`, [PR #53](https://github.com/studiocamaleon/gdi/pull/53), dependiente de #52, sin fusionar. Publicación solicitada únicamente en staging; producción conservada.

- API y ambos workers: `registry.fly.io/grafoprint-staging-api@sha256:f21eecdc319aec5dceed3c14c127446029e04977d04b3530eb9498bcc7abf632`.
- Web: `registry.fly.io/grafoprint-staging-web@sha256:0fe9d8385b862a9b627de9746536853acf67a690891c0722268eed432850018d`.
- PDF y copiador conservan sus imágenes. Seis máquinas iniciadas, tamaños conservados; HTTPS web/API 200, API privada 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en los cuatro servicios actualizados.
- Sin cambios de esquema, dependencias, secretos de la aplicación ni configuración fiscal: 312 migraciones aplicadas. No se ejecutaron seeds ni se enviaron mensajes.

### Validación

Local: 54 casos API en siete suites y 92 de frontend en cinco suites, tipos dirigidos, ESLint, CSS guard y diff aprobados. Persistencia, aislamiento, permisos, ventanas de producción, promesas de entrega, propuestas vencidas y concurrencia cubiertos en la base local de pruebas. Interfaz local a 1920 px y 390 × 844. [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37980197221) y [CI permisos/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37980197247) aprobados en el código publicado.

Chrome autenticado en la empresa demo de staging: Planificación → seleccionar un paso pendiente → Ver detalle → Fechas de producción y entrega. Se comprobaron ambas acciones visibles, modificación de fecha, selección de paso o ítem completo, invalidación de la propuesta al editar y simulaciones contra la API desplegada. Producción devolvió horarios anteriores/propuestos, efectos en la carga y aviso de entrega vencida. Entrega devolvió compromiso anterior/nuevo y cierre de la OT. Ambas habilitaron «Confirmar cambio»; se cancelaron y se verificó que el compromiso original se conserva. **No se confirmó una reprogramación sobre las órdenes existentes en staging**; no se presenta esta comprobación como ensayo de persistencia cloud. Consola sin advertencias ni errores durante el recorrido. Evidencia visual privada fuera de Git.

Las compilaciones completas se hicieron en el constructor remoto, con TypeScript habilitado. Ambas subidas finalizaron correctamente en el primer intento. La optimización de la web tardó 9,3 minutos y su revisión de tipos 3,6 minutos; el proceso mantuvo actividad durante la espera. Se eliminó únicamente el constructor temporal propio `fly-builder-serene-sandbar-3853`. Docker local y otros proyectos conservados.

### Recuperación y reversión

Fuente exacta archivada, cifrada y custodiada por 31 días; inventario del copiador actualizado con las imágenes activas. Copia previa `60e30712-6e24-41f4-bedf-321875e80603`, completada `2026-10-09T20:01:00.302Z`; posterior `6356c288-e704-48bc-8996-bcc18a5aff84`, completada `2026-10-09T20:48:36.712Z`: firma válida, manifiesto descifrado, revisión, fuentes y digests comprobados; 312 migraciones y 24 archivos. **No se repitió restauración SQL.**

Reversión de código a API/ambos workers `registry.fly.io/grafoprint-staging-api@sha256:b8c76956f068ee35e73fc06302c80c71a5381d397ed218999b8a330ba339ddad` (`afd1148ea`) y web `registry.fly.io/grafoprint-staging-web@sha256:d6d06dc4d88a34640a65bfd01684e939d603981353e86bc2f0002b28998a131e` (`50e069b08`). No requiere revertir esquema. Si ya se confirmaron reprogramaciones, conservar sus fechas e historial y revisar el tratamiento del inicio mínimo antes de volver al motor anterior; no restaurar la base para deshacer código. Actualizar también el inventario del copiador al revertir.


## 2026-10-09, 22:16 UTC — Fecha acordada y producción en un único formulario (PR #53)

Código `c9f30c26ede2508dbd6441d261403342cff23580`, [PR #53](https://github.com/studiocamaleon/gdi/pull/53), dependiente de #52 y todavía en borrador. Publicación solicitada sólo en staging; producción sin cambios. Planificación → Ver detalle → Reprogramar permite acompañar la fecha acordada con un ajuste automático, un inicio manual o la conservación de producción. Para un paso, Automático exige realizarlo dentro del día acordado; para el ítem/lote pendiente busca un inicio factible cercano. Compromiso y producción se confirman en una misma transacción.

- API y ambos workers: `registry.fly.io/grafoprint-staging-api@sha256:817b8a8d2614aae9801c0843c3c1264dfae68c8c610d92d0279905ca5b56ce5d`.
- Web: `registry.fly.io/grafoprint-staging-web@sha256:6df466b1d70f36ffa7989d0a53b889eaad3598030e47408a8233b2a469307c0d`.
- PDF y copiador conservan sus imágenes. Revisión exacta y Sentry habilitado comprobados en los cuatro servicios actualizados. Seis máquinas iniciadas con los mismos tamaños; HTTPS web/API 200, API privada 403 y BFF anónimo 401.
- Sin nuevas migraciones, dependencias ni cambios fiscales: 312 migraciones aplicadas. Sin seeds, cambios en las órdenes ni envíos de prueba.

### Validación y límites

Local: 59 pruebas API en siete suites y 45 de frontend en cuatro suites. Incluyen instalación pospuesta con paso previo terminado, agenda sin disponibilidad, ítem que debe comenzar antes de la entrega, ajuste manual, permisos combinados, lotes hermanos y concurrencia sin guardar parcialmente el compromiso. Tipos dirigidos, ESLint, CSS guard y diff correctos. Chrome local en escritorio y móvil con datos ficticios.

Ambas compilaciones completas terminaron en Fly con TypeScript habilitado. Nest compiló en 49,4 segundos; la web optimizó en 17,5 minutos, comprobó tipos en 3,9 minutos y generó sus 43 páginas estáticas. **CI de GitHub sigue pendiente por infraestructura:** [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37992533641) y [permisos/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/37992533691), tercer intento, fallaron antes de ejecutar el código por límite de descargas de Docker Hub y tiempos de espera/504 al obtener imágenes o tokens. La compilación en Fly y las pruebas locales no se presentan como aprobación de esos workflows.

Chrome autenticado en la empresa demo de staging: el formulario unificado abrió desde un paso pendiente. Al cambiar el compromiso del 16 al 19 de octubre, Automático propuso el paso el 19 de 10:00 a 10:16 y mostró el cambio de cierre de la OT. Elegir inicio permitió comenzar el 13 de octubre a las 10:05 conservando el compromiso del 19. Conservar mantuvo la producción original del 12. Las propuestas anteriores se invalidaron al cambiar de modo. Se cancelaron las simulaciones y se verificó que la fecha original se conserva. **No se confirmó una reprogramación sobre las órdenes existentes en staging**; persistencia y concurrencia están cubiertas por integración local. Consola sin errores ni advertencias. Formulario abierto para prueba del usuario; evidencia visual privada fuera de Git.

La publicación requirió renovar la autenticación normal del registro y reutilizar las imágenes ya compiladas después de fallos de subida. Se mantuvo activo únicamente el constructor temporal propio durante la transferencia final; se eliminó `fly-builder-dawn-driftwood-1085` al terminar. Sin compilaciones de producción en la Mac, cambios en Docker local ni alteración de otros proyectos.

### Recuperación y reversión

Fuente exacta cifrada y custodiada por 31 días; inventario del copiador actualizado con fuentes e imágenes activas. Copia previa `00b2b50d-8f7b-4712-a595-1e3627d20938`, completada `2026-10-09T21:00:58.809Z`; posterior `c3dbe486-fbe2-434c-aa31-2b505fea19c7`, completada `2026-10-09T22:14:38.100Z`. Firma válida y manifiesto descifrado, fuentes/digests exactos, 312 migraciones y 24 archivos. El primer sondeo encontró la copia anterior y el siguiente verificó la nueva. **No se repitió la restauración SQL aislada; esta verificación no constituye un nuevo ensayo de restauración completa.**

Reversión a `4697aafee`: API y ambos workers `registry.fly.io/grafoprint-staging-api@sha256:f21eecdc319aec5dceed3c14c127446029e04977d04b3530eb9498bcc7abf632`; web `registry.fly.io/grafoprint-staging-web@sha256:0fe9d8385b862a9b627de9746536853acf67a690891c0722268eed432850018d`. Restablece las acciones separadas sin modificar esquema. Conservar fechas e historial ya confirmados; no restaurar la base para deshacer código. Actualizar también el inventario de recuperación.

## 2026-10-10, 00:29 UTC — Análisis, seguimiento y reprogramación (PR #56)

Código `15014c4645fcbbc3a0d4191cbfe1f68715783c29`, [PR #56](https://github.com/studiocamaleon/gdi/pull/56), dependiente de #54 y su cadena de planificación. Incluye la corrección independiente de #55. Se construyó una rama de publicación que conserva las correcciones anteriores; no se fusionaron PR ni se modificó `main` o la web comercial. El usuario autorizó promover los tres cambios a producción después de comprobar staging.

- API y ambos workers: `registry.fly.io/grafoprint-staging-api@sha256:c769f370c500ba40706b110a543c51691886f9b5b6cdaa143ab95fd519e6cc5f`.
- Web: `registry.fly.io/grafoprint-staging-web@sha256:e6aaaebc6c7194bc81d24303bac0da7185633a2325e41f9df087bca80a6272d0`.
- PDF y copiador conservan sus imágenes. Seis máquinas iniciadas con los mismos tamaños. HTTPS web/API 200, API privada 403, BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en los cuatro servicios publicados; consulta de Sentry de esta revisión sin incidentes en el momento de verificar.
- Sin migraciones nuevas, dependencias ni cambios fiscales: 312 migraciones. Sin seeds ni envíos de prueba.

### Pruebas

Sobre el conjunto final: 41 pruebas web en cinco suites y la integración de referencias de IVA contra PostgreSQL local aprobadas. Esta última compara productos raíz, tasas distintas, exentos, documentos sin comprobante, cargos, filtros y separación de empresas. Se conservan además las pruebas de cada cambio registradas en sus PR. [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/38005967111) y [CI permisos/aislamiento/fiscal](https://github.com/studiocamaleon/gdi/actions/runs/38005967115) aprobados para el código publicado, incluidos los cambios de planificación cuyo CI previo había fallado por infraestructura.

Análisis: comparación antes/después mediante transacciones explícitamente de sólo lectura. Los cálculos existentes de ventas netas, costos y márgenes de rentabilidad/comercial/producto/embudo se mantienen iguales; el bruto de referencia coincide con una suma independiente de los productos. En Chrome se verificaron Resumen, Comercial, Embudo, Clientes, Finanzas, Producto y Equipo: aclaración «No incluye cargos extra» y referencias con IVA visibles. Los cargos siguen excluidos de ventas y márgenes; no se infiere una tasa fija para el bruto. Consola sin errores ni advertencias.

Seguimiento: un pedido existente mostró «Instalación de vinilo» en el paso manual después de actualizar la web. Los demás nombres amigables de familia se conservan. El nombre en el encabezado de paso actual y el fallback sin nombre están cubiertos por pruebas locales; no se cambiaron estados de producción para forzar ese escenario en cloud.

Planificación: paso pendiente con recursos completos, compromiso del 7 al 19 de octubre. Automático propuso el 19 de 10:00 a 10:06; Conservar mantuvo el 12; Elegir inicio permitió el 13 manteniendo el compromiso del 19. Los tres habilitaron confirmación y las propuestas se invalidaron al cambiar de modo. Se cancelaron sin guardar y se comprobó el compromiso original. Un ítem con pasos previos sin estación quedó bloqueado por estimación parcial, sin forzar una fecha no calculable. Se volvió a comprobar el acceso al formulario con la web definitiva. Persistencia y concurrencia se probaron localmente; **no se confirmó una reprogramación sobre datos existentes de staging**.

Compilaciones completas en Fly con TypeScript: API y web aprobadas. La web optimizó en 17,1 minutos, verificó tipos en 4,2 minutos y generó 44 páginas estáticas. La transferencia del backend requirió reintentos por rechazos del registro; se conservó y subió la misma imagen compilada, sin recompilar ni modificar recursos. Constructor temporal propio `fly-builder-floral-cove-8903` eliminado. Sin builds de producción en la Mac ni cambios en Docker/otros proyectos.

### Recuperación

Fuente exacta cifrada y custodiada por 31 días e inventario actualizado. Copia previa `0117e7f8-f7d3-4158-9947-50754e6db574`, completada `2026-10-09T23:00:59.946Z`; posterior `b7ae4dc9-3c99-4e15-b370-2219e0a3fc79`, completada `2026-10-10T00:28:38.744Z`: firma válida, manifiesto descifrado, revisión, fuentes e imágenes exactas comprobadas; 312 migraciones y 24 archivos. El primer sondeo encontró todavía la copia anterior. **No se repitió restauración SQL.** Evidencias de navegador y operación guardadas fuera de Git.

Reversión a `c9f30c26e`: API/ambos workers `registry.fly.io/grafoprint-staging-api@sha256:817b8a8d2614aae9801c0843c3c1264dfae68c8c610d92d0279905ca5b56ce5d`; web `registry.fly.io/grafoprint-staging-web@sha256:6df466b1d70f36ffa7989d0a53b889eaad3598030e47408a8233b2a469307c0d`. No requiere cambios de esquema. Conservar fechas e historial ya confirmados y actualizar el inventario del copiador si se revierte.

## 2026-10-10, 04:05 UTC — Planificación compacta y ampliable (PR #58)

Web en `53ba3fc53d0b4de15618cabe11b2de208d2a3db0`, [PR #58](https://github.com/studiocamaleon/gdi/pull/58), dependiente de #56, sin fusionar. Publicación solicitada en staging para prueba de Lucas antes de decidir la promoción. No incluye el límite de archivos de #57.

- Web: `registry.fly.io/grafoprint-staging-web@sha256:5e847ce622cca4eba049457adac608685f334e19c7513a6ca210998d4cfbf521`.
- API y ambos workers conservan `15014c4645fcbbc3a0d4191cbfe1f68715783c29` y `registry.fly.io/grafoprint-staging-api@sha256:c769f370c500ba40706b110a543c51691886f9b5b6cdaa143ab95fd519e6cc5f`. PDF y copiador conservan sus imágenes.
- Seis máquinas iniciadas con los mismos tamaños. HTTPS web/API 200, API privada 403 y BFF anónimo 401. Revisión exacta y Sentry habilitado comprobados en web, API y workers. Las seis imágenes y recursos de producción se contrastaron con el inventario previo y permanecen iguales.
- Sin cambios de esquema, dependencias ni datos: 312 migraciones. Sin seeds, reprogramaciones guardadas ni envíos de prueba.

### Validación

Local: 67 pruebas relacionadas, ESLint de los archivos modificados, TypeScript dirigido, CSS guard y diff aprobados. Chrome con componentes reales y datos ficticios entre 320 × 568 y 1920 × 1080. La verificación global de tipos que agotó la memoria local se completó en Fly y CI, sin omitirla en las imágenes.

[CI permisos y separación de empresas](https://github.com/studiocamaleon/gdi/actions/runs/38022066597) y [CI contenedores/tipos/migraciones/HTTP](https://github.com/studiocamaleon/gdi/actions/runs/38022066738) aprobados sobre la revisión final. El primer intento de contenedores falló por DNS al descargar FFmpeg (`Could not resolve host: ffmpeg.org`); el segundo completó todos los controles. Ambas comprobaciones también habían pasado para la primera revisión `317c239fc`.

Chrome autenticado en la empresa demo de staging: en 1134 × 647 el calendario pasó de 132 a 385 px de alto; ampliado ofrece 433 px de alto y 1108 de ancho, dentro de un diálogo que ocupa toda la pantalla. Resumen, búsqueda por OT, agrupación por órdenes, zoom 75%, selección y filas abiertas comprobados. Detalle → Reprogramar → edición de motivo → Escape → detalle → cierre conserva la ampliación; al cerrar vuelve el foco al botón. Se canceló sin guardar fechas.

La primera revisión desplegada permitió detectar que la barra superior móvil de dos filas restaba 37 px adicionales al contenedor. Se corrigió el límite de altura, se reprodujo localmente con esa barra en 390 × 844 y 320 × 568, y se volvió a publicar sólo la web. En la imagen final de staging, Referencias, Estado y Ver detalle quedan dentro del alto visible de 390 × 844, sin desborde horizontal. Notebook y ampliación conservan sus medidas. Consola sin errores ni advertencias. Pestaña dejada abierta para prueba del usuario; evidencia visual privada fuera de Git.

Compilación final remota con tipos: optimización de web en 116 segundos, TypeScript en 54 segundos y 44 páginas estáticas generadas. Imagen publicada correctamente y constructor temporal propio `fly-builder-holy-shadow-913` eliminado. Sin builds de producción en la Mac, reinicios de Docker ni alteraciones de otros proyectos.

### Recuperación y reversión

Fuentes exactas cifradas y custodiadas por 31 días e inventario del copiador actualizado. Copia previa `3f318cfd-ea6d-4181-9230-36b064e3d3eb`, completada `2026-10-10T03:00:58.983Z`. Copia final `93261266-76e7-4f58-9975-3d34c9228dcd`, completada `2026-10-10T04:03:10.048Z`: firma válida, manifiesto descifrado, revisión, fuentes e imágenes exactas verificadas, 312 migraciones y 24 archivos. El primer sondeo encontró la copia anterior. También se verificó el respaldo de la revisión intermedia `317c239fc`. **No se repitió restauración SQL.**

Reversión de esta mejora: sólo web a `registry.fly.io/grafoprint-staging-web@sha256:e6aaaebc6c7194bc81d24303bac0da7185633a2325e41f9df087bca80a6272d0` (`15014c464`). Sin cambios de esquema ni restauración de datos. Actualizar también el inventario del copiador al revertir. Producción queda pendiente de la prueba de Lucas.
## 03/10/2026 — Recuperación del acceso de empresa

Chrome reproducía `/login → /plataforma → /backoffice`: la cookie de una sesión de Plataforma rechazada por API conservaba un JWT vigente por reloj. La consola enviaba al acceso de staff sin limpiar esa cookie y el enlace «Acceso de empresa» repetía el recorrido. Abrir la salida existente `/salir` eliminó la cookie y permitió mostrar el formulario completo de empresa en staging. No se cambiaron contraseñas, permisos, protección de staging ni datos de la empresa.

Corrección preparada en `codex/acceso-empresa-sesion`, dependiente del PR #20: ante un 401, la consola pasa por la salida antes de regresar a su propio acceso. «Acceso de empresa» usa una navegación completa por `/salir`, sin precarga. La salida sólo permite los dos destinos internos previstos. Pasaron 57 pruebas locales de redirecciones, limpieza de sesión, formulario y protección de staging, además del lint enfocado. Un 403 conserva el rechazo por permisos y un fallo 503 no cierra la sesión.

**El acceso del navegador quedó recuperado; el cambio de código todavía no está desplegado.** La versión publicada continúa siendo `b030b6ab7`. Preparado para el siguiente lote de staging; producción sin cambios.


## 03/10/2026 — Deshacer tomo (PR #19)

Web **`061a7587379f22c8af228d00419f3fc0461474de`**, dependiente de #18. Publicación solicitada por Lucas, primero en staging y después en producción con idéntica imagen. Sin fusionar PR, tocar la web comercial ni modificar migraciones o tamaños.

| Servicio | Imagen vigente |
| --- | --- |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:adf8dfd9f5b386b6cea2bd785c4cad2fa4fd465303ab3edbd7a948d49d2d3b9f` |
| API / ambos workers | `registry.fly.io/grafoprint-staging-api@sha256:bc61b4374bc023f0660554ba52936468e05e93b3db32fbfc940977da7036d6a6` |

Backend conserva `e11e431b3`; PDF conserva `2fee01704` y su digest anterior. 305 migraciones. Para revertir sólo web: digest anterior `5e4c38bf4eb45b2cb4b845e66bf05a48ac02c99384970a612b11c8ec3e6eb971`; no borrar documentos ni restaurar la base.

- Botón visible **Deshacer tomo**; los juegos actuales pasan a ser copias de cada original. El ensayo de staging encontró un rechazo al guardar por campos internos de `contextoMateriales`; la proyección de transporte los excluye y tiene regresión.
- 23 pruebas locales (16 formulario, 4 originales, 3 transporte), lint, compilación remota con tipos. [CI HTTP/aislamiento](https://github.com/studiocamaleon/gdi/actions/runs/37092088659) y [contenedores](https://github.com/studiocamaleon/gdi/actions/runs/37092088678) aprobados para la revisión publicada.
- Chrome staging: reabrir tomo guardado, pasar de diez juegos a siete, separar, guardar el formulario y la OT, recargar. Dos documentos con rangos `1,3,5` y `2`, doble faz y siete copias; 21 hojas, 28 carillas, total ficticio $2.137,38. Preparaciones individuales activas. Ambos PDF originales de cinco páginas descargados mediante el acceso normal y comparados byte por byte.
- Empresa, operador y archivos ficticios retirados de staging. Producción: nueva orden y opciones del Centro de copiado cargan sin guardar datos comerciales. Salud web/API 200, acceso directo protegido 403 y BFF sin sesión 401; seis máquinas iniciadas y tamaños conservados.
- La máquina temporal de compilación no pudo reactivarse por capacidad. La promoción se completó copiando el manifiesto en el registro, verificando el mismo digest, sin recompilar. Builder temporal eliminado. Docker local y otros proyectos intactos.
- Fuentes exactas cifradas y protegidas 31 días; copiador actualizado al inventario mixto web/backend. Copia **`e5884730-402a-42df-963c-90d8d7d548b5`**, completada **2026-10-03T03:25:13.252Z**, 305 migraciones y 15 archivos: firma, huella, descifrado del manifiesto y referencias de código/imágenes comprobados. No se repitió una restauración SQL completa.

Sentry se prepara en otra rama y no forma parte de esta publicación.

La copia citada precede a la retirada de las fixtures de este ensayo; incluye archivos ficticios. Las copias horarias posteriores recogerán su limpieza.


## Recuperación del acceso tras una sesión inválida — 29/09/2026

Corrección independiente `250b8643ab0ca6269c4d0e58a2d1ef45cf602d8e`, sobre `main`. Para actualizar staging sin retirar la recuperación del Inbox del PR #8, se aplicó el mismo commit sobre el código web ya desplegado `c64b203f776868808d2999450cebc77417a06574`: composición de despliegue `610f51edeae7490c4e632605f7d4bf0f46799b92`, conservada localmente en `codex/staging-despliegue-20260929`. No se fusionaron PR ni se modificó producción.

- **Incidente confirmado:** la protección Basic aceptaba la clave existente. Cuando la API rechazaba una sesión, `/salir?motivo=sesion` devolvía `307` hacia `https://0.0.0.0:3000/login?motivo=sesion`, el origen interno de Next standalone. Chrome mostró el destino incorrecto; volver al login del dominio público permitió al titular ingresar con su clave de empresa.
- **Corrección:** la salida elimina la cookie y devuelve `Location: /login?motivo=sesion`, relativa al origen del navegador, con `Cache-Control: no-store`. No usa `Host` ni `X-Forwarded-Host` para construir el destino y conserva el motivo como parámetro codificado. No se cambiaron contraseñas ni controles de autenticación.
- **Validación local:** cinco casos nuevos reprodujeron el fallo antes de corregirlo. Después aprobaron las 46 pruebas de salida, ruteo, protección de staging y BFF, tanto sobre `main` como sobre la composición desplegada. ESLint aprobado para los dos archivos modificados de la ruta.
- **Compilación y publicación:** build remoto de la imagen web con comprobación de tipos aprobada; Fly actualizó la máquina web existente y confirmó salud y DNS. Imagen instalada: `registry.fly.io/grafoprint-staging-web@sha256:5e2c1bf5640e2fab26cf5e5ff769bacdbb82bc5cb1a3345b6da5ef4460ae3ab6`.
- **Ensayo HTTP real a las 13:54 UTC:** `/login` y `/salir` sin la clave de staging siguen exigiendo Basic; con ella, el login devuelve `200`. Una cookie ficticia no firmada atraviesa sólo el ruteo visual y es rechazada por la API; el recorrido `/` → `/salir?motivo=sesion` → `/login?motivo=sesion` termina en `200`, elimina esa cookie y conserva siempre el dominio público. El BFF sin sesión devuelve `401` sin iniciar otro desafío Basic.
- **Alcance:** sólo se desplegó la aplicación web. API, workers, Gotenberg, datos y las 298 migraciones se conservan. El builder temporal `fly-builder-cool-night-8372` se eliminó después de completar la imagen; evidencias y claves permanecen fuera de Git.

## 2026-10-10, 05:42 UTC — Regularización de main y pendientes #21, #57 y #58

Revisión ejecutada **`bbc881d4d704189fd69b8d0a45f22fac669b07f5`**, agrupada en [PR #59](https://github.com/studiocamaleon/gdi/pull/59). El titular autorizó integrar y cerrar la cadena de PR y aprobó la prueba del #58. Misma imagen por digest entre staging y producción, sin recompilar durante la promoción. Los commits documentales posteriores no cambian el código ejecutado.

| Servicio | Imagen |
| --- | --- |
| API / worker / worker-pdf | `registry.fly.io/grafoprint-staging-api@sha256:a28ee9c0bbd573f646cda5ad9310a4125f2c6c107b045674c0ff26238561c126` |
| Web | `registry.fly.io/grafoprint-staging-web@sha256:d9ea0620d4f9d30bd29353a1d29ff2379e20ed90b4c00259b8c39c708ab9fc99` |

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

Fuentes exactas cifradas y protegidas 31 días; copiador actualizado. Copia posterior **`00f05628-d456-4b8d-b2ec-4f013caecea1`**, completada **2026-10-10T05:35:45.599Z**, 312 migraciones y 24 archivos: firma, huella, descifrado del manifiesto y referencias de código/imágenes comprobados. No se repitió una restauración SQL completa. Evidencia privada fuera de Git.

La revisión anterior de producción era `15014c464`: API/workers `sha256:c769f370c500ba40706b110a543c51691886f9b5b6cdaa143ab95fd519e6cc5f`, web `sha256:e6aaaebc6c7194bc81d24303bac0da7185633a2325e41f9df087bca80a6272d0`. En staging la web anterior era `53ba3fc53`, digest `sha256:5e847ce622cca4eba049457adac608685f334e19c7513a6ca210998d4cfbf521`; backend igual a producción anterior. Revertir imágenes conserva la base y vuelve a introducir los límites/comportamientos previos; no revertir migraciones ni borrar archivos.

El cierre de la cadena y su evidencia de inclusión se registran en [regularización de PR](../../docs/regularizacion-prs-2026-10-10.md) y en #59. No confundir los merges del historial con PR cerrados por equivalencia.

## Migración de configuración local a empresa demo— 03/10/2026

Aplicada a staging a las 14:13 UTC por pedido del titular, con el mismo alcance y las once exclusiones de productos acordadas para la migración anterior. Operación de datos: código desplegado `b030b6ab7a471bf41e55ff6f460a928c4b808b63`, 305 migraciones de esquema y tamaños sin cambios. No se desplegó código ni se modificaron local o producción.

- **Lote:** 65 productos (incluida la plantilla interna de copiado), 19 máquinas con perfiles/consumibles/desgaste, 10 centros de costo con líneas/capacidades/tarifas y revisiones, 88 materiales/234 variantes, 32 rutas con sus pasos/versiones, recetas y dependencias, 10 gastos fijos, seis estaciones, cuatro equipos y seis fichas necesarias con horarios. Se importó la configuración del Centro de copiado. No se crearon usuarios ni accesos; las fichas usan correos ficticios y no incluyen teléfonos o fechas de nacimiento locales.
- **Conciliación:** conservación íntegra de los registros previos. Una planta, cuatro materiales y nueve variantes importados recibieron prefijo `LOCAL_` en código/SKU por colisión con pruebas existentes de distinta configuración. Se adaptaron referencias compartidas y snapshots de recetas, recalculando sus huellas y las de sus componentes. Staging no tenía catálogo de impuestos/comisiones: se copiaron los parámetros de cálculo del origen, sin datos fiscales ni credenciales.
- **Exclusiones:** stock, movimientos, reservas, consumos, órdenes, cotizaciones, clientes, cobros/caja, facturas, compras, proveedores DEMO, archivos de ensayos y destinos de impresión de la red local. Los datos anteriores de staging permanecieron. La empresa tuvo actividad de prueba concurrente; los conteos operativos posteriores pueden crecer por esa actividad.
- **Seguridad de la carga:** respaldo privado previo restaurado en una base aislada. Transacción aditiva, restricciones activas, controles de empresa/identidades/columnas y comparación de todos los registros previos del catálogo, usuarios y 137 tablas protegidas. Dos intentos SERIALIZABLE fueron revertidos completos por conflictos con actividad concurrente. El procedimiento final, ensayado nuevamente, usó REPEATABLE READ, sin sobrescribir registros existentes. Se insertaron 2.660 filas en una única confirmación.
- **Validación:** comparación de los 65 productos sin diferencias funcionales frente al origen; diez cotizaciones exitosas con costos y precios idénticos, incluyendo rígido UV con láser. Centro de copiado OPERATIVO. Lectura posterior de todas las filas importadas y comprobación en Chrome de catálogo, máquinas y centros. La copia local usada para comparar cotizaciones se actualizó al esquema vigente exclusivamente dentro del ensayo aislado.
- **Resultado en la base:** 66 productos contando la plantilla interna y el producto de prueba previo, 21 máquinas, 12 centros, 92 materiales/243 variantes y diez gastos fijos. Stock sin importar. La lista comercial oculta la plantilla interna y muestra 65 productos.
- **Respaldo posterior:** copia iniciada a las 14:14 UTC y completada a las 14:15 UTC; firma, descifrado y huellas verificados. Base restaurada nuevamente en aislamiento y quince archivos recuperados con sus huellas correctas. Catálogo y relaciones presentes en la restauración; no se iniciaron servicios externos.
- **Límites del origen:** se conservaron las cuarenta variantes sin precio y los estados de publicación existentes. Los períodos de centros importados llegan hasta septiembre de 2026; octubre todavía requiere preparar su período, igual que en local. No se inventaron valores ni se publicaron recetas incompletas.

Lote, scripts, mapas, respaldos, resultados y capturas permanecen fuera de Git, en una carpeta privada con permisos restrictivos. Los identificadores privados y el contenido de las bases no forman parte de este registro. No se fusionaron PR pendientes.
