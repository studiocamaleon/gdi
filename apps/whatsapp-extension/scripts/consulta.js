// Genera la variante de consulta sin incluir módulos de envío ni permisos de alarmas.
import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseHTML } from "linkedom";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFile(join(root, path), "utf8");
const host = "https://app.grafoprint.com.ar";

export async function packageReadOnly(directory) {
  const manifest = JSON.parse(await read("manifest.json"));
  // Sólo el ZIP distribuido comparte identidad. Cargar la variante completa
  // desde el repositorio nunca debe sustituir la instalación de producción.
  const pem = await read("scripts/consulta-publica.pub");
  assert.match(pem, /^-----BEGIN PUBLIC KEY-----/);
  manifest.key = createPublicKey(pem)
    .export({ type: "spki", format: "der" })
    .toString("base64");
  manifest.name = "Grafoprint · WhatsApp";
  manifest.version_name = manifest.version + " · Producción · OT y cobros";
  manifest.permissions = ["sidePanel", "storage", "scripting"];
  assert.deepEqual(manifest.host_permissions, ["https://web.whatsapp.com/*"]);
  manifest.optional_host_permissions = [host + "/*"];
  manifest.content_security_policy.extension_pages +=
    "; connect-src " + host + "; frame-src " + host + "; form-action 'none'";

  const { document } = parseHTML(await read("sidepanel.html"));
  document.querySelector("#auto-settings").remove();
  document.querySelector(".brand small").textContent =
    "Producción · OT y cobros";
  document.querySelector("#settings p").textContent =
    "Consultá la ficha, creá órdenes y registrá pagos sin enviar mensajes.";
  const field = document.querySelector("#origin");
  field.removeAttribute("placeholder");
  field.setAttribute("readonly", "");
  field.setAttribute("value", host);
  document.querySelector("#connect").textContent = "Conectar con Grafoprint";

  const files = {
    "manifest.json": JSON.stringify(manifest, null, 2) + "\n",
    "sidepanel.html": document.toString(),
    "formulario.html": await read("formulario.html"),
  };
  for (const name of [
    "content.js",
    "formulario.js",
    "ventana.js",
    "abrir-ventana.js",
    "whatsapp-active-chat.js",
    "whatsapp-dom.js",
    "model.js",
    "render.js",
    "panel.css",
  ])
    files["src/" + name] = await read("src/" + name);
  for (const name of ["src/panel.js", "src/background.js"]) {
    files[name] = (await read(name))
      .replace(/^import \{ installAutomaticos(?:Panel)? \} from .*?;\n/m, "")
      .replace(/^installAutomaticos(?:Panel)?\(\);\n?/m, "");
  }
  assert.doesNotMatch(
    Object.values(files).join("\n"),
    /auto-enable|auto-test|WPP\.chat|chrome\.alarms|automaticos|whatsapp-send|method:\s*["']POST/i,
  );
  // Evitar mezclar archivos con la versión que está usando Chrome.
  const destination = join(directory, "Grafo-WhatsApp-" + manifest.version);
  await mkdir(directory, { recursive: true });
  await mkdir(destination);
  await mkdir(join(destination, "src"));
  for (const [path, content] of Object.entries(files))
    await writeFile(join(destination, path), content, { flag: "wx" });
  await mkdir(join(destination, "assets"));
  for (const path of [
    ...Object.values(manifest.icons),
    "assets/geist-latin.woff2",
    "assets/OFL.txt",
  ])
    await copyFile(join(root, path), join(destination, path));
  return destination;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(await packageReadOnly(resolve(root, "../../build")));
