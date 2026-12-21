import { deliveryDate, statuses } from "./model.js";

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}
export function link(origin, path, text, className = "link-button") {
  const node = element("a", text, className);
  node.href = `${origin}${path}`;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}
export function renderResults(
  root,
  data,
  origin,
  { selectClient, refresh, openForm },
) {
  root.replaceChildren();
  if (data.estado === "seleccionar_cliente") {
    root.append(
      element(
        "p",
        "Este teléfono pertenece a varias fichas. Elegí el cliente para ver su información.",
        "notice",
      ),
    );
    for (const client of data.coincidencias) {
      const button = element(
        "button",
        `${client.nombre}${client.razonSocial ? ` · ${client.razonSocial}` : ""}${client.activo ? "" : " · Inactivo"}`,
        "choice",
      );
      button.addEventListener("click", () => selectClient(client.id));
      root.append(button);
    }
    return;
  }
  if (!data.cliente) {
    root.append(
      element(
        "div",
        "No encontramos este teléfono en los clientes ni en sus contactos de Grafoprint.",
        "card muted",
      ),
    );
    root.append(link(origin, "/clientes", "Ver clientes en Grafoprint ↗"));
    return;
  }
  const client = data.cliente;
  const money = currencyFormatter(data.moneda);
  const card = element("section", undefined, "card contact");
  const heading = element("div", undefined, "contact-heading");
  heading.append(
    element(
      "div",
      client.nombre
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase(),
      "avatar",
    ),
  );
  const title = element("div", undefined, "contact-title");
  title.append(
    element("div", "Cliente en Grafoprint", "eyebrow"),
    element("h1", client.nombre),
  );
  if (client.razonSocial && client.razonSocial !== client.nombre)
    title.append(element("p", client.razonSocial, "muted fine"));
  const profile = link(
    origin,
    `/clientes/${encodeURIComponent(client.id)}`,
    "Ficha ↗",
    "profile",
  );
  profile.setAttribute("aria-label", "Abrir ficha en Grafoprint");
  heading.append(title, profile);
  card.append(heading);
  if (!client.activo) card.append(element("span", "Cliente inactivo", "badge"));
  if (client.contactos.length)
    card.append(
      element("p", `Contacto: ${client.contactos.join(", ")}`, "muted"),
    );
  if (data.permisos.saldos && money && Number.isFinite(data.saldo))
    card.append(balance(data.saldo, money));
  if (client.activo) {
    const actions = element("div", undefined, "quick-actions");
    if (data.permisos.crearOrden && openForm) {
      const order = element("button", "Crear OT", "link-button");
      order.addEventListener("click", () => openForm("orden"));
      actions.append(order);
    }
    if (data.permisos.registrarPago && openForm) {
      const payment = element("button", "Registrar pago", "link-button");
      payment.addEventListener("click", () => openForm("pago"));
      actions.append(payment);
    }
    if (data.permisos.crearPresupuesto) {
      const params = new URLSearchParams({
        tipo: "presupuesto",
        clienteId: client.id,
      });
      actions.append(
        link(
          origin,
          `/comercial/crear-propuesta?${params}`,
          "Nuevo presupuesto ↗",
        ),
      );
    }
    if (actions.childElementCount) card.append(actions);
  }
  root.append(card);
  if (data.permisos.presupuestos && data.presupuestos)
    renderQuotes(root, data.presupuestos, origin, money);
  const ordersHeading = element("div", undefined, "section-heading");
  ordersHeading.append(element("h2", "Últimas órdenes"));
  const refreshButton = element("button", "Actualizar", "text-button");
  refreshButton.addEventListener("click", refresh);
  ordersHeading.append(refreshButton);
  root.append(ordersHeading);
  if (!data.permisos.ordenes) {
    root.append(
      element(
        "p",
        "Tu usuario no tiene permiso para consultar órdenes.",
        "muted",
      ),
    );
    return;
  }
  if (!data.ordenes.length)
    root.append(
      element("p", "Este cliente todavía no tiene órdenes.", "muted"),
    );
  for (const order of data.ordenes) {
    const orderCard = element("article", undefined, "card order");
    const top = element("div", undefined, "order-top");
    top.append(
      link(
        origin,
        `/produccion/ordenes/${encodeURIComponent(order.id)}`,
        `${order.numero} ↗`,
        "order-number",
      ),
    );
    top.append(
      element(
        "span",
        statuses[order.estado] || order.estado,
        `badge badge-${Object.hasOwn(statuses, order.estado) ? order.estado : "otro"}`,
      ),
    );
    const items = element("div", undefined, "order-items");
    for (const item of order.items)
      items.append(
        element(
          "p",
          `${new Intl.NumberFormat("es-AR").format(item.cantidad)} ${item.cantidadUnidad || "u."} · ${item.nombre}`,
        ),
      );
    if (!order.items.length)
      items.append(element("p", "Orden sin ítems", "muted"));
    const date = element("div", undefined, "delivery");
    date.append(
      element("span", "Entrega"),
      element("strong", deliveryDate(order.fechaEntrega)),
    );
    orderCard.append(top, items);
    if (order.avance) orderCard.append(progress(order.avance));
    orderCard.append(date);
    if (data.permisos.saldos && money && order.pagos)
      orderCard.append(payments(order.pagos, money));
    if (
      openForm &&
      client.activo &&
      order.registrarPago &&
      !["borrador", "cancelada"].includes(order.estado) &&
      (!order.pagos || order.pagos.pendiente > 0)
    ) {
      const pay = element("button", "Registrar pago", "order-pay");
      pay.setAttribute("aria-label", "Registrar pago de " + order.numero);
      pay.addEventListener("click", () => openForm("pago", order));
      orderCard.append(pay);
    }
    root.append(orderCard);
  }
}

function currencyFormatter(currency) {
  if (!currency || !/^[A-Z]{3}$/.test(currency.codigo)) return null;
  const digits = currency.decimales === 0 ? 0 : 2;
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: currency.codigo,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format;
}

function balance(amount, money) {
  const row = element("div", undefined, "balance");
  const due = amount > 0;
  row.append(
    element(
      "span",
      due ? "Deuda total" : amount < 0 ? "Saldo a favor" : "Al día",
    ),
    element("strong", money(Math.abs(amount)), due ? "due" : "settled"),
    element(
      "p",
      "Incluye anticipos y notas de crédito de toda la cuenta.",
      "fine muted",
    ),
  );
  return row;
}

function payments({ total, pagado, pendiente }, money) {
  const list = element("dl", undefined, "payments");
  for (const [label, value, color] of [
    ["Total OT", total, ""],
    ["Pagado", pagado, ""],
    ["Por pagar", pendiente, pendiente > 0 ? "due" : "settled"],
  ]) {
    list.append(element("dt", label), element("dd", money(value), color));
  }
  return list;
}

function progress({ porcentaje, completadas, operaciones, base }) {
  const section = element("div", undefined, "production");
  if (porcentaje == null) {
    section.append(element("p", "Sin operaciones registradas", "muted"));
    return section;
  }
  const bar = element("progress");
  bar.setAttribute("max", "100");
  bar.setAttribute("value", String(porcentaje));
  bar.setAttribute("aria-label", "Avance de producción");
  const detail = `Operaciones completadas · ${completadas} de ${operaciones}`;
  section.append(
    element("span", detail),
    element("strong", `${porcentaje} %`),
    bar,
  );
  if (base === "tiempo_estimado")
    section.append(
      element(
        "p",
        "Avance según la duración estimada de cada operación.",
        "fine muted",
      ),
    );
  return section;
}

function renderQuotes(root, { pendientes, hayMas }, origin, money) {
  if (!pendientes.length) {
    root.append(element("p", "Sin presupuestos pendientes.", "muted"));
    return;
  }
  const quotes = element("details", undefined, "card quotes");
  const summary = element("summary", "Presupuestos por aprobar");
  summary.append(
    element(
      "span",
      hayMas ? "10+" : pendientes.length,
      "badge badge-pendiente",
    ),
  );
  quotes.append(summary);
  for (const quote of pendientes) {
    const row = element("div", undefined, "quote");
    row.append(
      link(
        origin,
        `/comercial/presupuestos/${encodeURIComponent(quote.id)}`,
        `${quote.numero} ↗`,
        "order-number",
      ),
    );
    if (money && Number.isFinite(quote.total))
      row.append(element("strong", money(quote.total)));
    const label =
      quote.estado === "pendiente_aprobacion"
        ? "Aprobación interna"
        : "Esperando al cliente";
    const validity = quote.fechaValidez
      ? ` · Vence el ${deliveryDate(quote.fechaValidez)}`
      : "";
    row.append(element("p", label + validity, "muted"));
    quotes.append(row);
  }
  if (hayMas)
    quotes.append(
      link(origin, "/comercial/presupuestos", "Ver más en Grafoprint ↗"),
    );
  root.append(quotes);
}
