// El panel no recibe credenciales, importes ni contenido del formulario.
// Grafoprint mantiene la sesión, la validación y la confirmación de cada operación.
export function installForm(refresh) {
  const dialog = document.getElementById("operation");
  const close = document.getElementById("operation-close");
  const message = document.getElementById("operation-status");
  const body = document.getElementById("operation-body");
  let current, timer;

  function discard() {
    clearTimeout(timer);
    current = null;
    body.replaceChildren();
    if (dialog.open) dialog.close();
  }

  function requestClose() {
    if (!current || current.busy) return;
    if (
      current.ready &&
      !current.done &&
      !window.confirm(
        "¿Cerrar el formulario? Se perderán los cambios sin guardar.",
      )
    )
      return;
    discard();
  }

  close.addEventListener("click", requestClose);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    requestClose();
  });

  window.addEventListener("message", (event) => {
    if (
      !current ||
      event.origin !== current.origin ||
      !current.frame.contentWindow ||
      event.source !== current.frame.contentWindow ||
      event.data?.tipo !== "grafoprint:formulario"
    )
      return;
    const estado = event.data.estado;
    if (current.done) {
      if (estado === "cerrar") requestClose();
      return;
    }
    if (estado === "listo" && !current.ready) {
      clearTimeout(timer);
      current.ready = true;
      message.hidden = true;
      current.frame.hidden = false;
      current.frame.focus();
    } else if (
      current.ready &&
      (estado === "guardando" || estado === "libre")
    ) {
      close.disabled = current.busy = estado === "guardando";
      message.textContent = "Guardando…";
      message.hidden = !current.busy;
    } else if (current.ready && estado === "guardado") {
      current.done = true;
      close.disabled = current.busy = false;
      message.hidden = true;
      refresh();
    } else if (current.ready && estado === "cancelar") requestClose();
  });

  function open(origin, data, accion, orden) {
    if (
      current ||
      document.hidden ||
      !data.cliente?.activo ||
      !data.empresa?.id
    )
      return;
    const query = new URLSearchParams({
      extensionId: chrome.runtime.id,
      empresaId: data.empresa.id,
      clienteId: data.cliente.id,
      accion,
    });
    if (orden) query.set("ordenId", orden.id);
    const title = accion === "orden" ? "Crear OT · WhatsApp" : "Registrar pago";
    document.getElementById("operation-title").textContent = title;
    document.getElementById("operation-client").textContent =
      data.cliente.nombre + (orden ? " · " + orden.numero : "");
    message.textContent = "Cargando el formulario de Grafoprint…";
    message.hidden = false;
    close.disabled = false;
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.hidden = true;
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute(
      "sandbox",
      "allow-forms allow-scripts allow-same-origin allow-modals",
    );
    frame.src = origin + "/panel-whatsapp?" + query;
    current = {
      frame,
      origin,
      clientId: data.cliente.id,
      companyId: data.empresa.id,
      accion,
      orderId: orden?.id,
    };
    body.replaceChildren(frame);
    dialog.showModal();
    timer = setTimeout(() => {
      message.textContent =
        "No se pudo abrir el formulario. Revisá la sesión de Grafoprint y que esta extensión esté habilitada.";
    }, 20000);
  }

  function check(data) {
    if (!current) return;
    if (
      current.companyId !== data.empresa.id ||
      current.clientId !== data.cliente?.id ||
      !data.cliente.activo ||
      !data.permisos.clientes
    )
      return discard();
    if (current.done || current.busy) return;
    const allowed =
      current.accion === "orden"
        ? data.permisos.crearOrden
        : current.orderId
          ? data.ordenes?.some(
              (o) => o.id === current.orderId && o.registrarPago,
            )
          : data.permisos.registrarPago;
    if (!allowed) discard();
  }

  return { open, discard, check, active: () => !!current };
}
