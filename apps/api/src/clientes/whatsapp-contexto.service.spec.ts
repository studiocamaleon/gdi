import 'reflect-metadata';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { validate } from 'class-validator';
import type { CurrentAuth } from '../auth/auth.types';
import { PERMISO_KEY, SOLO_AUTENTICADO_KEY } from '../auth/permiso.decorator';
import type { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import type { PrismaService } from '../prisma/prisma.service';
import { WhatsappContextoDto } from './dto/whatsapp-contexto.dto';
import { WhatsappContextoController } from './whatsapp-contexto.controller';
import { WhatsappContextoService } from './whatsapp-contexto.service';

const tenantId = '11111111-1111-4111-8111-111111111111';
const clienteId = '22222222-2222-4222-8222-222222222222';
const otroId = '33333333-3333-4333-8333-333333333333';
const auth: CurrentAuth = {
  tenantId,
  userId: 'user',
  membershipId: 'member',
  sessionId: 'session',
  role: 'ADMINISTRADOR',
  email: 'prueba@example.invalid',
  permisos: new Set(['crm.clientes.ver', 'produccion.tablero.ver']),
};
const candidato = {
  id: clienteId,
  nombre: 'Cliente de prueba',
  razonSocial: null,
  activo: true,
  telefonoCodigo: '011',
  telefonoNumero: '15 23456789',
  paisCodigo: 'AR',
  contactoNombre: null as string | null,
};
function setup(candidatos = [candidato]) {
  const actual = jest.fn().mockResolvedValue({
    contrato: {
      funciones: {
        ordenes: true,
        cuentas_cobrar: true,
        cobros: true,
        presupuestos: true,
        cotizacion: true,
      },
    },
    acceso: { modo: 'operativo' },
  });
  const prisma = {
    $queryRaw: jest.fn().mockResolvedValue(candidatos),
    tenant: {
      findUniqueOrThrow: jest
        .fn()
        .mockResolvedValue({ id: tenantId, nombre: 'Empresa de prueba' }),
    },
    ordenTrabajo: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'orden',
          numero: 'OT-2026-0001',
          estado: 'produccion',
          total: '100.50',
          cobradoTotal: '25.10',
          publicToken: 'secreto',
          pasos: [
            { estado: 'hecho', duracionEstimadaMin: 10 },
            { estado: 'pendiente', duracionEstimadaMin: 30 },
            {
              estado: 'hecho',
              duracionEstimadaMin: 120,
              nestingLoteRol: 'PARTICIPANTE',
            },
          ],
          fechaEntrega: new Date('2026-09-08T00:00:00Z'),
          createdAt: new Date('2026-09-04T13:00:00Z'),
          items: [
            {
              nombre: 'Cartel corpóreo en Polyfan',
              cantidad: '2',
              cantidadUnidad: 'u.',
            },
          ],
        },
      ]),
    },
  };
  return {
    prisma,
    actual,
    servicio: new WhatsappContextoService(
      prisma as unknown as PrismaService,
      { actual } as unknown as CapacidadesEmpresaService,
    ),
  };
}

describe('Contexto de Grafo para WhatsApp', () => {
  it('vincula formatos argentinos y consulta sólo órdenes de ese cliente y tenant', async () => {
    const { servicio, prisma } = setup();
    const result = await servicio.contexto(auth, {
      telefono: '+54 9 11 2345 6789',
    });
    expect(result.estado).toBe('encontrado');
    expect(result.cliente?.id).toBe(clienteId);
    expect(result.ordenes[0].fechaEntrega).toBe('2026-09-08');
    expect(result.ordenes[0].items[0].cantidad).toBe(2);
    expect(prisma.ordenTrabajo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId, clienteId },
        take: 10,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    const args = prisma.$queryRaw.mock.calls[0] as [
      TemplateStringsArray,
      ...unknown[],
    ];
    const sql = args[0].join('?');
    expect(sql).toContain('c."tenantId" = ?::uuid');
    expect(sql).toContain('t."tenantId" = ?::uuid AND c."tenantId" = ?::uuid');
    expect(args.slice(1)).toEqual([
      tenantId,
      '%456789',
      tenantId,
      tenantId,
      '%456789',
    ]);
    const [query] = prisma.ordenTrabajo.findMany.mock.calls[0] as [
      {
        select: Record<string, unknown>;
      },
    ];
    expect(query.select).not.toHaveProperty('total');
    expect(query.select).not.toHaveProperty('cobradoTotal');
    expect(query.select).not.toHaveProperty('publicToken');
  });

  it('no confunde números con el mismo sufijo', async () => {
    const { servicio, prisma } = setup([
      { ...candidato, telefonoCodigo: '011', telefonoNumero: '55456789' },
    ]);
    const result = await servicio.contexto(auth, {
      telefono: '+54 9 11 2345 6789',
    });
    expect(result.estado).toBe('sin_coincidencias');
    expect(result.cliente).toBeNull();
    expect(prisma.ordenTrabajo.findMany).not.toHaveBeenCalled();
  });

  it('encuentra un contacto secundario y deduplica su ficha', async () => {
    const { servicio } = setup([
      candidato,
      { ...candidato, contactoNombre: 'María' },
      { ...candidato, contactoNombre: 'María' },
    ]);
    const result = await servicio.contexto(auth, {
      telefono: '+5491123456789',
    });
    expect(result.coincidencias).toHaveLength(1);
    expect(result.cliente?.contactos).toEqual(['María']);
  });

  it('exige elegir entre clientes que comparten teléfono y rechaza IDs ajenos', async () => {
    const { servicio, prisma } = setup([
      candidato,
      { ...candidato, id: otroId, nombre: 'Otra ficha' },
    ]);
    const input = { telefono: '+5491123456789' };
    expect((await servicio.contexto(auth, input)).estado).toBe(
      'seleccionar_cliente',
    );
    expect(prisma.ordenTrabajo.findMany).not.toHaveBeenCalled();
    expect(
      (await servicio.contexto(auth, { ...input, clienteId: otroId })).cliente
        ?.id,
    ).toBe(otroId);
    await expect(
      servicio.contexto(auth, {
        ...input,
        clienteId: '44444444-4444-4444-8444-444444444444',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('no consulta clientes sin crm.clientes.ver ni órdenes sin el permiso correspondiente', async () => {
    const { servicio, prisma } = setup();
    const input = { telefono: '+5491123456789' };
    await expect(
      servicio.contexto(
        { ...auth, permisos: new Set(['produccion.tablero.ver']) },
        input,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    const result = await servicio.contexto(
      { ...auth, permisos: new Set(['crm.clientes.ver']) },
      input,
    );
    expect(result.cliente?.id).toBe(clienteId);
    expect(result.permisos.ordenes).toBe(false);
    expect(result.ordenes).toEqual([]);
    expect(prisma.ordenTrabajo.findMany).not.toHaveBeenCalled();
  });

  it('admite teléfonos internacionales e informa clientes inactivos', async () => {
    const { servicio } = setup([
      {
        ...candidato,
        telefonoCodigo: '+34',
        telefonoNumero: '612345678',
        paisCodigo: 'ES',
        activo: false,
      },
    ]);
    const result = await servicio.contexto(auth, {
      telefono: '+34 612 345 678',
    });
    expect(result.cliente?.activo).toBe(false);
    expect(result.telefono).toBe('+34612345678');
  });

  it.each(['123', '2966123456', '+54 12', '+5491123456789 OR 1=1'])(
    'rechaza teléfono inválido: %s',
    async (telefono) => {
      const { servicio, prisma } = setup();
      await expect(servicio.contexto(auth, { telefono })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    },
  );

  it('mantiene las rutas autenticadas y valida parámetros HTTP', async () => {
    expect(
      Reflect.getMetadata(
        PERMISO_KEY,
        // eslint-disable-next-line @typescript-eslint/unbound-method -- Se inspeccionan decoradores, no se invoca el método.
        WhatsappContextoController.prototype.contexto,
      ),
    ).toEqual(['crm.clientes.ver']);
    expect(
      Reflect.getMetadata(
        SOLO_AUTENTICADO_KEY,
        // eslint-disable-next-line @typescript-eslint/unbound-method -- Se inspeccionan decoradores, no se invoca el método.
        WhatsappContextoController.prototype.sesion,
      ),
    ).toBe(true);
    const invalid = Object.assign(new WhatsappContextoDto(), {
      telefono: '2966123456',
      clienteId: '../otro',
    });
    expect(
      (await validate(invalid)).map((error) => error.property).sort(),
    ).toEqual(['clienteId', 'telefono']);
  });
});

describe('Acceso al detalle de WhatsApp Web', () => {
  const input = { telefono: '+5491123456789' };
  const comercial = {
    ...auth,
    permisos: new Set([
      'crm.clientes.ver',
      'comercial.ordenes.ver',
      'comercial.ordenes.gestionar',
      'comercial.presupuestos.gestionar',
    ]),
  };
  const cobrador = {
    ...comercial,
    permisos: new Set([...comercial.permisos, 'administracion.cobrar']),
  };

  it('distingue el permiso de cobro del acceso a los datos y del estado de la ficha', async () => {
    const { servicio, prisma } = setup();
    const lector = await servicio.contexto(comercial, input, 'panel');
    expect(lector.permisos).toMatchObject({ registrarPago: false });
    expect(lector.ordenes[0]).not.toHaveProperty('registrarPago', true);
    const habilitado = await servicio.contexto(cobrador, input, 'panel');
    expect(habilitado.permisos).toMatchObject({ registrarPago: true });
    expect(habilitado.ordenes[0]).toHaveProperty('registrarPago', true);
    expect(habilitado.ordenes[0]).not.toHaveProperty('pagos');
    expect(habilitado).not.toHaveProperty('saldo');
    const [orden] = (await prisma.ordenTrabajo.findMany()) as [
      { total: string },
    ];
    for (const cambio of [
      { estado: 'cancelada' },
      { estado: 'borrador' },
      { cobradoTotal: orden.total },
    ]) {
      prisma.ordenTrabajo.findMany.mockResolvedValueOnce([
        { ...orden, ...cambio },
      ]);
      const r = await servicio.contexto(cobrador, input, 'panel');
      expect(r.ordenes[0]).not.toHaveProperty('registrarPago', true);
    }
    const inactivo = await setup([
      { ...candidato, activo: false },
    ]).servicio.contexto(cobrador, input, 'panel');
    expect(inactivo.permisos).toMatchObject({ registrarPago: false });
    expect(inactivo.ordenes[0]).not.toHaveProperty('registrarPago', true);
  });

  it('respeta el modo de consulta y la continuidad del cobro sólo para órdenes habilitadas', async () => {
    const { servicio, actual, prisma } = setup();
    const [orden] = (await prisma.ordenTrabajo.findMany()) as [
      { total: string },
    ];
    prisma.ordenTrabajo.findMany.mockResolvedValue([
      { ...orden, cobrosHabilitadosEmision: true },
      { ...orden, cobrosHabilitadosEmision: false },
    ]);
    const contrato = {
      funciones: { ordenes: true, identidad: true, cobros: false },
    };
    actual.mockResolvedValue({ contrato, acceso: { modo: 'operativo' } });
    const r = await servicio.contexto(cobrador, input, 'panel');
    expect(r.permisos).toMatchObject({ registrarPago: false });
    expect(r.ordenes[0]).toHaveProperty('registrarPago', true);
    expect(r.ordenes[1]).not.toHaveProperty('registrarPago', true);
    actual.mockResolvedValue({ contrato, acceso: { modo: 'solo_lectura' } });
    const soloLectura = await servicio.contexto(cobrador, input, 'panel');
    expect(soloLectura.ordenes[0]).not.toHaveProperty('registrarPago', true);
  });

  it('usa el avance ponderado del taller sin exponer pasos, cobros ni tokens', async () => {
    const { servicio, prisma } = setup();
    const result = await servicio.contexto(auth, input, 'panel');
    expect(result.ordenes[0].avance).toEqual({
      porcentaje: 25,
      operaciones: 2,
      completadas: 1,
      base: 'tiempo_estimado',
    });
    for (const campo of [
      'pasos',
      'total',
      'cobradoTotal',
      'pagos',
      'publicToken',
    ])
      expect(result.ordenes[0]).not.toHaveProperty(campo);
    expect(result).not.toHaveProperty('saldo');
    expect(result).not.toHaveProperty('presupuestos');
    const [consulta] = prisma.ordenTrabajo.findMany.mock.calls[0] as [
      { select: Record<string, unknown> },
    ];
    expect(consulta.select).not.toHaveProperty('total');
    expect(consulta.select).not.toHaveProperty('cobradoTotal');
  });

  it('no amplía las consultas de otras bandejas ni revela datos antes de resolver un número compartido', async () => {
    const { servicio, actual } = setup([
      candidato,
      { ...candidato, id: otroId },
    ]);
    const pendiente = await servicio.contexto(auth, input, 'panel');
    expect(pendiente.estado).toBe('seleccionar_cliente');
    expect(pendiente.ordenes).toEqual([]);
    const inbox = await servicio.contexto(auth, { ...input, clienteId });
    expect(inbox.ordenes[0]).not.toHaveProperty('avance');
    expect(inbox.ordenes[0]).not.toHaveProperty('pagos');
    expect(actual).not.toHaveBeenCalled();
  });

  it('muestra el avance de la ficha comercial y evita las altas en clientes inactivos', async () => {
    const { servicio } = setup([{ ...candidato, activo: false }]);
    const result = await servicio.contexto(comercial, input, 'panel');
    expect(result.permisos).toMatchObject({
      crearOrden: false,
      crearPresupuesto: false,
    });
    expect(result.ordenes[0].avance?.porcentaje).toBe(25);
  });

  it('respeta el plan y el modo de consulta incluso con permisos personales de gestión', async () => {
    const { servicio, actual } = setup();
    actual.mockResolvedValue({
      contrato: { funciones: { cotizacion: true, ordenes: true } },
      acceso: { modo: 'solo_lectura' },
    });
    const permisos = new Set([
      ...comercial.permisos,
      'administracion.cobrar.ver',
      'comercial.presupuestos.ver',
    ]);
    const result = await servicio.contexto(
      { ...auth, permisos },
      input,
      'panel',
    );
    expect(result.permisos).toMatchObject({
      ordenes: true,
      crearOrden: false,
      crearPresupuesto: false,
      presupuestos: false,
      saldos: false,
    });
    expect(result).not.toHaveProperty('saldo');
    expect(result).not.toHaveProperty('presupuestos');
  });
});
