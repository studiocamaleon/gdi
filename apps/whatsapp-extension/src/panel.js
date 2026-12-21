import { installForm } from "./formulario.js";
import { installAutomaticosPanel } from "./automaticos-panel.js";
import {
  grafoOrigin,
  permissionPattern,
  phoneInput,
  LatestRequest,
} from "./model.js";
import { element, link, renderResults } from "./render.js";

const $ = (id) => document.getElementById(id);
const requests = new LatestRequest();
const form = installForm(
  () => syncContext(true).catch(handleError),
  (text) => notice(text, true),
);
// El paquete de producción sólo consulta la ficha. Los formularios operan en el origen de Grafoprint.
const fixedOrigin = $("origin").hasAttribute("readonly")
  ? grafoOrigin($("origin").value)
  : "";
function storedOrigin(value) {
  if (!value || (fixedOrigin && value !== fixedOrigin)) return "";
  try {
    return grafoOrigin(value);
  } catch {
    return "";
  }
}
let origin = "",
  context = null,
  contextIdentity = "",
  manualPhone = "",
  selectedClient = "";
let windowId,
  syncVersion = 0,
  connecting = false,
  poll,
  lastCompany = null,
  sessionVersion = 0;

function notice(text = "", error = false) {
  $("notice").textContent = text;
  $("notice").className = `notice${error ? " error" : ""}`;
}
function clearResults(keepForm = false) {
  if (!keepForm) form.discard();
  sessionVersion += 1;
  requests.invalidate();
  $("results").replaceChildren();
  $("actions").replaceChildren();
  $("company").hidden = true;
}
function settings(open) {
  $("settings").hidden = !open;
  $("settings-toggle").setAttribute("aria-expanded", String(open));
}
function button(text, callback) {
  const node = element("button", text, "secondary");
  node.addEventListener("click", callback);
  return node;
}
class ConnectionError extends Error {}

function handleError(error) {
  // Una demora al actualizar la ficha no debe destruir un formulario en curso.
  // Una sesión revocada o un cambio de identidad sí lo invalidan.
  if (form.active() && error instanceof ConnectionError) {
    notice(error.message, true);
    return;
  }
  clearResults();
  notice(error.message, true);
  if (origin) {
    $("actions").append(
      link(origin, "/", "Abrir Grafoprint e iniciar sesión ↗"),
      button("Reintentar", () => syncContext(true)),
    );
  }
}
async function api(path, signal) {
  const base = origin;
  if (
    fixedOrigin &&
    (base !== fixedOrigin ||
      !(path === "sesion" || path.startsWith("contexto?")))
  )
    throw new Error(
      "La versión de consulta sólo admite el panel de Grafoprint.",
    );
  if (
    !(await chrome.permissions.contains({ origins: [permissionPattern(base)] }))
  ) {
    throw new Error(
      "Falta autorizar esta dirección. Abrí la configuración del panel y presioná Conectar.",
    );
  }
  signal?.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(
    () =>
      controller.abort(
        new Error("Grafoprint tardó demasiado en responder. Volvé a intentar."),
      ),
    15000,
  );
  let response;
  try {
    response = await fetch(`${base}/api/backend/chrome-whatsapp/${path}`, {
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ConnectionError(
      controller.signal.aborted
        ? "Grafoprint tardó demasiado en responder. Volvé a intentar."
        : "No se pudo conectar con Grafoprint. Revisá la dirección y que la app esté funcionando.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
  if (response.status === 401)
    throw new Error(
      "Iniciá sesión en Grafoprint desde este perfil de Chrome y volvé a intentar.",
    );
  if (response.status === 403)
    throw new Error(
      "Tu usuario no tiene permiso para consultar estos datos de Grafoprint.",
    );
  if (response.status === 429)
    throw new ConnectionError(
      "Grafoprint recibió demasiadas consultas. Esperá un minuto y volvé a intentar.",
    );
  if (response.status >= 500)
    throw new ConnectionError(
      "Grafoprint no pudo actualizar la ficha. Volvé a intentar.",
    );
  if (response.status === 404 && selectedClient) selectedClient = "";
  if (!response.ok)
    throw new Error(
      response.status === 400
        ? "El teléfono no es válido. Revisá el código de país y de área."
        : "No pudimos consultar Grafoprint. Comprobá que la app y su API estén disponibles.",
    );
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error(
      "La dirección no responde como Grafoprint. Revisá la conexión.",
    );
  return response.json();
}
function company(data) {
  lastCompany = data.empresa.id;
  $("company").textContent = data.empresa.nombre;
  $("company").hidden = false;
}
async function load() {
  const quotesOpen = $("results").querySelector(".quotes")?.open;
  const previousCompany = lastCompany;
  clearResults(true);
  if (!origin) {
    settings(true);
    notice("Conectá Grafoprint para consultar tus clientes.");
    return;
  }
  const phone = manualPhone || context?.chat?.phone;
  if (!phone || context?.chat?.group) {
    form.discard();
    await requests.run(
      (signal) => api("sesion", signal),
      (data) => {
        company(data);
        if (!data.permisos.clientes) {
          notice("Tu usuario no tiene permiso para consultar clientes.", true);
          return;
        }
        if (!context?.tabId)
          notice(
            "Abrí WhatsApp Web en esta ventana para consultar el chat actual.",
          );
        else if (context.reload)
          notice("Recargá WhatsApp Web para activar la extensión.");
        else if (!context.chat)
          notice("Elegí una conversación individual en WhatsApp.");
        else if (context.chat.group)
          notice(
            "Los grupos no se vinculan con fichas de clientes. Abrí un chat individual.",
          );
        else if (context.chat.detection === "unavailable")
          notice(
            "WhatsApp todavía no expone el teléfono de este chat. Seguimos intentando detectarlo automáticamente.",
          );
        else notice("Detectando el teléfono del chat automáticamente…");
      },
      handleError,
    );
    return;
  }
  notice("Consultando la ficha del cliente…");
  const params = new URLSearchParams({ telefono: phone });
  if (selectedClient) params.set("clienteId", selectedClient);
  await requests.run(
    (signal) => api(`contexto?${params}`, signal),
    (data) => {
      company(data);
      form.check(data);
      notice();
      renderResults($("results"), data, origin, {
        openForm: (accion, orden) => {
          if (
            !context?.chat?.key ||
            context.chat.group ||
            document.hidden ||
            lastCompany !== data.empresa.id
          )
            return;
          form.open(origin, data, accion, orden);
        },
        selectClient: (id) => {
          selectedClient = id;
          load();
        },
        refresh: () => syncContext(true),
      });
      const quotes = $("results").querySelector(".quotes");
      if (quotesOpen && previousCompany === data.empresa.id && quotes)
        quotes.open = true;
    },
    handleError,
  );
}
async function syncContext(force = false) {
  if (connecting || document.hidden) return;
  const version = ++syncVersion;
  const next = await chrome.runtime.sendMessage({
    type: "grafo:context",
    windowId,
  });
  if (version !== syncVersion) return;
  const identity = `${next?.tabId || ""}:${next?.chat?.key || ""}`;
  const changed = identity !== contextIdentity;
  const phoneChanged =
    next?.chat?.phone !== context?.chat?.phone ||
    next?.chat?.group !== context?.chat?.group;
  const detectionChanged = next?.chat?.detection !== context?.chat?.detection;
  context = next;
  $("detection-diagnostic").textContent =
    next?.chat?.diagnostic || "Esperando un chat.";
  if (changed) {
    clearResults();
    contextIdentity = identity;
    manualPhone = "";
    selectedClient = "";
    lastCompany = null;
    $("phone").value = "";
    $("manual-details").open = false;
  }
  if (phoneChanged) {
    form.discard();
    selectedClient = "";
    manualPhone = "";
  }
  $("chat").hidden = !next?.chat;
  $("chat-name").textContent = next?.chat?.name || "";
  $("chat-phone").textContent = manualPhone
    ? `${manualPhone} · Ingresado manualmente`
    : next?.chat?.phone ||
      (next?.chat?.group
        ? "Conversación grupal"
        : next?.chat?.detection === "unavailable"
          ? "Teléfono no disponible"
          : "Detectando teléfono…");
  $("manual-details").hidden =
    !next?.chat || next.chat.group || next.chat.detection !== "unavailable";
  if (changed || phoneChanged || detectionChanged || force) await load();
}
$("settings-toggle").addEventListener("click", () =>
  settings($("settings").hidden),
);
$("connection-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  let next;
  try {
    next = fixedOrigin || grafoOrigin($("origin").value);
  } catch (error) {
    notice(error.message, true);
    return;
  }
  // Solicitar el host debe ocurrir dentro del gesto del usuario.
  const permission = chrome.permissions.request({
    origins: [permissionPattern(next)],
  });
  connecting = true;
  syncVersion += 1;
  clearResults();
  $("connect").disabled = true;
  let connected = false;
  try {
    if (!(await permission))
      throw new Error(
        "Chrome necesita acceso a esa dirección para conectar Grafoprint.",
      );
    const previousOrigin = origin;
    origin = next;
    selectedClient = "";
    lastCompany = null;
    await chrome.storage.local.set({ grafoOrigin: origin });
    if (
      previousOrigin &&
      permissionPattern(previousOrigin) !== permissionPattern(origin)
    ) {
      await chrome.permissions.remove({
        origins: [permissionPattern(previousOrigin)],
      });
    }
    $("disconnect").hidden = false;
    settings(false);
    connected = true;
  } catch (error) {
    handleError(error);
  } finally {
    connecting = false;
    $("connect").disabled = false;
  }
  if (connected) await syncContext(true);
});
$("disconnect").addEventListener("click", async () => {
  connecting = true;
  syncVersion += 1;
  const previousOrigin = origin;
  origin = "";
  lastCompany = null;
  selectedClient = "";
  manualPhone = "";
  clearResults();
  await chrome.storage.local.remove("grafoOrigin");
  if (previousOrigin)
    await chrome.permissions.remove({
      origins: [permissionPattern(previousOrigin)],
    });
  $("disconnect").hidden = true;
  connecting = false;
  notice("Grafoprint está desconectado.");
});
$("phone-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!context?.chat || context.chat.group) return;
  try {
    manualPhone = phoneInput($("phone").value);
    form.discard();
    selectedClient = "";
    $("chat-phone").textContent = `${manualPhone} · Ingresado manualmente`;
    load();
  } catch (error) {
    notice(error.message, true);
  }
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (
    sender.id !== chrome.runtime.id ||
    message.type !== "grafo:context-invalidated" ||
    message.windowId !== windowId
  )
    return;
  // Cerrar una pestaña de fondo no debe descartar la OT que se está editando.
  if (message.removed && context?.tabId !== message.tabId) return;
  // Ocultar de inmediato, antes de consultar cuál es el chat de la pestaña.
  clearResults();
  syncContext(true).catch(handleError);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.grafoOrigin || connecting) return;
  clearResults();
  origin = storedOrigin(changes.grafoOrigin.newValue);
  selectedClient = "";
  lastCompany = null;
  $("origin").value = fixedOrigin || origin;
  syncContext(true).catch(handleError);
});
chrome.permissions.onRemoved.addListener(() => {
  clearResults();
  if (!connecting) syncContext(true).catch(handleError);
});
document.addEventListener("visibilitychange", () => {
  // La ventana de trabajo puede cubrir por completo el panel. Sólo se descarta
  // al cambiar el chat, cerrar el panel o perder la sesión o el permiso.
  clearResults(true);
  syncVersion += 1;
  if (!document.hidden) syncContext(true).catch(handleError);
});
async function start() {
  windowId = (await chrome.windows.getCurrent()).id;
  const saved = await chrome.storage.local.get("grafoOrigin");
  origin = storedOrigin(saved.grafoOrigin);
  $("origin").value = fixedOrigin || origin || "http://localhost:3000";
  $("disconnect").hidden = !origin;
  await syncContext(true);
  // Revalidar sesión y empresa detecta logout, cambio de empresa o permisos.
  poll = setInterval(async () => {
    if ((document.hidden && !form.active()) || connecting || !origin) return;
    const version = sessionVersion;
    try {
      const session = await api("sesion");
      if (version !== sessionVersion) return;
      if (lastCompany && session.empresa.id !== lastCompany) {
        form.discard();
        selectedClient = "";
      }
      if (!session.permisos.clientes) form.discard();
      await syncContext(!form.active());
    } catch (error) {
      if (version === sessionVersion) handleError(error);
    }
  }, 30000);
}
window.addEventListener("pagehide", () => {
  form.discard();
  clearInterval(poll);
  requests.invalidate();
});
start().catch(handleError);

installAutomaticosPanel();
