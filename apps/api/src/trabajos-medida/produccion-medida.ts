import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import {
  listarFamilias,
  resolverFamilia,
} from '../productos-servicios/pasos/familias';
import { leerNivelesPaso } from '../motor-universal/niveles-paso';
import {
  combinarConfigCargo,
  calcularMontoCargo,
} from '../motor-universal/monto-cargo';
import { resolverArrastreOpcionales } from '../motor-universal/arrastre-opcionales';
import { resolverEstadosActivacion } from '../motor-universal/estado-pasos';
import { evaluarRegla } from '../motor-universal/evaluador-jsonlogic';
import { variablesDeRegla } from '../productos-servicios/pasos/validacion-pre-pasada';
import type {
  TrabajoMedidaDto,
  OperacionMedidaDto,
} from './trabajo-medida.dto';

function registro(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}
function filas(v: unknown) {
  return Array.isArray(v) ? v.map(registro) : [];
}
const texto = (v: unknown) => (typeof v === 'string' ? v : null);

interface Cargo {
  id: string;
  nombre: string;
  modo: string;
  regla: unknown;
  nivel: string | null;
  codigo: string;
  catalogoId: string;
  aplicaMargen: boolean;
  calculo: string;
  config: Record<string, unknown> | null;
}

function definirPaso(
  id: string,
  familiaCodigo: string,
  nombre: string,
  config: Record<string, unknown>,
  centroCostoId: string | null,
  maquinaId: string | null,
  cargos: Cargo[] = [],
) {
  const niveles = leerNivelesPaso(config.paramsPasoJson);
  return {
    id,
    familiaCodigo,
    nombre,
    centroCostoId,
    maquinaId,
    modoActivacion: texto(config.modoActivacion) ?? 'OBLIGATORIO',
    condicionActivacionJson: config.condicionActivacionJson ?? null,
    requiereRutaPasoIds: Array.isArray(config.requiereRutaPasoIds)
      ? config.requiereRutaPasoIds.filter(
          (v): v is string => typeof v === 'string',
        )
      : [],
    niveles:
      niveles?.opciones.map((n) => ({
        codigo: n.codigo,
        nombre: n.nombre,
        esDefault: n.esDefault,
      })) ?? [],
    horas:
      config.modoTiempo === 'T-1' && config.tiempoFijoOverrideMin != null
        ? Number(config.tiempoFijoOverrideMin) / 60
        : null,
    cargos,
  };
}
export type DefinicionPasoMedida = ReturnType<typeof definirPaso>;

export async function pasosDeTaller(db: PrismaService, tenantId: string) {
  const [defaults, propios] = await Promise.all([
    db.familiaPasoDefaults.findMany({
      where: { tenantId },
      select: {
        familiaCodigo: true,
        configBaseJson: true,
        centroCostoId: true,
        tiempoFijoMin: true,
      },
    }),
    db.pasoTenant.findMany({
      where: { tenantId, activo: true, tipoPaso: 'SIMPLE' },
      select: {
        id: true,
        nombre: true,
        configBaseJson: true,
        centroCostoId: true,
        tiempoFijoMin: true,
        plantillaCodigo: true,
      },
    }),
  ]);
  const porFamilia = new Map(defaults.map((d) => [d.familiaCodigo, d]));
  const familias = listarFamilias().flatMap((id) => {
    const f = resolverFamilia(id);
    return f && f.visibleEnSelector !== false
      ? [{ id, nombre: f.nombre, plantillaCodigo: id, ...porFamilia.get(id) }]
      : [];
  });
  return [...familias, ...propios]
    .map((f) => {
      const base = registro(f.configBaseJson);
      const familia = resolverFamilia(f.plantillaCodigo);
      const config = {
        ...base,
        modoActivacion: base.modoActivacion ?? familia?.modoActivacionDefault,
        modoTiempo: base.modoTiempo,
        tiempoFijoOverrideMin: base.tiempoFijoOverrideMin ?? f.tiempoFijoMin,
      };
      return definirPaso(
        f.id,
        f.id,
        f.nombre,
        config,
        texto(base.centroCostoId) ?? f.centroCostoId ?? null,
        texto(base.maquinaM1Id),
      );
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export async function pasosDeReceta(
  db: PrismaService,
  tenantId: string,
  id: string,
) {
  const revision = await db.productoRecetaRevision.findFirst({
    where: {
      id,
      tenantId,
      estado: { in: ['PUBLICADA', 'DEPRECADA'] },
      receta: { producto: { sistemaCodigo: null } },
    },
    select: {
      snapshotJson: true,
      topologiaProduccion: true,
      numero: true,
      receta: {
        select: { nombre: true, producto: { select: { nombre: true } } },
      },
    },
  });
  if (!revision)
    throw new BadRequestException(
      'La revisión de la ruta de producto no está disponible.',
    );
  const snap = registro(revision.snapshotJson);
  if (
    revision.topologiaProduccion !== 'LINEAL' ||
    filas(snap.componentes).length ||
    filas(snap.pasosCompuestos).length
  )
    throw new BadRequestException(
      'Esta receta contiene paralelos, etapas o componentes. Elegí una ruta lineal para el trabajo a medida.',
    );
  const pasos = filas(snap.pasos);
  const extras = pasos.flatMap((p) =>
    filas(registro(p.configuracion).configCargosDirectosJson),
  );
  const ids = extras.flatMap((c) =>
    typeof c.cargoDirectoCatalogoId === 'string'
      ? [c.cargoDirectoCatalogoId]
      : [],
  );
  const catalogos = ids.length
    ? await db.cargoDirectoCatalogo.findMany({
        where: { tenantId, activo: true, id: { in: ids } },
      })
    : [];
  const orden = new Map(
    filas(registro(snap.grafoProduccion).nodos).map((n, i) => [n.clave, i]),
  );
  const definiciones = pasos
    .sort(
      (a, b) =>
        (orden.get(a.clave) ?? Number(a.orden)) -
        (orden.get(b.clave) ?? Number(b.orden)),
    )
    .map((p) => {
      const origen = String(p.clave).replace(/^(ruta|extra):/, '');
      const config = registro(p.configuracion),
        recurso = registro(p.recurso);
      const cargos: Cargo[] = [];
      for (const [i, c] of [
        ...filas(config.cargos),
        ...filas(config.configCargosDirectosJson),
      ].entries()) {
        const cat = registro(
          c.cargoDirectoCatalogo ??
            catalogos.find((v) => v.id === c.cargoDirectoCatalogoId),
        );
        if (!cat.id || cat.activo === false || c.activo === false) continue;
        cargos.push({
          codigo: String(cat.codigo),
          catalogoId: String(cat.id),
          aplicaMargen: Boolean(c.aplicaMargenOverride ?? cat.aplicaMargen),
          id: texto(c.id) ?? `${origen}:cargo:${i}`,
          nombre: String(cat.nombre),
          modo: texto(c.modoActivacion) ?? 'OBLIGATORIO',
          regla: c.condicionActivacionJson,
          nivel: texto(c.nivelCodigo),
          calculo: String(cat.modoCalculo),
          config: combinarConfigCargo(cat.configJson, c.configOverrideJson),
        });
      }
      return definirPaso(
        origen,
        String(p.familiaCodigo),
        String(p.nombre),
        config,
        texto(registro(recurso.centroCosto).id) ??
          texto(registro(recurso.maquina).centroCostoPrincipalId),
        texto(registro(recurso.maquina).id),
        cargos,
      );
    });
  return {
    id,
    nombre: `${revision.receta.producto.nombre} · ${revision.receta.nombre} · v${revision.numero}`,
    pasos: definiciones,
  };
}

function evaluarCondicion(
  regla: unknown,
  ctx: Record<string, unknown>,
  nombre: string,
) {
  const falta = variablesDeRegla(regla).find((k) => !(k in ctx));
  if (falta)
    throw new BadRequestException(
      `«${nombre}» necesita el dato «${falta}» de la receta. Completá ese paso desde el cotizador de catálogo o usá un paso libre.`,
    );
  const resultado = evaluarRegla(regla, ctx);
  if (resultado.error)
    throw new BadRequestException(`Revisá la condición de «${nombre}».`);
  return resultado.resultado;
}

export function resolverProduccion(
  dto: TrabajoMedidaDto,
  definiciones: Map<string, DefinicionPasoMedida>,
) {
  const pasos = dto.operaciones.map((o) => {
    const d = definiciones.get(o.clave);
    return {
      configPasoId: o.clave,
      rutaPasoId: o.origen === 'PRODUCTO' ? o.pasoOrigenId! : o.clave,
      nombreVisible: o.nombre,
      familiaCodigo: o.familiaCodigo,
      modoActivacion: d?.modoActivacion ?? 'OBLIGATORIO',
      condicionActivacionJson: d?.condicionActivacionJson,
      requiereRutaPasoIds: d?.requiereRutaPasoIds,
    };
  });
  const elegidos = Object.fromEntries(
    dto.operaciones.map((o) => [o.clave, o.elegido === true]),
  );
  const arrastre = resolverArrastreOpcionales(pasos, elegidos);
  if (arrastre.conflictos.length)
    throw new BadRequestException(
      `«${arrastre.conflictos[0].requeridoPorNombre}» necesita otro paso. ${arrastre.conflictos[0].motivo}.`,
    );
  const ctx = {
    cantidad: dto.cantidad,
    unidad: dto.unidad,
    opcionalesActivados: arrastre.opcionalesActivados,
  };
  const estados = resolverEstadosActivacion(pasos, ctx);
  const activos = dto.operaciones.filter((o, i) => {
    const p = pasos[i],
      estado = estados.get(o.clave);
    if (estado?.error) throw new BadRequestException(estado.error);
    if (estado) return estado.activado;
    if (p.modoActivacion === 'OPCIONAL')
      return arrastre.opcionalesActivados[o.clave];
    if (p.modoActivacion === 'CONDICIONAL')
      return evaluarCondicion(p.condicionActivacionJson, ctx, o.nombre);
    return p.modoActivacion === 'OBLIGATORIO';
  });
  if (!activos.length)
    throw new BadRequestException('Activá al menos un paso de producción.');
  return activos;
}

export function cargosDeOperacion(
  o: OperacionMedidaDto,
  paso: DefinicionPasoMedida | undefined,
  cantidad: number,
  subtotal: number,
) {
  const nivel =
    o.nivelCodigo ??
    (paso?.niveles.find((n) => n.esDefault) ?? paso?.niveles[0])?.codigo;
  if (nivel && !paso?.niveles.some((n) => n.codigo === nivel))
    throw new BadRequestException(
      `Revisá el nivel elegido para «${o.nombre}».`,
    );
  const cargos = (paso?.cargos ?? []).filter(
    (c) => !c.nivel || c.nivel === nivel,
  );
  if (
    o.cargosElegidos?.some(
      (id) => !cargos.some((c) => c.id === id && c.modo === 'OPCIONAL'),
    )
  )
    throw new BadRequestException(
      `Los cargos disponibles de «${o.nombre}» cambiaron. Revisá la selección.`,
    );
  return cargos.flatMap((c) => {
    const activo =
      c.modo === 'OBLIGATORIO' ||
      (c.modo === 'OPCIONAL' && o.cargosElegidos?.includes(c.id)) ||
      (c.modo === 'CONDICIONAL' &&
        evaluarCondicion(c.regla, { cantidad }, c.nombre));
    if (!activo) return [];
    try {
      return [
        {
          id: c.id,
          nombre: c.nombre,
          cargoCodigo: c.codigo,
          cargoDirectoCatalogoId: c.catalogoId,
          modoCalculo: c.calculo,
          aplicaMargen: c.aplicaMargen,
          opcional: c.modo === 'OPCIONAL',
          monto: calcularMontoCargo(
            c.calculo,
            c.config,
            { cantidad },
            subtotal,
          ),
        },
      ];
    } catch {
      const dato =
        c.calculo === 'POR_UNIDAD_INPUT'
          ? texto(c.config?.inputCantidad)
          : null;
      throw new BadRequestException(
        dato
          ? `El cargo «${c.nombre}» del paso «${o.nombre}» necesita el dato «${dato}» de la receta.`
          : `Revisá el importe configurado de «${c.nombre}» en «${o.nombre}».`,
      );
    }
  });
}
