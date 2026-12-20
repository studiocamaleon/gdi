import { calendarioDefault, type Estacion } from "@/lib/estaciones";
import { proyectarDemoraNuevos } from "@/lib/flujo-produccion";
import { recetasDeOrden, resumirProduccion, type TallerPrevisto } from "@/lib/produccion-prevista";
import type { PropuestaItem } from "@/lib/propuestas";
import { productoDiseno } from "./orden-diseno";

export function estacionDePrueba(id: string, nombre: string): Estacion {
  return {
    id,
    nombre,
    activo: true,
    etapa: "impresion",
    descripcion: "",
    icono: null,
    familias: [id],
    capacidadConcurrente: 1,
    tiempoPreparacionMin: 0,
    calendario: calendarioDefault(),
    empleados: [],
    maquinas: [],
    createdAt: "",
    updatedAt: "",
  };
}

export function tallerDePrueba(): TallerPrevisto {
  const impresion = estacionDePrueba("imprimir", "Impresión digital");
  impresion.maquinas = [{ id: "prensa", codigo: "P", nombre: "Prensa digital", centroCostoId: null }];
  return {
    estaciones: [
      impresion,
      estacionDePrueba("corte", "Corte"),
      estacionDePrueba("armado", "Terminación"),
      estacionDePrueba("diseno", "Diseño"),
    ],
    enCola: [],
    medianas: new Map(),
    ahora: new Date("2026-12-14T12:00:00Z"),
    zona: "America/Argentina/Rio_Gallegos",
    noLaborables: new Set(),
    margenEtaDias: 0,
    tiempoEntrePasosMin: 0,
    productosSinMargenEntrega: [],
  };
}

export function pasoDePrueba(codigo: string, nombre: string, min: number | null) {
  return {
    rutaPasoId: codigo,
    configPasoId: codigo,
    familiaCodigo: codigo,
    nombreVisible: nombre,
    activado: true,
    rutaPasoOrden: 0,
    costoTotal: 0,
    tiempo: min == null ? undefined : { totalMin: min, costo: 0, tarifaHora: 0 },
  };
}

export function productoDePrueba(): PropuestaItem {
  const item = productoDiseno("cartel", "Cartel con soporte", 1, 1000);
  item.cotizacion.rutaNombre = "Gráfica y montaje";
  item.jobContext = { opcionalesActivados: { corte: true } };
  Object.assign(item.cotizacion, {
    pasos: [
      pasoDePrueba("diseno", "Revisión del diseño", 15),
      {
        ...pasoDePrueba("imprimir", "Impresión de frente", 45),
        tiempo: { totalMin: 45, maquinaId: "prensa" },
      },
      pasoDePrueba("corte", "Corte de soporte", 30),
      {
        ...pasoDePrueba("armado", "Montaje", 20),
        operacionesInternas: [
          { nombre: "Alineación", activada: true, duracionMin: 5 },
          { nombre: "Pegado", activada: true, duracionMin: 15 },
          { nombre: "Opcional omitido", activada: false, duracionMin: 45 },
        ],
      },
    ],
    grafoProduccion: {
      nodos: ["diseno", "imprimir", "corte", "armado"].map((k) => ({ clave: "ruta:" + k })),
      aristas: [
        ["diseno", "imprimir"],
        ["diseno", "corte"],
        ["imprimir", "armado"],
        ["corte", "armado"],
      ].map(([a, b]) => ({ desdeClave: "ruta:" + a, haciaClave: "ruta:" + b })),
    },
  });
  return item;
}

export function previsionDePrueba(items: PropuestaItem[], taller = tallerDePrueba(), personal = false) {
  const recetas = recetasDeOrden(items);
  const { resultado, horarios } = proyectarDemoraNuevos({
    ...taller,
    nuevos: recetas.map(({ receta }) => receta),
  });
  return {
    taller,
    resultado,
    horarios,
    plan: resumirProduccion(recetas, taller, horarios, resultado, personal),
  };
}
