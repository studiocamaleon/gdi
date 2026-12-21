import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { CurrentAuth } from '../auth/auth.types';
import {
  CopilotoWhatsappService,
  copilotoDisponible,
} from './copiloto-whatsapp.service';

const empresa = '11111111-1111-4111-8111-111111111111';
const otra = '22222222-2222-4222-8222-222222222222';
const auth: CurrentAuth = {
  tenantId: empresa,
  userId: 'operador-prueba-01',
  sessionId: 'sesion',
  membershipId: 'miembro',
  role: 'ADMINISTRADOR',
  email: 'operador@example.invalid',
  permisos: new Set(['crm.clientes.ver']),
};
const borrador = {
  intencion: 'Cotización',
  resumen: 'Pedido de tarjetas',
  faltantes: ['Cantidad'],
  respuesta: '¿Cuántas tarjetas necesitás?',
};
const respuesta = (texto: unknown) =>
  Response.json({
    status: 'completed',
    output: [
      {
        type: 'message',
        content: [{ type: 'output_text', text: JSON.stringify(texto) }],
      },
    ],
  });
const anterior = process.env;
const incrementar = jest.fn();
const service = new CopilotoWhatsappService({
  increment: incrementar,
} as ThrottlerStorage);
let api: jest.SpiedFunction<typeof fetch>;

beforeEach(() => {
  process.env = {
    ...anterior,
    OPENAI_API_KEY: 'clave-de-prueba',
    GRAFO_COPILOTO_EMPRESAS: empresa,
  };
  incrementar.mockReset().mockResolvedValue({ isBlocked: false });
  api = jest.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(borrador));
});
afterEach(() => {
  jest.restoreAllMocks();
  process.env = anterior;
});

it('exige habilitación explícita, permiso de CRM y sesión humana de la empresa', async () => {
  for (const cuenta of [
    { ...auth, tenantId: otra },
    { ...auth, permisos: new Set<string>() },
    { ...auth, esPlataforma: true },
    { ...auth, mcp: { credencialId: 'prueba', credencialNombre: 'prueba' } },
    {
      ...auth,
      impersonacion: { sesionId: 's', actorUserId: 'u', actorNombre: 'prueba' },
    },
  ]) {
    expect(copilotoDisponible(cuenta)).toBe(false);
    await expect(
      service.sugerir(cuenta, cuenta.tenantId, 'tarjetas'),
    ).rejects.toThrow(ForbiddenException);
  }
  await expect(service.sugerir(auth, otra, 'tarjetas')).rejects.toThrow(
    ForbiddenException,
  );
  process.env.GRAFO_COPILOTO_EMPRESAS = '*';
  expect(copilotoDisponible(auth)).toBe(false);
  delete process.env.GRAFO_COPILOTO_EMPRESAS;
  expect(copilotoDisponible(auth)).toBe(false);
  process.env.GRAFO_COPILOTO_EMPRESAS = empresa;
  delete process.env.OPENAI_API_KEY;
  expect(copilotoDisponible(auth)).toBe(false);
  expect(api).not.toHaveBeenCalled();
  expect(incrementar).not.toHaveBeenCalled();
});

it('sólo transmite el texto reducido y devuelve el borrador estructurado', async () => {
  const mensaje =
    'Tarjetas. cliente@example.invalid +54 11 5550 0000 https://example.invalid/ficha 0123456789123456789012';
  expect(await service.sugerir(auth, empresa, mensaje)).toEqual(borrador);
  expect(api).toHaveBeenCalledTimes(1);
  const [url, config] = api.mock.calls[0];
  expect(url).toBe('https://api.openai.com/v1/responses');
  if (typeof config?.body !== 'string') throw new Error('Se esperaba JSON');
  const body = JSON.parse(config.body) as Record<string, unknown>;
  expect(body).toMatchObject({
    model: 'gpt-5.4-mini',
    store: false,
    max_output_tokens: 380,
    input: 'Tarjetas. [correo] [número] [enlace] [número]',
    text: { format: { strict: true, type: 'json_schema' } },
  });
  expect(body).not.toHaveProperty('tools');
  for (const secreto of [
    auth.email,
    auth.tenantId,
    auth.userId,
    'clave-de-prueba',
    'example.invalid',
  ])
    expect(config?.body).not.toContain(secreto);
  expect(incrementar).toHaveBeenNthCalledWith(
    1,
    'copiloto:usuario:' + empresa + ':' + auth.userId,
    60000,
    6,
    60000,
    'copiloto',
  );
  expect(incrementar).toHaveBeenNthCalledWith(
    2,
    'copiloto:empresa:' + empresa,
    86_400_000,
    100,
    86_400_000,
    'copiloto',
  );
});

it.each(['   ', 'x'.repeat(1201), 'https://example.invalid'])(
  'no consume cuota si el mensaje no sirve (%#)',
  async (texto) => {
    await expect(service.sugerir(auth, empresa, texto)).rejects.toThrow(
      BadRequestException,
    );
    expect(incrementar).not.toHaveBeenCalled();
    expect(api).not.toHaveBeenCalled();
  },
);

it.each([true, false])(
  'corta antes de generar si se agotó el cupo de usuario o de empresa (%#)',
  async (primero) => {
    incrementar
      .mockResolvedValueOnce({ isBlocked: primero })
      .mockResolvedValueOnce({ isBlocked: true });
    await expect(
      service.sugerir(auth, empresa, 'tarjetas'),
    ).rejects.toMatchObject({ status: 429 });
    expect(api).not.toHaveBeenCalled();
  },
);

it('no acepta acciones, rechazos, cortes ni errores del proveedor y no reintenta', async () => {
  for (const r of [
    respuesta({ ...borrador, accion: 'enviar' }),
    respuesta({ ...borrador, intencion: 'Cobrar' }),
    Response.json({ status: 'incomplete', output: [] }),
    Response.json({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'refusal' }] }],
    }),
    Response.json({ error: 'contenido privado' }, { status: 401 }),
  ]) {
    api.mockResolvedValueOnce(r);
    await expect(service.sugerir(auth, empresa, 'imprimir')).rejects.toThrow(
      ServiceUnavailableException,
    );
  }
  expect(api).toHaveBeenCalledTimes(5);
});

it('no asegura haber revisado la OT ni vuelve a pedir un número explícito', async () => {
  api.mockResolvedValueOnce(
    respuesta({
      ...borrador,
      intencion: 'Seguimiento',
      faltantes: ['Número de orden'],
      respuesta: 'Ya lo revisamos, podés retirar mañana.',
    }),
  );
  const r = await service.sugerir(
    auth,
    empresa,
    '¿Cómo viene mi OT-2026-1234?',
  );
  expect(r.faltantes).toEqual([]);
  expect(r.respuesta).toMatch(/consultar/);
  expect(r.respuesta).not.toMatch(/mañana|revisamos|número/i);
});

it.each(['Acabo de transferir.', 'Ya te transferí la mitad.', 'Pagué ayer.'])(
  'un aviso de pago nunca se responde afirmando que ya se acreditó (%#)',
  async (texto) => {
    api.mockResolvedValueOnce(
      respuesta({
        ...borrador,
        intencion: 'Pago',
        respuesta: 'Recibimos el pago.',
      }),
    );
    const r = await service.sugerir(auth, empresa, texto);
    expect(r.respuesta).toMatch(/verificar/);
    expect(r.respuesta).not.toContain('Recibimos');
  },
);

it('no supone que el cliente pagó si sólo consulta por el medio de pago', async () => {
  api.mockResolvedValueOnce(
    respuesta({
      ...borrador,
      intencion: 'Pago',
      respuesta: 'Transferí a esta cuenta.',
    }),
  );
  const r = await service.sugerir(auth, empresa, '¿Cómo puedo transferir?');
  expect(r.respuesta).toMatch(/revisar/);
  expect(r.respuesta).not.toMatch(/acreditación|cuenta|transferí/i);
});
