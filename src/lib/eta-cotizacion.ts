import { marcaLoteOT } from "../../apps/api/src/ordenes-trabajo/lote-orden";
import { demandaDesdeTiempo, combinarDemandas, leerDemandaHumana } from "./demanda-humana";
import type { ItemHipotetico, PasoHipotetico } from "./flujo-produccion";

type Registro = Record<string, unknown>;
const registro = (v: unknown): Registro =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Registro) : {};
const lista = (v: unknown): Registro[] =>
  Array.isArray(v) ? v.map(registro) : [];
const texto = (v: unknown): string | null =>
  typeof v === "string" && v.length ? v : null;
const minutos = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
class ProyeccionIncompleta extends Error {}
function exigir(ok: unknown, mensaje: string): asserts ok {
  if (!ok) throw new ProyeccionIncompleta(mensaje);
}

/** Proyección ligera de la receta cotizada a la misma topología de la OT.
 * No copia geometría ni recalcula tiempos/costos. Las operaciones internas ya
 * están incluidas en totalMin del nodo que las ejecuta, como en la OT.
 */
export function itemHipoteticoDesdeCotizacion(
  id: string,
  cotizacion: unknown,
  elecciones: readonly { nodoClave: string; empleadoIds: string[] }[] = [],
): ItemHipotetico {
  return proyectarReceta(id, cotizacion, elecciones).receta;
}

export type DetallePasoPrevisto = {
  componente?: string;
  compartido?: string[];
  internas: string[];
  tiempos: { nombre: string; minutos: number }[];
  nivel: string | null;
  manual: boolean;
  opcional: boolean;
  requeridoPor: string | null;
  proveedor: string | null;
  maquina: string | null;
};

/** Los bloques explican el total del paso, nunca lo incrementan. */
function tiemposCotizados(t: Registro) {
  const bloques: { nombre: string; minutos: number }[] = [];
  const agregar = (nombre: string, valor: unknown) => {
    const min = minutos(valor);
    if (min) bloques.push({ nombre, minutos: min });
  };
  agregar("Preparación", t.setupMin);
  agregar("Tiempo fijo", t.tiempoFijoMin);
  agregar("Ejecución", t.runMin);
  agregar("Limpieza", t.cleanupMin);
  const extras = lista(t.tiemposExtra);
  if (!extras.length) agregar("Tiempo extra", t.extraMin);
  for (const extra of extras) agregar(texto(extra.etiqueta) ?? "Tiempo extra", extra.minutos);
  const suma = bloques.reduce((n, b) => n + b.minutos, 0);
  return bloques.length > 1 && Math.abs(suma - (minutos(t.totalMin) ?? 0)) < 0.01 ? bloques : [];
}

/** La vista y el motor comparten la identidad de cada operación, incluso
 * en ramas anidadas y trabajos compartidos. Sólo la receta viaja al worker. */
export function proyectarReceta(
  id: string,
  cotizacion: unknown,
  elecciones: readonly { nodoClave: string; empleadoIds: string[] }[] = [],
  jobContext?: unknown,
): { receta: ItemHipotetico; detalles: Map<string, DetallePasoPrevisto> } {
  const detalles = new Map<string, DetallePasoPrevisto>();
  const eleccionesAplicadas = new Set<string>();
  const nodos = new Map<string, Set<string>>();
  const activos = new Map<string, PasoHipotetico>();
  const fusiones: Array<{
    claves: string[];
    operativa: string;
    minutos: number;
  }> = [];
  function arista(desde: string, hasta: string) {
    exigir(
      nodos.has(desde) && nodos.has(hasta),
      "Falta un nodo de la receta para proyectar sus dependencias.",
    );
    nodos.get(hasta)!.add(desde);
  }
  function visitar(
    a: Registro,
    ambito: string,
    profundidad: number,
  ): { raices: string[]; terminales: string[]; porRuta: Map<string, string> } {
    exigir(
      profundidad < 10,
      "La composición supera la profundidad admitida para estimar fechas.",
    );
    const pasos = lista(a.pasos).filter(p => p.soloCosto !== true),
      hijos = lista(a.componentesFabricados ?? a.componentes);
    const grafo = registro(a.grafoProduccion),
      publicados = lista(grafo.nodos);
    exigir(
      !hijos.length || publicados.length,
      "Falta la receta completa de los componentes para estimar la entrega.",
    );
    const locales = publicados.length
      ? publicados.map((n) => texto(n.clave))
      : pasos.map((p, i) =>
          texto(p.rutaPasoId) ? `ruta:${p.rutaPasoId}` : `paso:${i}`,
        );
    exigir(
      locales.every(Boolean) && new Set(locales).size === locales.length,
      "Hay nodos sin identidad o repetidos en la receta.",
    );
    const clave = (k: string) => `${ambito}/${k}`;
    const ids = (locales as string[]).map(clave);
    ids.forEach((k) => nodos.set(k, new Set()));
    const edges = publicados.length
      ? lista(grafo.aristas)
      : ids
          .slice(1)
          .map((_, i) => ({
            desdeClave: locales[i],
            haciaClave: locales[i + 1],
          }));
    edges.forEach((e) =>
      arista(clave(String(e.desdeClave)), clave(String(e.haciaClave))),
    );
    const salientes = new Set(edges.map((e) => clave(String(e.desdeClave))));
    const raices = ids.filter((k) => nodos.get(k)!.size === 0);
    const terminales = ids.filter((k) => !salientes.has(k));
    const porRuta = new Map<string, string>();
    let indiceActivo = 0;
    pasos.forEach((p, i) => {
      if (p.activado !== true) return;
      const opciones = publicados.length
        ? [`ruta:${p.rutaPasoId}`, `extra:${p.rutaPasoId}`].filter((k) =>
            locales.includes(k),
          )
        : [locales[i]!];
      exigir(
        opciones.length === 1,
        "Una operación no tiene un nodo inequívoco en la receta.",
      );
      const k = clave(opciones[0]),
        t = registro(p.tiempo ?? p.recursoManual);
      exigir(!activos.has(k), "Hay operaciones duplicadas en la receta.");
      const familia = texto(p.familiaCodigo) ?? "trabajo_manual";
      const claveEleccion = texto(p.rutaPasoId) ? opciones[0] : `paso:${indiceActivo + 1}:${familia}`;
      indiceActivo++;
      const eleccion = profundidad === 0 ? elecciones.find(e => e.nodoClave === claveEleccion) : undefined;
      if (eleccion) eleccionesAplicadas.add(eleccion.nodoClave);
      const contexto = registro(profundidad ? a.jobContext : jobContext);
      const opcionales = registro(contexto.opcionalesActivados);
      const esOpcional = (op: Registro) =>
        op.esOpcional === true || [texto(op.configPasoId), texto(op.rutaPasoId)].some(
          (codigo) => codigo && opcionales[codigo] === true,
        );
      const internas = lista(p.operacionesInternas).filter((op) => op.activada === true);
      detalles.set(k, {
        componente: profundidad ? texto(a.nombre) ?? texto(a.codigo) ?? undefined : undefined,
        internas: [...internas, ...lista(p.operacionesIncorporacion)].map((op) => {
          const nombre = texto(op.nombre) ?? texto(op.familiaCodigo) ?? "Operación";
          return esOpcional(op) ? nombre + " (opcional)" : nombre;
        }),
        tiempos: tiemposCotizados(t),
        nivel: texto(registro(p.nivelAplicado).nombre),
        manual: t.origenTiempo === "manual_comercial",
        opcional: esOpcional(p) || opciones[0]?.startsWith("extra:") === true,
        requeridoPor: texto(registro(p.activadoPorDependencia).requeridoPorNombre),
        proveedor: texto(p.proveedorNombre),
        maquina: texto(t.maquinaNombre) ?? texto(p.maquinaNombre),
      });
      activos.set(k, {
        personalFijo: eleccion ? { empleadoIds: [...eleccion.empleadoIds] } : undefined,
        clave: k,
        predecesoras: [],
        familiaCodigo: familia,
        plantillaCodigo: texto(p.plantillaCodigo),
        tecnologia: texto(registro(p.nestingResult).tecnologia),
        maquinaId: texto(t.maquinaId),
        estacionManualId: texto(p.estacionManualId),
        requiereMaquina: p.requiereMaquina === true,
        centroCostoId: texto(t.centroCostoId),
        duracionMin: minutos(t.totalMin),
        demandaHumana: demandaDesdeTiempo(t),
        nombre: texto(p.nombreVisible) ?? familia,
        tercerizado: p.tercerizado === true,
        materialSinImpresion: p.materialSinImpresion === true,
        plazoProveedorDias: minutos(p.plazoProveedorDias),
      });
      if (texto(p.rutaPasoId)) porRuta.set(String(p.rutaPasoId), k);
    });
    const ramas = new Map<string, ReturnType<typeof visitar>>();
    hijos.forEach((h, i) => {
      const codigo = texto(h.codigo);
      exigir(
        codigo && !ramas.has(codigo),
        "Hay componentes sin identidad o repetidos en la receta.",
      );
      const rama = visitar(h, `${ambito}/${i}:${codigo}`, profundidad + 1);
      ramas.set(codigo, rama);
      for (const previa of Array.isArray(h.nodosPredecesoresClaves)
        ? h.nodosPredecesoresClaves
        : []) {
        rama.raices.forEach((raiz) => arista(clave(String(previa)), raiz));
      }
      const incorporacion = texto(h.nodoIncorporacionClave);
      exigir(
        incorporacion && nodos.has(clave(incorporacion)),
        "Falta la incorporación de un componente a su producto.",
      );
      rama.terminales.forEach((terminal) =>
        arista(terminal, clave(incorporacion)),
      );
    });
    for (const g of lista(registro(a.analisisNestingCompuesto).grupos)) {
      if (registro(g.aplicacion).aplicado !== true) continue;
      const lote = registro(g.lote),
        participantes = lista(lote.participantes);
      const claves = participantes.map((p) =>
        ramas
          .get(String(p.componenteCodigo))
          ?.porRuta.get(String(p.rutaPasoId)),
      );
      const duracion = minutos(lote.duracionEstimadaMin);
      exigir(
        claves.length >= 2 && claves.every(Boolean) && duracion !== null,
        "Faltan datos del trabajo compartido para estimar su duración.",
      );
      const indice = participantes.findIndex((p) => p.esPasoOperativo === true);
      fusiones.push({
        claves: claves as string[],
        operativa: claves[Math.max(0, indice)]!,
        minutos: duracion,
      });
    }
    return { raices, terminales, porRuta };
  }
  try {
    exigir(cotizacion, "Falta la cotización para estimar la fecha.");
    const raiz = visitar(registro(cotizacion), "producto", 0);
    const marca = marcaLoteOT(cotizacion);
    if (marca) {
      const clave = raiz.porRuta.get(marca.rutaPasoId);
      exigir(clave && activos.has(clave), "Falta el paso del aprovechamiento compartido.");
      activos.get(clave)!.loteOrdenId = marca.id;
    }
    // Primero deriva dependencias a través de opcionales omitidos. Un nodo
    // omitido puede habilitar componentes o recibirlos antes de otro nodo activo.
    const mem = new Map<string, Set<string>>(),
      visitando = new Set<string>();
    function anteriores(k: string): Set<string> {
      exigir(!visitando.has(k), "La receta tiene dependencias circulares.");
      if (mem.has(k)) return mem.get(k)!;
      visitando.add(k);
      const resultado = new Set<string>();
      for (const p of nodos.get(k)!) {
        const ancestros = anteriores(p); // También valida ciclos a través de nodos activos.
        if (activos.has(p)) resultado.add(p);
        else ancestros.forEach((a) => resultado.add(a));
      }
      visitando.delete(k);
      mem.set(k, resultado);
      return resultado;
    }
    nodos.forEach((_, k) => anteriores(k));
    const alias = new Map<string, string>();
    for (const f of fusiones) {
      detalles.get(f.operativa)!.compartido = f.claves.map(
        (k) => detalles.get(k)!.componente ?? "Componente",
      );
      // La duración consolidada reemplaza a la de cada pieza.
      detalles.get(f.operativa)!.tiempos = [];
      f.claves.forEach((k) => {
        exigir(
          !alias.has(k),
          "Una operación pertenece a varios trabajos compartidos.",
        );
        alias.set(k, f.operativa);
      });
      activos.get(f.operativa)!.demandaHumana = combinarDemandas(f.claves.map(k => {
        const paso = activos.get(k)!;
        return leerDemandaHumana(paso.demandaHumana, paso.duracionMin ?? 0);
      }), f.minutos);
      activos.get(f.operativa)!.duracionMin = f.minutos;
    }
    const pendientes = new Map<string, Set<string>>();
    activos.forEach((_, k) => pendientes.set(alias.get(k) ?? k, new Set()));
    activos.forEach((_, k) => {
      const destino = alias.get(k) ?? k;
      for (const p of anteriores(k)) {
        const origen = alias.get(p) ?? p;
        exigir(
          origen !== destino,
          "El trabajo compartido tiene dependencias incompatibles.",
        );
        pendientes.get(destino)!.add(origen);
      }
    });
    const pasos: PasoHipotetico[] = [],
      resueltos = new Set<string>();
    while (pendientes.size) {
      const siguiente = [...pendientes].find(([, previas]) =>
        [...previas].every((k) => resueltos.has(k)),
      );
      exigir(siguiente, "La receta consolidada tiene dependencias circulares.");
      const [k, previas] = siguiente;
      pasos.push({ ...activos.get(k)!, predecesoras: [...previas] });
      resueltos.add(k);
      pendientes.delete(k);
    }
    exigir(elecciones.every(e => eleccionesAplicadas.has(e.nodoClave)), "Cambió un paso con operador elegido. Revisá los operadores del trabajo.");
    return { receta: { id, pasos }, detalles };
  } catch (error) {
    if (!(error instanceof ProyeccionIncompleta)) throw error;
    return { receta: { id, pasos: [], motivoSinEstimar: error.message }, detalles: new Map() };
  }
}
