import { PERMISO_KEY } from '../auth/permiso.decorator';
import { CotizacionesController } from './cotizaciones.controller';
import { CotizacionesService } from './cotizaciones.service';

it('protege la referencia comercial con el permiso de márgenes', () => {
  expect(
    Reflect.getMetadata(
      PERMISO_KEY,
      Object.getOwnPropertyDescriptor(
        CotizacionesController.prototype,
        'objetivoMargen',
      )!.value as object,
    ),
  ).toEqual(['finanzas.ver_margenes']);
});

it('consulta sólo el umbral de la empresa activa y conserva un objetivo de cero', async () => {
  const findUnique = jest
    .fn()
    .mockResolvedValueOnce({ margenPctMin: 0 })
    .mockResolvedValueOnce(null);
  const servicio = new CotizacionesService({
    configuracionInsights: { findUnique },
  } as never);
  expect(await servicio.objetivoMargen('empresa-uno')).toEqual({
    margenPctMin: 0,
  });
  expect(await servicio.objetivoMargen('empresa-dos')).toEqual({
    margenPctMin: 25,
  });
  expect(findUnique).toHaveBeenNthCalledWith(2, {
    where: { tenantId: 'empresa-dos' },
    select: { margenPctMin: true },
  });
});
