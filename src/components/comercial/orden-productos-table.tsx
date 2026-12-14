"use client";

import * as React from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { Chip } from "@heroui/react";
import { ActionButton as Button } from "@/components/design-system/action-button";
import {
  Upload,
  Ellipsis,
  CopyPlus,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronRight,
  Eye,
  Plus,
  Star,
  Trash2,
  Zap,
} from "lucide-react";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import {
  formatCurrency,
  formatUnidad,
  formatUnitPrice,
  type PropuestaItem,
} from "@/lib/propuestas";
import {
  ajusteNetoPorUnidad,
  formatCantidadItem,
  getItemOrderVisibleAmounts,
} from "@/lib/orden-productos-presentacion";
import { itemSinCostear } from "@/lib/costos-orden";
import { useOrdenProductosTable } from "./use-orden-productos-table";
import { OrdenProductosIllustration } from "./orden-productos-illustration";
import { ProductoCatalogoGlyph } from "./producto-catalogo-glyph";
import s from "./orden-productos-table.module.css";
import type { ProductoListItem } from "@/lib/productos-servicios";

type Props = {
  items: PropuestaItem[];
  catalogo?: readonly ProductoListItem[];
  sinComprobante: boolean;
  expandedIds: Set<string>;
  onToggle: (id: string) => void;
  recotizandoIds: Set<string>;
  onHerramientas?: (item?:PropuestaItem) => void;
  onAdd?: () => void;
  onPrint?: () => void;
  getTomo: (item: PropuestaItem) => {
    id: string | null;
    nombre: string | null;
  };
  getActions: (item: PropuestaItem) => {
    onRemove?: () => void;
    onVerPrecios?: () => void;
    onListoChange?: (listo: boolean) => void;
  };
  renderDetail: (item: PropuestaItem, index: number) => React.ReactNode;
  rowRef: (id: string, node: HTMLElement | null) => void;
};

export function OrdenProductosTable({
  items,
  catalogo,
  sinComprobante,
  expandedIds,
  onToggle,
  recotizandoIds,
  onHerramientas,
  onAdd,
  onPrint,
  getTomo,
  getActions,
  renderDetail,
  rowRef,
}: Props) {
  "use no memo"; // TanStack Table v8 expone una instancia mutable.
  const { moneda } = useConfigRegional();
  const table = useOrdenProductosTable(items, sinComprobante);
  const ordenadas = table.getRowModel().rows;
  // Sólo agrupar la vista. La posición real sigue vinculada a lotes, entregas y archivos.
  const grupos = new Map<string, typeof ordenadas>();
  if (items.some(i => i.grupoComercial)) {
    for (const row of ordenadas) {
      const nombre = row.original.grupoComercial || "";
      if (!grupos.has(nombre)) grupos.set(nombre, []);
      grupos.get(nombre)!.push(row);
    }
  }
  const rows = grupos.size ? Array.from(grupos.values()).flat() : ordenadas;
  const tableId = React.useId();
  const catalogoPorId = React.useMemo(
    () => new Map(catalogo?.map((producto) => [producto.id, producto])),
    [catalogo],
  );
  const fmt = (n: number) => formatCurrency(n, moneda);
  return (
    <section className={s.card} aria-label="Productos de la orden">
      {(onPrint || onAdd || onHerramientas) && (
        <header className={s.header}>
          <div className={s.tools}>
            {onHerramientas && (
              <Button variant="outline" size="md" onPress={() => onHerramientas()}
                className={s.reutilizar} isDisabled={recotizandoIds.size > 0}
                title="Importar, repetir pedidos, usar plantillas o agrupar">
                <CopyPlus /> Reutilizar y agrupar
              </Button>
            )}
            {onPrint && (
              <Button
                variant="outline"
                size="md"
                className={s.printAction}
                onPress={onPrint}
                title="Impresiones rápidas (C)"
              >
                <span className={s.quickIcon} aria-hidden="true"><Zap /></span>
                Impresiones rápidas
              </Button>
            )}
            {onAdd && (
              <Button
                variant="primary"
                size="md"
                className={s.addAction}
                onPress={onAdd}
                title="Agregar producto (P)"
              >
                <Plus />
                Agregar producto
                <ArrowUpRight className={s.actionArrow} aria-hidden="true" />
              </Button>
            )}
          </div>
        </header>
      )}
      {recotizandoIds.size > 0 && (
        <p
          role="status"
          className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-soft-foreground"
        >
          Recotizando {recotizandoIds.size}{" "}
          {recotizandoIds.size === 1 ? "producto" : "productos"} con los precios
          del cliente seleccionado…
        </p>
      )}
      {items.length === 0 ? (
        <div className={s.empty}>
          <OrdenProductosIllustration />
          <div className={s.emptyCopy}>
            <h3>Tu orden empieza con un producto</h3>
            <p>Agregá un producto o un trabajo para comenzar.</p>
          </div>
          {onAdd && (
            <div className={s.emptyActions}>
              <Button variant="primary" size="sm" onPress={onAdd}>
                <Plus />
                Agregar primer producto
              </Button>
              <Link className={s.linkButton} href="/comercial/presupuestos">
                <Upload aria-hidden />
                Desde un presupuesto
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className={s.scroller}>
          <table role="table" className={s.table}>
            <caption className="sr-only">
              Productos de la orden. Ordenar no modifica los importes ni el
              orden guardado.
            </caption>
            <thead role="rowgroup">
              {table.getHeaderGroups().map((group) => (
                <tr role="row" key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        role="columnheader"
                        scope="col"
                        aria-sort={
                          sorted
                            ? sorted === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        {header.column.getCanSort() ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className={s.sort}
                            onPress={() => header.column.toggleSorting()}
                            aria-label={`Ordenar por ${header.column.columnDef.header}`}
                          >
                            {String(header.column.columnDef.header)}
                            {sorted === "asc" ? (
                              <ArrowUp />
                            ) : sorted === "desc" ? (
                              <ArrowDown />
                            ) : (
                              <ArrowUpDown />
                            )}
                          </Button>
                        ) : header.id === "acciones" ? (
                          <span className="sr-only">Acciones</span>
                        ) : (
                          String(header.column.columnDef.header)
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody role="rowgroup">
              {rows.map((row) => {
                const item = row.original;
                const productoCatalogo = catalogoPorId.get(item.motorCodigo);
                const amount = getItemOrderVisibleAmounts(item, sinComprobante);
                const total = sinComprobante ? amount.subtotal : amount.total;
                const pending = itemSinCostear(item);
                const special =
                  !!item.cotizacion.desglosePrecio?.precioEspecialCliente;
                const discount = item.cotizacion.desglosePrecio?.descuento;
                const open = expandedIds.has(item.id);
                const actions = getActions(item);
                const grupo = grupos.get(item.grupoComercial || "");
                const tomo = getTomo(item);
                const detailId = `${tableId}-${item.id}`;
                return (
                  <React.Fragment key={row.id}>
                    {grupo?.[0] === row && (
                      <tr role="row" className={s.grupo}>
                        <td role="cell" colSpan={table.getVisibleLeafColumns().length}>
                          <div>
                            <strong>{item.grupoComercial || "Sin grupo"}</strong>
                            <span>{grupo.length} {grupo.length === 1 ? "producto" : "productos"}</span>
                            <strong>{grupo.some(r => itemSinCostear(r.original)) ? "A cotizar" :
                              fmt(grupo.reduce((suma, r) => suma + getItemOrderVisibleAmounts(r.original, sinComprobante).total, 0))}</strong>
                          </div>
                        </td>
                      </tr>
                    )}
                    <tr
                      role="row"
                      ref={(node) => rowRef(item.id, node)}
                      data-expanded={open}
                      aria-busy={recotizandoIds.has(item.id) || undefined}
                    >
                      <td role="cell" data-label="Producto">
                        <div className={s.identity}>
                          <Button
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            className={s.disclosure}
                            onPress={() => onToggle(item.id)}
                            aria-expanded={open}
                            aria-controls={detailId}
                            aria-label={`${open ? "Ocultar" : "Ver"} detalle de ${item.productoNombre}`}
                          >
                            <ChevronRight
                              className={open ? "rotate-90" : undefined}
                            />
                          </Button>
                          <span className={s.illustration} aria-hidden="true">
                            <ProductoCatalogoGlyph
                              categoriaCodigo={item.categoriaComercialCodigo || productoCatalogo?.subcategoriaComercial.categoria.codigo}
                              subcategoriaCodigo={item.subcategoriaComercialCodigo || productoCatalogo?.subcategoriaComercial.codigo}
                              compuesto={!!item.cotizacion.componentesFabricados?.length}
                              cobro={item.unidadMedida === "m2" ? "Por m²" : item.unidadMedida === "metro_lineal" ? "Por metro lineal" : "Por unidad"}
                            />
                          </span>
                          <div className={s.identityCopy}>
                            <button
                              type="button"
                              className={s.product}
                              onClick={() => onToggle(item.id)}
                              aria-expanded={open}
                              aria-controls={detailId}
                            >
                              {item.productoNombre}
                              {item.varianteNombre && (
                                <span className="font-normal text-muted-foreground">
                                  {" "}
                                  · {item.varianteNombre}
                                </span>
                              )}
                            </button>
                            <span className={s.category}>
                              {[
                                item.categoriaComercialNombre,
                                item.subcategoriaComercialNombre,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                            {actions.onListoChange ? (
                              <label className="flex min-h-9 w-fit cursor-pointer items-center gap-2 text-xs" title="Al emitir registra los pasos finalizados con sus tiempos estimados, sin tareas pendientes.">
                                <Checkbox
                                  aria-label={`Marcar producción finalizada: ${item.productoNombre}`}
                                  checked={!!item.listoEnMostrador}
                                  onCheckedChange={actions.onListoChange}
                                />
                                Marcar producción finalizada
                              </label>
                            ) : item.listoEnMostrador ? (
                              <Chip size="sm" color="success" variant="soft">Producción finalizada</Chip>
                            ) : null}
                            {tomo.id && (
                              <span className="text-xs text-accent-soft-foreground">
                                Tomo anillado
                                {tomo.nombre ? ` · ${tomo.nombre}` : ""}
                              </span>
                            )}
                            {special && (
                              <Chip size="sm" color="success" variant="soft">
                                <Star className="size-3" />
                                Precio especial
                              </Chip>
                            )}
                          </div>
                        </div>
                      </td>
                      <td role="cell" data-label="Cantidad">
                        <span>
                          <span className="font-medium">{formatCantidadItem(item)}</span>
                          <span className="ml-1 text-muted-foreground">
                            {formatUnidad(item.unidadMedida)}
                          </span>
                        </span>
                      </td>
                      <td role="cell" data-label="Subtotal">
                        {pending ? (
                          "A cotizar"
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            {discount?.aplicado && (
                              <span className="text-xs text-muted-foreground line-through">
                                {fmt(
                                  amount.subtotal + discount.montoTotal - ajusteNetoPorUnidad(item),
                                )}
                              </span>
                            )}
                            <span>{fmt(amount.subtotal)}</span>
                            {discount?.aplicado && (
                              <span className="text-xs text-success">
                                −
                                {item.descuentoInput?.tipo === "PORCENTAJE"
                                  ? `${item.descuentoInput.valor}%`
                                  : fmt(discount.montoTotal)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      {!sinComprobante && (
                        <td role="cell" data-label="Impuestos">
                          {pending ? "—" : fmt(amount.impuestos)}
                        </td>
                      )}
                      <td role="cell" data-label="Unitario">
                        {pending || item.cantidad <= 0 ? (
                          "—"
                        ) : (
                          <span>
                            <span>
                              {formatUnitPrice(total / item.cantidad, moneda)}
                            </span>
                            <span className="ml-1 text-xs text-muted-foreground">
                              /{formatUnidad(item.unidadMedida)}
                            </span>
                          </span>
                        )}
                      </td>
                      <td role="cell" data-label="Total" className={s.total}>
                        {pending ? "Pendiente" : fmt(total)}
                      </td>
                      <td role="cell" data-label="Acciones">
                        <div className="flex justify-end gap-1">
                          {onHerramientas && (
                            <Button variant="ghost" size="sm" isIconOnly
                              isDisabled={recotizandoIds.size > 0}
                              onPress={() => onHerramientas(item)}
                              title="Duplicar, comparar o agrupar"
                              aria-label={`Opciones de ${item.productoNombre}`}>
                              <Ellipsis />
                            </Button>
                          )}
                          {actions.onVerPrecios && (
                            <Button
                              variant="ghost"
                              size="sm"
                              isIconOnly
                              onPress={actions.onVerPrecios}
                              aria-label={`Ver precios de ${item.productoNombre}`}
                            >
                              <Eye />
                            </Button>
                          )}
                          {actions.onRemove && (
                            <Button
                              variant="ghost"
                              size="sm"
                              isIconOnly
                              onPress={actions.onRemove}
                              aria-label={`Quitar ${item.productoNombre}`}
                            >
                              <Trash2 />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    <tr role="row" hidden={!open} className={s.detail}>
                      <td role="cell" colSpan={table.getVisibleLeafColumns().length}>
                        <div id={detailId}>{renderDetail(item, row.index)}</div>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
