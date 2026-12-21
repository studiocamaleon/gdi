import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { alertasEmision } from '../alertas-emision';

const db = new PrismaClient();
afterAll(() => db.$disconnect());

it('agrupa faltantes reales, separa empresas, respeta permisos y retira las OT resueltas', async () => {
  const revertir = new Error('revertir muestra');
  await expect(db.$transaction(async (tx) => {
    const empresa = () => tx.tenant.create({ data: { nombre: 'Taller ficticio', slug: randomUUID() } });
    const { id: tenantId } = await empresa();
    const otra = await empresa();
    const varianteId = randomUUID();
    async function agregar(empresaId: string, numero: string, espera = 'materiales') {
      const orden = await tx.ordenTrabajo.create({ data: {
        tenantId: empresaId, numero, estado: 'pendiente', fechaEmision: new Date(),
      } });
      await tx.trabajoEmisionOt.create({ data: {
        tenantId: empresaId, ordenId: orden.id, usuarioId: randomUUID(), usuarioNombre: 'Prueba',
        planificar: true, preparar: false, fechasDiferidas: true, espera,
        faltantes: [{ varianteId, nombre: 'PVC ficticio', unidad: 'placa', faltante: 2, libre: 0, motivo: 'Sin plazo.' }],
      } });
      return orden.id;
    }
    const primera = await agregar(tenantId, 'OT-A');
    const segunda = await agregar(tenantId, 'OT-B');
    const tercera = await agregar(tenantId, 'OT-C');
    await agregar(otra.id, 'OT-AJENA');
    const permisos = new Set(['reportes.resumen.ver']);
    const leer = () => alertasEmision(tx, tenantId, permisos);
    expect(await leer()).toEqual([]);
    permisos.add('comercial.ordenes.ver');
    expect(JSON.stringify(await leer())).not.toMatch(/PVC|OT-AJENA|placa|plazo/);
    permisos.add('inventario.materiales.ver');
    expect(await leer()).toMatchObject([{
      titulo: '3 órdenes esperan confirmación de materiales',
      detalle: 'Faltan 6 placas de PVC ficticio. Sin plazo.',
      ordenesEnEspera: [primera, segunda, tercera].map((ordenId) => ({ ordenId, detalle: '2 placas de PVC ficticio' })),
    }]);
    await tx.ordenTrabajo.updateMany({ where: { tenantId }, data: { fechaEntrega: new Date() } });
    expect(await leer()).toEqual([]);
    await agregar(tenantId, 'OT-D', 'error');
    expect(await leer()).toMatchObject([{ id: 'emision-revision', ordenesEnEspera: [{ numero: 'OT-D' }] }]);
    throw revertir;
  })).rejects.toBe(revertir);
});
