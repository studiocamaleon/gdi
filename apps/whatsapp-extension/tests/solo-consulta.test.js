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
  assert.equal(document.querySelector("#operation"), null);
  const popup = await readFile(file("formulario.html"), "utf8");
  assert.match(popup, /src="src\/abrir-ventana\.js"/);
  for (const script of ["formulario", "abrir-ventana", "ventana"]) {
    assert.ok(await readFile(file(`src/${script}.js`), "utf8"));
  }
  assert.ok(
    manifest.content_security_policy.extension_pages.includes(
      "frame-src " + origin + ";",
    ),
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

test("la edición de consulta conserva la marca local y el panel por pestaña", async (t) => {
  const temp = await mkdtemp(join(tmpdir(), "panel-marca-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const folder = await packageReadOnly(temp);
  const asset = (name) => readFile(join(folder, name));
  const manifest = JSON.parse(await asset("manifest.json"));
  assert.equal(manifest.side_panel, undefined);
  assert.equal(manifest.action.default_state, "disabled");
  assert.match(manifest.name, /^Grafoprint/);
  for (const size of [16, 32, 48, 128]) {
    const path = manifest.icons[size];
    if (size < 128) assert.equal(manifest.action.default_icon[size], path);
    const png = await asset(path);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  assert.equal(
    (await asset("assets/geist-latin.woff2")).toString("ascii", 0, 4),
    "wOF2",
  );
  assert.match(String(await asset("assets/OFL.txt")), /SIL Open Font License/i);
  const { document } = parseHTML(String(await asset("sidepanel.html")));
  assert.equal(
    document.querySelector(".wordmark").textContent.trim(),
    "grafoprint.",
  );
  assert.equal(document.querySelectorAll(".brand-mark svg circle").length, 3);
  assert.match(
    document.querySelector(".brand small").textContent,
    /OT y cobros/,
  );
  assert.ok(
    document
      .querySelector("#settings")
      .textContent.includes("v" + manifest.version),
  );
  const css = String(await asset("src/panel.css"));
  assert.match(css, /\.\.\/assets\/geist-latin\.woff2/);
  assert.doesNotMatch(css, /@import|https?:/);
});

test("la edición distribuida conserva la misma clave pública al empaquetar en dos rutas", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "grafo-identidad-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const original = JSON.parse(
    await readFile(new URL("../manifest.json", import.meta.url), "utf8"),
  );
  const paquete = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );
  assert.equal(
    original.key,
    undefined,
    "la variante completa debe mantenerse independiente",
  );
  const { createPublicKey, createHash } = await import("node:crypto");
  for (const nombre of ["Imprenta 1", "otra carpeta/nueva instalación"]) {
    const path = await packageReadOnly(join(root, nombre));
    const manifest = JSON.parse(
      await readFile(join(path, "manifest.json"), "utf8"),
    );
    assert.equal(manifest.version, paquete.version);
    assert.equal(typeof manifest.key, "string");
    const der = Buffer.from(manifest.key, "base64");
    assert.equal(
      createPublicKey({ key: der, format: "der", type: "spki" })
        .asymmetricKeyType,
      "rsa",
    );
    // Cambiar esta identidad obliga a autorizar otro origen en la web.
    assert.equal(
      createHash("sha256").update(der).digest("hex"),
      "b9476484ecaed7c623bdf27db63f46641db711695546a71a3948d24546af66f4",
    );
  }
});
