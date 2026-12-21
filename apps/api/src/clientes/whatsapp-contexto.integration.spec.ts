import { randomUUID } from 'node:crypto';
import { CuentaCorrienteService } from '../administracion/cuenta-corriente.service';
import type { CurrentAuth } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import { WhatsappContextoController } from './whatsapp-contexto.controller';
import { WhatsappContextoService } from './whatsapp-contexto.service';

describe('Panel WhatsApp y cuenta corriente (base aislada)', () => {
  const db = new PrismaService();
  const tenantId = randomUUID();
  const otroTenant = randomUUID();
  const clienteId = randomUUID();
  const auth: CurrentAuth = {
    tenantId,
    userId: randomUUID(),
    membershipId: randomUUID(),
    sessionId: randomUUID(),
    role: 'ADMINISTRADOR',
    email: 'panel@example.invalid',
    permisos: new Set([
      'crm.clientes.ver',
      'administracion.cobrar.ver',
      'produccion.tablero.ver',
      'comercial.ordenes.ver',
      'comercial.presupuestos.ver',
      'comercial.ordenes.gestionar',
      'comercial.presupuestos.gestionar',
    ]),
  };
  const capacidades = {
    exigirIncluida: jest.fn(),
    actual: jest.fn().mockResolvedValue({
      acceso: { modo: 'operativo' },
      contrato: {
        funciones: {
          ordenes: true,
          presupuestos: true,
          cotizacion: true,
          cuentas_cobrar: true,
        },
      },
    }),
  } as unknown as CapacidadesEmpresaService;
  const api = new WhatsappContextoController(
    new WhatsappContextoService(db, capacidades),
  );
  const cuenta = new CuentaCorrienteService(db, capacidades);
  const consulta = { telefono: '+5491123456789' };
  const cliente = {
    nombre: 'Prueba panel',
    telefonoCodigo: '011',
    telefonoNumero: '15 23456789',
    paisCodigo: 'AR',
  };
  const ids = [tenantId, otroTenant];
  let creados = false;
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (
      !['localhost', '127.0.0.1'].includes(url.hostname) ||
      !url.pathname.endsWith('_test')
    )
      throw new Error('Se requiere una base local exclusiva de pruebas.');
    await db.tenant.createMany({
      data: ids.map((id) => ({
        id,
        nombre: 'Taller ficticio',
        slug: 'panel-' + id,
      })),
    });
    creados = true;
    await db.cliente.createMany({
      data: [
        { ...cliente, tenantId, id: clienteId },
        { ...cliente, tenantId: otroTenant, nombre: 'Otra empresa' },
      ],
    });
  });
  afterAll(async () => {
    if (creados) await db.tenant.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  });

  it('concilia la deuda completa, pagos parciales, anticipos, anulaciones y comprobantes sin doble cargo', async () => {
    const filtro = { tenantId, clienteId };
    const ot = { ...filtro, estado: 'entregada', total: 100 };
    await db.ordenTrabajo.createMany({
      data: Array.from({ length: 11 }, (_, i) => ({
        ...ot,
        numero: 'OT-' + i,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      })),
    });
    const parcial = await db.ordenTrabajo.create({
      data: {
        ...ot,
        numero: 'OT-PARCIAL',
        estado: 'produccion',
        cobradoTotal: 40.25,
      },
    });
    await db.ordenTrabajo.createMany({
      data: ['borrador', 'cancelada'].map((estado) => ({
        ...ot,
        numero: 'OT-' + estado,
        estado,
      })),
    });
    const metodo = await db.metodoPago.create({
      data: {
        tenantId,
        nombre: 'Caja de prueba',
        codigo: 'TEST',
        tipo: 'efectivo',
      },
    });
    const pago = (monto: number) => ({
      ...filtro,
      metodoPagoId: metodo.id,
      fecha: new Date(),
      montoBruto: monto,
      netoAcreditado: monto,
      disponibleReal: monto,
    });
    await db.cobro.createMany({
      data: [
        { ...pago(40.25), ordenId: parcial.id },
        pago(50),
        { ...pago(500), anuladoEl: new Date() },
      ],
    });
    const fiscal = await db.configuracionFiscal.create({
      data: { tenantId, razonSocial: 'Prueba', cuit: '00000000000' },
    });
    const pv = await db.puntoVenta.create({
      data: {
        tenantId,
        configuracionFiscalId: fiscal.id,
        numero: 1,
        nombre: 'Prueba',
      },
    });
    const doc = (tipo: string, total: number) => ({
      ...filtro,
      tipo,
      total,
      estado: 'emitido',
      letra: 'A',
      puntoVentaId: pv.id,
      fecha: new Date(),
      receptorSnapshot: {},
      itemsJson: [],
      netoGravado: total,
      ivaPorAlicuota: [],
      idempotencyKey: randomUUID(),
    });
    await db.comprobante.createMany({
      data: [
        { ...doc('factura', 100), ordenId: parcial.id },
        doc('factura', 60),
        doc('nota_credito', 20),
        doc('nota_debito', 5),
        { ...doc('factura', 600), anuladoEl: new Date() },
      ],
    });
    const panel = await api.contexto(auth, consulta);
    expect(panel.cliente?.id).toBe(clienteId);
    expect(panel.ordenes).toHaveLength(10);
    expect(panel).toMatchObject({
      saldo: 1154.75,
      permisos: { crearOrden: true, crearPresupuesto: true },
    });
    expect(panel).toHaveProperty(
      'saldo',
      (await cuenta.obtener(auth, clienteId)).saldo,
    );
    expect(panel.ordenes.find((o) => o.id === parcial.id)?.pagos).toEqual({
      total: 100,
      pagado: 40.25,
      pendiente: 59.75,
    });
    expect(
      panel.ordenes
        .filter((o) => ['cancelada', 'borrador'].includes(o.estado))
        .every((o) => !o.pagos),
    ).toBe(true);
    await db.cobro.create({ data: pago(1200) });
    expect(await api.contexto(auth, consulta)).toHaveProperty('saldo', -45.25);
  });

  it('sólo incluye presupuestos vigentes, con aprobación interna o del cliente pendiente', async () => {
    const base = { tenantId, clienteId, estado: 'enviado', total: 150 };
    await db.cotizacion.createMany({
      data: [
        { ...base, numero: 'P-1' },
        { ...base, numero: 'P-2', estado: 'pendiente_aprobacion' },
        { ...base, numero: 'P-3', fechaValidez: new Date(0) },
        { ...base, numero: 'P-4', versionVigente: false },
        { ...base, numero: 'P-5', estado: 'aprobado' },
        { ...base, numero: 'P-6', clienteId: null },
        base,
      ],
    });
    const result = await api.contexto(auth, consulta);
    expect(result).toHaveProperty(
      'presupuestos.pendientes',
      expect.arrayContaining([
        expect.objectContaining({ numero: 'P-1' }),
        expect.objectContaining({ numero: 'P-2' }),
      ]),
    );
    expect(result).toHaveProperty('presupuestos.pendientes.length', 2);
  });
});
