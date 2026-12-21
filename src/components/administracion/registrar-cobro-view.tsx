"use client";
import { usePanelWhatsApp } from "@/components/whatsapp/panel";
import { usePuede } from "@/components/navigation/permisos-provider";
import { useCapacidad } from "@/components/navigation/capacidades-provider";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { toast } from "sonner";

import {
  CobroFormulario,
  type CobroDraft,
} from "@/components/administracion/cobro-formulario";
import type { CuentaFondosResumen, MetodoPago } from "@/lib/administracion";
import { crearCobro } from "@/lib/administracion-api";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { formatearMoneda } from "@/lib/moneda";

export type OrdenContexto = {
  tipo: "orden";
  id: string;
  numero: string;
  clienteId: string | null;
  clienteNombre: string;
  resumen: string;
  total: number;
  cobradoBruto: number;
};

export type ClienteCobroContexto = {
  tipo: "cliente";
  id: string;
  nombre: string;
  saldo: number | null;
};

export function RegistrarCobroView({
  contexto,
  metodos,
  cuentas,
}: {
  contexto: OrdenContexto | ClienteCobroContexto;
  metodos: MetodoPago[];
  cuentas: CuentaFondosResumen[];
}) {
  const router = useRouter();
  const panel = usePanelWhatsApp();
  const capacidadCuentasCobrar = useCapacidad("cuentas_cobrar");
  const permisoCuentaCorriente = usePuede("administracion.cobrar.ver");
  const conCuentasCobrar = capacidadCuentasCobrar && permisoCuentaCorriente;
  const { moneda } = useConfigRegional();
  const fmt = (n: number) => formatearMoneda(n, moneda, { decimales: 0 });
  const esOrden = contexto.tipo === "orden";
  const volverHref = esOrden
    ? `/produccion/ordenes/${contexto.id}`
    : conCuentasCobrar
      ? `/crm/clientes/${contexto.id}/cuenta-corriente`
      : `/crm/clientes/${contexto.id}`;
  const saldoConocido = esOrden || contexto.saldo !== null;
  const saldo = Math.max(
    0,
    esOrden ? contexto.total - contexto.cobradoBruto : (contexto.saldo ?? 0),
  );
  const [guardando, setGuardando] = React.useState(false);

  const submit = async (draft: CobroDraft) => {
    panel?.avisar("guardando");
    setGuardando(true);
    try {
      await crearCobro({
        ...draft.payload,
        ...(esOrden ? { ordenId: contexto.id } : {}),
        clienteId: esOrden ? (contexto.clienteId ?? undefined) : contexto.id,
      });
      const mensaje = draft.payload.valor
        ? "Valor en cartera registrado."
        : `Cobro de ${fmt(draft.payload.montoBruto)} registrado.`;
      if (panel) panel.completar(mensaje);
      else {
        toast.success(mensaje);
        router.push(volverHref);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el cobro.",
      );
      panel?.avisar("libre");
      setGuardando(false);
      throw error;
    }
  };

  return (
    <div
      className="arc-page"
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        padding: panel ? undefined : "32px 28px 80px",
      }}
    >
      <div className="arc-wrap">
        {!panel && <Link
          className="arc-crumb"
          href={volverHref}
        >
          <ArrowLeftIcon />
          {esOrden
            ? `Volver a ${contexto.numero}`
            : conCuentasCobrar ? "Volver a cuenta corriente" : "Volver al cliente"}
        </Link>}
        <div className="arc-head">
          <h1>Registrar cobro</h1>
          <div className="sub">
            {esOrden
              ? "Imputá un pago a la orden. El método define comisión, acreditación y retenciones."
              : "Registrá el pago del cliente. Se aplicará primero a las órdenes vencidas más antiguas y el excedente quedará a cuenta."}
          </div>
        </div>

        <div className="arc-ot-ctx">
          <div className="blk">
            <span className="l">{esOrden ? "Orden" : "Cliente"}</span>
            <span className="id">
              {esOrden ? contexto.numero : contexto.nombre}
            </span>
          </div>
          <div className="sep" />
          <div className="blk">
            <span className="cli">
              {esOrden
                ? `${contexto.clienteNombre}${contexto.resumen ? ` · ${contexto.resumen}` : ""}`
                : conCuentasCobrar ? "Cobro general de cuenta corriente" : "Pago del cliente"}
            </span>
          </div>
          <div className="spacer" />
          {saldoConocido && <div className="blk">
            <span className="l">
              {esOrden ? "Saldo pendiente" : "Saldo deudor"}
            </span>
            <span className="v warn">{fmt(saldo)}</span>
          </div>}
        </div>

        {esOrden && saldo <= 0 ? (
          <p role="status">
            Orden totalmente saldada. No hay saldo pendiente de cobro.
          </p>
        ) : (
          <CobroFormulario
            saldo={saldo}
            limitarAlSaldo={esOrden}
            metodos={metodos}
            cuentas={cuentas}
            guardando={guardando}
            onSubmit={submit}
            cancelHref={panel ? undefined : volverHref}
            onCancel={panel ? () => panel.avisar("cancelar") : undefined}
          />
        )}
      </div>
    </div>
  );
}
