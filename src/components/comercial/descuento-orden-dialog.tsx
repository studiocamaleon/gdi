"use client";

import { Fragment, useMemo, useState, type ComponentProps } from "react";
import { Input } from "@heroui/react";
import { BadgePercentIcon, CircleDollarSignIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { FormDialog } from "@/components/design-system/form-dialog";
import { ActionButton } from "@/components/design-system/action-button";
import { SegmentedControl } from "@/components/design-system/choice-controls";
import focus from "@/components/design-system/field-focus.module.css";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import type { PropuestaItem } from "@/lib/propuestas";
import { formatearMoneda } from "@/lib/moneda";
import { productosDescontables, netoListaDeItem, type DescuentoInput } from "@/lib/descuentos-orden";
import { usePuede } from "@/components/navigation/permisos-provider";
import {
  prepararSimulador,
  estadoMargen,
  type RentabilidadOrden,
  type Escenario,
} from "@/lib/rentabilidad-orden";
import s from "./orden-financial-forms.module.css";
import r from "./rentabilidad-orden.module.css";

export type DescuentoTarget = {
  scope: "item" | "orden";
  itemId: string | null;
};

function Impacto({
  actual,
  simulado,
  objetivo,
  limite,
  tipo,
  usar,
  sinComprobante,
  aplicando,
}: {
  actual: Escenario;
  simulado: Escenario | null;
  objetivo: number;
  limite: number | null;
  tipo: DescuentoInput["tipo"];
  usar: (valor: number) => void;
  sinComprobante?: boolean;
  aplicando: boolean;
}) {
  const { moneda } = useConfigRegional();
  const fmt = (v: number) => formatearMoneda(v, moneda);
  const pct = (v: number | null) =>
    v === null ? "—" : v.toLocaleString("es-AR", { maximumFractionDigits: 2 }) + "%";

  const filas: Array<[string, (e: Escenario) => string]> = [["Venta neta", (e) => fmt(e.neto)]];
  if (!sinComprobante)
    filas.push(
      ["Impuestos externos", (e) => fmt(e.bruto - e.neto)],
      ["Venta con impuestos", (e) => fmt(e.bruto)],
    );
  filas.push(
    ["Impuestos internos", (e) => fmt(e.internos)],
    ["Comisiones", (e) => fmt(e.comisiones)],
    ["Contribución", (e) => fmt(e.contribucion)],
    ["Margen", (e) => fmt(e.margen)],
    ["% del neto", (e) => pct(e.porcentaje)],
  );
  return (
    <section className={r.simulador} aria-label="Impacto en la orden">
      <div className={r.linea}>
        <h3>Impacto en la orden</h3>
        <b>Objetivo {objetivo}%</b>
      </div>
      <div className={r.linea}>
        {limite === null ? (
          <small>Sin descuento, la selección tampoco alcanza el objetivo de la orden.</small>
        ) : (
          <strong>Descuento máximo estimado · {tipo === "MONTO" ? fmt(limite) : pct(limite)}</strong>
        )}
        {limite !== null && limite > 0 && (
          <ActionButton
            type="button"
            variant="outline"
            isDisabled={aplicando}
            onPress={() => usar(limite)}
          >
            Usar límite
          </ActionButton>
        )}
      </div>
      {simulado ? (
        <>
          <div className={r.comparacion}>
            <small>Orden completa</small>
            <small>Actual</small>
            <small>Simulación</small>
            {filas.map(([nombre, mostrar]) => (
              <Fragment key={nombre}>
                <span>{nombre}</span>
                <span>{mostrar(actual)}</span>
                <strong>{mostrar(simulado)}</strong>
              </Fragment>
            ))}
          </div>
        </>
      ) : (
        <p role="alert">Revisá el descuento. No se pudo estimar el resultado.</p>
      )}
      <p>
        El descuento reemplaza al anterior en la selección. El límite considera el margen de toda la
        orden, con los mismos costos. Al aplicar se vuelve a cotizar.
      </p>
    </section>
  );
}
function DescuentoForm({
  target,
  items: productos,
  rentabilidad,
  sinComprobante,
  permisoTrabajoMedida,
  aplicando,
  onClose,
  onApply,
}: {
  target: DescuentoTarget;
  items: PropuestaItem[];
  rentabilidad?: RentabilidadOrden | null;
  sinComprobante?: boolean;
  permisoTrabajoMedida?: boolean;
  aplicando: boolean;
  onClose: () => void;
  onApply: (
    scope: "item" | "orden",
    itemId: string | null,
    descuento: DescuentoInput | null,
    incluirMedida: boolean,
  ) => void;
}) {
  const { moneda, redondeoPrecio } = useConfigRegional();
  const verMargenes = usePuede("finanzas.ver_margenes");
  const [incluirMedida, setIncluirMedida] = useState(true);
  // Las OT ya emitidas tienen su propia política de descuentos en el servidor.
  const items = useMemo(
    () =>
      permisoTrabajoMedida === undefined
        ? productos
        : productosDescontables(productos, permisoTrabajoMedida, incluirMedida),
    [productos, permisoTrabajoMedida, incluirMedida],
  );
  const manuales = productos.filter((item) => item.jobContext?.trabajoMedida);
  const excluidos = productos.filter((item) => !items.includes(item));
  const descuentoInicial = (
    target.scope === "item"
      ? items.find((item) => item.id === target.itemId)
      : items.find((item) => item.descuentoInput)
  )?.descuentoInput;
  const [tipo, setTipo] = useState<"PORCENTAJE" | "MONTO">(descuentoInicial?.tipo ?? "PORCENTAJE");
  const [valor, setValor] = useState(descuentoInicial?.valor ?? 0);
  const { scope, itemId } = target;
  const itemObjetivo = scope === "item" ? items.find((item) => item.id === itemId) : null;
  const netoLista =
    scope === "item"
      ? itemObjetivo
        ? netoListaDeItem(itemObjetivo)
        : 0
      : items.reduce((acc, item) => acc + netoListaDeItem(item), 0);
  const seleccion = useMemo(
    () => (scope === "item" ? items.filter((i) => i.id === itemId) : items),
    [items, scope, itemId],
  );
  const modelo = useMemo(
    () =>
      rentabilidad && verMargenes
        ? prepararSimulador(rentabilidad, seleccion, scope === "item", {
            moneda: moneda.decimales,
            precio: redondeoPrecio === "entero" ? 0 : moneda.decimales,
          })
        : null,
    [rentabilidad, seleccion, scope, moneda.decimales, redondeoPrecio, verMargenes],
  );
  const limite = useMemo(() => modelo?.limite?.(tipo) ?? null, [modelo, tipo]);
  const escenario = modelo?.simular?.({ tipo, valor }) ?? null;
  const estado =
    escenario && rentabilidad && estadoMargen(escenario.neto, escenario.margen, rentabilidad.objetivo);
  const nominal =
    tipo === "PORCENTAJE"
      ? (netoLista * Math.min(Math.max(valor, 0), 100)) / 100
      : Math.min(Math.max(valor, 0), netoLista);
  const montoPreview =
    escenario && modelo?.actual
      ? Math.max(
          0,
          netoLista -
            (escenario.neto - modelo.actual.neto + seleccion.reduce((suma, i) => suma + i.subtotal, 0)),
        )
      : nominal;
  const hayDescuento =
    scope === "item"
      ? Boolean(itemObjetivo?.descuentoInput)
      : items.some((item) => item.descuentoInput);
  const invalido =
    valor <= 0 ||
    netoLista <= 0 ||
    (tipo === "MONTO" && valor > netoLista) ||
    (tipo === "PORCENTAJE" && valor > 100) ||
    !Number.isFinite(valor);
  const aplicar = () => {
    if (aplicando) return;
    if (scope === "item" && !itemObjetivo) {
      toast.error("No se pudo identificar el producto a descontar.");
      return;
    }
    if (invalido) return;
    onApply(scope, scope === "item" ? itemId : null, { tipo, valor }, incluirMedida);
  };
  return (
    <FormDialog
      isOpen
      onOpenChange={(open) => !open && !aplicando && onClose()}
      isDismissable={!aplicando}
      title="Aplicar descuento"
      description="Ajustá el precio antes de impuestos y revisá el importe resultante."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          aplicar();
        }}
      >
        <div className={s.body}>
          <div className={s.target}>
            <span className={s.label}>Descuento para</span>
            <strong>
              {scope === "item"
                ? (itemObjetivo?.productoNombre ?? "Producto")
                : excluidos.length
                  ? `${items.length} de ${productos.length} productos`
                  : `Toda la orden · ${items.length} ${items.length === 1 ? "producto" : "productos"}`}
            </strong>
          </div>
          {scope === "orden" && permisoTrabajoMedida && manuales.length > 0 && (
            <label className={s.incluirMedida}>
              <input
                type="checkbox"
                checked={incluirMedida}
                disabled={aplicando}
                onChange={(event) => setIncluirMedida(event.target.checked)}
              />
              Incluir trabajos a medida ({manuales.length})
            </label>
          )}
          {scope === "orden" && excluidos.length > 0 && (
            <p className={s.hint} role="status">
              Conservan su precio · {excluidos.map((item) => item.productoNombre).join(", ")}
              {!permisoTrabajoMedida && manuales.length > 0 && (
                <small>Tu rol no permite modificar trabajos a medida.</small>
              )}
            </p>
          )}
          <div className={s.field}>
            <span className={s.label}>Tipo de descuento</span>
            <SegmentedControl
              aria-label="Tipo de descuento"
              value={tipo}
              onChange={(value) => setTipo(value as typeof tipo)}
              isDisabled={aplicando}
              options={[
                {
                  value: "PORCENTAJE",
                  label: "Porcentaje",
                  icon: <BadgePercentIcon />,
                },
                {
                  value: "MONTO",
                  label: "Monto",
                  icon: <CircleDollarSignIcon />,
                },
              ]}
            />
          </div>
          <label className={s.field}>
            <span className={s.label}>{tipo === "PORCENTAJE" ? "Porcentaje (%)" : "Monto neto"}</span>
            <Input
              autoFocus
              className={`${s.input} ${focus.singleBorder}`}
              type="number"
              min="0"
              step={tipo === "PORCENTAJE" ? "0.01" : 10 ** -moneda.decimales}
              max={tipo === "PORCENTAJE" ? "100" : undefined}
              value={valor}
              disabled={aplicando}
              onChange={(event) => setValor(Number(event.target.value) || 0)}
            />
          </label>
          {tipo === "MONTO" && valor > netoLista && (
            <p role="alert" className={s.hint}>
              El descuento supera el neto de los productos seleccionados.
            </p>
          )}
          <dl className={s.calculation} aria-label="Vista previa del descuento" aria-live="polite">
            <div>
              <dt>Neto de lista</dt>
              <dd>{formatearMoneda(netoLista, moneda)}</dd>
            </div>
            <div className={s.discount}>
              <dt>Descuento</dt>
              <dd>−{formatearMoneda(montoPreview, moneda)}</dd>
            </div>
            <div>
              <dt>Neto con descuento</dt>
              <dd>{formatearMoneda(Math.max(0, netoLista - montoPreview), moneda)}</dd>
            </div>
          </dl>
          {Math.abs(nominal - montoPreview) > 10 ** -moneda.decimales && (
            <p className={s.hint}>
              El importe efectivo contempla el redondeo y los cargos sin margen que conservan su precio.
            </p>
          )}
          {modelo?.error && (
            <p role="status" className={s.hint}>
              {modelo.error}
            </p>
          )}
          {modelo?.actual && rentabilidad && (
            <Impacto
              actual={modelo.actual}
              simulado={escenario}
              tipo={tipo}
              limite={limite}
              objetivo={rentabilidad.objetivo}
              usar={setValor}
              sinComprobante={sinComprobante}
              aplicando={aplicando}
            />
          )}
          <p className={s.hint}>
            {scope === "orden"
              ? tipo === "MONTO"
                ? "Se reparte entre los productos según su peso."
                : "Se aplica el mismo porcentaje a cada producto."
              : "El margen resultante se recalcula al aplicar."}
            <small>
              El motor recalcula impuestos y comisiones al aplicar. El redondeo por unidad puede ajustar
              el neto final.
            </small>
          </p>
        </div>
        <div className={s.footer}>
          {escenario && estado && (
            <div className={r.saldo} data-estado={estado} aria-live="polite">
              <span>
                {estado === "perdida"
                  ? "La orden daría pérdida"
                  : estado === "bajo"
                    ? "Margen inferior al objetivo"
                    : estado === "sinVenta"
                      ? "Sin venta neta"
                      : "La orden alcanza el objetivo"}
              </span>
              <strong>
                {formatearMoneda(escenario.margen, moneda)}
                {escenario.porcentaje !== null &&
                  " · " +
                    escenario.porcentaje.toLocaleString("es-AR", { maximumFractionDigits: 2 }) +
                    "%"}
              </strong>
            </div>
          )}
          {hayDescuento && (
            <ActionButton
              variant="ghost"
              className={s.remove}
              isDisabled={aplicando}
              onPress={() => onApply(scope, scope === "item" ? itemId : null, null, incluirMedida)}
            >
              <Trash2Icon />
              Quitar descuento
            </ActionButton>
          )}
          <ActionButton variant="outline" onPress={onClose} isDisabled={aplicando}>
            Cancelar
          </ActionButton>
          <ActionButton type="submit" isDisabled={aplicando || !items.length || invalido}>
            <BadgePercentIcon />
            {aplicando ? "Aplicando…" : "Aplicar descuento"}
          </ActionButton>
        </div>
      </form>
    </FormDialog>
  );
}

/** El formulario se inicializa al abrir; una recotización no pisa lo escrito. */
export function DescuentoOrdenDialog({
  target,
  ...props
}: Omit<ComponentProps<typeof DescuentoForm>, "target"> & {
  target: DescuentoTarget | null;
}) {
  return target ? (
    <DescuentoForm key={`${target.scope}:${target.itemId}`} target={target} {...props} />
  ) : null;
}
