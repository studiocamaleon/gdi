import type { Server } from 'node:http';
import type { Prisma } from '@prisma/client';
import { ForbiddenException, type INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PDFDocument } from 'pdf-lib';
import request from 'supertest';
import { PermisosGuard } from '../../auth/permisos.guard';
import { PrismaService } from '../../prisma/prisma.service';
import { CapacidadesEmpresaService } from '../../suscripciones/capacidades-empresa.service';
import { PrioridadesTallerController } from '../prioridades-taller.controller';
import { PrioridadesTallerService } from '../prioridades-taller.service';

const paso = (id: string, estado: string, duracionEstimadaMin = 10) => ({
  id,
  estado,
  duracionEstimadaMin,
  nombre: id,
  indice: 1,
  nodoClave: id,
});
const producto = {
  id: 'item',
  nombre: 'Tarjetas',
  cantidad: 1.25,
  cantidadUnidad: 'm²',
  fechaEntrega: new Date('2026-11-02'),
  pasos: [paso('Corte', 'pendiente')],
};
const orden = {
  numero: 'OT-2026-0101',
  estado: 'produccion',
  produccionControlada: true,
  fechaEntrega: new Date('2026-11-04'),
  cliente: { nombre: 'Tienda Demo' },
  vendedor: { nombreCompleto: 'Persona de Prueba' },
  items: [producto],
};
const tenantId = 'imprenta-ficticia';
const findMany = jest.fn<
  Promise<unknown[]>,
  [Prisma.OrdenTrabajoFindManyArgs]
>();
const tx = {
  tenant: {
    findUniqueOrThrow: jest.fn().mockResolvedValue({ nombre: 'Taller Demo' }),
  },
  datosEmpresa: {
    findUnique: jest
      .fn()
      .mockResolvedValue({ zonaHoraria: 'America/Argentina/Buenos_Aires' }),
  },
  ordenTrabajo: { findMany },
};
const prisma = { $transaction: (fn: (db: typeof tx) => unknown) => fn(tx) };
const servicio = new PrioridadesTallerService(prisma as never);

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('Prioridades de taller', () => {
  it('consulta las dos situaciones de la empresa sin paginar y respeta la fecha local del corte', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-04T01:30:00Z'));
    findMany.mockResolvedValue([orden]);
    const informe = await servicio.consultar(tenantId);
    expect(informe).toMatchObject({
      hoy: '2026-11-03',
      hora: '22:30',
      empresa: 'Taller Demo',
    });
    const consulta = findMany.mock.calls[0][0];
    expect(consulta.where).toEqual({
      tenantId,
      estado: { in: ['pendiente', 'produccion'] },
    });
    expect(consulta.orderBy).toEqual([
      { fechaEntrega: { sort: 'asc', nulls: 'last' } },
      { numero: 'asc' },
    ]);
    expect(consulta.take).toBeUndefined();
    expect(consulta.select).toMatchObject({
      items: {
        where: { tenantId },
        select: { pasos: { where: { tenantId } } },
      },
    });
    expect(informe.ordenes[0]).toMatchObject({
      entrega: '2026-11-04',
      cliente: 'Tienda Demo',
      vendedor: 'Persona de Prueba',
      items: [
        {
          cantidad: '1,25 m²',
          entrega: '2026-11-02',
          estado: 'Pendiente',
          paso: 'Corte',
        },
      ],
    });
  });

  it('incluye el trabajo de los componentes, evita duplicar los lotes y respeta dependencias', async () => {
    findMany.mockResolvedValue([
      {
        ...orden,
        items: [
          {
            ...producto,
            pasos: [
              {
                ...paso('Armado', 'pendiente', 20),
                dependenciasEntrantes: [{ predecesorPasoId: 'Corte' }],
              },
              { ...paso('Lote', 'hecho', 80), nestingLoteRol: 'PARTICIPANTE' },
            ],
          },
          {
            ...producto,
            id: 'componente',
            parentItemId: producto.id,
            pasos: [paso('Diseño', 'hecho'), paso('Corte', 'pendiente')],
          },
        ],
      },
    ]);
    const { ordenes } = await servicio.consultar(tenantId);
    expect(ordenes[0].avance).toBe(25);
    expect(ordenes[0].items).toHaveLength(1);
    expect(ordenes[0].items[0]).toMatchObject({
      estado: 'En producción',
      paso: 'Corte',
      avance: 25,
    });
  });

  it('distingue pausas, bloqueos, entregas parciales, compras y órdenes sin avance calculable', async () => {
    const casos = [
      { pasos: [paso('Corte', 'bloqueado')] },
      { pasos: [paso('Corte', 'pausado')] },
      { pasos: [paso('Corte', 'en_curso')] },
      { pasos: [paso('Corte', 'hecho')] },
      { pasos: [], entregadoEl: new Date() },
      { pasos: [], listoEnMostradorEl: new Date() },
      {
        pasos: [
          {
            ...paso('Barniz', 'pendiente'),
            tipoEjecucion: 'tercerizado',
            estadoCompra: 'pedido',
          },
        ],
      },
      {
        pasos: [
          {
            ...paso('Imprimir', 'pendiente'),
            gatesOperativos: [{ tipo: 'MATERIAL', estado: 'PENDIENTE' }],
          },
        ],
      },
      { pasos: [], fechaEntrega: null },
    ];
    findMany.mockResolvedValue([
      {
        ...orden,
        items: casos.map((c, i) => ({ ...producto, ...c, id: String(i) })),
      },
      {
        ...orden,
        estado: 'pendiente',
        fechaEntrega: null,
        produccionControlada: false,
        items: [{ ...producto, pasos: [], fechaEntrega: null }],
      },
    ]);
    const { ordenes } = await servicio.consultar(tenantId);
    expect(ordenes[0].items.map((i) => i.estado)).toEqual([
      'Bloqueado',
      'Pausado',
      'En curso',
      'Finalizado',
      'Entregado',
      'Listo en mostrador',
      'Pedido a proveedor',
      'En espera',
      'Sin ruta',
    ]);
    expect(ordenes[0].items.at(-1)?.entrega).toBe('2026-11-04');
    expect(ordenes[1]).toMatchObject({
      estado: 'Pendiente',
      avance: null,
      entrega: null,
      items: [{ estado: 'Control manual', entrega: null, avance: null }],
    });
  });
});

describe('GET de prioridades desde Planificación', () => {
  let app: INestApplication<Server>;
  const exigirIncluida = jest.fn();
  const url = '/ordenes-trabajo/planificacion/prioridades.pdf';
  let permisos: string[];
  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [PrioridadesTallerController],
      providers: [
        PrioridadesTallerService,
        { provide: PrismaService, useValue: prisma },
        { provide: CapacidadesEmpresaService, useValue: { exigirIncluida } },
      ],
    }).compile();
    app = modulo.createNestApplication();
    app.use((req: { auth?: unknown }, _res: unknown, next: () => void) => {
      req.auth = { tenantId, permisos: new Set(permisos) };
      next();
    });
    app.useGlobalGuards(new PermisosGuard(new Reflector()));
    await app.init();
  });
  beforeEach(() => {
    permisos = ['acceso.por_vista', 'produccion.planificacion.ver'];
  });
  afterAll(async () => {
    await app.close();
  });

  it('exige el permiso de Planificación además de las capacidades del plan', async () => {
    permisos = ['acceso.por_vista', 'produccion.tablero.ver'];
    await request(app.getHttpServer()).get(url).expect(403);
    expect(findMany).not.toHaveBeenCalled();
  });

  it.each(['planificacion_avanzada', 'documentos_pdf'])(
    'rechaza si falta %s',
    async (clave) => {
      exigirIncluida.mockImplementation((_id: string, funcion: string) => {
        if (funcion === clave) throw new ForbiddenException();
      });
      await request(app.getHttpServer()).get(url).expect(403);
      expect(findMany).not.toHaveBeenCalled();
      exigirIncluida.mockReset();
    },
  );

  it('no descarga un PDF vacío', async () => {
    findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get(url).expect(204);
  });

  it('genera un adjunto A4 multipágina para una OT extensa con la empresa de la sesión', async () => {
    const items = Array.from({ length: 90 }, (_, i) => ({
      ...producto,
      id: 'demo-' + i,
      nombre: 'Producto de prueba ' + i,
    }));
    findMany.mockResolvedValue([{ ...orden, items }]);
    const res = await request(app.getHttpServer())
      .get(url + '?tenantId=otra')
      .expect(200)
      .expect('Content-Type', /application\/pdf/)
      .expect('Cache-Control', /no-store/)
      .expect(
        'Content-Disposition',
        /^attachment; filename="prioridades-taller-\d{4}-\d{2}-\d{2}\.pdf"$/,
      );
    expect(findMany.mock.calls[0][0].where?.tenantId).toBe(tenantId);
    if (!Buffer.isBuffer(res.body))
      throw new Error('La respuesta debe ser binaria');
    const pdf = await PDFDocument.load(res.body);
    expect(pdf.getPageCount()).toBeGreaterThan(2);
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28, 1);
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(841.89, 1);
  });
});
