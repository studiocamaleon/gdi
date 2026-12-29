# Producción de Grafoprint

> **Configuración vigente al 29/12/2026.** La web acepta los dos ID existentes de WhatsApp 0.7.1 para Mac y Windows y el ID común del [ZIP 0.7.2](../../apps/whatsapp-extension/README.md#instalar-el-zip-de-producción-en-windows-o-mac). Al actualizar o recrear la máquina web, conservar `GRAFO_WHATSAPP_EXTENSION_IDS` fuera de Git y verificar los tres orígenes en el entorno activo. [Comprobaciones y reversión](VALIDACION.md).

> **Última publicación de servidores del 21/12/2026.** La web, la API y ambos workers ejecutan `8efc85bb0` del [PR #157](https://github.com/studiocamaleon/gdi/pull/157). WhatsApp 0.7.1 permite crear órdenes con el canal WhatsApp y registrar cobros en ventanas flotantes. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 21/12/2026.** La web, la API y ambos workers ejecutan `5439efc00` del [PR #154](https://github.com/studiocamaleon/gdi/pull/154). La extensión de WhatsApp 0.4.0 consulta saldos, presupuestos y avance por OT. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 20/12/2026.** La web, la API y los dos workers ejecutan `0abc9edce` con Node 24.24.0 de los [PR #151](https://github.com/studiocamaleon/gdi/pull/151) y [PR #152](https://github.com/studiocamaleon/gdi/pull/152). [Resumen](https://app.grafoprint.com.ar/reportes/resumen) identifica las OT que esperan materiales y las que requieren revisión tras ocho fallos técnicos. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 20/12/2026.** La web, la API y ambos workers ejecutan `19b62bb2c` del [PR #150](https://github.com/studiocamaleon/gdi/pull/150). [Nueva OT](https://app.grafoprint.com.ar/comercial/crear-propuesta) incluye búsqueda por teléfono, controles de emisión, costos, materiales, grupos, plantillas y planificación. [Resumen](https://app.grafoprint.com.ar/reportes/resumen) identifica a los clientes recurrentes que superan el plazo sin compras. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 14/12/2026.** La web, la API y los dos workers ejecutan `2ade86eb0` del [PR #149](https://github.com/studiocamaleon/gdi/pull/149). Planificación permite descargar las prioridades de taller en A4 por fecha de entrega, con estados y avance por OT e ítem. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 04/12/2026.** La web, la API y los dos workers ejecutan `4075525e7` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147). Comercial muestra la participación por canal, categoría y producto. Rendimiento de productos incluye las marcas de precio y Finanzas muestra el día de equilibrio mensual. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `100ffeccc` de los [PR #145](https://github.com/studiocamaleon/gdi/pull/145) y [PR #146](https://github.com/studiocamaleon/gdi/pull/146). El tablero conserva los estados y fechas al recargar y un presupuesto de PVC sin impresión se convierte en OT sin exigir máquina. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `0271799c1` de los [PR #143](https://github.com/studiocamaleon/gdi/pull/143) y [PR #144](https://github.com/studiocamaleon/gdi/pull/144). La API usa `cross-spawn` 7.1.2 y los tres proyectos de interfaz usan `@types/react` 19.3.3. [Pruebas, imágenes, reversión y respaldo](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `448fe77aa` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). La emisión recupera los cortes breves de la carga del archivo y el generador de PDF usa Chromium `156.0.8078.114`. [Mediciones, imágenes y respaldo](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** Web, API y los dos workers ejecutan `573428967301ada397310dfa057175be5fec341e` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). La ficha se puede usar durante la carga de los archivos y permite reintentar los pendientes. [Mediciones, imágenes y verificación](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** Web, API y ambos workers ejecutan `ddcb0a8399932b1aa78ceb4711822650337ad19f` del [PR #139](https://github.com/studiocamaleon/gdi/pull/139). Las OT permiten elegir retiro en el local o despacho indicando solo la localidad. [Pruebas, imágenes, respaldo y reversión](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** La aplicación ejecuta `aa75cf6248ffc7205376fe4015b48c07f82767b1`, publicada en el [PR #138](https://github.com/studiocamaleon/gdi/pull/138). Incluye las mejoras de emisión y ejecución de OT, despachos por transporte, etiqueta horizontal y las correcciones de CodeQL. Se verificaron los servicios, las 325 migraciones y el inventario del copiador. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior: 2026-11-25.** Lote integrador #133, aplicación `101ed93273837bfbbb96a60497f3d9f33f9c4563`, con las mismas imágenes verificadas en staging. 323 migraciones; API, web, workers, PDF y copiador actualizados, salud y conversión PDF comprobadas. Respaldos recuperados tras errores 503 de B2 y comprobante posterior verificado con imágenes y fuentes exactas. Se conservan los recursos; PDF usa espera de arranque de Chromium de 60 segundos. Chile/RUT/CLP y avances locales incluidos; GrafoCommerce conserva alcance de prototipo. Ver [VALIDACION.md](VALIDACION.md).

> **Publicación anterior: 2026-11-20.** Trabajo a medida, registro de pagos y carga de archivos desde la orden sin entrar en edición, y notas amarillas en orden y producción. [PR integrador #132](https://github.com/studiocamaleon/gdi/pull/132), incluido #131. Web, API y ambos workers ejecutan `b4118ccfc952b3fcd36bd4157334b6e0ba9ed64d`, con las mismas imágenes comprobadas en staging, promovidas por digest sin reconstrucción. 321 migraciones, recursos y configuración de producción conservados. Interfaz, lectura del backend, salud y conexión fiscal sin emitir comprobados. El cierre de #132 registra el respaldo posterior, CI final, merge y cierre de PR incluidos. Ver pruebas, límites, imágenes y reversión en [VALIDACION.md](VALIDACION.md).

Estado al 01/10/2026: infraestructura desplegada y primera recuperación de base, archivo y código comprobada; administrador con clave personal y MFA, certificado ARCA cifrado y consulta WSFE de producción verificada. HTTPS, origen web definitivo y acceso de la primera empresa comprobados; invitación entregada y aceptada, Founder manual activo. Posteriormente se trasladó la configuración operativa local autorizada, sin historial comercial/fiscal ni stock; el informe detallado es privado. La configuración fiscal de esa empresa está guardada y la integración de producción quedó activa con autorización del titular, sin emitir comprobantes. **Los recorridos funcionales y las comprobaciones posteriores se registran por fecha en VALIDACION.md.** Consultar el registro vigente en [VALIDACION.md](VALIDACION.md). La web comercial permanece en Vercel. La aplicación y sus servicios usan Fly; cada entorno tiene bases, depósitos y credenciales propias.

## Alcance del primer lanzamiento

El alta inicial fue de una empresa nueva, sin historial local. La migración operativa posterior fue autorizada y comprobada por separado; no incorporó órdenes, presupuestos, movimientos de caja ni stock. Alta mediante Plataforma, plan privado/manual e invitación individual. Inbox y registro público de empresas deshabilitados. El autoregistro de clientes se habilita por empresa en CRM → Clientes → Solicitudes de alta. Paddle live se configura por separado; no activar ventas hasta validar su cuenta, catálogo, precios y webhooks. La facturación fiscal usa [ARCA de Plataforma](../../docs/fiscal-arca-plataforma.md), con certificado real cargado por administración con MFA.

## Recursos y separación

| Parte | Producción | Tamaño vigente |
|---|---|---|
| Aplicación | `app.grafoprint.com.ar`, Fly web en São Paulo | 1 CPU compartida / 1 GB |
| API | `api.grafoprint.com.ar`, Fly API en São Paulo | 1 CPU performance / 2 GB |
| Cálculos y trabajos | Fly worker, São Paulo | 2 CPU compartidas / 4 GB |
| Trabajos PDF | Fly worker-pdf, São Paulo | 1 CPU compartida / 1 GB |
| Generador PDF | Fly pdf, sólo red privada | 1 CPU compartida / 1 GB |
| Base | Neon PostgreSQL 16, São Paulo, `grafoprint_production` | 0,25 CU fijos, sin suspensión; historial 7 días |
| Colas y límites | Redis Cloud independiente | 512 MB datos + réplica, AOF cada segundo, TLS, noeviction |
| Archivos | R2 `grafoprint-production-files`, privado US | Según consumo |
| Copiador | Fly respaldo, Virginia, red propia | 1 CPU compartida / 512 MB; volumen 10 GB |
| Copias | B2 en cuenta independiente, depósito exclusivo | Cada hora, cifradas y protegidas contra borrado 30 días |

El 08/10/2026, a las 20:07 UTC, la API pasó de CPU compartida a `performance`, conservando una CPU, 2 GB y su imagen existente. Cambio de recursos autorizado para corregir el agotamiento de saldo de CPU; no publicó los cambios locales de facturación. Ver el registro de validación.

Las cinco apps Fly usan la red `grafoprint-production`. El copiador usa `grafoprint-production-respaldo`. Son redes separadas dentro de la organización de Fly; **no equivalen a cuentas administrativas independientes**. B2 sí está en el proveedor independiente elegido. Una máquina por servicio no constituye alta disponibilidad completa.

## Orden de activación

1. Comprobar presupuesto, cuentas y MFA. Crear los recursos nuevos; revisar nombre y entorno antes de cada operación. No usar los archivos privados de staging como plantilla con valores.
2. Preparar secretos fuera de Git, con directorio `0700` y archivos `0600`. Separar rol migrador, rol de aplicación y lector de respaldo. Usar los scripts de `apps/api/scripts/deploy` con `DEPLOY_DATABASE_NAME=grafoprint_production`. Migrar una vez y verificar permisos. **Nunca ejecutar seeds ni resets.**
3. Configurar R2 privado y [CORS](./r2-cors.json); probar TLS de Redis con validación de certificado, persistencia y cola sintética. La aplicación no recibe la clave del migrador ni del respaldo.
4. Compilar y probar los contenedores en remoto desde una revisión identificada. Reutilizar la misma imagen backend por digest para API y ambos workers. Aplicar los manifiestos de esta carpeta; `--ha=false`, sin IP pública en workers/PDF. Revisar que el constructor remoto esté en la red correcta. Registrar y retirar únicamente su recurso temporal al finalizar.
5. Configurar DNS y certificados administrados de ambos dominios. Conservar DNS de Vercel y correo. Verificar HTTPS antes de entrar datos. Next usa `API_URL=http://grafoprint-production-api.internal:3001/api`.
6. Configurar Resend de producción con permiso de envío limitado al dominio. Preparar ARCA prod; verificar CUIT/PV y autorización mediante consultas, sin emitir comprobantes ficticios reales.
7. Preparar copias horarias: clave de descifrado nueva, kit completo bajo custodia, lector Neon/R2, escritor B2 limitado y monitor externo propio. En el JSON privado, usar `RESPALDO_ENTORNO=produccion`, `habilitarProduccion=true` y `origenProduccionEsperado` con `pgHost`, `pgDatabase=grafoprint_production`, `r2Bucket=grafoprint-production-files`. Conservar los controles de custodia y sólo lectura. Registrar revisión e imágenes exactas y custodiar también sus fuentes.
8. Ejecutar una copia y restaurarla en un entorno aislado. Comprobar base, archivos, claves, código, MFA y rechazo de envíos externos. Una copia creada no demuestra recuperación. El monitor de producción debe avisar ante fallo o ausencia de copia.
9. Crear el administrador de Plataforma; el titular elige su contraseña y activa MFA. Crear empresa y plan mediante el flujo normal; comprobar invitación, acceso, aislamiento y recorrido de cotización → orden → inventario → caja/documentos.
10. Revisar los efectos de las tareas programadas antes de dar de alta la empresa. `GRAFO_LOCAL_DISABLE_CRON` sólo desactiva el planificador general con `NODE_ENV=development`: no es un interruptor global de producción. Las tareas de mantenimiento, gastos recurrentes y correos pendientes permanecen habilitadas en producción. Desde la actualización de medios de pago, las acreditaciones electrónicas requieren confirmación de la liquidación real; el paso del tiempo ya no crea automáticamente un movimiento de fondos. Inbox usa sus banderas explícitas; Paddle requiere credenciales y WATI una integración conectada. Enviar la invitación autorizada cuando el acceso y los respaldos funcionen; habilitar uso real tras completar el recorrido.

## Acceso web → API

API y Next llevan `GRAFO_DEPLOY_ENV=production` y una credencial nueva `WEB_API_TOKEN` de al menos 32 caracteres. No usar `STAGING_PRIVATE`. El canal interno conserva la IP validada por Fly para las cuotas; descarta cabeceras aportadas por el cliente. Las páginas del servidor y el proxy del navegador usan el mismo control y no siguen redirecciones con esa credencial. Los permisos de sesión y empresa siguen siendo obligatorios.

Next requiere además `WEB_ORIGIN=https://app.grafoprint.com.ar` para aceptar escrituras y crear sesiones desde ese origen exacto. Sin la variable responde 503; un origen distinto recibe 403. Durante la emisión inicial de TLS se habilitó temporalmente sólo el dominio propio de Fly, con HTTPS válido, para el alta del administrador. Al terminar, aplicar el origen definitivo del manifiesto y comprobar ambos rechazos. No agregar comodines ni aceptar cualquier Host.

Sólo `GET/HEAD /api` es público en la API durante este primer lanzamiento. En la revisión desplegada los webhooks Meta y Paddle están cerrados. Para activar Paddle al publicar la versión de pilotos, seguir [la guía de alta y cobro](../../docs/onboarding/piloto-chile.md), incluida la verificación de firma en el destino exclusivo. No agregar `TRUST_PROXY` para saltarse el canal. La web pública debe recibir tráfico directamente de Fly, como se validó; si cambia el proxy del dominio, revisar la IP antes.

## Comprobación fiscal del worker antes de habilitar lotes

El worker general necesita `AFIPSDK_ACCESS_TOKEN`, el ambiente fiscal del manifiesto y `INTEGRACIONES_ENCRYPTION_KEY`, coherentes con la API del mismo entorno. La credencial del representante permanece cifrada en la base; no copiar credenciales entre entornos ni agregar el token al manifiesto o a Git. Guardar el secreto también en el inventario operativo privado `worker.env` para futuras restauraciones. El worker PDF no emite ante ARCA y no necesita ese token.

Antes de habilitar facturación automática y después de actualizar/restaurar servicios, ejecutar desde la carpeta del repositorio:

```sh
FLYCTL_BIN=/ruta/al/flyctl node deploy/verificar-worker-fiscal.mjs produccion
```

El control compara ambiente y huellas en memoria, sin imprimir secretos ni huellas. Rechaza un token ausente/distinto y un cifrado incompatible aunque el proceso esté saludable. No sustituye comprobar una consulta fiscal de sólo lectura desde el worker, que verifica el certificado cifrado y el acceso efectivo a ARCA. El recorrido con proveedor manual de staging no prueba estas dependencias de producción. No usar una emisión fiscal real como prueba de salud.

## Registro y vuelta atrás

Registrar revisión Git, digest por servicio, migraciones, recursos, pruebas y fecha en `VALIDACION.md`. Un PR abierto no fusiona ni despliega. El ciclo de integración y cierre se completa según `docs/flujo-pull-requests.md`; las verificaciones también cubren dependencias declaradas hacia `codex/**`, sin secretos cloud.

Conservar la versión anterior y comprobar compatibilidad del esquema antes de revertir código. Una reversión de imagen no revierte datos ni migraciones. Si hay daño de datos, congelar escrituras, restaurar en recursos nuevos y comprobarlos antes de cambiar dominios; no restaurar encima de la única base disponible.

Referencias operativas: [redes privadas de Fly](https://docs.fly.io/networking/custom-private-networks/), [procedimiento de respaldos](../recuperacion/README.md) y [flujo de PR](../../docs/flujo-pull-requests.md).
