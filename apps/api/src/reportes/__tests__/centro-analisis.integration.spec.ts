import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { equilibrioMensual } from '../equilibrio-mensual';
import {
  opcionesRendimiento,
  participacionProductos,
  rendimientoProducto,
} from '../rendimiento-producto';
import { parseRango, periodoAnterior } from '../periodo';
import { VentasService } from '../ventas.service';

const db = new PrismaClient();
afterAll(() => db.$disconnect());

it('reconcilia ventas, cantidades y equilibrio en el calendario de la empresa', async () => {
  const revertir = new Error('revertir muestra');
  await expect(
    db.$transaction(
      async (tx) => {
        const crearEmpresa = () =>
          tx.tenant.create({
            data: { nombre: 'Taller ficticio', slug: randomUUID() },
          });
        const { id: tenantId } = await crearEmpresa();
        const otra = await crearEmpresa();
        const servicio = tx as never;
        const zona = 'America/Argentina/Buenos_Aires';
        const hoy = new Date('2025-04-15T18:00:00Z');
        const rango = parseRango('2025-01-01', '2025-04-30', hoy, zona);

        async function orden(
          fecha: string,
          canal: string | null,
          ventas: number[],
          empresa = tenantId,
          estado = 'produccion',
        ) {
          const ot = await tx.ordenTrabajo.create({
            data: {
              tenantId: empresa,
              estado,
              numero: randomUUID(),
              fechaEmision: new Date(fecha),
              canalVenta: canal,
            },
          });
          for (const [i, subtotal] of ventas.entries()) {
            await tx.ordenTrabajoItem.create({
              data: {
                ordenId: ot.id,
                tenantId: empresa,
                nombre: 'Trabajo de muestra',
                codigo: 'M',
                familia: 'Manual',
                cantidad: i + 1,
                cantidadUnidad: i === 0 ? 'unidad' : 'm2',
                subtotal,
                impuestos: 0,
                total: subtotal,
              },
            });
          }
        }
        await orden('2025-01-02T02:30:00Z', 'whatsapp', [200, 200]); // Aún es el día 1.
        await orden('2025-01-08T12:00:00Z', null, [350]);
        await orden('2025-01-12T12:00:00Z', 'whatsapp', [250]);
        await orden('2025-01-17T12:00:00Z', 'telefono', [-100]);
        await orden('2025-03-01T02:59:00Z', 'mostrador', [100]); // 28 de febrero.
        await orden('2025-01-03T12:00:00Z', null, [9000], otra.id);
        await orden(
          '2025-01-03T12:00:00Z',
          null,
          [9000],
          tenantId,
          'cancelada',
        );
        await orden('2025-01-03T12:00:00Z', null, [9000], tenantId, 'borrador');
        const cat = await tx.categoriaEgreso.create({
          data: {
            tenantId,
            nombre: 'Alquiler',
            codigo: 'ALQ',
            naturaleza: 'GASTO_ESTRUCTURA',
          },
        });
        await tx.gastoFijoEstructura.create({
          data: {
            tenantId,
            nombre: 'Local',
            categoriaEgresoId: cat.id,
            importeMensual: 1000,
            vigenteDesde: '2025-01',
            vigenteHasta: '2025-02',
          },
        });

        const opciones = await opcionesRendimiento(servicio, tenantId, rango);
        expect(opciones).toHaveLength(1);
        const clave = opciones[0].clave;
        const serie = (agrupacion: 'dia' | 'semana' | 'mes') =>
          rendimientoProducto(
            servicio,
            tenantId,
            rango,
            clave,
            agrupacion,
            hoy,
          );
        const meses = await serie('mes');
        expect(meses.map((p) => [p.fecha, p.ventas, p.ordenes])).toEqual([
          ['2025-01-01', 900, 4],
          ['2025-02-01', 100, 1],
          ['2025-03-01', 0, 0],
          ['2025-04-01', 0, 0],
        ]);
        expect(meses[0].cantidades).toEqual({ unidad: 4, m2: 2 });
        const dias = await serie('dia');
        expect(dias[0]).toMatchObject({
          fecha: '2025-01-01',
          ventas: 400,
          ordenes: 1,
        });
        expect(dias.at(-1)?.fecha).toBe('2025-04-15');
        expect((await serie('semana'))[0]).toMatchObject({
          fecha: '2024-12-30',
          ventas: 400,
          ordenes: 1,
        });

        const comercial = await new VentasService(servicio).comercial(
          tenantId,
          rango,
          periodoAnterior(rango),
          hoy,
        );
        expect(comercial.kpis).toMatchObject({ ventas: 1000, ordenes: 5 });
        expect(
          comercial.canales.find((c) => c.canal === 'whatsapp'),
        ).toMatchObject({
          ventas: 650,
          ventasPct: 65,
          ordenes: 2,
          ordenesPct: 40,
        });
        expect(comercial.canales.find((c) => c.canal === null)?.ventas).toBe(
          350,
        );
        expect(comercial.canales.reduce((s, c) => s + c.ventasPct!, 0)).toBe(
          100,
        );

        const equilibrio = await equilibrioMensual(
          servicio,
          tenantId,
          parseRango('2025-01-15', '2025-04-30', hoy, zona),
          hoy,
        );
        expect(equilibrio[0]).toMatchObject({
          primerDia: '2025-01-12',
          fijos: 1000,
          saldo: -100,
          itemsEstimados: 5,
        });
        expect(equilibrio[1]).toMatchObject({
          primerDia: null,
          fijos: 1000,
          saldo: -900,
        });
        expect(equilibrio[2]).toMatchObject({
          primerDia: null,
          fijos: 0,
          items: 0,
        });
        expect(equilibrio[3].corte).toBe('2025-04-15');
        throw revertir;
      },
      { timeout: 30000 },
    ),
  ).rejects.toBe(revertir);
}, 35000);

it('ordena todos los productos y mantiene la participación sobre el período al buscar y paginar', async () => {
  const revertir = new Error('revertir ranking');
  await expect(db.$transaction(async tx => {
    const empresa = await tx.tenant.create({ data: { nombre: 'Ejemplo', slug: randomUUID() } });
    const tenantId = empresa.id;
    const hoy = new Date('2025-07-15T13:00:00Z');
    const rango = parseRango('2025-07-01', '2025-07-31', hoy, 'UTC');
    const orden = await tx.ordenTrabajo.create({ data: { tenantId, numero: 'MUESTRA', estado: 'produccion', fechaEmision: hoy } });
    const fila = (codigo: string, subtotal: number, categoriaComercial: string) => ({
      ordenId: orden.id, tenantId, familia: 'Manual', nombre: 'Producto de muestra', codigo,
      subtotal, impuestos: 0, total: subtotal, cantidad: 1, cantidadUnidad: 'unidad', categoriaComercial,
    });
    await tx.ordenTrabajoItem.createMany({ data: [
      fila('LIDER', 45, 'Impresos'), fila('LIDER', 5, 'Impresos'),
      ...Array.from({ length: 10 }, (_, i) => fila('COD-' + i, 5, '   ')),
    ] });
    const pagina = (n: number, buscar = '') => participacionProductos(tx as never, tenantId, rango, n, buscar);
    const comercial = () => new VentasService(tx as never).comercial(tenantId, rango, periodoAnterior(rango), hoy);
    const r = await comercial();
    expect(r.kpis.ventas).toBe(100);
    expect(r.mixCategoria).toMatchObject([{ nombre: 'Impresos', monto: 50, pct: 50 }, { nombre: 'Sin categoría', monto: 50, pct: 50 }]);
    expect(r.canales).toMatchObject([{ canal: null, ventasPct: 100, ordenes: 1 }]);
    const primera = await pagina(1);
    const ultima = await pagina(2);
    expect(primera.filas).toHaveLength(10);
    expect(primera.hayMas).toBe(true);
    expect(primera.filas[0]).toMatchObject({ codigo: 'LIDER', monto: 50, pct: 50 });
    expect(ultima).toMatchObject({ filas: [{ codigo: 'COD-9', pct: 5 }], hayMas: false });
    const todas = [...primera.filas, ...ultima.filas];
    expect(new Set(todas.map(p => p.clave)).size).toBe(11);
    expect(todas.reduce((s, p) => s + p.pct!, 0)).toBe(100);
    expect(await pagina(1, 'cod-9')).toEqual(ultima);
    expect(await pagina(1, '%')).toEqual({ filas: [], hayMas: false });
    await tx.ordenTrabajoItem.create({ data: fila('AJUSTE', -100, 'Impresos') });
    expect((await pagina(1, 'LIDER')).filas[0].pct).toBeNull();
    expect((await comercial()).mixCategoria.every(c => c.pct == null)).toBe(true);
    throw revertir;
  }, { timeout: 30000 })).rejects.toBe(revertir);
}, 35000);
