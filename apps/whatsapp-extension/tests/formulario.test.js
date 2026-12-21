import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { readFile } from "node:fs/promises";
import { installForm } from "../src/formulario.js";

const html = await readFile(
  new URL("../sidepanel.html", import.meta.url),
  "utf8",
);
const origin = "https://demo.example";
const data = {
  empresa: { id: "empresa" },
  cliente: { id: "cliente", activo: true, nombre: "<strong>Prueba</strong>" },
  permisos: { clientes: true, crearOrden: true, registrarPago: true },
  ordenes: [{ id: "orden", numero: "OT 1", registrarPago: true }],
};
function setup(t) {
  const { document, window } = parseHTML(html);
  const runtime = { id: "a".repeat(32) };
  const old = {
    document: globalThis.document,
    window: globalThis.window,
    chrome: globalThis.chrome,
  };
  Object.assign(globalThis, { document, window, chrome: { runtime } });
  t.after(() => Object.assign(globalThis, old));
  const dialog = document.querySelector("dialog");
  dialog.showModal = () => (dialog.open = true);
  dialog.close = () => (dialog.open = false);
  const close = document.getElementById("operation-close");
  let refresh = 0;
  const form = installForm(() => refresh++);
  const frame = () => dialog.querySelector("iframe");
  const source = {};
  function ready() {
    const f = frame();
    Object.defineProperty(f, "contentWindow", { value: source });
    return f;
  }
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
  return {
    runtime,
    dialog,
    close,
    form,
    frame,
    ready,
    message,
    count: () => refresh,
  };
}

test("crea un marco limitado al origen configurado y la ficha precisa sin teléfono, texto, importe ni sesión", (t) => {
  const { runtime, dialog, form, frame } = setup(t);
  form.open(origin, data, "pago", data.ordenes[0]);
  const url = new URL(frame().src);
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, "/panel-whatsapp");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    extensionId: runtime.id,
    empresaId: "empresa",
    clienteId: "cliente",
    accion: "pago",
    ordenId: "orden",
  });
  assert(!frame().getAttribute("sandbox").includes("allow-top-navigation"));
  assert(dialog.open);
  assert.equal(
    document.getElementById("operation-client").textContent,
    data.cliente.nombre + " · OT 1",
  );
  assert(!document.querySelector("strong"));
  form.open(origin, data, "orden");
  assert.equal(frame().src, url.href);
  form.check({ ...data, cliente: { ...data.cliente, id: "otro" } });
  assert(!dialog.open);
  assert(!frame());
});

test("ignora mensajes de otra página, impide el cierre durante el guardado y refresca sólo con confirmación", (t) => {
  const { form, dialog, ready, close, message, count } = setup(t);
  form.open(origin, data, "orden");
  const f = ready();
  assert(!new URL(f.src).searchParams.has("ordenId"));
  message("listo", { origin: "https://web.whatsapp.com" });
  message("listo", { source: {} });
  assert(f.hidden);
  message("guardado");
  assert.equal(count(), 0);
  message("listo");
  assert(!f.hidden);
  form.check(data);
  assert(dialog.open);
  message("guardando");
  assert(close.disabled);
  close.click();
  assert(dialog.open);
  message("guardado", { origin: "https://otra.example" });
  assert.equal(count(), 0);
  message("guardado");
  message("guardado");
  assert.equal(count(), 1);
  message("cerrar");
  assert(!dialog.open);
  message("guardado");
  assert.equal(count(), 1);
});

test("invalida el modal al retirar permisos, cambiar de empresa o desaparecer la OT", (t) => {
  const { form, frame, dialog } = setup(t);
  for (const changes of [
    { empresa: { id: "otra" } },
    { permisos: { clientes: false } },
    { ordenes: [] },
  ]) {
    form.open(origin, data, "pago", data.ordenes[0]);
    form.check({ ...data, ...changes });
    assert(!dialog.open);
    assert(!frame());
  }
});
