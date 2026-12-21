# Preparación de staging de Grafoprint

> **Estado vigente al 21/12/2026.** La web, la API y ambos workers ejecutan `8efc85bb0` del [PR #157](https://github.com/studiocamaleon/gdi/pull/157). WhatsApp 0.7.1 permite crear órdenes con el canal WhatsApp y registrar cobros en ventanas flotantes. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 21/12/2026.** La web, la API y ambos workers ejecutan `5439efc00` del [PR #154](https://github.com/studiocamaleon/gdi/pull/154). La extensión de WhatsApp 0.4.0 consulta saldos, presupuestos y avance por OT. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 20/12/2026.** La web, la API y los dos workers ejecutan `0abc9edce` con Node 24.24.0 de los [PR #151](https://github.com/studiocamaleon/gdi/pull/151) y [PR #152](https://github.com/studiocamaleon/gdi/pull/152). [Resumen](https://staging.grafoprint.com.ar/reportes/resumen) identifica las OT que esperan materiales y las que requieren revisión tras ocho fallos técnicos. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 20/12/2026.** La web, la API y ambos workers ejecutan `cbec98918` del [PR #151](https://github.com/studiocamaleon/gdi/pull/151) con Node 24.24.0. La actualización de dependencias está en staging para probar [Nueva OT](https://staging.grafoprint.com.ar/comercial/crear-propuesta) y [Resumen](https://staging.grafoprint.com.ar/reportes/resumen). [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 20/12/2026.** La web, la API y ambos workers ejecutan `19b62bb2c` del [PR #150](https://github.com/studiocamaleon/gdi/pull/150). [Nueva OT](https://staging.grafoprint.com.ar/comercial/crear-propuesta) incluye búsqueda por teléfono, controles de emisión, costos, materiales, grupos, plantillas y planificación. [Resumen](https://staging.grafoprint.com.ar/reportes/resumen) identifica a los clientes recurrentes que superan el plazo sin compras. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 14/12/2026.** La web, la API y los dos workers ejecutan `2ade86eb0` del [PR #149](https://github.com/studiocamaleon/gdi/pull/149). Planificación permite descargar las prioridades de taller en A4 por fecha de entrega, con estados y avance por OT e ítem. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 03/12/2026.** Web, API y workers ejecutan `4075525e7` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147). Se comprobaron los tres desgloses de Comercial y las marcas de precio, con 327 migraciones aplicadas. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 03/12/2026.** Web, API y los dos workers ejecutan `77629ac0c` del [PR #147](https://github.com/studiocamaleon/gdi/pull/147). Se verificaron el rendimiento de productos por día, semana o mes, la participación por canal y el equilibrio mensual. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `100ffeccc` de los [PR #145](https://github.com/studiocamaleon/gdi/pull/145) y [PR #146](https://github.com/studiocamaleon/gdi/pull/146). Se verificaron estados y fechas al recargar el tablero y la conversión de un presupuesto de PVC sin impresión. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `0271799c1` de los [PR #143](https://github.com/studiocamaleon/gdi/pull/143) y [PR #144](https://github.com/studiocamaleon/gdi/pull/144). La API usa `cross-spawn` 7.1.2 y los tres proyectos de interfaz usan `@types/react` 19.3.3. [Pruebas, imágenes, reversión y respaldo](VALIDACION.md).

> **Publicación anterior del 01/12/2026.** Web, API y workers ejecutan `448fe77aa` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). La emisión recupera los cortes breves de la carga del archivo y el generador de PDF usa Chromium `156.0.8078.114`. [Mediciones, imágenes y respaldo](VALIDACION.md).

> **Publicación anterior del 29/11/2026.** Web, API y ambos workers ejecutan `71f26e50a97c52efd9f7360bb0d4ea7ad6fa0da1` del [PR #142](https://github.com/studiocamaleon/gdi/pull/142). La mediana para usar la ficha con cobro y archivo fue de 2,27 s. Un adjunto requirió una nueva carga desde la ficha. La publicación en producción está pendiente. [Pruebas y recuperación del archivo](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** Web, API y los dos workers ejecutan `573428967301ada397310dfa057175be5fec341e` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). La ficha se puede usar durante la carga de los archivos y permite reintentar los pendientes. [Mediciones, imágenes y verificación](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** Web, API y los dos workers ejecutan `c96ba2fe4bb335e6d439f10faf457c6553218f6b` de los [PR #140](https://github.com/studiocamaleon/gdi/pull/140) y [PR #141](https://github.com/studiocamaleon/gdi/pull/141). La planificación puede continuar después de emitir. [Mediciones, imágenes y verificación](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** Web, API y ambos workers ejecutan `ddcb0a8399932b1aa78ceb4711822650337ad19f` del [PR #139](https://github.com/studiocamaleon/gdi/pull/139). Las OT permiten elegir retiro en el local o despacho indicando solo la localidad. [Pruebas, imágenes, respaldo y reversión](VALIDACION.md).

> **Publicación anterior del 26/11/2026.** La aplicación ejecuta `aa75cf6248ffc7205376fe4015b48c07f82767b1`, publicada en el [PR #138](https://github.com/studiocamaleon/gdi/pull/138). Incluye las mejoras de emisión y ejecución de OT, despachos por transporte, etiqueta horizontal y las correcciones de CodeQL. Se verificaron los servicios, las 325 migraciones y el comprobante posterior. [Pruebas, imágenes y reversión](VALIDACION.md).

> **Publicación anterior del 25/11/2026.** La aplicación de staging ejecuta la revisión de rendimiento de OT `9264c668b` del PR #135, sobre el lote #133. Web, API y ambos workers verificados. [Imágenes, pruebas y recuperación](VALIDACION.md).

> **Inicio de la operación bajo demanda: 10/11/2026.** Los cinco servicios de la aplicación funcionan
> bajo demanda: abrir staging los enciende; 15 minutos sin actividad y sin tareas
> pendientes permiten apagarlos. El copiador permanece activo. Imágenes, tamaños y
> versión funcional del 27/10 conservados. [Operación y retención para despliegues](demanda/README.md),
> [PR #127](https://github.com/studiocamaleon/gdi/pull/127) y [evidencia](VALIDACION.md).

> El procedimiento de PR y la activación actual de CI se explican en [flujo de trabajo](../../docs/flujo-pull-requests.md).

> **Publicación anterior: 2026-11-20.** Web, API y ambos workers ejecutan exactamente `b4118ccfc952b3fcd36bd4157334b6e0ba9ed64d`, importado del bundle entregado por Lucas y comprobado primero en staging. Con una autorización posterior se promovieron las mismas imágenes a producción; ver [su registro](../produccion/VALIDACION.md). Trabajo a medida, pago y archivo desde la orden sin entrar en edición, y notas amarillas en la orden y el sheet de producción comprobados mediante navegador con datos ficticios. 147 pruebas locales y compilaciones remotas aprobadas; 321 migraciones aplicadas y comprobante posterior de respaldo verificado. La promoción conservó la configuración y los recursos propios de producción. Gotenberg mantiene imagen y recursos, con espera de arranque de Chromium ampliada a 60 segundos. Se conserva el encendido bajo demanda del [PR #127](https://github.com/studiocamaleon/gdi/pull/127), todavía independiente. Mientras ese PR no esté integrado, usar su procedimiento/manifiestos o actualizar sólo la imagen conservando archivos y comando del controlador: los manifiestos antiguos de este directorio no incluyen ese mecanismo. Versiones, pruebas, límites y reversión en [VALIDACION.md](VALIDACION.md).

> **Configuración de WhatsApp, 2026-10-20:** el titular decidió no conectar un número propio. API y worker volvieron a sandbox, limitado a la empresa original del ensayo del 17/10; coexistencia está deshabilitada. Los intentos reales quedaron cancelados, sin vínculo ni mensajes. Se conservan las cinco suscripciones de la app Meta al callback de staging, imágenes, recursos y canal independiente de prueba. Producción no se modificó. Ver [el ensayo y su cierre](VALIDACION.md).

> **2026-10-15, 02:24 UTC:** tras validar temporalmente el cambio de borradores del #95 y promoverlo a producción, staging volvió al lote #94 (`5a1128328`) y al inventario anterior. Continúa pendiente su aceptación. Ver [VALIDACION.md](VALIDACION.md).

> **2026-10-15, 13:21 UTC:** terminó el ensayo temporal del #96 y staging volvió nuevamente al lote #94, con sus imágenes e inventario originales y copia posterior verificada. La corrección de borradores se publicó en producción.

> **2026-10-15, 15:03 UTC:** el lote #99 está comprobado sobre #94. El ensayo usa una lista QA independiente y al terminar se restituye la política original de canales. Producción permanece intacta. Copia posterior de la revisión final con firma y manifiesto verificados; sin repetir restauración SQL.

Este directorio contiene la configuración del staging desplegado de Grafoprint. La web comercial sigue en Vercel desde `main`; la aplicación de trabajo y sus servicios funcionan por separado en Fly. Usar únicamente datos ficticios mientras se completan los ensayos.

## Estado — 30 de septiembre de 2026 (Argentina)

Lucas autorizó activar las cinco máquinas y Neon Launch a 0,25 CU, con una previsión total de **USD 150/mes**, incluido Redis, excluidos Vercel e impuestos, y hasta **USD 5** adicionales de preparación inicial. No es un límite automático de facturación. Consultar antes de aumentar tamaños o contratar extras. Ver [PRESUPUESTO.md](./PRESUPUESTO.md).

- **Fly:** seis máquinas iniciadas: cinco servicios de la aplicación en `gru` y el copiador independiente en `iad`, con los tamaños de la tabla. Backend y web del Inbox compilados remotamente; las versiones e imágenes vigentes se registran en [VALIDACION.md](./VALIDACION.md). La misma imagen backend se reutiliza en API y ambos workers. Web/API tienen IPv4 compartida e IPv6; workers y Gotenberg sólo red privada. El canal de Meta se configura en API y worker principal; ambos leen el token cifrado de la base. La API conserva el token temporal para el operador de renovación. Next, worker PDF y Gotenberg no reciben credenciales de Meta. La conexión del migrador nunca se cargó en Fly. El builder temporal fue eliminado al terminar.
- **Neon:** **Launch activo**, PostgreSQL 16 en AWS São Paulo, base `grafoprint_staging`. Cómputo actual y valor predeterminado del proyecto fijados en **0,25 CU**; suspensión tras cinco minutos, aunque los sondeos de API/workers mantienen la base activa. Ventana de restauración de **un día** y notificación de gasto de **USD 20**. La rama llamada `production` pertenece exclusivamente al proyecto de staging. Se aplicaron **306 migraciones**, incluidas la biblioteca global de 112 materiales y 720 variantes y las 11 categorías/48 subcategorías comerciales, sin seed de desarrollo. Rol de ejecución sin privilegios elevados, DDL ni acceso al historial Prisma. Administrador inicial creado; Lucas eligió su clave, activó MFA y accedió a la consola. Se comprobó restauración aislada de base, archivos y API con MFA; el cambio completo a infraestructura cloud de reemplazo sigue pendiente.
- **R2:** bucket `grafoprint-staging-files`, Standard, jurisdicción US, privado. Token de lectura/escritura limitado a ese bucket; CORS para el origen exacto de staging. Subida/descarga firmadas, multipart y rechazo anónimo comprobados desde Fly; objetos sintéticos eliminados.
- **Redis:** Essentials, AWS São Paulo, **USD 36/mes**, 512 MB de datos + 512 MB de réplica en la misma zona, AOF cada segundo, TLS y `no eviction`. Alertas de memoria y conexiones al 80 %. BullMQ con reintento y eventos comprobado desde Fly con certificado TLS validado normalmente; cola sintética eliminada. Carga, failover y recuperación pendientes.
- **DNS/HTTPS:** **`staging.grafoprint.com.ar`** y **`api-staging.grafoprint.com.ar`** tienen certificados Let's Encrypt **activos**, administrados por Fly, emitidos el 25 de septiembre a las 02:55 UTC. Se conservaron las direcciones originales en todos los manifiestos y R2. Durante el diagnóstico se probaron también `pruebas` y `api-pruebas`, que obtuvieron certificados; esos nombres auxiliares no son el acceso de la aplicación. Las discrepancias previas son compatibles con caché negativa; no se demostró qué componente la conservaba. No se importaron certificados ni se cambió la delegación del dominio.

Pasaron las compilaciones con tipos, las pruebas de base/permisos y el login/BFF con cookie y pantalla SSR en GitHub. Contra Fly real pasaron salud, acceso restringido, login/logout, cookie segura, SSR, rechazo de origen ajeno y de cabeceras IP falsificadas; también PostgreSQL, Redis, R2 y un PDF real por red privada. Se repitió el ensayo HTTP con TLS validado en los dominios propios y el preflight CORS de R2. **Primer acceso corregido y desplegado:** login de plataforma → `/backoffice/cambiar-clave` → `/backoffice/seguridad`. El ensayo con una cuenta ficticia comprobó cambio de clave y MFA obligatorio. Chrome permitió ingresar y mostró «Elegí tu clave» tras completar la protección Basic desde la pestaña abierta manualmente. Lucas eligió personalmente su clave, completó MFA y accedió a «Equipo y acceso»; allí se comprobó «MFA activada». Ver [VALIDACION.md](./VALIDACION.md).

Los accesos están fuera de Git, en `~/.config/grafoprint/staging`, con directorio `0700` y archivos privados `0600`. No se reinició Docker ni se compiló la web en esta Mac.

El canal de prueba del Inbox se comprobó con texto, PDF, imagen, audio, video y sticker, además de autoría, transferencias, notas y lectura compartida entre dos operadores. El token temporal usado en el último ensayo venció el 28/09/2026 a las 15:00 Argentina; renovar antes de nuevos envíos reales. Coexistencia e importación de historial aún necesitan ensayo real. Ver [resultados y límites](./VALIDACION.md) y [procedimiento](../../docs/meta-inbox-canal-prueba.md).

## Servicios y orden

| Servicio | Propuesta | Acceso | Tamaño activo |
| --- | --- | --- | --- |
| Aplicación Next | Fly `grafoprint-staging-web`, São Paulo | `staging.grafoprint.com.ar` | 1 CPU compartida / 1 GB |
| API Nest | Fly `grafoprint-staging-api`, São Paulo | `api-staging.grafoprint.com.ar` y red privada | 1 CPU compartida / 2 GB |
| Worker de cálculos/entregas | Fly `grafoprint-staging-worker`, São Paulo | Redis y red privada | 2 CPU compartidas / 4 GB |
| Worker de documentos | Fly `grafoprint-staging-worker-pdf`, São Paulo | Redis y red privada | 1 CPU compartida / 1 GB |
| Gotenberg | Fly `grafoprint-staging-pdf`, São Paulo | Sólo red privada | 1 CPU compartida / 1 GB |
| Copiador independiente | Fly `grafoprint-staging-respaldo`, Virginia | Sin servicio público; lectores de Neon/R2 y destino B2 privado | 1 CPU compartida / 512 MB; volumen de 10 GB |
| PostgreSQL 16 | Neon Launch en São Paulo | TLS, rol de migración separado del rol de ejecución | 0,25 CU fijos; 306 migraciones aplicadas; medición pendiente |
| Redis | Redis Cloud Essentials, AWS São Paulo | TCP/TLS y ensayo sintético BullMQ comprobados desde Fly | 1 GB RAM total: 512 MB de datos y 512 MB de réplica en la misma zona |
| Archivos | R2, bucket exclusivo con jurisdicción US | Bucket privado y URLs firmadas | Consumo |

Hay una máquina por servicio; no es alta disponibilidad. Los cinco servicios de aplicación se encienden y apagan juntos mediante el controlador de demanda; el respaldo permanece activo. Los tamaños deben contrastarse con mediciones antes de ampliar las pruebas. No configurar autostop de Fly directamente en los workers: el controlador comprueba los trabajos pendientes antes de detenerlos. Tampoco escalar el worker de geometría sin recalcular el presupuesto compartido del pool.

La comprobación de salud de la API consulta PostgreSQL cada 30 segundos y el worker PDF consulta la base cada dos segundos. Presupuestar Neon activo mientras estos servicios estén encendidos. Upstash de precio fijo se evaluó, pero su plan de 1 GB limita cada solicitud a 10 MB, por debajo de algunos resultados que permite el formato actual de geometría. Ver la medición sintética y las alternativas en [PRESUPUESTO.md](./PRESUPUESTO.md).

## 1. Ensayo local reproducible

Requisitos: Docker con Compose, Node 24. Compilar Linux **amd64**: `compas_nest` ofrece su wheel Linux para esa arquitectura y Python >= 3.12. El contenedor incluye Python 3.12, OpenNest y el lector DXF. PackingSolver queda deshabilitado.

En una Mac ARM hay emulación. Compilar secuencialmente, con los servicios de ensayo detenidos; no lanzar ambos builds juntos en Docker Desktop con sólo 4 GB de RAM. Para el conjunto completo, usar una máquina o runner con memoria suficiente para Docker y el sistema operativo, o ejecutar las pruebas por etapas. No asignar a Docker toda la memoria física de la computadora ni detener contenedores de otros proyectos. En esta Mac de 8 GB, el usuario pidió dejar pendiente la validación completa de la web, sin reiniciar Docker. Ver los resultados y límites en [VALIDACION.md](./VALIDACION.md).

El workflow [staging-validation.yml](../../.github/workflows/staging-validation.yml) ejecuta las compilaciones de backend, web y PDF y el ensayo de migraciones/permisos/login en un ejecutor estándar Ubuntu de GitHub. Usa el Compose aislado con PostgreSQL/Redis/S3Mock temporales y claves aleatorias; no recibe credenciales cloud ni despliega. Se activa en PR hacia `main` que cambian código de aplicación o despliegue, y conserva los disparadores de las ramas históricas. No guarda imágenes ni artefactos externos. Si el repositorio deja de ser público, el trabajo se omite hasta revisar el presupuesto. Consultar [facturación de GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions).

El build comprueba tipos por defecto. En una máquina con poca memoria se puede ejecutar primero `npm --prefix apps/api run build` y `npx tsc --noEmit --incremental false` en el host (con las dependencias instaladas), y **sólo si ambos pasan** agregar `--build-arg SKIP_TYPECHECK=true` a los dos comandos Docker. Esto omite el chequeo duplicado dentro del contenedor; no cambia la lógica de la aplicación. Los manifiestos Fly no habilitan esa opción.

Desde la raíz del repositorio:

```sh
node deploy/staging/init-local-env.mjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml config --quiet
docker build --platform linux/amd64 --target backend -f deploy/Dockerfile -t grafoprint-staging-api:local .
docker build --platform linux/amd64 --target web -f deploy/Dockerfile -t grafoprint-staging-web:local .
docker build --platform linux/amd64 -f deploy/pdf/Dockerfile -t grafoprint-staging-pdf:local .
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml up -d postgres redis
```

El inicializador crea `deploy/staging/.env` con claves aleatorias, permisos `0600`, y un administrador ficticio `admin@staging.example.invalid`. No sobrescribe un archivo existente. Git y el contexto Docker excluyen los secretos. No ejecutar `docker compose config` sin `--quiet` en una salida compartida: expande las claves.

En una base local recién creada, crear el dueño sin superusuario antes de migrar:

```sh
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml exec -T postgres psql -U staging_local_admin -d grafoprint_staging_test -v ON_ERROR_STOP=1 < deploy/staging/prepare-local-postgres.sql
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm database-tools
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm database-tools node scripts/deploy/runtime-role.cjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm bootstrap
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm database-tools node scripts/deploy/verify-database.cjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml up -d api worker worker-pdf web
```

El SQL puede repetirse sin cambiar la clave existente. `staging_local_admin` es el superusuario del contenedor local; no se crea en Neon ni se entrega a la aplicación. PostgreSQL no publica ningún puerto al host.

Abrir `http://localhost:3100` para la aplicación y `http://localhost:3101/api` para salud de la API. El generador PDF y el emulador S3 se levantan como dependencias. No hay credenciales ni llamadas a servicios comerciales en este ensayo. S3Mock permite probar la API de almacenamiento, pero no sustituye las pruebas posteriores de CORS, TLS y firmas contra R2 real.

```sh
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml exec -T -e DEPLOY_DATABASE_NAME=grafoprint_staging_test worker node scripts/deploy/verify-worker.cjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm bootstrap node scripts/deploy/verify-http.cjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml exec -T api node scripts/deploy/verify-storage-pdf.cjs
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml ps
docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml down
```

`down` conserva los volúmenes de ensayo. No usar `down -v` si se quiere conservar esa base. Ninguno de estos comandos usa el Compose de desarrollo de la raíz.

Para comprobar sólo la API cuando la imagen web todavía no está disponible, ejecutar `docker compose --env-file deploy/staging/.env -f deploy/staging/compose.yaml run --rm -e VERIFY_API_ONLY=true bootstrap node scripts/deploy/verify-http.cjs`. Esto no valida Next/BFF ni sustituye el ensayo completo.

## 2. Base vacía y administrador

**No ejecutar `prisma db seed` en staging**: el seed de desarrollo elimina datos. Usar los tres comandos preparados:

1. `node scripts/deploy/migrate.cjs`: aplica el historial existente, sin editar migraciones ni ejecutar seed. Exige `DEPLOY_DATABASE_NAME` y `MIGRATE_DATABASE_URL`; verifica el nombre y esquema de destino.
2. `node scripts/deploy/runtime-role.cjs`: después de las migraciones, crea y comprueba un rol exclusivo de ejecución. Exige además `APP_DATABASE_URL`. Otorga acceso de datos, sin crear tablas ni leer el historial Prisma. Configura los permisos de tablas futuras para el migrador que ejecuta el comando. Repetirlo no rota contraseñas. Si encuentra un rol con privilegios elevados, membresías o propiedad de objetos, se detiene.
3. `node scripts/deploy/bootstrap-admin.cjs`: con `DATABASE_URL` del rol de ejecución y las variables `BOOTSTRAP_ADMIN_*`, crea el primer administrador y el evento de auditoría. Repetir con el mismo administrador activo no cambia sus datos ni su contraseña. No eleva usuarios existentes ni crea un segundo administrador. El primer ingreso por `/backoffice` redirige automáticamente a `/backoffice/cambiar-clave` mientras quede la contraseña provisoria. Después lleva a `/backoffice/seguridad` para activar MFA y guardar los códigos de recuperación. El usuario debe realizar personalmente ambos pasos. La API impide entrar a la consola hasta completarlos; la clave actual se exige para elegir una nueva y las demás sesiones se revocan. Una sesión de plataforma que abra `/cambiar-clave` se deriva a la nueva ruta del backoffice.

La base y los roles son exclusivos de staging. **No crear un rol `grafo_app` antes del historial**: una migración antigua contiene concesiones para `postgres` cuando detecta ese nombre. La preparación nueva usa `grafoprint_staging_app` y mantiene intacto el historial. En Neon, crear ese rol mediante SQL (el script), no con el botón de creación de roles de la consola, que le daría membresía `neon_superuser`.

El bootstrap no inventa planes, precios, empresas ni suscripciones. Después del primer acceso hay que configurar el catálogo y un plan de prueba desde las herramientas existentes de Plataforma, y crear una empresa ficticia para los ensayos funcionales. Verificar el flujo completo antes de invitar usuarios.

`verify-database.cjs` verifica repetición del bootstrap, rechazo de elevación, rechazo de DDL/acceso al historial y permisos sobre nuevas tablas. Sólo admite bases cuyo nombre termine en `_test`; no ejecutarlo contra la base cloud con datos de prueba persistentes.

## 3. Procedimiento cloud y ensayos restantes

1. Confirmar organización y facturación de Fly, plan de Neon, proveedor de Redis y presupuesto total. Redis necesita comandos de BullMQ, scripts Lua, conexiones persistentes, política `noeviction` y recuperación definida. Una API REST de caché no basta. Si se agrega otro proveedor que trate datos de la integración, revisar la declaración de proveedores en Meta.
2. Crear proyecto/base Neon PostgreSQL 16 en São Paulo. Definir retención de restauración. Obtener conexión directa de migrador, aplicar historial, crear rol de ejecución, verificarlo y hacer bootstrap. Usar conexión agrupada para la aplicación y directa para las operaciones de esquema. Presupuestar conexiones por proceso y número de máquinas; la plantilla propone cinco por cliente Prisma como punto de partida.
3. Crear bucket privado exclusivo de staging en R2 con jurisdicción US y token de lectura/escritura limitado a ese bucket. El endpoint US es `https://<ACCOUNT_ID>.us.r2.cloudflarestorage.com`. Configurar CORS para el origen exacto de staging, métodos GET/HEAD/PUT, `Content-Type` e `If-None-Match` permitidos y `ETag` expuesto (ver `r2-cors.json`). Aplicar ese CORS **antes** de desplegar la API con subidas de creación única. Probar subida simple, rechazo 412 al repetir la URL, multipart y descarga. Esperar 15 minutos para que venzan las firmas anteriores al despliegue. Mantener `r2.dev` y acceso público deshabilitados.
4. Crear Redis y obtener su URL. Separar sus datos y claves de producción. Comprobar latencia desde São Paulo y la persistencia de trabajos antes del despliegue.
5. Crear las cinco apps Fly en la misma organización/red. Revisar nombres, recursos y archivos `fly.*.toml`. Cargar los secretos de `runtime.env.example` en API/workers mediante el almacén de secretos de Fly. El web no necesita claves de PostgreSQL, R2 ni Meta. **No cargar credenciales de migración en procesos permanentes.**
6. Desplegar Gotenberg; luego API y workers; finalmente Next. Las migraciones se ejecutan una sola vez, desde un entorno controlado, antes del cambio de versión. No hay `release_command` que distribuya la clave del migrador a todos los procesos.
7. Solicitar certificados para ambos subdominios y copiar en Donweb exactamente los registros que entregue Fly. Conservar los registros de Vercel y del correo. Verificar HTTPS, cookies y redirecciones.
8. Comprobar IP real desde Fly usando el canal autenticado descrito abajo. La prueba desde Fly ya verificó que las cabeceras falsas del cliente no sustituyen la IP observada. No configurar `TRUST_PROXY` adicional en staging.
9. Verificar el acceso restringido y bloqueo de indexación. Sólo GET/POST exactos de `/api/webhooks/whatsapp` están abiertos para Meta, con verify token y firma HMAC. El cierre general de las demás rutas continúa activo.
10. Completar pruebas cloud: login/MFA, empresa de ensayo, carga/descarga, PDF desde la aplicación, cola de cálculos, eventos SSE, reinicio con trabajo en curso, salud con base caída y restauración de respaldo. Medir memoria/CPU y ajustar máquinas y concurrencia.

**Límites compartidos de la API:** con `NODE_ENV=production`, `REDIS_URL` es obligatoria. Todas las réplicas del mismo entorno deben usar el mismo contador y `API_LIMITES_PREFIJO`; staging usa por defecto `grafo:staging:limites:v1` con `STAGING_PRIVATE=true`. No compartir ese prefijo con producción ni cambiarlo en cada deploy. El límite previo a autenticar se aplica por ruta/IP; no es una cuota por empresa ni reemplaza la protección del perímetro. Si Redis falla, las rutas protegidas responden 503, incluida la salud de API: comprobar alertas y recuperación antes de actualizar staging. No existe una vuelta automática a contadores aislados. Mantener `noeviction` y observar memoria/latencia; un vaciado de Redis también elimina los contadores.

**Copias independientes:** el ejecutor horario de [recuperación](../recuperacion/README.md) funciona en una organización/red separada. Las credenciales de respaldo no van en los secretos de estas cinco apps. Después de cada despliegue, custodiar las fuentes exactas, actualizar revisiones e imágenes en su configuración privada y verificar una nueva copia. Su sexto servicio y presupuesto se documentan por separado.

Ejemplos de despliegue para la etapa 6, **sólo con las apps, secretos y presupuesto ya preparados**, desde la raíz:

```sh
GRAFO_STAGING_REV=$(git rev-parse --short=12 HEAD)
GRAFO_STAGING_BACKEND_IMAGE="registry.fly.io/grafoprint-staging-api:staging-$GRAFO_STAGING_REV"
fly deploy --config deploy/staging/fly.api.toml --remote-only --depot=false --build-only --push --image-label "staging-$GRAFO_STAGING_REV"
fly deploy --config deploy/staging/fly.pdf.toml --ha=false --no-public-ips
fly deploy --config deploy/staging/fly.api.toml --image "$GRAFO_STAGING_BACKEND_IMAGE" --ha=false
fly deploy --config deploy/staging/fly.worker.toml --image "$GRAFO_STAGING_BACKEND_IMAGE" --ha=false --no-public-ips
fly deploy --config deploy/staging/fly.worker-pdf.toml --image "$GRAFO_STAGING_BACKEND_IMAGE" --ha=false --no-public-ips
fly deploy --config deploy/staging/fly.web.toml --remote-only --depot=false --ha=false
```

Antes de reutilizar la imagen, verificar en la salida del build el tag y digest realmente publicados. Estos ejemplos usan un builder remoto de Fly y una sola compilación backend; contemplar su costo inicial y retirar sólo sus recursos temporales identificados al terminar. Comprobar una máquina por app e IPv4 compartida en las apps públicas, sin comprar direcciones dedicadas. Ver [opciones oficiales de deploy](https://fly.io/docs/flyctl/deploy/).

Si cambia un nombre, actualizar también las URLs `.internal`. Los contenedores terminan con SIGTERM para cerrar conexiones y drenar trabajos; Fly limita la espera a 300 segundos. Configurar los límites de duración y reintentos de los trabajos teniendo en cuenta ese plazo. Probar compatibilidad de la versión anterior antes de revertir una imagen; un rollback de código no deshace migraciones.

## Acceso e IP en staging

`STAGING_PRIVATE=true` se mantiene en API y Next para el canal privado entre servicios, el control de origen y las cabeceras de staging. **La contraseña HTTP Basic se configura por separado**: `STAGING_BASIC_AUTH_ENABLED=false` en el manifiesto web permite abrir el login, los enlaces públicos y la pantalla del televisor sin una contraseña adicional. Grafo sigue exigiendo la sesión y los permisos habituales; la TV requiere su propia vinculación por código para leer entregas. La API directa continúa protegida por la credencial interna de Next.

Si se omite esa variable o se fija `true`, vuelve la contraseña HTTP Basic en páginas, API y recursos, salvo las lecturas `GET`/`HEAD` de `/api/health`, `/robots.txt` e `/icon.svg`. Las credenciales se conservan fuera de Git para poder reactivarla sin rotarlas. **No desactivar `STAGING_PRIVATE` para quitar Basic**: también es necesario para autenticar la comunicación con la API. En ambos modos se conserva `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: private, no-store` y el bloqueo de rastreo en robots.

El navegador entra directamente por Fly, sin CDN ni otro proxy delante. Next lee `Fly-Client-IP`, exige una única IP válida y construye dos cabeceras internas para Nest: la IP y una credencial compartida. Aplica tanto al BFF como a las consultas de componentes del servidor. No copia cabeceras internas ni `X-Forwarded-For` enviadas por el navegador; tampoco entrega las claves de entrada a la API o las credenciales internas al navegador. Las solicitudes con `Origin` ajeno al origen configurado se rechazan.

Nest descarta las cabeceras de proxies recibidas, autentica a Next y sólo entonces construye un `X-Forwarded-For` de un salto. Esto permite que `req.ip`, los límites de uso y las restricciones por IP reciban el cliente correcto sin confiar en una cadena arbitraria. `GET`/`HEAD /api` queda abierto para salud. Con `STAGING_META_WEBHOOK_ENABLED=true`, GET/POST exactos de `/api/webhooks/whatsapp` aceptan la verificación y los eventos firmados de Meta. Las rutas restantes, incluidos otros webhooks, rechazan solicitudes sin la credencial interna; los guards normales de usuario siguen vigentes después de este control. Una clave interna ausente o demasiado corta impide iniciar API. Una credencial interna incompleta bloquea la comunicación web/API; las credenciales Basic se exigen únicamente cuando ese control está habilitado.

Archivos privados preparados en `~/.config/grafoprint/staging`:

- `runtime.env`: datos/colas/archivos y secretos de la aplicación, para API/workers.
- `api-ingress.env`: credencial adicional del canal Next → API, sólo para API.
- `web.env`: usuario/clave de entrada y credencial del canal interno, sólo para Next.

Las plantillas equivalentes de este directorio no contienen valores reales. Los tres archivos se importaron en las apps correspondientes y sus secretos están activos tras el despliegue. La clave interna se redacta en logs, y Nest la elimina de la petición antes de entrar al resto del sistema.

Compose reproduce estos controles con claves sintéticas generadas por `init-local-env.mjs`. Un `.env` de ensayo creado antes de incorporar el cierre necesita las tres variables `STAGING_ACCESS_USER`, `STAGING_ACCESS_PASSWORD` y `STAGING_WEB_API_TOKEN`: agregarlas con claves ficticias aleatorias, sin reutilizar las cloud. El verificador HTTP proporciona un `Fly-Client-IP` simulado sólo en ese Compose y comprueba rechazo de accesos, cabeceras falsas, login y cierre de sesión.

Desde Fly ya se comprobaron login HTTP, cookies Secure, IP observada, rechazo de cabeceras falsas y descargas firmadas. Los recorridos de navegador, MFA y eventos en vivo se registran por fecha y alcance en VALIDACION.md. Si se incorpora otro proxy público en el futuro, revisar este contrato antes de cambiar DNS. Referencias: [cabeceras de Fly](https://docs.fly.io/networking/request-headers/), [proxies de Express](https://expressjs.com/en/guide/behind-proxies/) y [Proxy de Next](https://nextjs.org/docs/app/api-reference/file-conventions/proxy).

## 4. Git, Vercel y WhatsApp

`main` es la base estable y la rama de producción de la web comercial. El trabajo nuevo se propone en una rama `codex/…` y PR. Las previews de Vercel no equivalen al staging de toda la aplicación. No cambiar el proyecto Vercel para ejecutar API o workers. Promover entre entornos las imágenes verificadas por digest, siguiendo `deploy/produccion/README.md` y el cierre de `docs/flujo-pull-requests.md`. Ejecutar migraciones como paso explícito, con una sola ejecución a la vez.

El [piloto interno de WhatsApp](../../docs/meta-cloud-piloto.md) ya tiene código y configuración en staging: envío de una plantilla de prueba, webhooks firmados y estados por empresa. El ensayo real desde Grafo llegó a «Entregado», confirmado por webhook de Meta. El Inbox ya funciona con el canal oficial de prueba y plantillas aprobadas. Embedded Signup con un número de cliente, coexistencia e importación de historial todavía requieren ensayo real; las notificaciones automáticas necesitan su propia validación. Las credenciales de WATI u otros servicios reales no se copian automáticamente. El resultado de la revisión de Meta es una condición externa independiente del despliegue.

La [recepción visible del piloto](../../docs/meta-recepcion-piloto.md) está preparada en el [PR #5](https://github.com/studiocamaleon/gdi/pull/5), dependiente del PR #4. Su migración ya forma parte del historial de staging. El Inbox del PR #7 amplía ese trabajo; consultar VALIDACION.md para distinguir los ensayos reales de los locales y los pendientes de coexistencia.

### Prueba de la extensión de WhatsApp

Usá un perfil aislado de Chrome y una carpeta exclusiva de ensayo. El paquete de producción apunta a la web de producción. Para ensayar, generá una copia de consulta y cambiá el origen de Grafoprint por `https://staging.grafoprint.com.ar` en el manifiesto y en el campo de conexión de esa copia. Conservá la política de seguridad y el alcance de permisos. Comprobá el destino antes de iniciar sesión.

Autorizá en `GRAFO_WHATSAPP_EXTENSION_IDS` de la web de staging únicamente los ID aprobados para este entorno. El ID de una extensión descomprimida puede cambiar al mover su carpeta. Conservá los ID fuera de Git. La web y la API de producción requieren su propio despliegue y la web usa la lista de producción.

Con una cuenta y un cliente ficticios, verificá la detección del chat, el cliente y el canal WhatsApp en **Crear OT**. Emití una orden de prueba sin facturar ni enviar mensajes. Registrá un cobro parcial de esa OT y otro desde la ficha. Contrastá los importes de la extensión con la orden y la cuenta corriente después de cada confirmación. El cambio de chat debe cerrar el formulario anterior. En producción limitá la comprobación a lecturas.

## Referencias consultadas

- [Next.js: salida standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).
- [Fly: configuración y procesos](https://fly.io/docs/reference/configuration/) y [red privada/IPv6](https://fly.io/docs/networking/app-services/).
- [Neon: roles y privilegios](https://neon.com/docs/manage/roles).
- [R2: autenticación, permisos y endpoints por jurisdicción](https://developers.cloudflare.com/r2/api/tokens/).
- [Gotenberg: configuración](https://gotenberg.dev/docs/configuration).
- [S3Mock: emulador para pruebas](https://github.com/adobe/S3Mock).

La evidencia cloud y sus límites se registran en VALIDACION.md; no interpretar un ensayo de componentes como aprobación de todos los flujos funcionales.

### Empresa demo

La empresa `Gráfica Demo — Staging` (`grafica-demo-staging`) está creada y operativa con suscripción Trial manual: 3 usuarios, 50 órdenes mensuales y 2 GB. Lucas activó su administrador ficticio `admin@grafoprint-demo.example.invalid`, eligió personalmente la contraseña e ingresó a la aplicación; se comprobó empresa y rol Administrador en Chrome. No se configuró correo transaccional ni se enviaron mensajes. Quedan los ensayos funcionales de la empresa y la entrada/salida de soporte para staff sin pertenencia a ella.

Para activar el administrador ficticio sin correo, abrir la ficha desde Empresas, pulsar «Reenviar invitación» y desplegar «Compartir el enlace manualmente». «Copiar enlace» copia la URL que acaba de generar el servidor aunque no se haya podido enviar correo. El enlace se conserva en memoria al actualizar esa ficha; al salir o recargar el navegador se descarta y hace falta renovarlo. Cada renovación invalida el anterior. No guardarlo en Git ni en documentación compartida.

Abrir ese enlace lleva a «Activá tu acceso», donde el usuario debe elegir personalmente su clave y aceptar la invitación. Eso habilita el acceso a la empresa con `admin@grafoprint-demo.example.invalid`; la cuenta de Plataforma es independiente. El enlace no exige HTTP Basic mientras `STAGING_BASIC_AUTH_ENABLED=false`. El correo sintético no sirve para recibir recuperaciones de contraseña ni notificaciones.

### Primeros maestros en una empresa vacía

Desde Costos → Maquinaria → Nueva máquina, «Nueva planta» permite dar de alta un taller con nombre y código. Al guardarlo queda seleccionado sin perder el resto del formulario; también está disponible en la ficha de la máquina. Si se cancela la máquina, la planta ya guardada permanece disponible. El plan debe incluir maquinaria o centros de costo y el usuario debe tener permiso de gestión.

La biblioteca global se prepara mediante migraciones y ofrece 112 materiales con 720 variantes. Cada empresa elige cuáles instalar; esta preparación no crea stock ni modifica sus materiales. Nunca usar el seed de desarrollo para completar la biblioteca de staging.

La prueba de interfaz dejó «Taller de prueba — Staging» y «Router de prueba — Staging» (borrador inactivo) en la empresa demo.

## Inbox y canal oficial de prueba

El [procedimiento del canal](../../docs/meta-inbox-canal-prueba.md) ya se ejecutó para la empresa demo y su destinatario autorizado. Staging tiene **298 migraciones**; no volver a aplicar seeds ni activar coexistencia como atajo. El lote del 28/09 agrega reservas de carga, responsables/autores, eventos internos, estados y lectura compartida.

API y worker principal usan la configuración de Meta y la misma clave de cifrado; el token se guarda cifrado en la base. Next y el worker PDF no lo necesitan. Renovar el acceso conserva los mensajes, pero los trabajos pendientes de otra generación requieren revisión del operador antes de reintentarlos. Las versiones, comprobaciones reales y límites quedan en [VALIDACION.md](./VALIDACION.md).

### Origen de los pedidos de la aplicación

La aplicación valida el encabezado `Origin` en las escrituras al BFF y en el alta o cierre de sesión. Staging usa `STAGING_WEB_ORIGIN`, ya declarado en `fly.web.toml`; el ensayo Compose usa `http://localhost:3100`. Los clientes de prueba que llamen a esas rutas deben enviar ese origen explícitamente.

Al preparar producción, definir **`WEB_ORIGIN=https://app.grafoprint.com.ar`** en el servidor Next. Sin un origen configurado, las escrituras se rechazan en modo producción. Esta configuración no es un secreto ni debe llevar el prefijo `NEXT_PUBLIC`. Los webhooks entran directamente por la API y no utilizan este mecanismo.


## Control fiscal del worker antes de publicar facturación automática

Ejecutar `FLYCTL_BIN=/ruta/al/flyctl node deploy/verificar-worker-fiscal.mjs staging` cuando exista proveedor automático de homologación en API/worker. El script compara configuración fiscal y cifrado sin revelar secretos. Si el entorno usa exclusivamente proveedor manual, `--permitir-manual` registra explícitamente `arcaValidada: false`: ese recorrido no demuestra que producción tenga las credenciales fiscales necesarias en el worker. No trasladar secretos de producción a staging para obtener un resultado positivo. Antes de habilitar lotes en producción, exigir su control sin esa opción y una consulta ARCA de sólo lectura desde el proceso que realmente factura.
