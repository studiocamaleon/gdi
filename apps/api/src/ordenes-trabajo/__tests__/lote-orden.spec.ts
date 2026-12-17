import { ForbiddenException } from '@nestjs/common';
import { podarPlata } from '../../auth/margenes';
import { acomodarRectangulos } from '../../trabajos-medida/acomodo-rectangular';
import { planificarLoteOT } from '../lote-orden';
import {
  prepararLotesOrden,
  congelarLote,
  detalleLote,
} from '../lote-orden.persistencia';
import { materialesDeCotizaciones } from '../materiales-cotizacion.proyeccion';
import { proyectarMaterialesOrden } from '../materiales-orden.proyeccion';
import { OrdenesTrabajoService } from '../ordenes-trabajo.service';

const seleccion = [0, 1].map((indice) => ({ indice, rutaPasoId: 'imprimir' }));
function datos(manual = false, rollo = false) {
  return seleccion.map(({ indice }) => {
    const plano = acomodarRectangulos(
      [{ anchoMm: 450, altoMm: 900, cantidad: 1 }],
      {
        anchoMm: 1000,
        altoMm: rollo ? null : 1000,
        allowRotation: false,
        margins: { leftMm: 10, rightMm: 10, topMm: 10, bottomMm: 10 },
        spacing: { horizontalMm: 5, verticalMm: 5 },
      },
    )!;
    const costo = 100 * plano.cantidadCalculada;
    const material = {
      tipoLineaCosto: 'MATERIAL',
      materialVarianteId: 'placa',
      materialNombre: 'Soporte A',
      materialDisplayName: 'Soporte A',
      unidad: rollo ? 'metro_lineal' : 'hoja',
      contextoUnidadesSnapshot: {
        unidadStock: rollo ? 'metro_lineal' : 'placa',
      },
      cantidad: plano.cantidadCalculada,
      precioUnitario: 100,
      costoTotal: costo,
    };
    const paso = {
      activado: true,
      rutaPasoId: 'imprimir',
      nombreVisible: 'Impresión',
      familiaCodigo: 'impresion_por_area',
      materiales: [material],
      costoTotal: costo + 42,
      tiempo: {
        maquinaId: 'mesa',
        centroCostoId: 'impresion',
        tarifaHora: 60,
        totalMin: 42,
        setupMin: 10,
        cleanupMin: 2,
        runMin: 30,
        costo: 42,
        origenTiempo: manual ? 'manual_comercial' : 'calculado',
      },
      nestingResult: {
        ...plano,
        sustrato: { materialVarianteId: 'placa', nombre: 'Soporte A' },
      },
    };
    return {
      nombre: 'Cartel ' + indice,
      cantidad: 1,
      contexto: {},
      costos: {
        total: costo + 42,
        unitario: costo + 42,
        materialesTotal: costo,
        tiempoTotal: 42,
      },
      trazabilidad: { pasos: [paso] },
    };
  });
}
function preparar() {
  const fuentes = datos();
  const { pedido } = planificarLoteOT(fuentes, seleccion, 2);
  const cotizaciones = fuentes.map((f, i) => ({
    id: 'ci' + i,
    trazabilidadJson: f.trazabilidad,
    snapshotJson: { ejecucion: { costos: f.costos } },
    jobContextJson: {},
  }));
  const items = fuentes.map((f, i) => ({
    nombre: f.nombre,
    cotizacionItemId: 'ci' + i,
    cantidad: 1,
    subtotal: 310,
    total: 310,
  })) as Parameters<typeof prepararLotesOrden>[0];
  return { pedido, items, cotizaciones };
}
it('reparte una placa y una sola preparación, mantiene todos los minutos de corrida y cada pieza', () => {
  const fuentes = datos();
  const original = structuredClone(fuentes);
  const plan = planificarLoteOT(fuentes, seleccion, 2);
  expect(plan).toMatchObject({
    ahorro: 112,
    minutosAntes: 84,
    separado: 2,
    lote: { costoMaterialTotal: 100, duracionEstimadaMin: 72 },
  });
  expect(plan.lineas.map((l) => l.costos.total)).toEqual([86, 86]);
  expect(plan.lote.participantes.map((p) => p.piezas)).toEqual([
    ['P1-1'],
    ['P2-2'],
  ]);
  expect(fuentes).toEqual(original);
  expect(
    planificarLoteOT(datos(true), seleccion, 2).lote.duracionEstimadaMin,
  ).toBe(84);
  const vista = podarPlata(plan.lote);
  expect(vista).not.toHaveProperty('costoPreparacionTotal');
  expect(vista.participantes[1]).not.toHaveProperty('costoMaterialAsignado');
});
it.each([false, true])(
  'proyecta una reserva física tanto en borrador como en taller (rollo=%s)',
  (rollo) => {
    const plan = planificarLoteOT(datos(false, rollo), seleccion, 2);
    const virtual = materialesDeCotizaciones(
      plan.lineas.map((l) => ({
        id: String(l.indice),
        nombre: 'Cartel',
        cotizacion: l.traza,
      })),
    );
    const filas = plan.lineas.map((l) => ({
      id: String(l.indice),
      nombre: 'Cartel',
      parentItemId: null,
      contieneLotesEntrega: false,
      trazabilidadSnapshotJson: congelarLote(l),
      cotizacionItem: null,
      pasos: [
        {
          id: 'p' + l.indice,
          nombre: 'Imprimir',
          rutaPasoId: 'imprimir',
          nestingLoteId: plan.lote.id,
          nestingLoteRol: l.marca.operativo ? 'OPERATIVO' : 'PARTICIPANTE',
          nestingLoteSnapshotJson: l.marca.lote,
        },
      ],
    }));
    const emitida = proyectarMaterialesOrden('ot', filas);
    const borrador = proyectarMaterialesOrden(
      'ot',
      filas.map((f) => ({ ...f, pasos: [] })),
    );
    for (const lectura of [virtual, borrador, emitida]) {
      expect(lectura.pendientes).toEqual([]);
      expect(lectura.necesidades[0]).toMatchObject({
        cantidad: plan.lote.nestingResult.cantidadCalculada,
        estado: 'calculada',
      });
      expect(lectura.necesidades[0].origenes).toHaveLength(1);
    }
    expect(
      proyectarMaterialesOrden('otra', [filas[1]]).necesidades[0].estado,
    ).toBe('revisar');
  },
);
it('recalcula en servidor, exige permisos, rechaza cambios y no mezcla dos órdenes iguales', () => {
  const { items, cotizaciones, pedido } = preparar();
  const crear = () =>
    prepararLotesOrden(items, cotizaciones, [pedido], 2, true);
  const a = crear().get('ci0')!,
    b = crear().get('ci0')!;
  expect(a.marca.id).not.toBe(b.marca.id);
  expect(
    detalleLote(
      congelarLote(a),
      cotizaciones[0].snapshotJson,
      cotizaciones[0].trazabilidadJson,
      true,
    ),
  ).toMatchObject({ costoTotal: 86, individual: { costos: { total: 142 } } });
  expect(items.map((i) => i.total)).toEqual([310, 310]);
  expect(() =>
    prepararLotesOrden(items, cotizaciones, [pedido], 2, false),
  ).toThrow(ForbiddenException);
  expect(() =>
    prepararLotesOrden(items, cotizaciones, [pedido, pedido], 2, true),
  ).toThrow(/otra agrupación/);
  expect(() =>
    prepararLotesOrden(
      items,
      cotizaciones,
      [{ ...pedido, huella: 'caducada' }],
      2,
      true,
    ),
  ).toThrow(/Cambió/);
  items[0].fechaEntrega = '2027-02-01';
  items[1].fechaEntrega = '2027-02-02';
  expect(crear).toThrow(/fecha/);
});
it('rechaza diferencias de máquina, rotación, variantes y productos sin tiempo', () => {
  for (const cambiar of [
    (p: ReturnType<typeof datos>[0]['trazabilidad']['pasos'][0]) => {
      p.tiempo.maquinaId = 'otra';
    },
    (p: ReturnType<typeof datos>[0]['trazabilidad']['pasos'][0]) => {
      p.nestingResult.visualConfig.allowRotation = true;
    },
    (p: ReturnType<typeof datos>[0]['trazabilidad']['pasos'][0]) => {
      p.materiales[0].materialVarianteId = 'otra';
    },
    (p: ReturnType<typeof datos>[0]['trazabilidad']['pasos'][0]) => {
      p.tiempo.totalMin = 0;
    },
  ]) {
    const fuentes = datos();
    cambiar(fuentes[1].trazabilidad.pasos[0]);
    expect(() => planificarLoteOT(fuentes, seleccion, 2)).toThrow();
  }
});
it('une dependencias, conserva terminaciones y gates, impide materialización parcial o circular', async () => {
  const { lineas } = planificarLoteOT(datos(), seleccion, 2);
  const items = lineas.map((l) => ({ id: String(l.indice), ordenId: 'orden' }));
  const trazas = new Map(lineas.map((l) => [String(l.indice), l.traza]));
  const pasos = items.map((i) => ({
    id: 'p' + i.id,
    itemId: i.id,
    rutaPasoId: 'imprimir',
    nombre: 'Imprimir',
    duracionEstimadaMin: 36,
  }));
  const dependencias = [
    { predecesorPasoId: 'arte', sucesorPasoId: 'p1' },
    { predecesorPasoId: 'p1', sucesorPasoId: 'corte' },
  ];
  const tx = {
    ordenTrabajoItemPaso: {
      findMany: jest.fn().mockResolvedValue(pasos),
      update: jest.fn<void, [unknown]>(),
      updateMany: jest.fn<void, [unknown]>(),
    },
    ordenTrabajoPasoDependencia: {
      findMany: jest.fn().mockResolvedValue(dependencias),
      createMany: jest.fn(),
    },
    ordenTrabajoPasoGate: {
      findMany: jest.fn().mockResolvedValue([{ tipo: 'archivo' }]),
      createMany: jest.fn(),
    },
  };
  const servicio = Object.create(OrdenesTrabajoService.prototype) as {
    materializarLotesOrden: (
      tx: unknown,
      tenant: string,
      filas: typeof items,
      datos: typeof trazas,
    ) => Promise<void>;
  };
  const ejecutar = () =>
    servicio.materializarLotesOrden(tx, 'empresa', items, trazas);
  await ejecutar();
  expect(tx.ordenTrabajoItemPaso.update.mock.calls[0][0]).toMatchObject({
    where: { id: 'p0' },
    data: { nestingLoteRol: 'OPERATIVO', duracionEstimadaMin: 72 },
  });
  expect(tx.ordenTrabajoItemPaso.updateMany.mock.calls[0][0]).toMatchObject({
    where: { id: { in: ['p1'] } },
    data: { nestingLoteRol: 'PARTICIPANTE', duracionEstimadaMin: 0 },
  });
  expect(tx.ordenTrabajoPasoDependencia.createMany).toHaveBeenCalledWith(
    expect.objectContaining({
      data: [
        expect.objectContaining({
          predecesorPasoId: 'arte',
          sucesorPasoId: 'p0',
        }),
        expect.objectContaining({
          predecesorPasoId: 'p0',
          sucesorPasoId: 'corte',
        }),
      ],
    }),
  );
  expect(tx.ordenTrabajoPasoGate.createMany).toHaveBeenCalledTimes(1);
  dependencias.push({ predecesorPasoId: 'p0', sucesorPasoId: 'p1' });
  await expect(ejecutar()).rejects.toThrow(/ciclo/);
  items[1].ordenId = 'otra';
  await expect(ejecutar()).rejects.toThrow(/incompleto/);
});
