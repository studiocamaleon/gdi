import { installAutomaticos } from "./automaticos.js";
import { readWhatsAppActiveChat } from "./whatsapp-active-chat.js";

const isWhatsApp = (url) => {
  try {
    const page = new URL(url);
    return page.protocol === "https:" && page.host === "web.whatsapp.com";
  } catch {
    return false;
  }
};
const notify = (tabId, windowId) =>
  chrome.runtime
    .sendMessage({ type: "grafo:context-invalidated", tabId, windowId })
    .catch(() => {});
// Sin un panel predeterminado, Chrome oculta la ficha al salir de la pestaña.
async function configure(tabId, url) {
  const enabled = isWhatsApp(url);
  await Promise.all([
    chrome.sidePanel.setOptions(
      enabled ? { tabId, path: "sidepanel.html", enabled } : { tabId, enabled },
    ),
    enabled ? chrome.action.enable(tabId) : chrome.action.disable(tabId),
  ]);
}
async function configureOpenTabs() {
  const tabs = await chrome.tabs.query({});
  // Una pestaña que se cierre durante la consulta no debe afectar al resto.
  await Promise.allSettled(tabs.map((tab) => configure(tab.id, tab.url)));
}
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
chrome.runtime.onInstalled.addListener(configureOpenTabs);
chrome.runtime.onStartup.addListener(configureOpenTabs);
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (tab.active && (change.url || change.status === "loading"))
    notify(tabId, tab.windowId);
  // Sin permiso para el sitio de destino, Chrome omite la URL al navegar.
  if (change.url || change.status === "loading" || change.status === "complete")
    return configure(tabId, tab.url).catch(() => {});
});
chrome.tabs.onActivated.addListener(({ tabId, windowId }) =>
  notify(tabId, windowId),
);
chrome.tabs.onRemoved.addListener((tabId, info) =>
  notify(tabId, info.windowId),
);
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type === "grafo:read-active-chat") {
    if (
      sender.frameId !== 0 ||
      !isWhatsApp(sender.url) ||
      !sender.tab ||
      typeof sender.documentId !== "string" ||
      typeof message.requestId !== "string" ||
      !/^[a-zA-Z0-9:-]{1,100}$/.test(message.requestId)
    )
      return;
    // Chrome devuelve el resultado directamente al contexto de la extensión.
    // Fijar documentId impide leer otra página si hubo una navegación.
    chrome.scripting
      .executeScript({
        target: { tabId: sender.tab.id, documentIds: [sender.documentId] },
        world: "MAIN",
        func: readWhatsAppActiveChat,
      })
      .then(
        (results) =>
          respond({
            requestId: message.requestId,
            result: results[0]?.result || {
              status: "unavailable",
              reason: "injection",
            },
          }),
        () =>
          respond({
            requestId: message.requestId,
            result: { status: "unavailable", reason: "injection" },
          }),
      );
    return true;
  }
  if (
    message.type === "grafo:chat-changed" &&
    sender.frameId === 0 &&
    isWhatsApp(sender.url) &&
    sender.tab
  ) {
    if (sender.tab.active) notify(sender.tab.id, sender.tab.windowId);
    return;
  }
  if (sender.url !== chrome.runtime.getURL("sidepanel.html") || sender.tab)
    return;
  const incoming = message.type === "grafo:read-incoming";
  if (
    (!incoming && message.type !== "grafo:context") ||
    !Number.isInteger(message.windowId)
  )
    return;
  (async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      windowId: message.windowId,
    });
    if (incoming) {
      if (
        !tab ||
        tab.id !== message.tabId ||
        !isWhatsApp(tab.url) ||
        typeof message.key !== "string" ||
        !message.key
      )
        return null;
      return chrome.tabs.sendMessage(
        tab.id,
        {
          type: "grafo:read-incoming",
          key: message.key,
        },
        { frameId: 0 },
      );
    }
    if (!tab || !isWhatsApp(tab.url)) return { tabId: null, chat: null };
    try {
      const chat = await chrome.tabs.sendMessage(
        tab.id,
        { type: "grafo:read-chat" },
        { frameId: 0 },
      );
      return { tabId: tab.id, chat };
    } catch {
      return { tabId: tab.id, chat: null, reload: true };
    }
  })().then(respond, () =>
    respond(incoming ? null : { tabId: null, chat: null }),
  );
  return true;
});

installAutomaticos();
