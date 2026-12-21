import { renderResults } from "../src/render.js";

// Usar la cabecera real sin ejecutar el script de la extensión en la vista previa.
const html = await (await fetch("../sidepanel.html")).text();
const header = new DOMParser()
  .parseFromString(html, "text/html")
  .querySelector(".topbar");
header.querySelector("small").textContent = "Vista previa · Solo consulta";
header.querySelector("button").disabled = true;
document.querySelector("header").replaceWith(header);

const data = {
  estado: "encontrado",
  telefono: "+54 9 11 5550 0001",
  cliente: {
    id: "demo",
    nombre: "Estudio Norte",
    razonSocial: "Diseño & Arquitectura",
    activo: true,
    contactos: ["María Torres"],
  },
  permisos: {
    clientes: true,
    ordenes: true,
    saldos: true,
    presupuestos: true,
    crearOrden: true,
    crearPresupuesto: true,
  },
  saldo: 64500,
  moneda: { codigo: "ARS", decimales: 2 },
  presupuestos: {
    pendientes: [
      {
        id: "p1",
        numero: "PRES-2026-0050",
        estado: "enviado",
        total: 22000,
        fechaValidez: "2026-12-29",
      },
    ],
    hayMas: false,
  },
  ordenes: [
    {
      id: "demo-1",
      numero: "OT-2026-0045",
      estado: "produccion",
      pagos: { total: 85000, pagado: 40000, pendiente: 45000 },
      avance: {
        porcentaje: 60,
        operaciones: 5,
        completadas: 3,
        base: "operaciones",
      },
      fechaEntrega: "2026-09-08",
      items: [
        {
          nombre: "Cartel corpóreo en Polyfan",
          cantidad: 2,
          cantidadUnidad: "u.",
        },
      ],
    },
    {
      id: "demo-2",
      numero: "OT-2026-0041",
      estado: "pendiente",
      pagos: { total: 19500, pagado: 0, pendiente: 19500 },
      fechaEntrega: "2026-09-11",
      items: [
        { nombre: "Vinilos para vidriera", cantidad: 4, cantidadUnidad: "u." },
      ],
    },
    {
      id: "demo-3",
      numero: "OT-2026-0032",
      estado: "entregada",
      pagos: { total: 28900, pagado: 28900, pendiente: 0 },
      fechaEntrega: "2026-08-28",
      items: [
        { nombre: "Tarjetas personales", cantidad: 500, cantidadUnidad: "u." },
      ],
    },
  ],
};
renderResults(
  document.getElementById("results"),
  data,
  "https://example.invalid",
  { selectClient() {}, refresh() {} },
);
document.addEventListener("click", (event) => {
  if (event.target.closest("a")) event.preventDefault();
});
