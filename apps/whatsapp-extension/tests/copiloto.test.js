import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseHTML } from "linkedom";
import { installCopilot } from "../src/copiloto.js";

const html = await readFile(
  new URL("../sidepanel.html", import.meta.url),
  "utf8",
);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const context = {
  identity: "uno",
  key: "chat",
  windowId: 1,
  tabId: 42,
  empresaId: "empresa",
  origin: "https://grafoprint.example",
};
const result = {
  intencion: "Cotización",
  resumen: "<b>Tarjetas</b>",
  faltantes: ["Papel"],
  respuesta: "¿Qué papel preferís?",
};
function panel(t) {
  const { document, window } = parseHTML(html);
  const reads = [],
    requests = [],
    copied = [];
  const clipboard = {
    writeText: async (text) => {
      copied.push(text);
    },
  };
  const globals = {
    document,
    navigator: { clipboard },
    chrome: {
      permissions: { contains: async () => true },
      runtime: {
        sendMessage: async (msg) => {
          reads.push(msg);
          return "500 tarjetas";
        },
      },
    },
    fetch: (url, options) =>
      new Promise((resolve) => requests.push({ url, options, resolve })),
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const show = installCopilot();
  const by = (id) => document.getElementById("copilot-" + id);
  function edit(text) {
    by("input").value = text;
    by("input").dispatchEvent(new window.Event("input"));
  }
  return {
    root: document.getElementById("copilot"),
    by,
    reads,
    requests,
    copied,
    show,
    edit,
  };
}

test("leer, generar y copiar son tres acciones separadas y sólo se transmite la edición", async (t) => {
  const { root, by, reads, requests, copied, show, edit } = panel(t);
  assert(root.hidden);
  show(context);
  root.open = true;
  assert.equal(reads.length, 0);
  assert.equal(requests.length, 0);
  by("read").click();
  await tick();
  assert.deepEqual(reads, [
    { type: "grafo:read-incoming", windowId: 1, tabId: 42, key: "chat" },
  ]);
  assert.equal(by("input").value, "500 tarjetas");
  assert.equal(requests.length, 0);
  edit("250 tarjetas");
  by("generate").click();
  by("generate").click();
  await tick();
  assert.equal(requests.length, 1);
  const { url, options, resolve } = requests[0];
  assert.equal(url, context.origin + "/api/backend/chrome-whatsapp/copiloto");
  assert.equal(options.method, "POST");
  assert.equal(options.redirect, "error");
  assert.equal(options.headers["X-Grafoprint-Copiloto"], "1");
  assert.deepEqual(JSON.parse(options.body), {
    mensaje: "250 tarjetas",
    empresaId: "empresa",
  });
  resolve(Response.json(result));
  await tick();
  assert.equal(by("draft").value, result.respuesta);
  assert.equal(by("summary").querySelector("b"), null);
  assert.equal(by("summary").textContent, result.resumen);
  assert.equal(copied.length, 0);
  by("draft").value = "Texto revisado";
  show({ ...context });
  assert.equal(by("draft").value, "Texto revisado");
  by("copy").click();
  await tick();
  assert.deepEqual(copied, ["Texto revisado"]);
  assert.equal(reads.length, 1);
  assert.equal(requests.length, 1);
  edit("Otra consulta");
  assert(by("output").hidden);
  assert.equal(by("draft").value, "");
  by("clear").click();
  assert.equal(by("input").value, "");
});

test("cambiar de chat o empresa cancela el análisis y descarta respuestas viejas", async (t) => {
  const { by, show, edit, requests, root } = panel(t);
  show(context);
  edit("Carteles");
  by("generate").click();
  await tick();
  show({ ...context, identity: "dos", key: "otro", empresaId: "otra" });
  assert(requests[0].options.signal.aborted);
  requests[0].resolve(Response.json(result));
  await tick();
  assert.equal(by("draft").value, "");
  assert.equal(by("input").value, "");
  assert(by("output").hidden);
  edit("nuevo");
  show(null);
  assert(root.hidden);
  assert.equal(by("input").value, "");
});

test("no reintenta ni muestra errores privados o solicitudes sin permiso", async (t) => {
  const { show, by, edit, requests, root } = panel(t);
  show(context);
  edit("Tarjetas");
  for (const code of [429, 503, 403]) {
    by("generate").click();
    await tick();
    requests
      .at(-1)
      .resolve(Response.json({ error: "privado" }, { status: code }));
    await tick();
    assert.doesNotMatch(by("status").textContent, /privado/);
    assert(by("output").hidden);
  }
  assert.equal(requests.length, 3);
  assert(root.hidden);
  assert.equal(by("input").value, "");
});
