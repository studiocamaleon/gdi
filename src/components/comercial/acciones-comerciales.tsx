"use client";

import * as React from "react";
import { toast } from "sonner";
import { consolidarCostosOrden } from "@/lib/costos-orden";
import { analizarRentabilidad } from "@/lib/rentabilidad-orden";
import { usePuede } from "@/components/navigation/permisos-provider";
import {
  ArrowLeft,
  ChevronRight,
  CopyPlus,
  FolderOpen,
  History,
  Import,
  Layers,
  Save,
  Scale,
  Trash2,
} from "lucide-react";
import { FormDialog } from "@/components/design-system/form-dialog";
import { ActionButton as Button } from "@/components/design-system/action-button";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import {
  getOrdenesTrabajo,
  getOrdenTrabajo,
  type OrdenesTrabajoListado,
} from "@/lib/ordenes-trabajo-api";
import type { OrdenTrabajoProducto } from "@/lib/ordenes-trabajo";
import {
  formatCurrency,
  formatUnitPrice,
  formatUnidad,
  type PropuestaItem as Item,
} from "@/lib/propuestas";
import { getItemOrderVisibleAmounts } from "@/lib/orden-productos-presentacion";
import {
  cantidadBase,
  copiarCarga,
  esCopiado,
  seleccionRelacionada,
  trabajoReutilizable,
  usaPiezas,
} from "@/lib/reutilizar-productos";
import { trabajoMedidaDe, type TrabajoMedidaInput } from "@/lib/trabajos-medida-api";
import {
  listarPlantillas,
  guardarPlantilla,
  eliminarPlantilla,
  type PlantillaMedida,
} from "@/lib/plantillas-trabajo-medida";
import s from "./acciones-comerciales.module.css";

type Props = {
  item?: Item;
  items: Item[];
  clienteId: string;
  ordenId?: string;
  fecha: string;
  sinComprobante: boolean;
  puedeImportar: boolean;
  puedeMedida: boolean;
  puedeCopiado: boolean;
  objetivoMargen: number;
  bloqueoCantidad?: string | null;
  rehidratar: (producto: OrdenTrabajoProducto, index: number) => Item;
  cotizar: (
    item: Item,
    cantidad: number | undefined,
    conservarGrupo: boolean,
    previos: Item[],
    signal: AbortSignal,
  ) => Promise<Item>;
  cerrar: () => void;
  agregar: (nuevos: Item[], copiado: Item[]) => void;
  editarCopia: (item: Item) => void;
  aplicar: (item: Item) => void;
  agrupar: (ids: Set<string>, grupo: string | null) => void;
  usar: (trabajo: TrabajoMedidaInput) => void;
};

const titulos = {
  menu: "Herramientas comerciales",
  duplicar: "Duplicar producto",
  comparar: "Comparar cantidades",
  importar: "Importar de otra OT",
  repetir: "Repetir pedido del cliente",
  grupo: "Agrupar por proyecto o destino",
  plantillas: "Plantillas a medida",
  guardar: "Guardar como plantilla",
};
type Vista = keyof typeof titulos;

function mensaje(e: unknown) {
  return e instanceof Error && e.message
    ? e.message
    : "No se pudo completar la operación. Volvé a intentar.";
}

export function AccionesComerciales(p: Props) {
  const [vista, ir] = React.useState<Vista>("menu");
  const { item, items } = p;
  const trabajo = item && trabajoMedidaDe(item);
  const opciones: Array<readonly [Vista, typeof CopyPlus, string, string?]> = item
    ? [
        [
          "duplicar",
          CopyPlus,
          esCopiado(item)
            ? "Revisá una copia de la carga completa."
            : "Revisá el precio y editá la copia antes de agregarla.",
          trabajo && !p.puedeMedida ? "Necesitás permiso de trabajos a medida." : undefined,
        ],
        [
          "comparar",
          Scale,
          "Recotizá hasta cinco alternativas y elegí una.",
          p.bloqueoCantidad ?? undefined,
        ],
        ...(trabajo && p.puedeMedida
          ? [["guardar", Save, "Reutilizá la configuración de este trabajo."] as const]
          : []),
        ["grupo", Layers, "Asigná uno o varios productos al mismo grupo."],
      ]
    : [
        ...(p.puedeImportar
          ? [
              [
                "repetir",
                History,
                "Elegí un pedido anterior del cliente de esta orden.",
                !p.clienteId ? "Elegí primero un cliente en Datos." : undefined,
              ] as const,
              [
                "importar",
                Import,
                "Buscá por número de orden o cliente y elegí los productos.",
              ] as const,
            ]
          : []),
        ...(p.puedeMedida
          ? [
              [
                "plantillas",
                FolderOpen,
                "Empezá un trabajo a medida desde un modelo guardado.",
              ] as const,
            ]
          : []),
        [
          "grupo",
          Layers,
          "Organizá la lista y consultá el total de cada grupo.",
          !items.length ? "Agregá productos para agruparlos." : undefined,
        ],
      ];
  return (
    <FormDialog
      isOpen
      onOpenChange={(open) => {
        if (!open) p.cerrar();
      }}
      title={titulos[vista]}
      description={
        item
          ? `${item.productoNombre} · ${item.cantidad} ${formatUnidad(item.unidadMedida)}`
          : "Productos de la orden de trabajo"
      }
    >
      <div className={s.cuerpo}>
        {vista !== "menu" && (
          <div>
            <Button variant="ghost" size="sm" onPress={() => ir("menu")}>
              <ArrowLeft /> Volver
            </Button>
          </div>
        )}
        {vista === "menu" &&
          opciones.map(([key, Icon, detalle, bloqueo]) => (
            <button
              type="button"
              className={s.opcion}
              key={key}
              onClick={() => ir(key)}
              disabled={!!bloqueo}
            >
              <Icon />
              <span>
                <strong>{titulos[key]}</strong>
                <small>{bloqueo || detalle}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        {vista === "grupo" && <Grupos {...p} />}
        {(vista === "plantillas" || vista === "guardar") && (
          <Plantillas {...p} trabajo={trabajo || undefined} />
        )}
        {vista === "comparar" && item && <Comparacion {...p} item={item} />}
        {(vista === "importar" || vista === "repetir") && (
          <Historial {...p} repetir={vista === "repetir"} />
        )}
        {vista === "duplicar" && item && (
          <Seleccion {...p} origen={seleccionRelacionada(items, item)} todos duplicar />
        )}
      </div>
    </FormDialog>
  );
}

function marcar(actual: Set<string>, filas: Item[], incluir: boolean) {
  const ids = new Set(actual);
  for (const i of filas) {
    if (incluir) ids.add(i.id);
    else ids.delete(i.id);
  }
  return ids;
}
function Fila({
  item,
  checked,
  cambiar,
  children,
}: {
  item: Item;
  checked: boolean;
  cambiar: (v: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <label className={s.fila}>
      <input type="checkbox" checked={checked} onChange={(e) => cambiar(e.target.checked)} />
      <span>
        <strong>{item.productoNombre}</strong>
        <small>
          {[
            item.varianteNombre,
            `${item.cantidad} ${formatUnidad(item.unidadMedida)}`,
            item.grupoComercial,
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
      </span>
      {children}
    </label>
  );
}

function Grupos({ item, items, agrupar }: Props) {
  const [ids, setIds] = React.useState(() => new Set(item ? [item.id] : ([] as string[])));
  const [grupo, setGrupo] = React.useState(item?.grupoComercial ?? "");
  const grupos = Array.from(
    new Set(items.map((i) => i.grupoComercial).filter((g): g is string => !!g)),
  );
  const nombre = grupo.trim().replace(/\s+/g, " ");
  return (
    <>
      <p>
        El grupo organiza la vista de Productos. Se mantienen los lotes de producción, las reservas y
        las entregas.
      </p>
      <label>
        Proyecto o destino
        <input
          className={s.campo}
          maxLength={80}
          placeholder="Ej. Sucursal centro"
          value={grupo}
          onChange={(e) => setGrupo(e.target.value)}
        />
      </label>
      {!!grupos.length && (
        <div className={s.barra}>
          {grupos.map((g) => (
            <Button
              key={g}
              size="sm"
              variant="outline"
              onPress={() => {
                setGrupo(g);
                if (!ids.size)
                  setIds(new Set(items.filter((i) => i.grupoComercial === g).map((i) => i.id)));
              }}
            >
              {g}
            </Button>
          ))}
        </div>
      )}
      <label>
        <input
          type="checkbox"
          checked={ids.size === items.length}
          onChange={(e) => setIds(marcar(ids, items, e.target.checked))}
        />{" "}
        Seleccionar todos ({ids.size}/{items.length})
      </label>
      <div className={s.lista}>
        {items.map((i) => (
          <Fila
            key={i.id}
            item={i}
            checked={ids.has(i.id)}
            cambiar={(v) => setIds(marcar(ids, [i], v))}
          />
        ))}
      </div>
      <div className={s.pie}>
        <Button
          variant="ghost"
          isDisabled={!items.some((i) => ids.has(i.id) && i.grupoComercial)}
          onPress={() => agrupar(ids, null)}
        >
          Quitar del grupo
        </Button>
        <Button
          variant="primary"
          isDisabled={!nombre || !ids.size}
          onPress={() => agrupar(ids, nombre)}
        >
          Asignar grupo
        </Button>
      </div>
    </>
  );
}

function Historial(p: Props & { repetir: boolean }) {
  const [busca, setBusca] = React.useState("");
  const [pagina, setPagina] = React.useState(1);
  const [lista, setLista] = React.useState<OrdenesTrabajoListado>();
  const [error, setError] = React.useState("");
  const [cargando, setCargando] = React.useState("");
  const [detalle, setDetalle] = React.useState<{ numero: string; items: Item[]; mismo: boolean }>();
  const [intento, reintentar] = React.useReducer((n) => n + 1, 0);
  const filtro = p.repetir ? p.clienteId : undefined;
  React.useEffect(() => {
    let activo = true;
    const id = setTimeout(
      () => {
        getOrdenesTrabajo({ q: busca.trim() || undefined, clienteId: filtro, page: pagina, limit: 10 })
          .then((r) => {
            if (activo) setLista(r);
          })
          .catch((e) => {
            if (activo) setError(mensaje(e));
          });
      },
      busca ? 280 : 0,
    );
    return () => {
      activo = false;
      clearTimeout(id);
    };
  }, [busca, filtro, pagina, intento]);
  async function abrir(id: string) {
    setCargando(id);
    setError("");
    try {
      const ot = await getOrdenTrabajo(id);
      if (ot.id === p.ordenId || (filtro && ot.clienteId !== filtro))
        throw new Error("La orden no corresponde a esta selección.");
      if (!ot.productos.length) throw new Error("La orden no tiene productos.");
      setDetalle({
        numero: ot.numero,
        items: ot.productos.map(p.rehidratar),
        mismo: !!p.clienteId && p.clienteId === ot.clienteId,
      });
    } catch (e) {
      setError(mensaje(e));
    } finally {
      setCargando("");
    }
  }
  if (detalle)
    return (
      <>
        <div className={s.barra}>
          <strong>{detalle.numero}</strong>
          <Button size="sm" variant="outline" onPress={() => setDetalle(undefined)}>
            Cambiar orden
          </Button>
        </div>
        <Seleccion {...p} origen={detalle.items} todos={p.repetir} otroCliente={!detalle.mismo} />
      </>
    );
  const filas = lista?.data.filter(
    (o) => o.id !== p.ordenId && !o.borradorDescartado && (!filtro || o.clienteId === filtro),
  );
  return (
    <>
      <label>
        Buscar orden
        <input
          className={s.campo}
          type="search"
          maxLength={120}
          placeholder={filtro ? "Número de OT" : "Número de OT o cliente"}
          value={busca}
          disabled={!!cargando}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(1);
            setLista(undefined);
            setError("");
          }}
        />
      </label>
      {error && (
        <div role="alert">
          {error}{" "}
          <Button
            variant="outline"
            size="sm"
            onPress={() => {
              setError("");
              reintentar();
            }}
          >
            Reintentar
          </Button>
        </div>
      )}
      {!lista && !error && <p role="status">Buscando órdenes…</p>}
      {filas && !filas.length && <p>No hay pedidos disponibles en esta página.</p>}
      <div className={s.lista}>
        {filas?.map((o) => (
          <button
            key={o.id}
            className={s.opcion}
            type="button"
            disabled={!!cargando}
            onClick={() => abrir(o.id)}
          >
            <span>
              <strong>
                {o.numero} · {o.clienteNombre}
              </strong>
              <small>
                {o.creadaEl.slice(0, 10).split("-").reverse().join("/")} ·{" "}
                {o.estado.replaceAll("_", " ")} · {o.resumen}
              </small>
            </span>
            {cargando === o.id ? "Cargando…" : <ChevronRight />}
          </button>
        ))}
      </div>
      {lista && lista.pages > 1 && (
        <div className={s.pie}>
          <Button
            variant="outline"
            size="sm"
            isDisabled={pagina <= 1 || !!cargando}
            onPress={() => {
              setPagina(pagina - 1);
              setLista(undefined);
              setError("");
            }}
          >
            Anterior
          </Button>
          {pagina} / {lista.pages}
          <Button
            variant="outline"
            size="sm"
            isDisabled={pagina >= lista.pages || !!cargando}
            onPress={() => {
              setPagina(pagina + 1);
              setLista(undefined);
              setError("");
            }}
          >
            Siguiente
          </Button>
        </div>
      )}
    </>
  );
}

// Las cotizaciones son sólo vistas previas. Cerrar, volver o cambiar de
// cliente invalida la tanda, incluso si aún se está calculando una línea.
function useCalculo() {
  const [estado, indicar] = React.useState("");
  const activo = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => activo.current?.abort(), []);
  function iniciar() {
    activo.current?.abort();
    activo.current = new AbortController();
    return activo.current.signal;
  }
  return { estado, indicar, iniciar };
}

type Resultado = { origen: Item; nuevo?: Item; error?: string };
function Seleccion(
  p: Props & { origen: Item[]; todos: boolean; duplicar?: boolean; otroCliente?: boolean },
) {
  const { origen, duplicar } = p;
  const [ids, setIds] = React.useState(() => new Set<string>(p.todos ? origen.map((i) => i.id) : []));
  const [grupos, conservar] = React.useState(!!duplicar || !p.otroCliente);
  const [previa, setPrevia] = React.useState<Resultado[]>();
  const [error, setError] = React.useState("");
  const { estado, indicar, iniciar } = useCalculo();
  const { moneda } = useConfigRegional();
  const seleccion = origen.filter((i) => ids.has(i.id));
  const normales = seleccion.filter((i) => !esCopiado(i));
  const copiado = seleccion.filter(esCopiado);
  const manuales = normales.some((i) => trabajoMedidaDe(i));
  const bloqueo =
    manuales && !p.puedeMedida
      ? "Necesitás permiso de trabajos a medida. Desmarcá esos productos para continuar."
      : copiado.length && !p.puedeCopiado
        ? "Impresiones rápidas no está disponible. Desmarcá esas cargas para continuar."
        : p.otroCliente &&
            normales.some(
              (i) =>
                i.jobContext?.disenoSello ||
                i.jobContext?.disenoVectorialFuente ||
                i.jobContext?.disenosVectoriales ||
                i.jobContext?.geometriasVectoriales ||
                i.jobContext?.coleccionesVectoriales,
            )
          ? "Hay diseños personalizados de otro cliente. Desmarcalos y cargá el diseño del cliente actual."
          : "";
  function marcarFilas(filas: Item[], v: boolean) {
    setIds(marcar(ids, filas, v));
    setPrevia(undefined);
    setError("");
  }
  async function calcular() {
    const signal = iniciar();
    const resultados: Resultado[] = [];
    const nuevos: Item[] = [];
    for (const item of normales) {
      indicar(`Cotizando ${resultados.length + 1} de ${normales.length}…`);
      try {
        const nuevo = await p.cotizar(item, undefined, grupos, nuevos, signal);
        nuevos.push(nuevo);
        resultados.push({ origen: item, nuevo });
      } catch (e) {
        resultados.push({ origen: item, error: mensaje(e) });
      }
      if (signal.aborted) return;
    }
    setPrevia(resultados);
    indicar("");
  }
  function aceptar() {
    try {
      p.agregar(
        previa?.flatMap((r) => (r.nuevo ? [r.nuevo] : [])) ?? [],
        copiarCarga(copiado, p.fecha, grupos),
      );
    } catch (e) {
      setError(mensaje(e));
    }
  }
  const completo = previa && previa.every((r) => r.nuevo);
  const totales = previa?.reduce(
    (total, r) => total + (r.nuevo ? getItemOrderVisibleAmounts(r.nuevo, p.sinComprobante).total : 0),
    0,
  );
  return (
    <>
      <p>
        Se usa el cliente actual. No se copian descuentos, archivos, notas, cobros, operadores ni
        entregas. Revisá los datos personalizados antes de confirmar.
      </p>
      {manuales && (
        <p className={s.aviso}>
          Los trabajos a medida conservan el precio base, la descripción y los costos manuales. Revisá
          los importes y el texto antes de emitir.
        </p>
      )}
      {!!copiado.length && (
        <p className={s.aviso}>
          Las impresiones se seleccionan por carga completa y se revisan en Impresiones rápidas. Volvé a
          adjuntar los originales.{" "}
          {normales.length > 0 ? "Los demás productos se agregan al confirmar este paso." : ""}
        </p>
      )}
      {origen.some((i) => i.grupoComercial) && (
        <label>
          <input
            type="checkbox"
            checked={grupos}
            disabled={!!estado}
            onChange={(e) => {
              conservar(e.target.checked);
              setPrevia(undefined);
            }}
          />{" "}
          Conservar grupos de origen
        </label>
      )}
      {!duplicar && (
        <label>
          <input
            type="checkbox"
            disabled={!!estado}
            checked={ids.size === origen.length}
            onChange={(e) => marcarFilas(origen, e.target.checked)}
          />{" "}
          Seleccionar todos ({ids.size}/{origen.length})
        </label>
      )}
      <fieldset className={s.lista} disabled={!!estado || duplicar}>
        {origen.map((item) => {
          const r = previa?.find((f) => f.origen === item);
          return (
            <React.Fragment key={item.id}>
              <Fila
                item={item}
                checked={ids.has(item.id)}
                cambiar={(v) => marcarFilas(seleccionRelacionada(origen, item), v)}
              >
                <span className={s.precio}>
                  <small>
                    Origen {formatCurrency(p.sinComprobante ? item.subtotal : item.total, moneda)}
                  </small>
                  {r?.nuevo && (
                    <strong>
                      Ahora{" "}
                      {formatCurrency(
                        getItemOrderVisibleAmounts(r.nuevo, p.sinComprobante).total,
                        moneda,
                      )}
                    </strong>
                  )}
                </span>
              </Fila>
              {r?.error && <div role="alert">{r.error}</div>}
            </React.Fragment>
          );
        })}
      </fieldset>
      {estado && <p role="status">{estado}</p>}
      {(error || bloqueo) && <p role="alert">{error || bloqueo}</p>}
      <div className={s.pie}>
        {completo && (
          <strong>
            {copiado.length ? "Sin impresiones" : "Total a agregar"}{" "}
            {formatCurrency(totales ?? 0, moneda)}
          </strong>
        )}
        {duplicar && completo && previa[0]?.nuevo && (
          <Button variant="outline" onPress={() => p.editarCopia(previa[0].nuevo!)}>
            Editar copia
          </Button>
        )}
        <Button
          variant="primary"
          isDisabled={!!estado || !ids.size || !!bloqueo}
          onPress={!completo && normales.length ? calcular : aceptar}
        >
          {!completo && normales.length
            ? "Cotizar selección"
            : copiado.length
              ? "Revisar impresiones"
              : duplicar
                ? "Agregar copia"
                : `Agregar productos (${ids.size})`}
        </Button>
      </div>
    </>
  );
}

function Comparacion(p: Props & { item: Item }) {
  const { item } = p;
  const base = cantidadBase(item);
  const permiso = usePuede("finanzas.ver_margenes");
  const [interno, verInterno] = React.useState(false);
  const conCostos = permiso && interno;
  const [valores, cambiar] = React.useState(() =>
    [1, 2, 5].map((n) => String(Number((n * base).toFixed(4))).replace(".", ",")),
  );
  const [filas, mostrar] = React.useState<{ cantidad: number; nuevo?: Item; error?: string }[]>([]);
  const { estado, iniciar, indicar } = useCalculo();
  const { moneda } = useConfigRegional();
  const cantidades = valores.map((v) =>
    /^\d+([.,]\d{1,4})?$/.test(v.trim()) ? Number(v.trim().replace(",", ".")) : NaN,
  );
  const placas = item.jobContext?.modoCotizacionVectorial === "placas";
  const enteras =
    !!item.jobContext?.modoCotizacionVectorial ||
    esCopiado(item) ||
    usaPiezas(item) ||
    !["metro_lineal", "m2"].includes(item.unidadMedida);
  const error = cantidades.some((n) => !(n > 0) || n > 1e7 || (enteras && !Number.isInteger(n)))
    ? enteras
      ? "Usá cantidades enteras entre 1 y 10.000.000."
      : "Ingresá cantidades positivas de hasta 10.000.000."
    : new Set(cantidades).size !== cantidades.length
      ? "Las cantidades deben ser distintas."
      : "";
  function editar(n: string[]) {
    cambiar(n);
    mostrar([]);
  }
  async function calcular() {
    const signal = iniciar();
    const resultado: typeof filas = [];
    for (const cantidad of cantidades) {
      indicar(`Cotizando ${resultado.length + 1} de ${cantidades.length}…`);
      try {
        resultado.push({ cantidad, nuevo: await p.cotizar(item, cantidad, true, [], signal) });
      } catch (e) {
        resultado.push({ cantidad, error: mensaje(e) });
      }
      if (signal.aborted) return;
    }
    mostrar(resultado);
    indicar("");
  }
  return (
    <>
      <p>
        Compará precios para el cliente actual {p.sinComprobante ? "sin impuestos" : "con impuestos"}.{" "}
        {usaPiezas(item)
          ? "Ingresá piezas enteras. Se respeta la proporción de las medidas."
          : "Ingresá las cantidades a cotizar."}
      </p>
      {esCopiado(item) ? (
        <p>
          Se vuelve a calcular esta impresión junto con las demás cargas del pedido. El tarifario puede
          ajustar otros renglones al aplicar.
        </p>
      ) : trabajoMedidaDe(item) ? (
        <p className={s.aviso}>
          Simulación por repetición del trabajo. El precio total pactado, las horas y los costos
          manuales se ajustan en proporción. Revisá los importes fijos al editar.
        </p>
      ) : (
        <p>
          Los cargos y valores ingresados a mano se mantienen. El motor vuelve a calcular materiales,
          mínimos y precios por cantidad.
        </p>
      )}
      <fieldset disabled={!!estado} className={s.barra}>
        {valores.map((v, k) => (
          <label className={s.cantidad} key={k}>
            {placas
              ? "Placas"
              : esCopiado(item)
                ? "Copias"
                : usaPiezas(item)
                  ? "Piezas"
                  : formatUnidad(item.unidadMedida)}{" "}
            · {k + 1}
            <input
              className={s.campo}
              inputMode="decimal"
              value={v}
              aria-label={`Cantidad ${k + 1}`}
              onChange={(e) => editar(valores.map((n, i) => (i === k ? e.target.value : n)))}
            />
          </label>
        ))}
      </fieldset>
      <div className={s.barra}>
        <Button
          size="sm"
          variant="outline"
          onPress={() => editar([...valores, ""])}
          isDisabled={!!estado || valores.length >= 5}
        >
          Agregar cantidad
        </Button>
        <Button
          size="sm"
          variant="ghost"
          isDisabled={!!estado || valores.length <= 2}
          onPress={() => editar(valores.slice(0, -1))}
        >
          Quitar última
        </Button>
        <Button variant="primary" isDisabled={!!estado || !!error} onPress={calcular}>
          Comparar precios
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {estado && <p role="status">{estado}</p>}
      {filas.length > 0 && permiso && (
        <label>
          <input type="checkbox" checked={interno} onChange={(e) => verInterno(e.target.checked)} /> Ver
          costos y margen
          {conCostos && (
            <small>Por producto, sin cargos de la orden, canjes ni ahorros de lotes.</small>
          )}
        </label>
      )}
      {filas.length > 0 && (
        <div className={s.tabla}>
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cantidad</th>
                <th>Unitario</th>
                <th>Total</th>
                {conCostos && <th>Costo y margen</th>}
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filas.map(({ cantidad, nuevo, error }) => {
                const total = nuevo ? getItemOrderVisibleAmounts(nuevo, p.sinComprobante).total : 0;
                return (
                  <tr key={cantidad}>
                    <th>{cantidad.toLocaleString("es-AR")}</th>
                    {nuevo ? (
                      <>
                        <td>
                          {nuevo.cantidad.toLocaleString("es-AR")} {formatUnidad(nuevo.unidadMedida)}
                          {!esCopiado(nuevo) && nuevo.cotizacion.minimoComercialAplicado && (
                            <small>Mínimo aplicado</small>
                          )}
                        </td>
                        <td>
                          {formatUnitPrice(total / (placas ? cantidad : nuevo.cantidad), moneda)}
                          {placas && <small>por placa</small>}
                        </td>
                        <td>
                          <strong>{formatCurrency(total, moneda)}</strong>
                        </td>
                        {conCostos && (
                          <td>
                            <EconomiaAlternativa item={nuevo} objetivo={p.objetivoMargen} />
                          </td>
                        )}
                        <td>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Usar cantidad ${cantidad}`}
                            onPress={() => p.aplicar(nuevo)}
                          >
                            Usar
                          </Button>
                        </td>
                      </>
                    ) : (
                      <td colSpan={conCostos ? 5 : 4}>
                        <span role="alert">{error}</span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function EconomiaAlternativa({ item, objetivo }: { item: Item; objetivo: number }) {
  const { moneda } = useConfigRegional();
  // El tarifario de copiado recién liquida las cargas comerciales al revisar el pedido completo.
  if (esCopiado(item)) return <small>Revisar en el pedido</small>;
  if (!item.cotizacion.costos) return <small>Sin costo confirmado</small>;
  const datos = analizarRentabilidad([item], consolidarCostosOrden([item], []), objetivo);
  const linea = datos.lineas[0];
  if (datos.parcial) return <small>{linea?.motivo || "Costo parcial"}</small>;
  return (
    <>
      {formatCurrency(datos.totales.costoTotal, moneda)}
      <small>
        {linea?.estimado ? "Estimado · " : ""}
        {formatCurrency(datos.totales.margenMonto, moneda)}
      </small>
      <small>
        {datos.estado === "sinVenta"
          ? "Sin venta"
          : datos.totales.margenPct.toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " %"}
        {datos.estado === "bajo" ? " · Bajo objetivo" : datos.estado === "perdida" ? " · Pérdida" : ""}
      </small>
    </>
  );
}

function Plantillas({ trabajo, usar, cerrar }: Props & { trabajo?: TrabajoMedidaInput }) {
  const [lista, setLista] = React.useState<PlantillaMedida[]>();
  const [nombre, setNombre] = React.useState(trabajo?.nombre.slice(0, 100) ?? "");
  const [anterior, elegir] = React.useState<PlantillaMedida>();
  const [error, avisar] = React.useState("");
  const [ocupado, esperar] = React.useState(false);
  const [filtro, buscar] = React.useState("");
  React.useEffect(() => {
    let activo = true;
    listarPlantillas()
      .then((l) => {
        if (activo) setLista(l);
      })
      .catch((e) => {
        if (activo) avisar(mensaje(e));
      });
    return () => {
      activo = false;
    };
  }, []);
  async function guardar() {
    esperar(true);
    avisar("");
    try {
      if (trabajo) {
        await guardarPlantilla(
          nombre.trim(),
          { ...trabajoReutilizable(trabajo), tipoCambioId: trabajo.tipoCambioId },
          anterior,
        );
        toast.success(anterior ? "Plantilla actualizada." : "Plantilla guardada.");
        cerrar();
      } else if (anterior) {
        await eliminarPlantilla(anterior);
        toast.success("Plantilla eliminada.");
        setLista((l) => l?.filter((i) => i.id !== anterior.id));
        elegir(undefined);
      }
    } catch (e) {
      avisar(mensaje(e));
    } finally {
      esperar(false);
    }
  }
  const visibles = lista?.filter((t) =>
    [t.nombre, t.trabajo.nombre].some((n) => n.toLowerCase().includes(filtro.trim().toLowerCase())),
  );
  return (
    <>
      <p>
        Las plantillas se comparten dentro de la empresa. Incluyen descripción, medidas, operaciones,
        costos manuales y precio base. Revisá que el texto no contenga datos del cliente.
      </p>
      {!lista && !error && <p role="status">Cargando plantillas…</p>}
      {error && <p role="alert">{error}</p>}
      {trabajo ? (
        <>
          <label>
            Guardar en
            <select
              className={s.campo}
              disabled={ocupado}
              value={anterior?.id ?? ""}
              onChange={(e) => {
                const t = lista?.find((i) => i.id === e.target.value);
                elegir(t);
                setNombre(t?.nombre ?? trabajo.nombre.slice(0, 100));
                avisar("");
              }}
            >
              <option value="">Nueva plantilla</option>
              {lista?.map((t) => (
                <option key={t.id} value={t.id}>
                  Reemplazar · {t.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre de la plantilla
            <input
              className={s.campo}
              maxLength={100}
              value={nombre}
              disabled={ocupado}
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>
          {anterior && (
            <p className={s.aviso}>
              Vas a reemplazar «{anterior.nombre}» para toda la empresa. Los pedidos guardados se
              mantienen.
            </p>
          )}
          <div className={s.pie}>
            <Button
              variant="primary"
              isDisabled={ocupado || !nombre.trim() || !lista}
              onPress={guardar}
            >
              {anterior ? "Confirmar reemplazo" : "Guardar plantilla"}
            </Button>
          </div>
        </>
      ) : anterior ? (
        <>
          <strong>¿Eliminar «{anterior.nombre}» para toda la empresa?</strong>
          <div className={s.pie}>
            <Button variant="ghost" isDisabled={ocupado} onPress={() => elegir(undefined)}>
              Cancelar
            </Button>
            <Button variant="outline" isDisabled={ocupado} onPress={guardar}>
              Confirmar eliminación
            </Button>
          </div>
        </>
      ) : (
        <>
          {!!lista?.length && (
            <label>
              Buscar plantilla
              <input
                className={s.campo}
                type="search"
                value={filtro}
                onChange={(e) => buscar(e.target.value)}
              />
            </label>
          )}
          {!lista?.length && lista && (
            <p>
              Todavía no hay plantillas. Abrí las opciones de un trabajo a medida y elegí «Guardar como
              plantilla».
            </p>
          )}
          {!!lista?.length && !visibles?.length && <p>Sin coincidencias.</p>}
          <div className={s.lista}>
            {visibles?.map((t) => (
              <div className={s.fila} key={t.id}>
                <span>
                  <strong>{t.nombre}</strong>
                  <small>
                    {t.trabajo.nombre} · {t.trabajo.cantidad} {formatUnidad(t.trabajo.unidad)} ·{" "}
                    {t.trabajo.operaciones.length} pasos
                  </small>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => usar(trabajoReutilizable(t.trabajo))}
                >
                  Usar plantilla
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  aria-label={`Eliminar ${t.nombre}`}
                  onPress={() => elegir(t)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
