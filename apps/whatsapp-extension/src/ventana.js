import { grafoOrigin, permissionPattern } from "./model.js";

// Sólo la extensión abre esta página. La ficha y las credenciales permanecen
// en Grafoprint y el panel sólo recibe avisos de estado.
export function startWindow() {
  const key = location.hash.slice(1);
  if (!key || window.top !== window) return window.close();
  const port = chrome.runtime.connect({ name: "formulario:" + key });
  const by = (id) => document.getElementById("operation-" + id);
  const close = by("close");
  const message = by("status");
  let frame,
    origin,
    ready = false,
    busy = false,
    done = false,
    closed = false;
  let timer = setTimeout(finish, 15000);

  function finish() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    frame?.remove();
    window.close();
  }
  function requestClose() {
    if (busy) return;
    if (
      ready &&
      !done &&
      !window.confirm(
        "¿Cerrar el formulario? Se perderán los cambios sin guardar.",
      )
    )
      return;
    finish();
  }
  close.addEventListener("click", requestClose);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") requestClose();
  });
  window.addEventListener("beforeunload", (e) => {
    if (!closed && ready && !done) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  port.onDisconnect.addListener(finish);

  window.addEventListener("message", (event) => {
    if (
      closed ||
      !frame?.contentWindow ||
      event.origin !== origin ||
      event.source !== frame.contentWindow ||
      event.data?.tipo !== "grafoprint:formulario"
    )
      return;
    const estado = event.data.estado;
    if (done) {
      if (estado === "cerrar") finish();
      return;
    }
    if (estado === "listo" && !ready) {
      clearTimeout(timer);
      ready = true;
      message.hidden = true;
      frame.hidden = false;
      frame.focus();
    } else if (ready && (estado === "guardando" || estado === "libre")) {
      close.disabled = busy = estado === "guardando";
      message.textContent = "Guardando…";
      message.hidden = !busy;
      port.postMessage(estado);
    } else if (ready && estado === "guardado") {
      done = true;
      close.disabled = busy = false;
      message.hidden = true;
      port.postMessage(estado);
    } else if (ready && estado === "cancelar") requestClose();
  });

  port.onMessage.addListener(async (data) => {
    if (closed || origin) return;
    try {
      origin = grafoOrigin(data.origin);
      if (
        !["orden", "pago"].includes(data.accion) ||
        !(await chrome.permissions.contains({
          origins: [permissionPattern(origin)],
        }))
      )
        return finish();
      if (closed) return;
      const query = new URLSearchParams({
        extensionId: chrome.runtime.id,
        empresaId: data.empresaId,
        clienteId: data.clienteId,
        accion: data.accion,
      });
      if (data.ordenId) query.set("ordenId", data.ordenId);
      const title =
        data.accion === "orden" ? "Crear OT · WhatsApp" : "Registrar pago";
      document.title = title + " · Grafoprint";
      by("title").textContent = title;
      by("client").textContent =
        data.cliente + (data.numero ? " · " + data.numero : "");
      frame = document.createElement("iframe");
      frame.title = title;
      frame.hidden = true;
      frame.referrerPolicy = "no-referrer";
      frame.setAttribute(
        "sandbox",
        "allow-forms allow-scripts allow-same-origin allow-modals",
      );
      frame.src = origin + "/panel-whatsapp?" + query;
      by("body").replaceChildren(frame);
      clearTimeout(timer);
      timer = setTimeout(() => {
        message.textContent =
          "No se pudo abrir el formulario. Revisá la sesión de Grafoprint y que esta extensión esté habilitada.";
      }, 20000);
    } catch {
      finish();
    }
  });
}
