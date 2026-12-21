// Genera la variante de consulta sin incluir módulos de envío ni permisos de alarmas.
import assert from "node:assert/strict";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseHTML } from "linkedom";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFile(join(root, path), "utf8");
const host = "https://app.grafoprint.com.ar";

export async function packageReadOnly(directory) {
  const manifest = JSON.parse(await read("manifest.json"));
  manifest.name = "Grafoprint · WhatsApp (consulta)";
  manifest.version_name = manifest.version + " · Producción · Solo lectura";
  manifest.permissions = ["sidePanel", "storage", "scripting"];
  assert.deepEqual(manifest.host_permissions, ["https://web.whatsapp.com/*"]);
  manifest.optional_host_permissions = [host + "/*"];
  manifest.content_security_policy.extension_pages +=
    "; connect-src " + host + "; form-action 'none'";

  const { document } = parseHTML(await read("sidepanel.html"));
  document.querySelector("#auto-settings").remove();
  document.querySelector(".brand small").textContent =
    "Producción · Solo consulta";
  document.querySelector("#settings p").textContent =
    "Consultá la ficha del cliente sin enviar mensajes.";
  const field = document.querySelector("#origin");
  field.removeAttribute("placeholder");
  field.setAttribute("readonly", "");
  field.setAttribute("value", host);
  document.querySelector("#connect").textContent = "Conectar con Grafoprint";

  const files = {
    "manifest.json": JSON.stringify(manifest, null, 2) + "\n",
    "sidepanel.html": document.toString(),
  };
  for (const name of [
    "content.js",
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
  // La única excepción al paquete GET es la consulta explícita al copiloto.
  // No se permite ninguna ruta de envío ni llamadas directas al proveedor.
  const copiloto = await read("src/copiloto.js");
  assert.equal(copiloto.match(/\bfetch\(/g)?.length, 1);
  assert.match(
    copiloto,
    /fetch\(\s*origin \+ "\/api\/backend\/chrome-whatsapp\/copiloto",/,
  );
  assert.doesNotMatch(
    copiloto,
    /WPP\.chat|chrome\.alarms|automaticos|whatsapp-send|api\.openai/i,
  );
  files["src/copiloto.js"] = copiloto;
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
