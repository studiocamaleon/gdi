const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { satisfies } = require('semver');

// Incluir copias anidadas y dependencias de pruebas. Si una actualización
// elimina un paquete, ya no hay una copia que proteger en ese árbol.
const versiones = {
  '@hono/node-server': '>=2.1.6',
  '@modelcontextprotocol/sdk': '>=1.32.0',
  '@vitest/mocker': '^4.1.12 || >=5.0.3',
  'brace-expansion': '^1.1.21 || ^2.1.7 || ^3.0.9 || >=5.0.12',
  'cross-spawn': '^6.0.8 || >=7.1.1',
  'css-what': '>=8.1.0',
  dompurify: '>=3.5.0',
  'fast-uri': '>=3.1.9',
  'fast-xml-parser': '>=5.12.1',
  handlebars: '>=4.7.10',
  hono: '>=4.13.16',
  'ip-address': '>=10.7.4',
  'proxy-addr': '>=2.0.8',
  semver: '^6.3.2 || >=7.8.6',
  terser: '>=5.51.3',
  tinypool: '>=2.1.2',
  undici: '^6.29.1 || ^7.30.1 || >=8.12.2',
  vite: '^7.3.8 || ~8.2.5 || >=8.3.7',
  vitest: '>=4.1.12',
};

for (const proyecto of ['.', 'apps/api', 'apps/marketing', 'apps/forma-studio', 'apps/whatsapp-extension']) {
  const { packages } = require(join(__dirname, '..', proyecto, 'package-lock.json'));
  for (const [ruta, paquete] of Object.entries(packages)) {
    if (!ruta || paquete.link) continue;
    const nombre = paquete.name ?? ruta.split('node_modules/').at(-1);
    // Cada aplicación tiene su propio árbol. La web usa glob de Sentry
    // y la API fija la rama 7 de semver desde BullMQ.
    let rango = Object.hasOwn(versiones, nombre) ? versiones[nombre] : undefined;
    if (proyecto === '.' && nombre === 'glob') rango = '>=13.0.7';
    if (proyecto === 'apps/api' && ruta === 'node_modules/semver' &&
        packages['node_modules/bullmq']?.dependencies?.semver === '7.8.5') {
      rango = '>=7.8.5';
    }
    if (!rango) continue;
    test(`${proyecto} / ${ruta} cumple la versión de seguridad`, () => {
      assert.ok(satisfies(paquete.version, rango), `${paquete.version} debe cumplir ${rango}`);
    });
  }
}

test('fetch de Node usa una versión corregida de Undici independiente de npm', () => {
  assert.ok(satisfies(process.versions.undici, versiones.undici), process.versions.undici);
});
