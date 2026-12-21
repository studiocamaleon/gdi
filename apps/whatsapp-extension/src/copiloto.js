import { LatestRequest, permissionPattern } from "./model.js";

// Ningún mensaje se lee al abrir el chat ni se envía al actualizar la ficha.
export function installCopilot(onDenied) {
  const root = document.getElementById("copilot");
  const by = (name) => document.getElementById("copilot-" + name);
  const input = by("input"),
    draft = by("draft");
  const requests = new LatestRequest();
  let context = null;

  function resetOutput() {
    requests.invalidate();
    by("read").disabled = false;
    by("generate").disabled = !input.value.trim();
    by("output").hidden = true;
    draft.value = "";
    for (const name of ["summary", "missing", "intent", "status"])
      by(name).textContent = "";
  }
  function clear() {
    input.value = "";
    resetOutput();
  }
  function show(next) {
    if (next && context?.identity === next.identity) return;
    clear();
    context = next;
    root.open = false;
    root.hidden = !next;
  }

  function status(text) {
    by("status").textContent = text;
    by("read").disabled = false;
    by("generate").disabled = !input.value.trim();
  }
  input.addEventListener("input", resetOutput);
  by("clear").addEventListener("click", clear);

  by("read").addEventListener("click", () => {
    if (!context || document.hidden) return;
    const { windowId, tabId, key } = context;
    resetOutput();
    by("read").disabled = true;
    by("generate").disabled = true;
    by("status").textContent = "Buscando el último mensaje recibido…";
    const manual = () =>
      status("No pude leer el último texto visible. Pegá el pedido acá.");
    requests.run(
      () =>
        chrome.runtime.sendMessage({
          type: "grafo:read-incoming",
          windowId,
          tabId,
          key,
        }),
      (text) => {
        if (typeof text !== "string" || !text.trim() || text.length > 1200)
          return manual();
        input.value = text;
        resetOutput();
        input.focus();
      },
      manual,
    );
  });

  by("generate").addEventListener("click", () => {
    const mensaje = input.value.trim();
    if (
      !context ||
      document.hidden ||
      !mensaje ||
      mensaje.length > 1200 ||
      by("generate").disabled
    )
      return;
    const { origin, empresaId } = context;
    resetOutput();
    by("read").disabled = true;
    by("generate").disabled = true;
    by("status").textContent = "Preparando el borrador…";
    requests.run(
      async (signal) => {
        const allowed = await chrome.permissions.contains({
          origins: [permissionPattern(origin)],
        });
        if (!allowed) throw new Error();
        signal.throwIfAborted();
        const response = await fetch(
          origin + "/api/backend/chrome-whatsapp/copiloto",
          {
            method: "POST",
            credentials: "include",
            cache: "no-store",
            redirect: "error",
            headers: {
              "Content-Type": "application/json",
              "X-Grafoprint-Copiloto": "1",
            },
            body: JSON.stringify({ empresaId, mensaje }),
            signal: AbortSignal.any([signal, AbortSignal.timeout(23000)]),
          },
        );
        if (!response.ok) return { error: response.status };
        return { result: await response.json() };
      },
      ({ result, error }) => {
        if (error === 401 || error === 403) {
          show(null);
          onDenied?.(error);
          return;
        }
        if (error === 429)
          return status(
            "Alcanzaste el límite de sugerencias. Probá más tarde.",
          );
        if (error === 400)
          return status(
            "Revisá que el pedido tenga texto y hasta 1.200 caracteres.",
          );
        if (
          !result?.respuesta ||
          !result.resumen ||
          !Array.isArray(result.faltantes)
        )
          throw new Error();
        by("intent").textContent = result.intencion;
        by("summary").textContent = result.resumen;
        by("missing").textContent = result.faltantes.length
          ? "Por definir · " + result.faltantes.join(" · ")
          : "";
        draft.value = result.respuesta;
        by("output").hidden = false;
        status("");
      },
      () =>
        status(
          "No se pudo generar la sugerencia. Conservamos tu consulta para que puedas reintentar.",
        ),
    );
  });

  by("copy").addEventListener("click", async () => {
    if (!context || document.hidden || !draft.value.trim()) return;
    const previous = context;
    try {
      await navigator.clipboard.writeText(draft.value);
      if (context === previous)
        status("Respuesta copiada. Pegala en el chat cuando quieras.");
    } catch {
      if (context !== previous) return;
      draft.focus();
      draft.select();
      status("Copiá el texto seleccionado con el teclado.");
    }
  });
  return show;
}
