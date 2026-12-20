import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { AlertasService } from '../alertas.service';
import { parseRango, periodoAnterior } from '../periodo';
import { VentasService } from '../ventas.service';

const db = new PrismaClient();
afterAll(() => db.$disconnect());

it('la alerta y Comercial identifican a los mismos clientes según el día local y el umbral de la empresa', async () => {
  const revertir = new Error('revertir muestra');
  await expect(
    db.$transaction(async (tx) => {
      const empresa = () =>
        tx.tenant.create({
          data: { nombre: 'Taller ficticio', slug: randomUUID() },
        });
      const { id: tenantId } = await empresa();
      const otra = await empresa();
      const hoy = new Date('2026-05-01T12:00:00Z');
      const rango = parseRango(
        '2026-05-01',
        '2026-05-01',
        hoy,
        'America/Argentina/Buenos_Aires',
      );
      await tx.configuracionInsights.create({
        data: { tenantId, diasClienteDormido: 30 },
      });
      async function cliente(
        nombre: string,
        fechas: string[],
        empresaId = tenantId,
      ) {
        const { id } = await tx.cliente.create({
          data: {
            tenantId: empresaId,
            nombre,
            telefonoCodigo: '54',
            telefonoNumero: '',
            paisCodigo: 'AR',
          },
        });
        await tx.ordenTrabajo.createMany({
          data: [
            ...fechas.map((fecha) => ({
              estado: 'produccion',
              fechaEmision: new Date(fecha),
            })),
            { estado: 'borrador', fechaEmision: hoy },
            { estado: 'cancelada', fechaEmision: hoy },
          ].map((orden) => ({
            ...orden,
            numero: randomUUID(),
            tenantId: empresaId,
            clienteId: id,
          })),
        });
        return id;
      }
      const primera = '2026-01-01T12:00:00Z';
      const norte = await cliente('Norte', [primera, '2026-04-01T02:59:00Z']);
      const sur = await cliente('Sur', [primera, '2026-03-30T19:00:00Z']);
      await cliente('Justo en el límite', [primera, '2026-04-01T03:00:00Z']);
      await cliente('Ocasional', [primera]);
      await cliente('Otra empresa', [primera, '2026-03-10T15:00:00Z'], otra.id);

      const alertas = new AlertasService(tx as never, null as never);
      const alerta = async () =>
        (await alertas.activas(tenantId, rango, hoy, undefined, false)).find(
          (a) => a.id === 'clientes-dormidos',
        );
      const esperados = [
        {
          clienteId: sur,
          cliente: 'Sur',
          diasSinComprar: 32,
          ultimaCompra: '2026-03-30',
          historico: 2,
        },
        {
          clienteId: norte,
          cliente: 'Norte',
          diasSinComprar: 31,
          ultimaCompra: '2026-03-31',
          historico: 2,
        },
      ];
      expect(await alerta()).toMatchObject({
        titulo: '2 clientes recurrentes sin comprar',
        clientesDormidos: esperados,
      });
      const comercial = await new VentasService(tx as never).comercial(
        tenantId,
        rango,
        periodoAnterior(rango),
        hoy,
      );
      expect(comercial.dormidos).toEqual(esperados);
      await tx.configuracionInsights.update({
        where: { tenantId },
        data: { diasClienteDormido: 32 },
      });
      expect(await alerta()).toBeUndefined();
      throw revertir;
    }),
  ).rejects.toBe(revertir);
});
