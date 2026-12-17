import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrevisionMaterialesService } from '../prevision-materiales.service';

it('muestra las reservas de los saldos activos sin restarlas dos veces ni mezclar ubicaciones', async () => {
  const varianteId = randomUUID();
  const vacio = { findMany: jest.fn().mockResolvedValue([]) };
  const tx = {
    politicaReservasMaterial: {
      findUnique: jest
        .fn()
        .mockResolvedValue({ habilitada: true, modo: 'MANUAL' }),
    },
    datosEmpresa: { findUnique: jest.fn().mockResolvedValue(null) },
    materiaPrimaVariante: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: varianteId,
          activo: true,
          materiaPrima: {
            nombre: 'Placa de prueba',
            activo: true,
            unidadStock: 'PLACA',
          },
        },
      ]),
    },
    stockMateriaPrimaVariante: {
      findMany: jest.fn().mockResolvedValue([
        {
          varianteId,
          ubicacionId: 'A',
          cantidadDisponible: new Prisma.Decimal(4),
        },
        {
          varianteId,
          ubicacionId: 'B',
          cantidadDisponible: new Prisma.Decimal(5),
        },
      ]),
    },
    reservaMaterialOt: {
      findMany: jest.fn().mockResolvedValue(
        ['A', 'B', 'otra'].map((ubicacionId, i) => ({
          necesidad: { varianteId },
          ubicacionId,
          cantidad: new Prisma.Decimal([3, 1, 12][i]),
        })),
      ),
    },
    lineaOrdenCompra: vacio,
    ofertaCompra: vacio,
    necesidadMaterialOt: vacio,
    coberturaCompra: vacio,
  };
  const servicio = new PrevisionMaterialesService(
    {} as never,
    { incluida: jest.fn().mockResolvedValue(true) } as never,
  );
  const prevision = await servicio.consultar(
    randomUUID(),
    {
      materiales: [
        { varianteId, cantidad: 6, unidad: 'placa', consumible: false },
      ],
      pendientes: 0,
    },
    new Date('2026-12-14T12:00:00Z'),
    tx as never,
  );
  expect(prevision.materiales[0]).toMatchObject({
    necesario: 6,
    reservado: 4,
    libre: 5,
    faltante: 1,
  });
  expect(prevision.estado).toBe('por_confirmar');
});
