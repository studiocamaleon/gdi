import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { readFile } from "node:fs/promises";
import { startWindow } from "../src/ventana.js";
import { installForm, popupBounds } from "../src/formulario.js";

const html = await readFile(
  new URL("../formulario.html", import.meta.url),
  "utf8",
);
const origin = "https://demo.example";
const data = {
  empresa: { id: "empresa" },
  cliente: { id: "cliente", activo: true, nombre: "<strong>Prueba</strong>" },
  permisos: { clientes: true, crearOrden: true, registrarPago: true },
  ordenes: [{ id: "orden", numero: "OT 1", registrarPago: true }],
};
function event() {
  const listeners = new Set();
  return {
    addListener: (fn) => listeners.add(fn),
    removeListener: (fn) => listeners.delete(fn),
    emit: (...args) => Promise.all([...listeners].map((fn) => fn(...args))),
  };
}

function setup(t) {
  const { document, window } = parseHTML(html);
  const id = "a".repeat(32);
  const created = [],
    focused = [],
    errors = [];
  const runtime = {
    id,
    getManifest: () => ({ version: "0.7.2" }),
    getURL: (path) => "chrome-extension://" + id + "/" + path,
    onConnect: event(),
  };
  const windows = {
    create: async (options) => {
      created.push(options);
      return { id: 33 };
    },
    update: async (id, options) => focused.push({ id, ...options }),
  };
  const permissions = {
    contains: async ({ origins }) => origins[0] === origin + "/*",
  };
  const old = {
    document: globalThis.document,
    window: globalThis.window,
    location: globalThis.location,
    chrome: globalThis.chrome,
  };
  Object.assign(globalThis, {
    document,
    window,
    location: {},
    chrome: { runtime, windows, permissions },
  });
  window.screen = { availWidth: 1600, availHeight: 1000 };
  window.top = window;
  let refresh = 0,
    closed = false;
  const form = installForm(
    () => refresh++,
    (text) => errors.push(text),
  );
  window.close = () => {
    closed = true;
  };
  const frame = () => document.querySelector("iframe");
  const source = {};
  function message(estado, override = {}) {
    window.dispatchEvent(
      Object.assign(new window.Event("message"), {
        source,
        origin,
        data: { tipo: "grafoprint:formulario", estado },
        ...override,
      }),
    );
  }
  // Los extremos del puerto reciben mensajes y desconexiones del otro extremo.
  function portPair() {
    const url = created.at(-1).url;
    location.hash = new URL(url).hash;
    const sender = { id, url, frameId: 0, tab: { windowId: 33 } };
    const panel = {
      sender,
      name: "formulario:" + location.hash.slice(1),
      onMessage: event(),
      onDisconnect: event(),
    };
    const popup = { onMessage: event(), onDisconnect: event() };
    panel.disconnect = () => popup.onDisconnect.emit();
    panel.postMessage = (msg) => popup.onMessage.emit(msg);
    popup.postMessage = (msg) => panel.onMessage.emit(msg);
    runtime.connect = ({ name }) => {
      assert.equal(name, panel.name);
      return popup;
    };
    return { panel, popup };
  }
  async function connect() {
    const { panel, popup } = portPair();
    startWindow();
    t.after(() => popup.onDisconnect.emit());
    await runtime.onConnect.emit(panel);
    if (frame())
      Object.defineProperty(frame(), "contentWindow", { value: source });
    return panel;
  }
  t.after(() => {
    form.discard();
    Object.assign(globalThis, old);
  });
  return {
    runtime,
    windows,
    permissions,
    created,
    focused,
    errors,
    form,
    frame,
    message,
    portPair,
    connect,
    closed: () => closed,
    count: () => refresh,
  };
}

test("centra cada ventana en el área útil, incluso en monitores pequeños o a la izquierda", () => {
  const large = {
    availWidth: 1920,
    availHeight: 1080,
    availLeft: -1920,
    availTop: 30,
  };
  assert.deepEqual(popupBounds("orden", large), {
    left: -1600,
    top: 100,
    width: 1280,
    height: 940,
  });
  assert.deepEqual(popupBounds("pago", large), {
    left: -1510,
    top: 130,
    width: 1100,
    height: 880,
  });
  assert.deepEqual(
    popupBounds("orden", { availWidth: 800, availHeight: 600 }),
    { left: 32, top: 21, width: 736, height: 558 },
  );
});

test("abre una sola ventana, sin datos en la URL, y la trae al frente al repetir la acción", async (t) => {
  const { created, focused, form, connect, frame, closed, runtime } = setup(t);
  await Promise.all([
    form.open(origin, data, "pago", data.ordenes[0]),
    form.open(origin, data, "orden"),
  ]);
  assert.equal(created.length, 1);
  const { url, ...options } = created[0];
  assert.deepEqual(options, {
    type: "popup",
    focused: true,
    width: 1100,
    height: 880,
    left: 250,
    top: 60,
  });
  assert.equal(url.split("#")[0], runtime.getURL("formulario.html"));
  assert.match(new URL(url).hash, /^#[a-f\d-]{36}$/);
  assert.deepEqual(focused, [{ id: 33, focused: true }]);
  await connect();
  const src = new URL(frame().src);
  assert.equal(src.origin, origin);
  assert.equal(src.pathname, "/panel-whatsapp");
  assert.deepEqual(Object.fromEntries(src.searchParams), {
    extensionId: runtime.id,
    empresaId: "empresa",
    clienteId: "cliente",
    accion: "pago",
    ordenId: "orden",
  });
  assert(!frame().getAttribute("sandbox").includes("allow-top-navigation"));
  assert.equal(
    document.getElementById("operation-client").textContent,
    data.cliente.nombre + " · OT 1",
  );
  assert(!document.querySelector("strong"));
  form.check({ ...data, cliente: { ...data.cliente, id: "otro" } });
  assert(closed());
  assert(!frame());
});

test("ignora conexiones ajenas y no entrega la ficha si cambió el chat mientras se abría", async (t) => {
  const { form, portPair, runtime, windows } = setup(t);
  await form.open(origin, data, "orden");
  const { panel } = portPair();
  let sent = 0;
  panel.postMessage = () => sent++;
  for (const sender of [
    { id: "otra" },
    { url: "https://web.whatsapp.com/" },
    { frameId: 1 },
    { tab: { windowId: 95 } },
  ]) {
    await runtime.onConnect.emit({
      ...panel,
      sender: { ...panel.sender, ...sender },
    });
  }
  await runtime.onConnect.emit({ ...panel, name: "formulario:otro" });
  assert.equal(sent, 0);
  form.discard();
  const create = windows.create;
  let resolve;
  windows.create = (options) =>
    new Promise((done) => {
      create(options);
      resolve = done;
    });
  const opening = form.open(origin, data, "pago");
  const late = portPair().panel;
  late.postMessage = panel.postMessage;
  const waiting = runtime.onConnect.emit(late);
  form.discard();
  resolve({ id: 33 });
  await Promise.all([opening, waiting]);
  assert.equal(sent, 0);
  assert(!form.active());
});

test("valida el origen y el marco, bloquea el cierre al guardar y refresca una vez", async (t) => {
  const { form, connect, frame, message, count, closed } = setup(t);
  await form.open(origin, data, "orden");
  await connect();
  const close = document.getElementById("operation-close");
  assert(!new URL(frame().src).searchParams.has("ordenId"));
  message("listo", { origin: "https://web.whatsapp.com" });
  message("listo", { source: {} });
  assert(frame().hidden);
  message("guardado");
  assert.equal(count(), 0);
  message("listo");
  assert(!frame().hidden);
  form.check(data);
  window.confirm = () => false;
  close.click();
  assert(!closed());
  message("guardando");
  assert(close.disabled);
  window.confirm = () => true;
  close.click();
  assert(!closed());
  message("guardado", { origin: "https://otra.example" });
  assert.equal(count(), 0);
  message("guardado");
  message("guardado");
  assert.equal(count(), 1);
  message("cerrar");
  assert(closed());
  message("guardado");
  assert.equal(count(), 1);
});

test("invalida la ventana si cambian la empresa, los permisos o la OT", async (t) => {
  const { form, connect, frame } = setup(t);
  for (const changes of [
    { empresa: { id: "otra" } },
    { permisos: { clientes: false } },
    { ordenes: [] },
  ]) {
    await form.open(origin, data, "pago", data.ordenes[0]);
    await connect();
    assert(frame());
    form.check({ ...data, ...changes });
    assert(!form.active());
    assert(!frame());
  }
});

test("cierra sin cargar el formulario cuando se perdió el permiso de acceso", async (t) => {
  const { form, connect, permissions, closed, frame } = setup(t);
  permissions.contains = async () => false;
  await form.open(origin, data, "pago");
  await connect();
  assert(closed());
  assert(!frame());
});

test("permite reintentar si Chrome no abre la ventana y revalida un guardado interrumpido", async (t) => {
  const { form, windows, connect, errors, message, count } = setup(t);
  const create = windows.create;
  windows.create = async () => {
    throw new Error("bloqueada");
  };
  await form.open(origin, data, "pago");
  assert.equal(errors.length, 1);
  assert(!form.active());
  windows.create = create;
  await form.open(origin, data, "pago");
  const panel = await connect();
  message("listo");
  message("guardando");
  await panel.onDisconnect.emit();
  assert.equal(count(), 1);
  assert(!form.active());
});

for (const accion of ["orden", "pago"]) {
  test(
    accion +
      " avisa al vencer la espera y sólo admite la respuesta del nuevo intento",
    async (t) => {
      t.mock.timers.enable({ apis: ["setTimeout"] });
      const { form, connect, frame, message, created, count, closed } =
        setup(t);
      await form.open(
        origin,
        data,
        accion,
        accion === "pago" ? data.ordenes[0] : undefined,
      );
      await connect();
      const by = (id) => document.getElementById("operation-" + id);
      const anterior = frame();
      const origenAnterior = anterior.contentWindow;
      t.mock.timers.tick(19999);
      assert.ok(anterior.hidden);
      t.mock.timers.tick(1);
      assert.ok(!frame());
      assert.equal(by("help").hidden, false);
      assert.match(by("support").textContent, /a{32}/);
      assert.doesNotMatch(
        by("support").textContent,
        /empresa|cliente|Prueba|example/,
      );
      by("retry").click();
      by("retry").click();
      await Promise.resolve();
      assert.equal(created.length, 1);
      assert.ok(frame() && frame() !== anterior);
      assert.equal(frame().src, anterior.src);
      const nuevo = {};
      Object.defineProperty(frame(), "contentWindow", { value: nuevo });
      message("listo", { source: origenAnterior });
      assert.ok(frame().hidden);
      message("listo", { source: nuevo, origin: "https://otro.example" });
      assert.ok(frame().hidden);
      message("listo", { source: nuevo });
      assert.ok(!frame().hidden);
      assert.ok(by("help").hidden);
      message("guardando", { source: nuevo });
      t.mock.timers.tick(21000);
      by("retry").click();
      await Promise.resolve();
      assert.equal(frame().contentWindow, nuevo);
      assert.equal(count(), 0);
      assert.ok(!closed());
    },
  );
}
test("al reintentar sin acceso descarta el formulario sin enviar nada", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { form, connect, frame, permissions, closed, count } = setup(t);
  await form.open(origin, data, "orden");
  await connect();
  t.mock.timers.tick(20000);
  permissions.contains = async () => false;
  document.getElementById("operation-retry").click();
  await Promise.resolve();
  assert.ok(!frame());
  assert.ok(closed());
  assert.equal(count(), 0);
});
