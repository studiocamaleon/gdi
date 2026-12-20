import { marcaLoteOT } from "../../apps/api/src/ordenes-trabajo/lote-orden";
import { combinarDemandas, leerDemandaHumana } from "./demanda-humana";
import type { getContextoPrevision } from "./eta-api";
import { proyectarReceta } from "./eta-cotizacion";
import type { HorariosPrevistos, SimulacionItem } from "./flujo-produccion";
import { construirColumnasProductivas } from "./modelo-productivo-layout";
import { motivoSinEstacion, resolverEstacionDePaso } from "./tablero-produccion";
import type { PropuestaItem } from "./propuestas";
import { trabajoMedidaDe } from "./trabajos-medida-api";

export type TallerPrevisto = Awaited<ReturnType<typeof getContextoPrevision>>;

export function recetasDeOrden(items: PropuestaItem[]) {
  const recetas = items
    .filter((i) => !i.listoEnMostrador)
    .map((item) => ({
      item,
      ...proyectarReceta(item.id, item.cotizacion, item.asignacionesPersonal, item.jobContext),
    }));
  const ids = new Set(recetas.map(r => marcaLoteOT(r.item.cotizacion)?.id).filter(Boolean));
  for (const id of ids) {
    const miembros = recetas.filter(r => marcaLoteOT(r.item.cotizacion)?.id === id);
    const origen = miembros.find(r => marcaLoteOT(r.item.cotizacion)?.operativo);
    const lote = marcaLoteOT(origen?.item.cotizacion)?.lote;
    const pasos = miembros.flatMap(r => r.receta.pasos.filter(p => p.loteOrdenId === id).map(p => ({ r, p })));
    const principal = pasos.find(x => x.r === origen);
    if (!lote || !principal || pasos.length !== lote.participantes.length) {
      for (const r of miembros) r.receta = {id:r.item.id,pasos:[],motivoSinEstimar:"Faltan operaciones del lote compartido."};
      continue;
    }
    const op = principal.p;
    op.demandaHumana = combinarDemandas(pasos.map(({p}) => leerDemandaHumana(p.demandaHumana, p.duracionMin ?? 0)), lote.duracionEstimadaMin);
    op.duracionMin = lote.duracionEstimadaMin;
    op.predecesorasExternas = [];
    for (const { r, p } of pasos) {
      const detalle = r.detalles.get(p.clave!)!;
      detalle.compartido = miembros.map(m => m.item.productoNombre);
      detalle.tiempos = [];
      if (p === op) continue;
      // El nodo de enlace espera al operativo y libera las terminaciones de
      // su propio producto, sin volver a ocupar una estación.
      op.predecesorasExternas.push(...(p.predecesoras ?? []).map(k => r.item.id + ":" + k));
      p.predecesoras = [];
      p.predecesorasExternas = [principal.r.item.id + ":" + op.clave];
      p.materialSinImpresion = true;
      p.duracionMin = 0;
    }
  }
  return recetas;
}

export function duracionTaller(minutos: number) {
  const min = Math.round(minutos * 10) / 10;
  if (minutos > 0 && min === 0) return "< 0,1 min";
  const horas = Math.floor(min / 60);
  const resto = (min - horas * 60).toLocaleString("es-AR", { maximumFractionDigits: 1 });
  return horas ? `${horas} h${resto !== "0" ? ` ${resto} min` : ""}` : `${resto} min`;
}

/** Sólo cuenta operaciones abiertas en estaciones, sin enviar identidades de otras OT a la vista. */
export function contarCola(taller: TallerPrevisto | null) {
  const cantidades = new Map<string, number>();
  if (!taller) return cantidades;
  for (const item of taller.enCola) {
    for (const paso of item.pasos) {
      if (
        paso.estado === "hecho" ||
        paso.tipoEjecucion === "material" ||
        paso.tipoEjecucion === "tercerizado"
      )
        continue;
      const estacion = resolverEstacionDePaso(taller.estaciones, paso);
      if (estacion) cantidades.set(estacion.id, (cantidades.get(estacion.id) ?? 0) + 1);
    }
  }
  return cantidades;
}

type CargaEstacion = {
  id: string;
  nombre: string;
  minutos: number;
  pasos: number;
  sinTiempo: number;
  historicos: number;
  espera: number | null;
  programados: number;
  aproximado: boolean;
  hasta?: Date;
};

/** Se suma una vez cada nodo operativo de la receta que recibe el planificador.
 * Las internas, los extras y las piezas consolidadas ya están en su duración.
 * La hora final viene exclusivamente del planificador. */
export function resumirProduccion(
  recetas: ReturnType<typeof recetasDeOrden>,
  taller: TallerPrevisto | null,
  horarios: HorariosPrevistos | null,
  estimaciones: Map<string, SimulacionItem> | null,
  verPersonal: boolean,
) {
  const estaciones = taller?.estaciones ?? [];
  const porEstacion = new Map<string, CargaEstacion>();
  let sinEstacion = 0,
    sinMaquina = 0,
    sinTiempo = 0,
    sinPlazo = 0,
    historicos = 0,
    sinReceta = 0;
  let parcial = false,
    externos = 0,
    operativos = 0,
    asumeDesbloqueo = false;
  const productos = recetas.map(({ item, receta, detalles }) => {
    const eta = estimaciones?.get(item.id);
    if (receta.motivoSinEstimar) sinReceta++;
    if (eta?.parcial) parcial = true;
    if (eta?.asumeDesbloqueo) asumeDesbloqueo = true;
    const pasos = receta.pasos.map((paso, indice) => {
      const clave = paso.clave!;
      const detalle = detalles.get(clave)!;
      const simulacion = horarios?.get(item.id)?.get(indice);
      const horario = simulacion && !verPersonal ? { ...simulacion, empleadoIds: [] } : simulacion;
      const externo = !!paso.tercerizado;
      const material = !!paso.materialSinImpresion && !externo;
      const interno = !externo && !material;
      const estacion = interno && taller ? resolverEstacionDePaso(estaciones, paso) : null;
      const faltaMaquina = interno && !paso.maquinaId && !!(paso.requiereMaquina || paso.tecnologia);
      const problema = faltaMaquina
        ? "Este paso requiere una máquina. Revisá la configuración del producto."
        : interno && taller && !estacion
          ? motivoSinEstacion(estaciones, paso)
          : null;
      const maquina =
        estacion?.maquinas.find((m) => m.id === paso.maquinaId)?.nombre || detalle.maquina;
      const elegidos = paso.personalFijo?.empleadoIds;
      const ids = elegidos?.length ? elegidos : horario?.empleadoIds;
      const personas =
        verPersonal && ids
          ? ids.flatMap((id) => {
              const nombre = estacion?.empleados?.find((e) => e.id === id)?.nombreCompleto;
              return nombre ? [nombre] : [];
            })
          : [];
      const minutos = interno ? (paso.duracionMin ?? horario?.duracionMin ?? null) : null;
      const historico = interno && paso.duracionMin == null && minutos != null;
      if (externo) {
        externos++;
        if (paso.plazoProveedorDias == null) sinPlazo++;
      }
      if (interno) {
        operativos++;
        const id = estacion?.id ?? "";
        const fila: CargaEstacion = porEstacion.get(id) ?? {
          id,
          nombre: estacion?.nombre ?? (taller ? "Sin estación asignada" : "Estación sin verificar"),
          pasos: 0,
          minutos: 0,
          sinTiempo: 0,
          historicos: 0,
          espera: null,
          programados: 0,
          aproximado: false,
        };
        fila.pasos++;
        fila.minutos += minutos ?? 0;
        if (minutos == null) {
          fila.sinTiempo++;
          sinTiempo++;
        }
        if (historico) {
          fila.historicos++;
          historicos++;
        }
        if (faltaMaquina) sinMaquina++;
        else if (problema) sinEstacion++;
        if (horario) {
          fila.programados++;
          fila.aproximado ||= horario.parcial || !!eta?.asumeDesbloqueo;
          fila.espera = Math.max(fila.espera ?? 0, horario.esperaMin);
          if (!fila.hasta || fila.hasta < horario.fin) fila.hasta = horario.fin;
        }
        porEstacion.set(id, fila);
      }
      const tipo = detalle.componente
        ? ("COMPONENTE" as const)
        : detalle.internas.length
          ? ("ETAPA" as const)
          : ("PASO" as const);
      return {
        clave,
        tipo,
        orden: indice,
        nombre: paso.nombre ?? paso.familiaCodigo,
        detalle,
        anteriores: paso.predecesoras ?? [],
        estacion: estacion?.nombre,
        maquina,
        problema,
        personas,
        manual: verPersonal && !!elegidos?.length,
        minutos,
        historico,
        horario,
        externo,
        material,
        plazo: paso.plazoProveedorDias,
      };
    });
    const aristas = pasos.flatMap((p) =>
      p.anteriores.map((desdeClave) => ({ desdeClave, haciaClave: p.clave })),
    );
    const columnas = construirColumnasProductivas(pasos, aristas);
    return {
      id: item.id,
      nombre: item.productoNombre,
      cantidad: item.cantidad,
      unidad: item.unidadMedida,
      ruta: item.cotizacion.rutaNombre,
      adicionales: item.adicionales,
      nota: item.notaProduccion,
      medida: !!trabajoMedidaDe(item),
      columnas,
      pasos,
      eta,
      motivo: receta.motivoSinEstimar ?? eta?.motivoSinEstimar,
    };
  });
  const cargas = [...porEstacion.values()].sort((a, b) => b.minutos - a.minutos);
  const mayorEspera = cargas.filter((c) => c.id && c.espera).sort((a, b) => b.espera! - a.espera!)[0];
  const minutos = cargas.reduce((s, c) => s + c.minutos, 0);
  const avisos: string[] = [];
  if (sinReceta) avisos.push("Revisá la ruta o los operadores de producción");
  if (sinMaquina)
    avisos.push(sinMaquina === 1 ? "1 paso requiere máquina" : `${sinMaquina} pasos requieren máquina`);
  if (sinEstacion)
    avisos.push(`${sinEstacion} ${sinEstacion === 1 ? "paso" : "pasos"} sin estación definida`);
  if (sinPlazo) avisos.push("Falta confirmar el plazo del proveedor");
  if (asumeDesbloqueo) avisos.push("El horario supone que se resuelven los bloqueos del taller");
  if (parcial && !sinEstacion && !sinMaquina)
    avisos.push("Hay horarios aproximados. Revisá el calendario y los recursos del taller");
  if (
    productos.some(
      (p) =>
        !p.medida && p.pasos.some((paso) => !paso.externo && !paso.material && paso.minutos == null),
    )
  )
    avisos.push("Hay operaciones sin duración estimada");
  return {
    productos,
    cargas,
    mayorEspera,
    minutos,
    operativos,
    externos,
    sinTiempo,
    sinReceta,
    historicos,
    avisos,
  };
}

export type ProduccionPrevista = ReturnType<typeof resumirProduccion>;
export type PasoPrevisto = ProduccionPrevista["productos"][number]["pasos"][number];
