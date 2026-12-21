/* Adaptador aislado: encabezado y, sólo a pedido, último texto entrante.
 * También se importa desde Node para verificarlo con DOM de prueba. */
(() => {
  const clean = (value) =>
    String(value || "")
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .trim();
  function phoneFromText(value) {
    const text = clean(value);
    if (!/^\+[\d\s().-]+$/.test(text)) return null;
    const digits = text.replace(/\D/g, "");
    return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  }
  const visible = (element) =>
    element &&
    element.getClientRects().length > 0 &&
    element.getAttribute("aria-hidden") !== "true";
  function readHeader(doc) {
    const header = doc.querySelector("#main header");
    if (!visible(header)) return null;
    const identity = header.querySelector(
      '[data-testid="conversation-info-header"]',
    );
    const title =
      header.querySelector(
        '[data-testid="conversation-info-header-chat-title"]',
      ) || identity?.querySelector("span[title]");
    if (!visible(title)) return null;
    const name = clean(title.innerText || title.getAttribute("title")).slice(
      0,
      160,
    );
    if (!name) return null;
    const group =
      !!header.querySelector(
        '[data-icon="default-group"], [data-testid="conversation-info-header-group-subtitle"], [aria-label="Información del grupo"], [aria-label="Info. del grupo"], [aria-label="Group info"]',
      ) ||
      /(?:info.*grupo|group info)/i.test(
        identity?.getAttribute("aria-label") || "",
      );
    const avatar =
      header.querySelector("img")?.getAttribute("src")?.split("?")[0] || "";
    const selected = doc.querySelector(
      '#pane-side [role="row"][aria-selected="true"], #side [role="row"][aria-selected="true"]',
    );
    return {
      header,
      identity,
      title,
      name,
      group,
      avatar,
      selected,
      phone: group ? null : phoneFromText(name),
    };
  }
  function lastIncomingText(doc) {
    // No saltar hacia atrás si el último mensaje es una foto, audio o respuesta citada.
    const bubble = Array.from(doc.querySelectorAll("#main .message-in")).at(-1);
    if (
      !visible(bubble) ||
      bubble.querySelector(
        '[data-testid*="quoted"], [data-testid*="sticker"], [data-testid*="audio"], video, audio',
      )
    )
      return null;
    const parts = bubble.querySelectorAll(
      "[data-pre-plain-text] .selectable-text",
    );
    if (parts.length !== 1 || !visible(parts[0])) return null;
    const rect = parts[0].getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= doc.defaultView.innerHeight)
      return null;
    const text = clean(parts[0].innerText);
    return text && text.length <= 1200 ? text : null;
  }
  globalThis.GrafoWhatsAppDOM = Object.freeze({
    clean,
    phoneFromText,
    readHeader,
    lastIncomingText,
  });
})();
