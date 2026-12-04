import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { parseRango, type Granularidad } from '../periodo';
import { rendimientoProducto } from '../rendimiento-producto';

const db = new PrismaClient();
afterAll(() => db.$disconnect());

it('marca sólo las ediciones de precio del producto y de la empresa, aun sin ventas', async () => {
  const revertir = new Error('revertir muestra');
  await expect(
    db.$transaction(
      async (tx) => {
        const crearEmpresa = () =>
          tx.tenant.create({ data: { nombre: 'Muestra', slug: randomUUID() } });
        const empresa = await crearEmpresa();
        const otra = await crearEmpresa();
        const codigo = randomUUID();
        const categoria = await tx.productoCategoriaComercial.create({
          data: { nombre: 'Muestra', codigo },
        });
        const sub = await tx.productoSubcategoriaComercial.create({
          data: {
            categoriaId: categoria.id,
            nombre: 'Muestra',
            codigo,
            atributosSchemaJson: {},
          },
        });
        const crearProducto = (tenantId: string) =>
          tx.producto.create({
            data: {
              nombre: 'Producto ficticio',
              codigo: randomUUID(),
              tenantId,
              subcategoriaComercialId: sub.id,
            },
          });
        const producto = await crearProducto(empresa.id);
        const vecino = await crearProducto(empresa.id);
        const ajeno = await crearProducto(otra.id);
        const fijo = (price: number) => ({
          metodoCalculo: 'precio_fijo',
          detalle: { price },
        });
        const editar = (id: string, precioConfigJson: object) =>
          tx.producto.update({ where: { id }, data: { precioConfigJson } });
        for (const { id } of [producto, vecino, ajeno]) {
          await editar(id, fijo(90)); // Primera configuración.
          await editar(id, fijo(100));
        }
        await editar(producto.id, fijo(100));
        await tx.producto.update({
          where: { id: producto.id },
          data: { nombre: 'Nuevo nombre' },
        });
        await editar(producto.id, fijo(80));
        await editar(producto.id, {
          metodoCalculo: 'por_margen',
          detalle: { marginPct: 30 },
        });
        await editar(producto.id, {
          metodoCalculo: 'por_margen',
          detalle: { marginPct: 40 },
        });
        const cambios = await tx.$queryRaw<{ id: bigint; tipo: string }[]>`
      SELECT id, tipo FROM "ProductoCambioPrecio" WHERE "productoId" = ${producto.id}::uuid ORDER BY id`;
        expect(cambios.map((e) => e.tipo)).toEqual([
          'aumento',
          'baja',
          'regla',
          'regla',
        ]);

        // Datos ficticios a ambos lados de medianoche y fuera del período.
        const instantes = [
          '2025-03-01T02:59:00Z',
          '2025-03-01T03:00:00Z',
          '2025-03-01T03:00:00Z',
          '2025-03-05T20:00:00Z',
        ];
        for (const [i, cambio] of cambios.entries()) {
          await tx.$executeRaw`UPDATE "ProductoCambioPrecio" SET fecha = ${new Date(instantes[i])} WHERE id = ${cambio.id}`;
        }
        await tx.$executeRaw`UPDATE "ProductoCambioPrecio" SET fecha = ${new Date(instantes[0])} WHERE "productoId" IN (${vecino.id}::uuid, ${ajeno.id}::uuid)`;
        const hoy = new Date('2025-03-05T12:00:00Z');
        const rango = parseRango(
          '2025-02-28',
          '2025-03-31',
          hoy,
          'America/Argentina/Buenos_Aires',
        );
        const serie = (
          grupo: Granularidad,
          clave = producto.id,
          tenant = empresa.id,
        ) => rendimientoProducto(tx as never, tenant, rango, clave, grupo, hoy);
        const aumento = { fecha: '2025-02-28', tipo: 'aumento' };
        const baja = { fecha: '2025-03-01', tipo: 'baja' };
        const regla = { fecha: '2025-03-01', tipo: 'regla' };
        expect(
          (await serie('mes')).map((p) => [p.fecha, p.ventas, p.eventosPrecio]),
        ).toEqual([
          ['2025-02-01', 0, [aumento]],
          ['2025-03-01', 0, [baja, regla]],
        ]);
        expect((await serie('semana'))[0]).toMatchObject({
          fecha: '2025-02-24',
          eventosPrecio: [aumento, baja, regla],
        });
        expect((await serie('dia')).map((p) => p.eventosPrecio)).toEqual([
          [aumento],
          [baja, regla],
          [],
          [],
          [],
          [],
        ]);
        expect(
          (await serie('mes', ajeno.id)).flatMap((p) => p.eventosPrecio),
        ).toEqual([]);
        expect(
          (await serie('mes', 'h-' + 'a'.repeat(32))).flatMap(
            (p) => p.eventosPrecio,
          ),
        ).toEqual([]);
        throw revertir;
      },
      { timeout: 30000 },
    ),
  ).rejects.toBe(revertir);
}, 35000);
