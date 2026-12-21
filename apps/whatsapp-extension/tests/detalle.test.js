import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { renderResults } from "../src/render.js";

const origin = "https://grafo.example";
const data = {
  estado: "encontrado",
  telefono: "+54 9 11 2345 6789",
  cliente: {
    id: "11111111-1111-4111-8111-111111111111",
    nombre: "Estudio Nube",
    activo: true,
    contactos: [],
  },
  moneda: { codigo: "ARS", decimales: 2 },
  saldo: 84500,
  permisos: {
    ordenes: true,
    saldos: true,
    presupuestos: true,
    crearOrden: true,
    crearPresupuesto: true,
  },
  presupuestos: {
    pendientes: [
      {
        id: "a",
        numero: "PRES-2026-0021",
        estado: "enviado",
        total: 25000,
        fechaValidez: "2026-12-29",
      },
      {
        id: "b",
        numero: "PRES-2026-0020",
        estado: "pendiente_aprobacion",
        total: 18000,
        fechaValidez: null,
      },
    ],
    hayMas: false,
  },
  ordenes: [
    {
      id: "ot-a",
      numero: "OT-2026-0105",
      estado: "produccion",
      fechaEntrega: "2026-12-28",
      items: [
        {
          nombre: "Vinilo impreso para vidriera",
          cantidad: 2,
          cantidadUnidad: "u.",
        },
      ],
      pagos: { total: 96000, pagado: 40000.25, pendiente: 55999.75 },
      avance: {
        porcentaje: 65,
        completadas: 2,
        operaciones: 4,
        base: "tiempo_estimado",
      },
    },
    {
      id: "ot-b",
      numero: "OT-2026-0098",
      estado: "entregada",
      fechaEntrega: "2026-12-20",
      items: [
        { nombre: "Tarjetas personales", cantidad: 500, cantidadUnidad: "u." },
      ],
      pagos: { total: 32000, pagado: 32000, pendiente: 0 },
    },
  ],
};
function render(overrides = {}, openForm = () => {}) {
  globalThis.document = parseHTML("<main></main>").document;
  const root = document.querySelector("main");
  renderResults(root, { ...data, ...overrides }, origin, {
    openForm,
    selectClient() {},
    refresh() {},
  });
  return root;
}

test("separa el saldo global de los cobros de cada OT y conserva los centavos", () => {
  const root = render();
  assert.match(
    root.querySelector(".balance").textContent,
    /Deuda total.*84\.500,00/,
  );
  const [partial, full] = root.querySelectorAll(".payments");
  assert.match(
    partial.textContent,
    /Total OT.*96\.000,00.*Pagado.*40\.000,25.*Por pagar.*55\.999,75/,
  );
  assert.match(full.querySelector(".settled").textContent, /0,00/);
  assert.match(
    render({ saldo: 0 }).querySelector(".balance").textContent,
    /Al día/,
  );
  const credit = render({
    saldo: -4500,
    moneda: { codigo: "CLP", decimales: 0 },
  }).querySelector(".balance");
  assert.match(credit.textContent, /Saldo a favor.*4\.500/);
  assert.doesNotMatch(credit.textContent, /-|,00/);
});

test("diferencia las aprobaciones y muestra el avance real sin inventar el porcentaje", () => {
  const root = render();
  assert.equal(root.querySelector(".quotes summary .badge").textContent, "2");
  assert.match(
    root.querySelector(".quotes").textContent,
    /Esperando al cliente.*Vence el 29.*Aprobación interna/,
  );
  assert.equal(
    root.querySelector(".quote a").href,
    origin + "/comercial/presupuestos/a",
  );
  assert.equal(root.querySelector("progress").getAttribute("value"), "65");
  assert.match(
    root.querySelector(".production").textContent,
    /Operaciones completadas · 2 de 4/,
  );
  const pending = render({
    ordenes: [{ ...data.ordenes[0], avance: { porcentaje: null } }],
  });
  assert.equal(pending.querySelector("progress"), null);
  assert.match(pending.textContent, /Sin operaciones registradas/);
});

test("OT y pagos se abren dentro del panel y sólo el presupuesto usa otra pestaña", () => {
  const calls = [];
  const order = { ...data.ordenes[0], registrarPago: true };
  const root = render(
    {
      permisos: { ...data.permisos, registrarPago: true },
      ordenes: [
        order,
        { ...data.ordenes[1], registrarPago: true },
        { ...order, estado: "cancelada" },
        { ...order, estado: "borrador" },
      ],
    },
    (...args) => calls.push(args),
  );
  assert.equal(calls.length, 0);
  const [create, pay] = root.querySelectorAll(".quick-actions button");
  assert.equal(create.textContent, "Crear OT");
  assert.equal(pay.textContent, "Registrar pago");
  create.click();
  pay.click();
  assert.equal(root.querySelectorAll(".order-pay").length, 1);
  root.querySelector(".order-pay").click();
  assert.deepEqual(calls, [["orden"], ["pago"], ["pago", order]]);
  const links = root.querySelectorAll(".quick-actions a");
  assert.equal(links.length, 1);
  const url = new URL(links[0].href);
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, "/comercial/crear-propuesta");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    clienteId: data.cliente.id,
    tipo: "presupuesto",
  });
  assert.equal(links[0].target, "_blank");
  assert.equal(links[0].rel, "noopener noreferrer");
  const inactive = render({
    cliente: { ...data.cliente, activo: false },
    ordenes: [order],
  });
  assert.equal(inactive.querySelector(".quick-actions, .order-pay"), null);
  assert.equal(render().querySelector(".order-pay"), null);
});

test("oculta datos financieros y altas sin permisos o con la API anterior", () => {
  const root = render({ permisos: { ordenes: true } });
  assert.equal(
    root.querySelector(".balance,.payments,.quotes,.quick-actions"),
    null,
  );
  const soloPresupuestos = render({
    permisos: { presupuestos: true, crearPresupuesto: true },
  });
  assert.equal(soloPresupuestos.querySelectorAll(".quick-actions a").length, 1);
  assert.ok(soloPresupuestos.querySelector(".quote"));
  assert.equal(soloPresupuestos.querySelector(".order"), null);
});
