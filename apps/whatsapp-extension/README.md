# Grafoprint junto a WhatsApp Web

Versión 0.7.2 para Chrome Manifest V3. Detecta el teléfono del chat individual y busca la ficha principal y sus contactos secundarios. Si el número se comparte, hay que elegir una ficha antes de ver sus datos.

- **Cuenta corriente.** El saldo incluye todas las OT emitidas, comprobantes históricos sin OT, notas de crédito y cobros vigentes, incluidos los anticipos. Distingue deuda, cuenta al día y crédito a favor. Puede diferir de la suma de las diez órdenes visibles.
- **Últimas órdenes.** Cada OT emitida con importe informa total, pagado aplicado y pendiente en la moneda de la empresa. Los borradores y las canceladas no generan deuda. Las OT en curso muestran las operaciones terminadas y el porcentaje calculado por el taller.
- **Presupuestos por aprobar.** Desplegá la lista para distinguir la aprobación interna de la respuesta del cliente. Se muestran hasta diez versiones vigentes sin convertir, priorizando las que vencen antes.
- **Crear OT** abre el cotizador en una ventana flotante de Chrome. El cliente seleccionado y el canal WhatsApp quedan fijos. El operador agrega productos y decide si guarda un borrador o emite la OT.
- **Registrar pago** en la ficha abre un cobro general del cliente. El mismo botón dentro de una OT aplica el pago a esa orden y limita el importe al saldo. Para ambos se revisan el monto, el medio y la cuenta de destino antes de confirmar.
- **Nuevo presupuesto** conserva el enlace a otra pestaña con el cliente seleccionado.

## Ventanas de trabajo desde WhatsApp

Al pulsar **Crear OT** o **Registrar pago** se abre una ventana independiente, centrada en el área disponible del monitor y ajustable de tamaño. WhatsApp queda abierto. Para recuperar una ventana que quedó detrás, volvé a pulsar la acción del panel. Mientras haya un formulario en curso, el panel trae esa ventana al frente y conserva lo que escribiste. Para empezar otro, terminá o cancelá el anterior.

Los formularios se cargan dentro de esa ventana de la extensión, fuera de la página de WhatsApp. Usan la sesión y las validaciones de la web de Grafoprint. La extensión no envía solicitudes de escritura ni recibe el formulario, los comprobantes o las credenciales. Comprueba el origen y la ventana de cada aviso de estado. Al guardar vuelve a consultar la ficha. Pulsá **Volver al chat** para cerrar la ventana. Cambiar de conversación o de empresa, o cerrar el panel, descarta el formulario y los cambios sin guardar. Un formulario ya confirmado puede terminar de procesarse aunque se cierre el panel. Si se interrumpe la conexión, actualizá la ficha antes de volver a intentar una operación.

Si pasan 20 segundos sin que la web confirme la apertura, aparece **El formulario no respondió**. Usá **Abrir Grafoprint** para comprobar la sesión en el mismo perfil y después **Volver a intentar**. El reintento abre un formulario nuevo para el mismo cliente y descarta la respuesta anterior. Sólo está disponible antes de que se muestre el formulario. Si persiste el problema, en **Datos para soporte** están la versión y el ID de la extensión. Compartí sólo ese texto para evitar exponer información del cliente.

### Configuración de la web

1. Desplegá la API y la web de esta versión antes de actualizar la extensión. La ruta privada `/panel-whatsapp` valida la sesión, la empresa, el cliente activo, el plan y los permisos. Para un cobro de OT también comprueba la relación de la orden con el cliente y su estado.
2. En el servidor web, configurá `GRAFO_WHATSAPP_EXTENSION_IDS` con los ID autorizados de `chrome://extensions`, separados por comas. La edición de producción 0.7.2 lleva una identidad estable. Las versiones anteriores y la variante de desarrollo pueden cambiar de ID al mover la carpeta. Conservá los ID anteriores durante la transición y mantené la lista específica de cada entorno fuera de Git. El ID identifica un origen para la ventana. La web sigue comprobando sesión, permisos y empresa. Sin configuración la web rechaza la incrustación.
3. La política de seguridad sólo permite ese origen de extensión para el formulario solicitado. No agregues a WhatsApp a la lista de orígenes ni cambies las protecciones del resto de la aplicación. Mantené el permiso de acceso a Grafoprint que se concede al conectar el panel. Si la política de cookies impide recuperar la sesión, el formulario no estará disponible.
4. Verificá que la ventana esté centrada y que dos clics no abran dos formularios. Comprobá con datos ficticios el alta de una OT por WhatsApp, un pago parcial y un cobro general. Verificá la confirmación, la actualización de saldo, el rechazo de operaciones no autorizadas y el cierre al cambiar de chat.

## Panel y marca de Grafoprint

El panel se habilita por pestaña únicamente en `https://web.whatsapp.com/`. Al cambiar a otro sitio se oculta y al volver a la pestaña inicial puede reaparecer con el chat actual. Si el botón está fijado, Chrome deja su ícono en la barra y la extensión lo desactiva fuera de WhatsApp Web. No requiere permiso para leer el historial ni las direcciones de otros sitios.

El encabezado reproduce `src/components/brand/grafoprint-brand.tsx` y usa los colores de `brand-theme.module.css`. El modo claro u oscuro sigue la preferencia del navegador. Los PNG del botón y del administrador de extensiones provienen de `src/app/icon.svg`. La fuente Geist se incluye localmente con [su licencia](assets/OFL.txt).

## Instalar el ZIP de producción en Windows o Mac

1. Terminá o cancelá cualquier OT o cobro que tengas abierto. Descomprimí el ZIP en una carpeta permanente. Conservá la carpeta de la versión anterior durante la prueba.
2. En `chrome://extensions`, desactivá la 0.7.1 si la tenés instalada. Activá **Modo de desarrollador**, elegí **Cargar descomprimida** y seleccioná la carpeta `Grafo-WhatsApp-0.7.2` que contiene `manifest.json`. Esta primera actualización cambia la identidad. Evitá ejecutar las dos versiones a la vez.
3. Abrí Grafoprint y WhatsApp Web en el mismo perfil. Recargá la pestaña de WhatsApp, fijá el ícono nuevo, abrí el panel, pulsá **Conectar con Grafoprint** y autorizá el acceso a la web.
4. Comprobá el cliente del chat. Abrí **Crear OT** y **Registrar pago** y cancelá cada formulario. Para esta comprobación no hace falta emitir ni cobrar.
5. Si necesitás volver a la versión anterior, desactivá la nueva, reactivá la instalación anterior y recargá WhatsApp Web. En futuras actualizaciones que mantengan la misma clave, reemplazá los archivos en la carpeta instalada y usá **Recargar**.

## Paquete de producción sin envíos

Desde la raíz del repositorio, ejecutá `npm --prefix apps/whatsapp-extension run consulta` con las dependencias instaladas. Se genera `build/Grafo-WhatsApp-0.7.2` sin reemplazar instalaciones existentes. Para distribuirlo, comprimí sólo esa carpeta. El panel consulta la sesión y la ficha por GET y abre los formularios privados de `https://app.grafoprint.com.ar`. Excluye los módulos de envío y el permiso de alarmas.

El empaquetador utiliza [la clave pública de distribución](scripts/consulta-publica.pub) para definir `key` en el manifiesto generado. La identidad del ZIP permanece estable entre versiones, perfiles y carpetas mientras se conserve la clave. La huella está cubierta por una prueba para detectar cambios involuntarios. El ZIP no contiene material privado. Una futura publicación en Chrome Web Store deberá verificar la identidad asignada por la tienda y preparar la transición si difiere.

La variante completa conserva su identidad de desarrollo para evitar reemplazar la edición de producción. Los avisos automáticos descritos más abajo sólo aplican a la variante completa.

## Instalar para probar

1. Levantá Grafoprint y su API. Iniciá sesión en Grafoprint **en el mismo perfil de Chrome** donde usás WhatsApp Web.
2. Abrí `chrome://extensions`, activá **Modo de desarrollador** y elegí **Cargar descomprimida**.
3. Seleccioná la carpeta `apps/whatsapp-extension` de este repositorio. No hace falta compilar ni instalar dependencias para usarla.
4. Recargá WhatsApp Web. En el menú de extensiones de Chrome, fijá **Grafoprint · WhatsApp** y pulsá su icono para abrir el panel.
5. En el panel, conectá la URL principal de Grafoprint. En desarrollo: `http://localhost:3000`. En producción: la dirección HTTPS de la app con estos endpoints desplegados. Aceptá el permiso de Chrome para esa dirección.
6. Elegí un chat individual. El panel detecta automáticamente el teléfono aunque WhatsApp muestre un nombre guardado. Al cambiar de chat se actualizan el contacto y las órdenes, sin pulsar botones ni abrir la información del contacto.

El panel usa la posición que Chrome tenga configurada para sus paneles laterales. Si aparece a la izquierda, cambiá la posición a la derecha en la configuración de apariencia de Chrome.

Al actualizar el código, pulsá **Recargar** en la tarjeta de la extensión y recargá WhatsApp Web. El usuario debe cargar la extensión manualmente: la automatización disponible no tiene acceso a la página de extensiones de Chrome.

## Avisos automáticos por WhatsApp Web

En Configurar conexión → Avisos automáticos de órdenes, **Activar en este equipo** asigna este perfil de Chrome como emisor de los avisos nuevos de orden recibida, lista para retirar (con o sin saldo) y cambio de entrega. Después no requiere hacer clic ni mantener abierto el sidebar. El usuario necesita una sesión de administrador de Grafoprint, el permiso `configuracion.gestionar`, Chrome abierto, WhatsApp autenticado y el equipo despierto.

Se revisa la cola cada minuto y se procesan hasta tres avisos por recorrido. Conserva los horarios de cortesía, días de atención, pausa global y rechazo del cliente. Los textos se resuelven con los datos de la orden y se guardan en la cola; las variantes con QR usan la versión de texto con enlace, sin prometer una imagen adjunta.

Cada aviso conserva su canal desde que se encola. Los anteriores continúan por WATI; los nuevos seleccionados salen por la extensión. Los otros eventos del catálogo conservan WATI. **Pausar envíos** deja los avisos Web en cola; **Volver a WATI para avisos nuevos** cambia sólo los próximos avisos. Ningún corte cambia automáticamente de proveedor.

La API reserva cada trabajo de forma atómica y sólo permite iniciarlo una vez. Si Chrome se cierra antes de iniciar, la reserva vence y se recupera; si el corte ocurre durante el envío, queda `web_incierta` y no se reenvía automáticamente. Una confirmación HTTP perdida se reintenta sin mandar de nuevo el mensaje. La confirmación de WhatsApp indica aceptación por el servidor, no lectura por el destinatario.

El emisor queda vinculado a empresa, dispositivo y número de WhatsApp. Cambiar de empresa o cuenta detiene el envío. Una pausa corta los próximos inicios; un envío ya iniciado puede terminar. El estado y los últimos intentos se ven en la misma sección.

El adaptador de envío utiliza **WA-JS 4.6.0**, empaquetado localmente en `vendor/`, con licencia Apache-2.0 y avisos de terceros incluidos. No descarga código remoto. Es una integración no oficial: cambios de WhatsApp pueden romperla y el uso automatizado puede estar sujeto a restricciones de la plataforma. No sustituye la disponibilidad de un servicio en un servidor.

Para regenerar el bundle reproducible: `npm ci` y `npm run vendor`. El lockfile fija la versión e integridad. Referencias: [WA-JS sendTextMessage](https://wppconnect.io/wa-js/functions/chat.sendTextMessage.html), [licencia](vendor/WA-JS-LICENSE), [condiciones de WhatsApp](https://www.whatsapp.com/legal/terms-of-service).

La migración `20260905010000_whatsapp_web_automaticos` agrega configuración y campos de cola sin activar ni migrar avisos existentes. Las rutas bajo `/api/backend/chrome-whatsapp/automaticos` requieren administrador: `GET estado`, `PUT configuracion`, `POST prueba` (sólo al número emisor), `POST reservar`, `POST :id/iniciar` y `POST :id/resultado`.

## Alcance y límites

- Los formularios requieren confirmación manual. Los avisos automáticos se activan por separado para un administrador y envían únicamente notificaciones de órdenes generadas por Grafoprint.
- Lee la identidad del chat activo y la equivalencia local entre LID y teléfono. Si WhatsApp todavía no expone esa equivalencia, reintenta automáticamente y ofrece el ingreso manual como alternativa después de ocho segundos. Nunca interpreta los dígitos de un LID como un teléfono.
- Los grupos no se vinculan con clientes. No se usa el nombre como criterio de búsqueda ni se elige automáticamente entre varias fichas con el mismo teléfono.
- El teléfono manual dura sólo mientras permanece seleccionado ese chat. Cambiar de conversación, pestaña o conexión limpia el resultado; las respuestas atrasadas se descartan.
- Se muestran hasta tres ítems principales por orden como descripción. El enlace abre todos los detalles en Grafoprint. Las órdenes sin fecha muestran «Sin fecha acordada».
- Usa la normalización de teléfonos existente en Grafoprint (`aE164`), incluida su convención móvil para números argentinos. Un sufijo de seis cifras reduce candidatos SQL, pero la coincidencia se verifica por el número normalizado **completo**.
- Las órdenes incluyen borradores y canceladas con su estado explícito; se ordenan por fecha de creación descendente.

## Sesión, permisos y datos

El adaptador `src/whatsapp-active-chat.js` se ejecuta bajo demanda con `chrome.scripting.executeScript` en el contexto `MAIN` de WhatsApp y sólo devuelve identificador, nombre, teléfono y tipo del chat activo. No abre paneles, hace clics, solicita números a otros usuarios ni dispara consultas de red. Chrome devuelve el resultado por su canal de extensión, sin depender de eventos `window.postMessage` de la página. La solicitud se restringe al documento original y al marco principal de WhatsApp. `src/content.js` recibe cada respuesta con un identificador de solicitud y verifica que siga correspondiendo al chat actual antes de avisar al panel. Dos muestras estables evitan tomar el estado transitorio de un cambio de chat; los chats con el mismo nombre se distinguen por su identificador.

El adaptador de lectura consulta los módulos internos `WAWebChatCollection` y `WAWebApiContact`, con los contratos documentados por [WA-JS para el chat activo](https://github.com/wppconnect-team/wa-js/blob/main/src/chat/functions/getActiveChat.ts), [las colecciones](https://github.com/wppconnect-team/wa-js/blob/main/src/whatsapp/stores.ts) y [la caché LID/teléfono](https://github.com/wppconnect-team/wa-js/blob/main/src/whatsapp/misc/LidPnCache.ts). Es una integración local, sin dependencia de WA-JS ni código remoto; estos módulos no son una API oficial estable de WhatsApp y pueden requerir adaptar el código si WhatsApp cambia. El encabezado visible se verifica mediante `src/whatsapp-dom.js`.

La extensión pide acceso fijo únicamente a WhatsApp Web. El acceso al servidor de Grafoprint es opcional y se solicita al conectar una dirección. Chrome concede permisos de host sin distinguir puertos; la extensión consulta sólo el origen exacto configurado. Desconectar o cambiar de host retira el permiso anterior.

Las consultas de la extensión usan `GET`. Las escrituras del formulario las realiza la web en su propio origen. La configuración y la cola de avisos de la variante completa usan `PUT` y `POST`. Todas pasan por el BFF de Grafoprint, con cookies y sin caché. El BFF lee la cookie httpOnly existente y reenvía la autenticación al API. La extensión no accede al JWT ni guarda contraseñas o contenido de mensajes. En `chrome.storage.local` guarda la URL de Grafoprint, la vinculación del emisor y el estado del proceso; si se pierde una confirmación HTTP, conserva temporalmente el identificador, el token de reserva y el resultado de ese intento para confirmarlo sin reenviar. Los datos de clientes quedan en la memoria del panel, aislados de la página de WhatsApp.

La API comprueba la empresa y los permisos efectivos de la sesión. Requiere `whatsapp_web` y `crm.clientes.ver`. Los importes de cuenta corriente y OT se entregan con `administracion.cobrar.ver` y la función `cuentas_cobrar`. El progreso requiere acceso a órdenes y permiso del tablero o de órdenes comerciales. Los presupuestos requieren `comercial.presupuestos.ver` y la función `presupuestos`. Crear requiere la gestión del documento, las funciones correspondientes y una empresa operativa. La ficha no recibe márgenes ni enlaces públicos. Para registrar pagos se exige permiso de cobro. El pago general requiere la función de cobros y una OT pendiente puede conservar el derecho de cobro que tenía al emitirse.

Se revalida la sesión mientras el panel está visible cada 30 segundos, además de cada consulta. Al cerrar sesión o perder permisos, desaparecen los resultados en la siguiente revalidación. Si hay bloqueo de cookies de terceros, Chrome puede impedir usar la sesión desde la extensión: verificá la sesión, el perfil y la configuración del sitio; esta versión no cambia las políticas de cookies ni incorpora otro método de autenticación.

El panel consulta estos recursos de Grafoprint.

- `GET /api/backend/chrome-whatsapp/sesion`
- `GET /api/backend/chrome-whatsapp/contexto?telefono=%2B5492966123456`
- `GET /api/backend/chrome-whatsapp/contexto?telefono=...&clienteId=<uuid>` para elegir entre coincidencias.

## Desarrollo y verificación

```sh
npm --prefix apps/whatsapp-extension ci
npm --prefix apps/whatsapp-extension test
npm --prefix apps/api test -- --runInBand whatsapp-contexto.service.spec.ts integraciones/__tests__/telefono.spec.ts
```

El test `whatsapp-contexto.integration.spec.ts` requiere PostgreSQL local con las migraciones aplicadas y `TEST_DATABASE_URL` apuntando a una base exclusiva terminada en `_test`. Contrasta el saldo del panel con la cuenta corriente de una empresa ficticia.

Los tests de la extensión usan DOM y módulos de prueba. Verifican detección automática sin clics, equivalencias LID, chats homónimos, recuperación tras carga demorada, rechazo de respuestas viejas, permisos, enlaces y renderizado como texto. Los del backend cubren normalización, contactos secundarios, coincidencias ambiguas, aislamiento del tenant en las consultas y permisos. No modifican datos reales.

`tests/preview.html` permite revisar las tarjetas con datos ficticios desde un servidor estático. No conecta con WhatsApp ni Grafoprint y no forma parte del flujo normal de la extensión. La prueba completa de cookies y panel nativo requiere cargarla manualmente en Chrome.

Referencias oficiales: [Scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting), [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel), [content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts), [solicitudes entre orígenes](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests), [cookies de extensiones](https://developer.chrome.com/docs/extensions/develop/concepts/storage-and-cookies).
