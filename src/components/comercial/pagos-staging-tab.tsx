"use client";
import { pagosPrevistos } from "@/lib/pagos-previstos";
import { useCapacidad } from "@/components/navigation/capacidades-provider";
import { FuncionNoIncluida } from "@/components/navigation/funcion-no-incluida";

import * as React from "react";
import { usePuede } from "@/components/navigation/permisos-provider";
import Link from "next/link";
import { CoinsIcon, InfoIcon, PlusIcon, Trash2Icon } from "lucide-react";

import {
  CobroFormulario,
  type CobroDraft,
} from "@/components/administracion/cobro-formulario";
import type { CuentaFondosResumen, MetodoPago } from "@/lib/administracion";
import { getCuentasCobro, getMetodosPago } from "@/lib/administracion-api";
import { formatMonedaOrden } from "@/lib/ordenes-trabajo";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";

/**
 * Pestaña Pagos de la ficha ANTES de emitir: los cobros quedan en staging
 * (memoria) y se registran todos juntos al emitir la OT — igual que los
 * items. No persiste nada por sí misma.
 */
export function PagosStagingTab({
  total,
  cobros,
  onAgregar,
  onQuitar,
  sinComprobante = false,
}: {
  total: number;
  cobros: CobroDraft[];
  onAgregar: (draft: CobroDraft) => void;
  onQuitar: (index: number) => void;
  /** Orden sin comprobante fiscal: el total mostrado es neto (§6). */
  sinComprobante?: boolean;
}) {
  const conCobros = useCapacidad("cobros");
  const permisoCobrar = usePuede("administracion.cobrar");
  const permisoGestionarCobros = usePuede("administracion.cobrar.gestionar");
  const puedeCobrar = permisoCobrar || permisoGestionarCobros;
  const { moneda } = useConfigRegional();
  const [metodos, setMetodos] = React.useState<MetodoPago[] | null>(null);
  const [cuentas, setCuentas] = React.useState<CuentaFondosResumen[]>([]);
  const [errorCarga, setErrorCarga] = React.useState(false);
  const [intento, setIntento] = React.useState(0);
  const [showForm, setShowForm] = React.useState(false);

  React.useEffect(() => {
    if (!conCobros || !puedeCobrar) return;
    let activo = true;
    Promise.all([getMetodosPago(), getCuentasCobro()])
      .then(([m, c]) => {
        if (!activo) return;
        setMetodos(m);
        setCuentas(c);
      })
      .catch(() => {
        if (activo) setErrorCarga(true);
      });
    return () => {
      activo = false;
    };
  }, [conCobros, puedeCobrar, intento]);

  const { cargado: cobrado, saldo, excedente } = pagosPrevistos(total, cobros, moneda.decimales);
  const pct = total > 0 ? Math.round((cobrado / total) * 100) : 0;
  const metodosActivos = (metodos ?? []).filter((m) => m.activo);
  const cargando = metodos === null;
  const sinConfig = !cargando && (metodosActivos.length === 0 || cuentas.length === 0);

  if (!puedeCobrar) return <p>Tu acceso no permite registrar cobros.</p>;
  if (!conCobros) return <FuncionNoIncluida />;

  return (
    <div className="pagos-tab arc-page">
      <div className="arc-variant-note" style={{ marginBottom: 16 }}>
        <InfoIcon />
        <span>
          La orden todavía no está emitida: los cobros que cargues acá se
          registran <b>al emitir la OT</b>, junto con el resto de la orden. Si
          guardás como borrador, no se persisten.
        </span>
      </div>

      <div className="pagos-kpis">
        <div className="pk">
          <span className="pk-l">Total propuesta</span>
          <span className="pk-v">{formatMonedaOrden(total, moneda)}</span>
          <span className="pk-s">
            {sinComprobante ? "sin comprobante" : "c/ impuestos"}
          </span>
        </div>
        <div className={`pk ${cobros.length > 0 && !excedente ? "pk-ok" : ""}`}>
          <span className="pk-l">A registrar al emitir</span>
          <span className="pk-v">{formatMonedaOrden(cobrado, moneda)}</span>
          <span className="pk-s">
            {cobros.length === 0
              ? "Sin cobros cargados"
              : `${pct}% · ${cobros.length} cobro${cobros.length === 1 ? "" : "s"}`}
          </span>
        </div>
        <div className={`pk ${!excedente && saldo <= 0 && total > 0 ? "pk-ok" : "pk-warn"}`}>
          <span className="pk-l">{excedente ? "Excedente" : "Saldo restante"}</span>
          <span className="pk-v">{formatMonedaOrden(excedente || saldo, moneda)}</span>
          <span className="pk-s">
            {excedente ? "Revisá los cobros antes de emitir" : saldo <= 0 && total > 0 ? "Cubierto al emitir" : "A cobrar"}
          </span>
        </div>
      </div>

      {excedente > 0 && (
        <p role="alert" className="arc-variant-note">
          Los pagos superan el total por {formatMonedaOrden(excedente, moneda)}. Quitá el cobro y volvé a cargarlo por el saldo correcto.
        </p>
      )}
      {errorCarga && (
        <div role="alert" className="arc-variant-note">
          No se pudieron consultar los métodos de pago y las cuentas.
          <button type="button" className="btn sm" onClick={() => {
            setErrorCarga(false);
            setIntento(i => i + 1);
          }}>Reintentar</button>
        </div>
      )}
      {cargando && !errorCarga && !cobros.length ? (
        <div className="mov-empty">Cargando métodos de pago…</div>
      ) : sinConfig && !cobros.length ? (
        <div className="pagos-empty">
          <div className="pe-ico">
            <CoinsIcon size={22} />
          </div>
          <div className="pe-ttl">Falta configurar Administración</div>
          <div className="pe-sub">
            Para cargar cobros necesitás al menos un método de pago activo y
            una cuenta de fondos.
          </div>
          <Link className="btn btn-primary" href="/configuracion/metodos-pago">
            Ir a Métodos de pago
          </Link>
        </div>
      ) : showForm && !excedente ? (
        <CobroFormulario
          saldo={saldo}
          limitarAlSaldo
          registroAlEmitir
          metodos={metodosActivos}
          cuentas={cuentas}
          guardando={false}
          submitLabel="Agregar cobro a la orden"
          submitLabelCheque="Agregar valor a la orden"
          onSubmit={(draft) => {
            onAgregar(draft);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <>
          <div className="otd-card">
            <div className="otd-card-head">
              <span className="ttl">
                Cobros a registrar <span className="ct">{cobros.length}</span>
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saldo <= 0 || cargando || sinConfig}
                onClick={() => setShowForm(true)}
              >
                <PlusIcon />
                Agregar cobro
              </button>
            </div>
            {cobros.length === 0 ? (
              <div className="mov-empty">
                Todavía no cargaste cobros. La seña del mostrador va acá: se
                registra al emitir la orden.
              </div>
            ) : (
              <div className="mov-table">
                <div className="mov-th">
                  <span>Fecha</span>
                  <span>Método</span>
                  <span>Cuenta destino</span>
                  <span>Acreditación</span>
                  <span className="r">Monto</span>
                </div>
                {cobros.map((c, i) => (
                  <div key={i} className="mov-row">
                    <span className="mov-fecha">{c.payload.fecha}</span>
                    <span className="mov-metodo">
                      <span className="mov-badge">
                        {c.metodoNombre.slice(0, 1).toUpperCase()}
                      </span>
                      {c.metodoNombre}
                      {c.payload.valor ? (
                        <span className="mov-who">
                          {" "}
                          · {c.payload.valor.numero}
                        </span>
                      ) : null}
                    </span>
                    <span className="mov-ref">{c.cuentaDestinoNombre}</span>
                    <span className="mov-comp">
                      {c.acreditacionLabel}
                      <button
                        type="button"
                        className="btn sm"
                        style={{ marginLeft: 10 }}
                        onClick={() => onQuitar(i)}
                        aria-label="Quitar cobro"
                      >
                        <Trash2Icon />
                        Quitar
                      </button>
                    </span>
                    <span className="mov-monto">
                      {formatMonedaOrden(c.payload.montoBruto, moneda)}
                    </span>
                  </div>
                ))}
                <div className="mov-foot">
                  <span>Total a registrar al emitir</span>
                  <span>{formatMonedaOrden(cobrado, moneda)}</span>
                </div>
              </div>
            )}
          </div>

          {cobros.length > 0 ? (
            <div className="arc-acct-hint" style={{ marginTop: 14 }}>
              <InfoIcon />
              Neto acreditado{" "}
              <b style={{ color: "var(--ink-2)", margin: "0 4px" }}>
                {formatMonedaOrden(
                  cobros.reduce((s, c) => s + c.netoAcreditado, 0),
                  moneda,
                )}
              </b>{" "}
              · disponible real{" "}
              <b style={{ color: "var(--ink-2)", margin: "0 4px" }}>
                {formatMonedaOrden(
                  cobros.reduce((s, c) => s + c.disponibleReal, 0),
                  moneda,
                )}
              </b>{" "}
              según métodos elegidos
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
