/** Sólo para servidor. El ID elige un origen permitido, nunca autoriza una operación. */
export function origenPanelWhatsApp(id: unknown) {
  if (typeof id !== "string" || !/^[a-p]{32}$/.test(id)) return null;
  const ids = process.env.GRAFO_WHATSAPP_EXTENSION_IDS?.split(",");
  return ids?.some((valor) => valor.trim() === id)
    ? "chrome-extension://" + id
    : null;
}
