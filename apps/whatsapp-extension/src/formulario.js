// Las coordenadas de Chrome y las del área útil están expresadas en píxeles CSS.
// En un segundo monitor, el origen puede ser negativo.
export function popupBounds(accion, screen) {
  const { availLeft = 0, availTop = 0, availWidth, availHeight } = screen;
  const width = Math.min(
    accion === "orden" ? 1280 : 1100,
    Math.round(availWidth * 0.92),
  );
  const height = Math.min(
    accion === "orden" ? 940 : 880,
    Math.round(availHeight * 0.93),
  );
  return {
    width,
    height,
    left: availLeft + Math.round((availWidth - width) / 2),
    top: availTop + Math.round((availHeight - height) / 2),
  };
}

export function installForm(refresh, reportError) {
  let current;

  function discard() {
    if (!current) return;
    const previous = current;
    current = null;
    clearTimeout(previous.timer);
    chrome.runtime.onConnect.removeListener(previous.connect);
    // Sólo la página propia del formulario se cierra al perder el canal.
    // Nunca cerrar por ID una ventana que el usuario pudo reutilizar.
    previous.port?.disconnect();
  }

  function fail(request) {
    if (current !== request) return;
    discard();
    reportError("No pudimos abrir la ventana de Grafoprint. Volvé a intentar.");
  }

  async function open(origin, data, accion, orden) {
    if (document.hidden || !data.cliente?.activo || !data.empresa?.id) return;
    if (current?.done) discard();
    if (current) {
      const pending = current;
      try {
        const popup = await pending.created;
        if (current === pending)
          await chrome.windows.update(popup.id, { focused: true });
      } catch {
        fail(pending);
      }
      return;
    }
    const key = crypto.randomUUID();
    const url = chrome.runtime.getURL("formulario.html");
    const request = {
      companyId: data.empresa.id,
      clientId: data.cliente.id,
      orderId: orden?.id,
      accion,
      async connect(port) {
        if (
          port.name !== "formulario:" + key ||
          port.sender?.id !== chrome.runtime.id ||
          port.sender.url?.split("#")[0] !== url ||
          port.sender.frameId !== 0
        )
          return;
        try {
          const popup = await request.created;
          if (
            current !== request ||
            request.port ||
            port.sender.tab?.windowId !== popup.id
          )
            return;
          request.port = port;
          clearTimeout(request.timer);
          chrome.runtime.onConnect.removeListener(request.connect);
          port.onDisconnect.addListener(() => {
            if (current !== request) return;
            const interrupted = request.busy;
            discard();
            if (interrupted) refresh();
          });
          port.onMessage.addListener((estado) => {
            if (current !== request || request.done) return;
            if (estado === "guardando" || estado === "libre")
              request.busy = estado === "guardando";
            if (estado === "guardado") {
              request.done = true;
              request.busy = false;
              refresh();
            }
          });
          // La URL de la ventana no contiene datos del cliente ni del chat.
          port.postMessage({
            origin,
            accion,
            empresaId: request.companyId,
            clienteId: request.clientId,
            ordenId: request.orderId,
            cliente: data.cliente.nombre,
            numero: orden?.numero,
          });
        } catch {
          fail(request);
        }
      },
    };
    current = request;
    chrome.runtime.onConnect.addListener(request.connect);
    request.timer = setTimeout(() => fail(request), 15000);
    try {
      request.created = chrome.windows.create({
        url: url + "#" + key,
        type: "popup",
        focused: true,
        ...popupBounds(accion, window.screen),
      });
      const popup = await request.created;
      if (!Number.isInteger(popup?.id)) fail(request);
    } catch {
      fail(request);
    }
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
