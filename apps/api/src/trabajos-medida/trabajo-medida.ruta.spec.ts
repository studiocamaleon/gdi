import { randomUUID } from 'node:crypto';
import type { CurrentAuth } from '../auth/auth.types';
import type { TrabajoMedidaDto } from './trabajo-medida.dto';
import { TrabajosMedidaService } from './trabajos-medida.service';
import { PERMISO_TRABAJO_MEDIDA } from './trabajo-medida.permiso';
import { materialesDeCotizaciones } from '../ordenes-trabajo/materiales-cotizacion.proyeccion';

const tenantId = randomUUID();
const estacionId = randomUUID();
const rutaId = randomUUID();
const base = {
  clave: randomUUID(),
  nombre: 'Diseño',
  familiaCodigo: 'diseno_grafico',
};
const manual = {
  clave: randomUUID(),
  nombre: 'Armado',
  familiaCodigo: 'trabajo_manual',
  estacionId,
};
const entrada: TrabajoMedidaDto = {
  nombre: 'Cartel de prueba',
  descripcion: '',
  cantidad: 1,
  unidad: 'unidad',
  precio: 100,
  basePrecio: 'TOTAL',
  tipoPrecio: 'NETO',
  categoriaFiscal: 'exento',
  costos: { materiales: 0, otros: [] },
  rutaOrigenId: rutaId,
  produccion: true,
  operaciones: [base, manual],
};
const auth = {
  tenantId,
  userId: randomUUID(),
  permisos: new Set([PERMISO_TRABAJO_MEDIDA]),
} as CurrentAuth;
function servicio(asignarRuta = true, buscar = jest.fn()) {
  const listaVacia = { findMany: jest.fn().mockResolvedValue([]) };
  const db = {
    materiaPrimaVariante: { findFirst: buscar },
    datosEmpresa: { findUnique: jest.fn().mockResolvedValue(null) },
    centroCosto: listaVacia,
    centroCostoTarifaPeriodo: listaVacia,
    maquina: listaVacia,
    productoImpuestoCatalogo: listaVacia,
    productoComisionCatalogo: listaVacia,
    configuracionFiscal: { findUnique: jest.fn().mockResolvedValue(null) },
    ruta: {
      findFirst: jest.fn().mockResolvedValue({
        nombre: 'Ruta de prueba',
        pasos: [{ id: base.clave, familiaCodigo: base.familiaCodigo }],
      }),
    },
    estacion: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: estacionId,
          activo: true,
          maquinas: [],
          reglas: asignarRuta
            ? [{ tipo: 'paso', valor: base.familiaCodigo }]
            : [],
        },
      ]),
    },
  };
  return new TrabajosMedidaService(
    db as never,
    {
      crear: jest.fn().mockResolvedValue({
        id: 'cambio-de-prueba',
        monedaDestino: 'ARS',
        tasa: 1000,
      }),
    } as never,
    { exigir: jest.fn().mockResolvedValue(undefined) } as never,
  );
}
it('conserva la estación manual en la trazabilidad y usa las reglas para el paso de la ruta', async () => {
  const { result } = await servicio().calcular(auth, entrada);
  expect(result.cotizacion.pasos.map((p) => p.estacionManualId)).toEqual([
    undefined,
    estacionId,
  ]);
  expect(result.cotizacion.trabajoMedida.operaciones).toEqual([base, manual]);
});
it('rechaza una ruta cuyo paso no se puede enviar a una estación', async () => {
  await expect(servicio(false).calcular(auth, entrada)).rejects.toThrow(
    'estación activa',
  );
});
it('impide guardar sin producción, sin pasos o con un paso manual que omite la estación', async () => {
  for (const cambios of [
    { produccion: false },
    { operaciones: [] },
    { operaciones: [{ ...manual, estacionId: null }] },
  ]) {
    await expect(
      servicio().guardar(auth, { ...entrada, ...cambios }),
    ).rejects.toThrow(/ruta de producción|estación/);
  }
});

const variante = {
  id: randomUUID(),
  sku: 'PVC-TEST',
  nombreVariante: 'Blanco',
  moneda: 'ARS',
  precioReferencia: 150,
  unidadPrecio: 'PLACA',
  unidadStock: 'PLACA',
  unidadUso: 'PLACA',
  atributosVarianteJson: { ancho: 1, alto: 2 },
  materiaPrima: {
    nombre: 'Placa',
    templateId: 'sustrato_rigido_v1',
    subfamilia: 'SUSTRATO_RIGIDO',
  },
};
const medido: TrabajoMedidaDto = {
  ...entrada,
  unidad: 'm2',
  cantidad: 1.2,
  formato: {
    piezas: [{ anchoMm: 600, altoMm: 1000, cantidad: 2 }],
    varianteId: variante.id,
    operacionClave: manual.clave,
    rotar: true,
    margenMm: 0,
    separacionMm: 0,
  },
};
const conInventario = {
  ...auth,
  permisos: new Set([...auth.permisos!, 'inventario.stock.ver']),
} as CurrentAuth;

it('proyecta la placa completa en el paso elegido, sin cobrar dos veces ni redondear por pieza', async () => {
  const buscar = jest.fn().mockResolvedValue(variante);
  const { result, resumen } = await servicio(true, buscar).calcular(
    conInventario,
    medido,
  );
  expect(buscar.mock.calls[0]).toMatchObject([
    {
      where: {
        tenantId,
        activo: true,
        id: variante.id,
        materiaPrima: { tenantId, activo: true },
      },
    },
  ]);
  expect(resumen.costoTotal).toBe(150);
  expect(result.cotizacion.pasos[0].materiales).toHaveLength(0);
  expect(result.cotizacion.pasos[1].nestingResult).toMatchObject({
    cantidadCalculada: 1,
    aprovechamientoPct: 60,
    piezasAcomodadas: 2,
  });
  const { necesidades } = materialesDeCotizaciones([
    { id: 'panel', nombre: 'Panel', cotizacion: result.cotizacion },
  ]);
  expect(necesidades).toMatchObject([
    { varianteId: variante.id, cantidad: 1, unidad: 'placa' },
  ]);
  const total = {
    ...medido,
    costos: { ...medido.costos, modo: 'TOTAL' as const, totalEstimado: 215 },
  };
  const guardado = await servicio(true, buscar).calcular(conInventario, total);
  expect(guardado.result.cotizacion.costos).toMatchObject({
    materialesTotal: 150,
    cargosDirectosTotal: 65,
    total: 215,
  });
  await expect(
    servicio(true, buscar).calcular(conInventario, {
      ...total,
      costos: { ...total.costos, totalEstimado: 40 },
    }),
  ).rejects.toThrow(/cubrir el soporte/);
});

it('convierte un rollo de 1,5 m con margen al consumo lineal, al precio por m² y a la moneda del documento', async () => {
  const buscar = jest.fn().mockResolvedValue({
    ...variante,
    moneda: 'USD',
    precioReferencia: 2,
    unidadPrecio: 'M2',
    unidadStock: 'METRO_LINEAL',
    unidadUso: 'M2',
    atributosVarianteJson: { ancho: 1.5, largo: 25 },
    materiaPrima: {
      nombre: 'Lona',
      templateId: 'sustrato_rollo_flexible_v1',
      subfamilia: 'SUSTRATO_ROLLO_FLEXIBLE',
    },
  });
  const { result, resumen } = await servicio(true, buscar).calcular(
    conInventario,
    {
      ...medido,
      formato: { ...medido.formato!, margenMm: 10, rotar: false },
    },
  );
  const paso = result.cotizacion.pasos[1];
  expect(paso.nestingResult!.cantidadCalculada).toBeCloseTo(1.02);
  expect(paso.materiales[0].unidad).toBe('metro_lineal');
  expect(resumen.costoTotal).toBe(3060);
});

it('rechaza una cantidad alterada, un soporte ajeno o un paso que ya no existe', async () => {
  const buscar = jest.fn().mockResolvedValue(null);
  await expect(servicio(true, buscar).calcular(auth, medido)).rejects.toThrow(
    /acceso al inventario/,
  );
  await expect(
    servicio(true, buscar).calcular(conInventario, { ...medido, cantidad: 1 }),
  ).rejects.toThrow(/cantidad comercial/);
  await expect(
    servicio(true, buscar).calcular(conInventario, {
      ...medido,
      formato: { ...medido.formato!, operacionClave: randomUUID() },
    }),
  ).rejects.toThrow(/paso de producción/);
  expect(buscar).not.toHaveBeenCalled();
  await expect(
    servicio(true, buscar).calcular(conInventario, medido),
  ).rejects.toThrow(/no está disponible/);
  expect(buscar).toHaveBeenCalledTimes(1);
});

it('exige una nueva revisión si el precio del soporte cambia antes de guardar', async () => {
  const buscar = jest
    .fn()
    .mockResolvedValueOnce(variante)
    .mockResolvedValue({ ...variante, precioReferencia: 200 });
  const api = servicio(true, buscar);
  const { huellaCalculo } = await api.calcular(conInventario, medido);
  await expect(
    api.guardar(conInventario, { ...medido, huellaCalculo }),
  ).rejects.toThrow(/Volvé a revisar el cálculo/);
});

it('valida que entren las piezas y limita el acomodo sin limitar el cálculo de área', async () => {
  const buscar = jest.fn().mockResolvedValue(variante);
  const api = servicio(true, buscar);
  await expect(
    api.calcular(conInventario, {
      ...medido,
      formato: { ...medido.formato!, margenMm: 240 },
    }),
  ).rejects.toThrow(/no entran en el soporte/);
  const grande = {
    ...medido,
    cantidad: 5.01,
    formato: {
      ...medido.formato!,
      piezas: [{ anchoMm: 100, altoMm: 100, cantidad: 501 }],
    },
  };
  await expect(api.calcular(conInventario, grande)).rejects.toThrow(
    /500 piezas/,
  );
  const soloMedidas = await api.calcular(auth, {
    ...grande,
    formato: {
      ...grande.formato,
      varianteId: undefined,
      operacionClave: undefined,
    },
  });
  expect(soloMedidas.result.cotizacion.cantidadPedida).toBe(5.01);
  expect(soloMedidas.result.cotizacion.pasos[1].materiales).toHaveLength(0);
  expect(buscar).toHaveBeenCalledTimes(1);
});
