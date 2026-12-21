import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { packageReadOnly } from "../scripts/consulta.js";
import { parseHTML } from "linkedom";
const wait = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
test("permiso exacto al conectar, una consulta GET, sin envíos, desconexión y permiso retirado", async (t) => {
  const temp = await mkdtemp(join(tmpdir(), "grafo-panel-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const folder = await packageReadOnly(temp);
  const file = (name) => join(folder, name);
  await assert.rejects(packageReadOnly(temp), { code: "EEXIST" });
  const origin = "https://app.grafoprint.com.ar",
    host = origin + "/*";
  const manifest = JSON.parse(await readFile(file("manifest.json"), "utf8"));
  assert.deepEqual(manifest.optional_host_permissions, [host]);
  assert.deepEqual(manifest.permissions, ["sidePanel", "storage", "scripting"]);
  const { document, window } = parseHTML(
    await readFile(file("sidepanel.html"), "utf8"),
  );
  const by = (id) => document.getElementById(id);
  const noop = { addListener() {} };
  let permisos = [],
    calls = [],
    config = {};
  const chrome = {
    runtime: {
      onMessage: noop,
      sendMessage: async () => ({
        tabId: 1,
        chat: {
          key: "item",
          phone: "+5491123456789",
          name: "Prueba",
          group: false,
        },
      }),
    },
    windows: { getCurrent: async () => ({ id: 45 }) },
    storage: {
      local: {
        get: async () => config,
        set: async (cfg) => {
          config = cfg;
        },
        remove: async (k) => {
          delete config[k];
        },
      },
      onChanged: noop,
    },
    permissions: {
      onRemoved: noop,
      request: async ({ origins }) => {
        permisos = origins;
        return true;
      },
      contains: async ({ origins }) => permisos.includes(origins[0]),
      remove: async ({ origins }) => {
        permisos = permisos.filter((p) => !origins.includes(p));
        return true;
      },
    },
  };
  Object.assign(globalThis, {
    document,
    window,
    chrome,
    fetch: async (u, o) => {
      calls.push({ u, o });
      return Response.json({
        empresa: { id: "uno", nombre: "Taller ficticio" },
        cliente: { id: "c", nombre: "Ejemplo", activo: true, contactos: [] },
        permisos: { clientes: true, ordenes: true },
        ordenes: [],
        estado: "encontrado",
        telefono: "+5491123456789",
      });
    },
  });
  try {
    await import(pathToFileURL(file("src/panel.js")).href);
    await wait();
    assert.equal(by("origin").value, origin);
    assert(by("origin").hasAttribute("readonly"));
    assert.equal(by("auto-enable"), null);
    assert.equal(calls.length, 0);
    by("connection-form").dispatchEvent(
      new window.Event("submit", { cancelable: true }),
    );
    await wait();
    assert.deepEqual(permisos, [host]);
    assert.equal(config.grafoOrigin, origin);
    assert.equal(calls.length, 1);
    const { u, o } = calls[0];
    assert.equal(new URL(u).origin, origin);
    assert.equal(new URL(u).pathname, "/api/backend/chrome-whatsapp/contexto");
    assert.equal(o.method ?? "GET", "GET");
    assert.equal(o.credentials, "include");
    assert.equal(o.redirect, "error");
    assert.match(by("results").textContent, /Ejemplo/);
    by("disconnect").click();
    await wait();
    assert.deepEqual(permisos, []);
    assert.deepEqual(config, {});
    assert.equal(by("results").textContent, "");
    assert.equal(calls.length, 1);
  } finally {
    window.dispatchEvent(new window.Event("pagehide"));
  }
});
