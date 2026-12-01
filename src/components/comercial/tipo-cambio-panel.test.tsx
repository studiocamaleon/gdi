import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ConfigRegionalProvider } from "@/components/navigation/config-regional-provider";
import type { TipoCambioSnapshot } from "@/lib/tipo-cambio-api";
import { TipoCambioDocumentoProvider } from "./tipo-cambio-documento";
import { TipoCambioPanel } from "./tipo-cambio-panel";

const cambio: TipoCambioSnapshot = {
  version: 1,
  id: "cambio-prueba",
  monedaOrigen: "USD",
  monedaDestino: "ARS",
  paisCodigo: "AR",
  modo: "manual",
  origen: "documento",
  tasa: 100,
  referencia: "Cotización de prueba",
  fuente: "manual",
  fechaFuente: null,
  capturadoEn: "2026-06-15T02:05:21Z",
  usuarioId: null,
  observacion: null,
};

it.each([
  ["America/Argentina/Buenos_Aires", "23:05:21"],
  ["America/Lima", "21:05:21"],
])("muestra la hora de captura en la zona de la empresa %s", (zonaHoraria, hora) => {
  const html = renderToStaticMarkup(
    <ConfigRegionalProvider regional={{ monedaCodigo: "ARS", zonaHoraria, redondeoPrecio: "moneda" }}>
      <TipoCambioDocumentoProvider inicial={cambio}>
        <TipoCambioPanel editable={false} onAplicar={async () => {}} />
      </TipoCambioDocumentoProvider>
    </ConfigRegionalProvider>,
  );
  expect(html).toContain("14/6/2026");
  expect(html).toContain(hora);
});
