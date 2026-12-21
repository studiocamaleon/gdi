import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { readWhatsAppActiveChat } from "../src/whatsapp-active-chat.js";

const source = (
  await readFile(new URL("../src/background.js", import.meta.url), "utf8")
).replace(/^import .*;\n/gm, "");

function background(execute, tabs = []) {
  let listener;
  const calls = [];
  const events = {};
  const panels = new Map();
  const actions = new Map();
  const event = (name) => ({
    addListener(fn) {
      events[name] = fn;
    },
  });
  vm.runInNewContext(source, {
    URL,
    readWhatsAppActiveChat,
    installAutomaticos() {},
    chrome: {
      sidePanel: {
        setPanelBehavior() {},
        async setOptions({ tabId, enabled, path }) {
          panels.set(tabId, enabled ? path : null);
        },
      },
      action: {
        async enable(id) {
          actions.set(id, true);
        },
        async disable(id) {
          actions.set(id, false);
        },
      },
      tabs: {
        query: async () => tabs,
        sendMessage: async (...args) => {
          calls.push(args);
          return "Mensaje de prueba";
        },
        onUpdated: event("updated"),
        onActivated: event("activated"),
        onRemoved: event("removed"),
      },
      runtime: {
        id: "grafo",
        getURL: (path) => `chrome-extension://grafo/${path}`,
        onInstalled: event("installed"),
        onStartup: event("startup"),
        onMessage: {
          addListener: (callback) => {
            listener = callback;
          },
        },
      },
      scripting: {
        executeScript(options) {
          calls.push(options);
          return execute(options);
        },
      },
    },
  });
  return {
    calls,
    events,
    panels,
    actions,
    send: (...args) => listener(...args),
  };
}
const request = { type: "grafo:read-active-chat", requestId: "request-1" };
const sender = {
  id: "grafo",
  url: "https://web.whatsapp.com/",
  frameId: 0,
  documentId: "documento-original",
  tab: { id: 17 },
};
test("devuelve el resultado por Chrome desde el documento original sin eventos de página", async () => {
  const bg = background(async (options) => [
    {
      result: vm.runInNewContext(`(${options.func.toString()})()`, {
        window: {
          location: { origin: "https://web.whatsapp.com" },
          require: () => ({
            ChatCollection: {
              findFirst: () => ({
                id: "5492966123456@c.us",
                formattedTitle: "Lucas",
                active: true,
              }),
            },
          }),
          postMessage: () => assert.fail("No depender de eventos de WhatsApp"),
        },
      }),
    },
  ]);
  const reply = await new Promise((resolve) =>
    assert.equal(bg.send(request, sender, resolve), true),
  );
  assert.equal(reply.requestId, request.requestId);
  assert.equal(reply.result.chat.phone, "+5492966123456");
  assert.deepEqual(JSON.parse(JSON.stringify(bg.calls[0].target)), {
    tabId: 17,
    documentIds: ["documento-original"],
  });
  assert.equal(bg.calls[0].world, "MAIN");
});
test("rechaza otros marcos, páginas y extensiones antes de ejecutar el lector", () => {
  const bg = background(() => assert.fail("No ejecutar"));
  for (const change of [
    { id: "otra" },
    { frameId: 1 },
    { documentId: undefined },
    { url: "https://otro.example/" },
    { tab: undefined },
  ])
    assert.equal(
      bg.send(request, { ...sender, ...change }, assert.fail),
      undefined,
    );
  assert.equal(
    bg.send({ ...request, requestId: "x".repeat(101) }, sender, assert.fail),
    undefined,
  );
  assert.equal(bg.calls.length, 0);
});
test("informa el fallo si el documento se cerró o Chrome rechaza la ejecución", async () => {
  const bg = background(async () => {
    throw new Error("No document with id");
  });
  const reply = await new Promise((resolve) =>
    bg.send(request, sender, resolve),
  );
  assert.equal(reply.result.status, "unavailable");
  assert.equal(reply.result.reason, "injection");
});

test("al instalar y al iniciar sólo habilita las pestañas de WhatsApp Web", async () => {
  const tabs = [
    { id: 1, url: "https://web.whatsapp.com/" },
    { id: 2, url: "https://app.grafoprint.com.ar/" },
    { id: 3 },
    { id: 4, url: "https://web.whatsapp.com.ejemplo.test/" },
    { id: 5, url: "https://web.whatsapp.com/chat" },
    { id: 6, url: "blob:https://web.whatsapp.com/ejemplo" },
  ];
  for (const name of ["installed", "startup"]) {
    const { events, panels, actions } = background(null, tabs);
    await events[name]();
    for (const { id } of tabs) {
      const allowed = id === 1 || id === 5;
      assert.equal(panels.get(id), allowed ? "sidepanel.html" : null);
      assert.equal(actions.get(id), allowed);
    }
  }
});

test("al navegar pierde el panel aunque Chrome oculte la nueva URL", async () => {
  const { events, panels, actions } = background(null);
  const wa = "https://web.whatsapp.com/";
  const update = (id, change, url) => events.updated(id, change, { id, url });
  await update(7, { url: wa }, wa);
  await update(8, { status: "complete" }, wa);
  assert.equal(panels.get(7), "sidepanel.html");
  await update(7, { status: "loading" }, undefined);
  assert.equal(panels.get(7), null);
  assert.equal(actions.get(7), false);
  assert.equal(panels.get(8), "sidepanel.html");
  assert.equal(actions.get(8), true);
  await update(7, { status: "complete" }, wa);
  assert.equal(actions.get(7), true);
  await update(
    7,
    { url: "http://web.whatsapp.com/" },
    "http://web.whatsapp.com/",
  );
  assert.equal(panels.get(7), null);
  assert.equal(actions.get(7), false);
});

test("sólo el panel puede pedir el texto de la pestaña activa de WhatsApp", async () => {
  const tab = { id: 7, url: "https://web.whatsapp.com/" };
  const bg = background(null, [tab]);
  const panel = { id: "grafo", url: "chrome-extension://grafo/sidepanel.html" };
  const message = {
    type: "grafo:read-incoming",
    windowId: 1,
    tabId: tab.id,
    key: "chat",
  };
  for (const other of [sender, { ...panel, tab }, { ...panel, id: "otra" }]) {
    assert.equal(bg.send(message, other, assert.fail), undefined);
  }
  const read = (changes = {}) =>
    new Promise((resolve) => {
      assert.equal(bg.send({ ...message, ...changes }, panel, resolve), true);
    });
  assert.equal(await read({ tabId: 8 }), null);
  assert.equal(await read({ key: "" }), null);
  assert.equal(bg.calls.length, 0);
  assert.equal(await read(), "Mensaje de prueba");
  assert.deepEqual(JSON.parse(JSON.stringify(bg.calls)), [
    [7, { type: "grafo:read-incoming", key: "chat" }, { frameId: 0 }],
  ]);
  tab.url = "https://otro.example/";
  assert.equal(await read(), null);
  assert.equal(bg.calls.length, 1);
});
