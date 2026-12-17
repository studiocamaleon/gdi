"use client";

import * as React from "react";
import { Card, Input, Spinner, TextArea } from "@heroui/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalculatorIcon,
  LayersIcon,
  PaperclipIcon,
  PlusIcon,
  RouteIcon,
  Trash2Icon,
  WalletIcon,
  XIcon,
} from "lucide-react";
import {
  RecorridoTrabajoMedida,
  operacionDesdePaso,
  recorridoMedida,
} from "./recorrido-trabajo-medida";
import { FormDialog } from "@/components/design-system/form-dialog";
import { ActionButton } from "@/components/design-system/action-button";
import { SegmentedControl } from "@/components/design-system/choice-controls";
import { SelectField } from "@/components/design-system/select-field";
import focus from "@/components/design-system/field-focus.module.css";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import s from "./trabajo-medida-dialog.module.css";
import { MedidasTrabajo, validarFormatoTrabajo } from "./medidas-trabajo";
import { medirPiezas } from "../../../apps/api/src/trabajos-medida/piezas-medida";
import {
  MaterialInventarioEstimado,
  type ConfirmarMaterial,
} from "./material-inventario-estimado";
import { useTipoCambioDocumento } from "./tipo-cambio-documento";
import { formatearMoneda } from "@/lib/moneda";
import type { PropuestaItem } from "@/lib/propuestas";
import {
  opcionesTrabajoMedida,
  recetaTrabajoMedida,
  type RutaMedida,
  obtenerTrabajoMedida,
  calcularTrabajoMedida,
  itemDesdeTrabajoMedida,
  trabajoMedidaDe,
  type TrabajoMedidaInput,
  type OpcionesMedida,
  type CalculoMedida,
  type OperacionMedida,
} from "@/lib/trabajos-medida-api";

import { validarTrabajoMedida } from "./validacion-trabajo-medida";

const inicial = (): TrabajoMedidaInput => ({
  nombre: "",
  descripcion: "",
  cantidad: 1,
  unidad: "unidad",
  precio: Number.NaN,
  basePrecio: "TOTAL",
  tipoPrecio: "FINAL",
  categoriaFiscal: "general",
  costos: {
    modo: "TOTAL",
    totalEstimado: Number.NaN,
    materiales: 0,
    otros: [],
  },
  produccion: true,
  operaciones: [],
});

function recuperarPasosDeRuta(
  previo: TrabajoMedidaInput,
  opciones: OpcionesMedida,
) {
  if (previo.operaciones.some((o) => o.origen)) return previo.operaciones;
  const pasos = opciones.rutas.find(
    (ruta) => ruta.id === previo.rutaOrigenId,
  )?.pasos;
  // Los primeros borradores generaban claves nuevas al copiar una ruta completa.
  const coincide =
    pasos?.length === previo.operaciones.length &&
    pasos?.every((p, i) => {
      const o = previo.operaciones[i];
      return (
        !o.estacionId &&
        o.familiaCodigo === p.familiaCodigo &&
        o.nombre === p.nombre
      );
    });
  return coincide
    ? previo.operaciones.map((o, i) => ({ ...o, clave: pasos![i].id }))
    : previo.operaciones;
}

function Elegir({
  label,
  value,
  opciones,
  onChange,
  controlId,
  error,
}: {
  error?: string;
  controlId?: string;
  label: string;
  value: string;
  opciones: Array<{ id: string; nombre: string }>;
  onChange: (v: string) => void;
}) {
  const generado = React.useId();
  const id = controlId ?? generado;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <SelectField
        id={id}
        aria-label={label}
        className={s.select}
        value={value}
        onChange={onChange}
        options={opciones.map((o) => ({ value: o.id, label: o.nombre }))}
      />
      {error && (
        <FieldDescription role="alert" className={s.fieldError}>
          {error}
        </FieldDescription>
      )}
    </Field>
  );
}

function Seccion({
  titulo,
  icono,
  children,
}: {
  titulo: string;
  icono: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className={s.section}>
      <Card.Header className={s.sectionHeader}>
        <span className={s.sectionIcon} aria-hidden="true">
          {icono}
        </span>
        <Card.Title>{titulo}</Card.Title>
      </Card.Header>
      <Card.Content className={s.sectionBody}>{children}</Card.Content>
    </Card>
  );
}

export function TrabajoMedidaDialog({
  open,
  onOpenChange,
  item,
  plantilla,
  clienteId,
  fechaEntrega,
  onGuardar,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item: PropuestaItem | null;
  plantilla?: TrabajoMedidaInput;
  clienteId: string | null;
  fechaEntrega: string;
  onGuardar: (item: PropuestaItem) => void;
}) {
  const [input, setInput] = React.useState<TrabajoMedidaInput>(inicial);
  const [opciones, setOpciones] = React.useState<OpcionesMedida | null>(null);
  const [calculo, setCalculo] = React.useState<CalculoMedida | null>(null);
  const [receta, setReceta] = React.useState<RutaMedida | null>(null);
  const [seleccion, setSeleccion] = React.useState("");
  const [reemplazo, setReemplazo] = React.useState<string | null>(null);
  const [cargandoRuta, setCargandoRuta] = React.useState(false);
  const solicitudRuta = React.useRef(0);
  const [mostrarPendientes, setMostrarPendientes] = React.useState(false);
  const [error, setError] = React.useState("");
  const [cargando, setCargando] = React.useState(false);
  const [calculando, setCalculando] = React.useState(false);
  const [materialPendiente, setMaterialPendiente] = React.useState(false);
  const confirmarMaterial = React.useRef<ConfirmarMaterial>(null);
  const [archivos, setArchivos] = React.useState<File[]>([]);
  const [entrega, setEntrega] = React.useState(fechaEntrega);
  const selectorArchivos = React.useRef<HTMLInputElement>(null);
  const resumenRef = React.useRef<HTMLElement>(null);
  const cambio = useTipoCambioDocumento();
  const revision = React.useRef(0);
  const itemId = item?.id;
  const datosDeApertura = React.useEffectEvent(() => ({ item, fechaEntrega, plantilla }));
  React.useLayoutEffect(() => {
    if (!open) return;
    const { item: original, fechaEntrega: fechaInicial, plantilla: modelo } = datosDeApertura();
    let vigente = true;
    setMaterialPendiente(false);
    setReceta(null);
    setSeleccion("");
    setReemplazo(null);
    setCargandoRuta(false);
    setMostrarPendientes(false);
    setCargando(true);
    setCalculando(false);
    setOpciones(null);
    setError("");
    setCalculo(null);
    setArchivos(original?.archivosPendientes ?? []);
    setEntrega(original?.fechaEntrega ?? fechaInicial);
    Promise.all([
      opcionesTrabajoMedida(),
      original?.cotizacionItemId
        ? obtenerTrabajoMedida(original.cotizacionItemId)
        : Promise.resolve(original ? trabajoMedidaDe(original) : modelo ?? null),
    ])
      .then(async ([o, previo]) => {
        const origen = previo?.recetaRevisionId
          ? await recetaTrabajoMedida(previo.recetaRevisionId)
          : null;
        if (!vigente) return;
        setReceta(origen);
        setOpciones(o);
        setInput(
          previo
            ? {
                ...previo,
                produccion: true,
                operaciones: recuperarPasosDeRuta(previo, o),
                periodo: o.periodo,
                anteriorItemId:
                  original?.cotizacionItemId ?? previo.anteriorItemId,
                descuento: original?.descuentoInput ?? previo.descuento,
              }
            : inicial(),
        );
      })
      .catch((e) => {
        if (vigente)
          setError(
            e instanceof Error ? e.message : "No se pudo abrir el trabajo.",
          );
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
      solicitudRuta.current++;
      revision.current += 1;
    };
  }, [open, itemId]);
  React.useLayoutEffect(() => {
    // El cliente influye en los importes, pero no en la carga del formulario.
    revision.current++;
    setCalculo(null);
    setCalculando(false);
  }, [clienteId]);
  React.useEffect(() => {
    if (calculo && window.matchMedia("(max-width: 799px)").matches) {
      resumenRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [calculo]);

  const cambiar = (c: Partial<TrabajoMedidaInput>) => {
    if (c.operaciones) {
      solicitudRuta.current++;
      setCargandoRuta(false);
    }
    revision.current++;
    setCalculando(false);
    setInput((p) => {
      const nuevo = { ...p, ...c };
      if (!nuevo.formato) return nuevo;
      if (!["unidad", "m2"].includes(nuevo.unidad)) {
        return { ...nuevo, formato: undefined, cantidad: 1 };
      }
      const total = medirPiezas(nuevo.formato.piezas);
      nuevo.cantidad = total
        ? nuevo.unidad === "unidad"
          ? total.unidades
          : total.facturable
        : NaN;
      const clave = nuevo.formato.operacionClave;
      if (clave && !nuevo.operaciones.some((o) => o.clave === clave))
        nuevo.formato = { ...nuevo.formato, operacionClave: undefined };
      return nuevo;
    });
    setCalculo(null);
    setError("");
  };
  const operacion = (id: string, c: Partial<OperacionMedida>) =>
    cambiar({
      operaciones: input.operaciones.map((o) =>
        o.clave === id ? { ...o, ...c } : o,
      ),
    });
  const mover = (i: number, delta: number) => {
    const lista = [...input.operaciones];
    [lista[i], lista[i + delta]] = [lista[i + delta], lista[i]];
    cambiar({ operaciones: lista });
  };
  const money = (n: number) =>
    opciones ? formatearMoneda(n, opciones.moneda) : String(n);
  const importeResumen = (importe: number | undefined) =>
    importe === undefined ? "—" : money(importe);
  const rutaElegida = opciones?.rutas.find((r) => r.id === input.rutaOrigenId);
  const filas = recorridoMedida(input, opciones, receta);
  const conPasosActivos = {
    ...input,
    operaciones: filas.filter((f) => f.activo).map((f) => f.o),
  };
  const filaActual = filas.find((f) => f.id === seleccion) ?? filas[0];
  const esPasoDeRuta = (o: OperacionMedida) =>
    !!o.origen ||
    !!rutaElegida?.pasos.some(
      (p) => p.id === o.clave && p.familiaCodigo === o.familiaCodigo,
    );
  async function elegirOrigen(valor: string) {
    if (!opciones) return;
    const solicitud = ++solicitudRuta.current;
    setReemplazo(null);
    setCargandoRuta(true);
    setError("");
    try {
      const esReceta = valor.startsWith("producto:");
      const nueva = esReceta
        ? await recetaTrabajoMedida(valor.slice(9))
        : opciones.rutas.find((r) => r.id === valor);
      if (solicitudRuta.current !== solicitud) return;
      if (nueva?.lineal === false)
        throw Error(
          "Esta ruta tiene paralelos, etapas o componentes. Elegí una ruta lineal.",
        );
      const importadas =
        nueva?.pasos.map((p) =>
          operacionDesdePaso(p, esReceta ? "PRODUCTO" : "RUTA", opciones),
        ) ?? [];
      const propias = input.operaciones.filter(
        (o) => o.origen === "TALLER" || (!o.origen && !esPasoDeRuta(o)),
      );
      cambiar({
        rutaOrigenId: esReceta ? null : (nueva?.id ?? null),
        recetaRevisionId: esReceta ? nueva?.id : null,
        operaciones: [...importadas, ...propias],
      });
      setReceta(esReceta ? (nueva ?? null) : null);
      setSeleccion(importadas[0]?.clave ?? propias[0]?.clave ?? "");
    } catch (e) {
      if (solicitudRuta.current === solicitud)
        setError(e instanceof Error ? e.message : "No se pudo cargar la ruta.");
    } finally {
      if (solicitudRuta.current === solicitud) setCargandoRuta(false);
    }
  }
  const { pendientes, problemaRuta } = validarTrabajoMedida(
    input,
    opciones,
    filas,
    esPasoDeRuta,
  );
  const errorCampo = (id: string) =>
    mostrarPendientes
      ? pendientes.find((p) => p.id === id)?.mensaje
      : undefined;
  const atributosCampo = (id: string) => ({
    "aria-invalid": Boolean(errorCampo(id)),
    "aria-describedby": errorCampo(id) ? id + "-error" : undefined,
  });
  const avisoCampo = (id: string) =>
    errorCampo(id) ? (
      <FieldDescription id={id + "-error"} className={s.fieldError}>
        {errorCampo(id)}
      </FieldDescription>
    ) : null;
  const irAPendiente = (p: (typeof pendientes)[number]) => {
    if (p.paso) setSeleccion(p.paso);
    requestAnimationFrame(() => document.getElementById(p.id)?.focus());
  };
  const revisar = async () => {
    setError("");
    setCalculando(true);
    const actual = ++revision.current;
    try {
      const problemaFormato = validarFormatoTrabajo(conPasosActivos);
      if (problemaFormato) throw new Error(problemaFormato);
      setMostrarPendientes(true);
      if (pendientes.length) {
        irAPendiente(pendientes[0]);
        setCalculo(null);
        return;
      }
      const material = confirmarMaterial.current?.();
      const desglose = { ...input.costos, ...material };
      if (material) setInput((previo) => ({ ...previo, costos: desglose }));
      const tipoCambioId = cambio
        ? (await cambio.resolver()).id
        : input.tipoCambioId;
      if (revision.current !== actual) return;
      // Al alternar, el formulario conserva el borrador. Sólo se cotiza la opción elegida.
      const costos =
        input.costos.modo === "TOTAL"
          ? {
              modo: input.costos.modo,
              totalEstimado: input.costos.totalEstimado,
              materiales: 0,
              otros: [],
            }
          : { ...desglose, totalEstimado: undefined };
      const resultado = await calcularTrabajoMedida({
        ...input,
        costos,
        clienteId,
        tipoCambioId,
      });
      if (revision.current === actual) setCalculo(resultado);
    } catch (e) {
      if (revision.current === actual) {
        setCalculo(null);
        setError(e instanceof Error ? e.message : "No se pudo calcular.");
      }
    } finally {
      if (revision.current === actual) setCalculando(false);
    }
  };
  return (
    <FormDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title={item ? "Editar trabajo a medida" : "Nuevo trabajo a medida"}
      description="Estimá el costo y definí el precio y la producción de este trabajo."
      className={s.dialog}
    >
      {cargando ? (
        <div className={s.loading} role="status">
          <Spinner size="sm" />
          Cargando opciones…
        </div>
      ) : (
        opciones && (
          <div className={s.workspace}>
            <div className={s.form}>
              <Seccion titulo="Datos del trabajo" icono={<LayersIcon />}>
                <FieldGroup className={s.jobFields}>
                  <Field className={s.fullRow}>
                    <FieldLabel htmlFor="medida-nombre">Nombre</FieldLabel>
                    <Input
                      className={focus.singleBorder}
                      id="medida-nombre"
                      {...atributosCampo("medida-nombre")}
                      placeholder="Ej.: Exhibidor para mostrador"
                      value={input.nombre}
                      maxLength={200}
                      onChange={(e) => cambiar({ nombre: e.target.value })}
                    />
                    {avisoCampo("medida-nombre")}
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="medida-cantidad">Cantidad</FieldLabel>
                    <Input
                      className={focus.singleBorder}
                      id="medida-cantidad"
                      readOnly={!!input.formato}
                      {...atributosCampo("medida-cantidad")}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={
                        Number.isFinite(input.cantidad) ? input.cantidad : ""
                      }
                      onChange={(e) =>
                        cambiar({ cantidad: e.target.valueAsNumber })
                      }
                    />
                    {avisoCampo("medida-cantidad")}
                  </Field>
                  <Elegir
                    label="Unidad"
                    value={input.unidad}
                    opciones={[
                      { id: "unidad", nombre: "Unidades" },
                      { id: "m2", nombre: "m²" },
                      { id: "metro_lineal", nombre: "Metros lineales" },
                      { id: "libros", nombre: "Libros" },
                      { id: "hojas", nombre: "Hojas" },
                    ]}
                    onChange={(v) =>
                      cambiar({ unidad: v as TrabajoMedidaInput["unidad"] })
                    }
                  />
                  <Field className={s.deliveryField}>
                    <FieldLabel htmlFor="medida-entrega">
                      Entrega comprometida
                    </FieldLabel>
                    <Input
                      className={focus.singleBorder}
                      id="medida-entrega"
                      type="date"
                      value={entrega}
                      onChange={(e) => setEntrega(e.target.value)}
                    />
                  </Field>
                  <MedidasTrabajo input={conPasosActivos} onChange={cambiar} />
                  <Field className={s.fullRow}>
                    <FieldLabel htmlFor="medida-descripcion">
                      Descripción e instrucciones de producción
                    </FieldLabel>
                    <TextArea
                      className={`${s.textarea} ${focus.singleBorder}`}
                      id="medida-descripcion"
                      value={input.descripcion}
                      maxLength={4000}
                      onChange={(e) => cambiar({ descripcion: e.target.value })}
                    />
                  </Field>
                  <Field className={s.fullRow}>
                    <FieldLabel htmlFor="medida-archivos">
                      Archivos y referencias
                    </FieldLabel>
                    <input
                      ref={selectorArchivos}
                      id="medida-archivos"
                      type="file"
                      multiple
                      hidden
                      onChange={(e) => {
                        const nuevos = Array.from(e.currentTarget.files ?? []);
                        setArchivos((previos) => [...previos, ...nuevos]);
                        e.currentTarget.value = "";
                      }}
                    />
                    <ActionButton
                      className={s.inlineAction}
                      variant="outline"
                      onPress={() => selectorArchivos.current?.click()}
                    >
                      <PaperclipIcon aria-hidden />
                      Adjuntar archivos
                    </ActionButton>
                    {archivos.length > 0 && (
                      <ul
                        className={s.attachments}
                        aria-label="Archivos por adjuntar"
                      >
                        {archivos.map((archivo, i) => (
                          <li key={i}>
                            <span>{archivo.name}</span>
                            <ActionButton
                              isIconOnly
                              variant="ghost"
                              aria-label={`Quitar ${archivo.name}`}
                              onPress={() =>
                                setArchivos((previos) =>
                                  previos.filter((_, j) => j !== i),
                                )
                              }
                            >
                              <XIcon aria-hidden />
                            </ActionButton>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Field>
                </FieldGroup>
              </Seccion>
              <Seccion titulo="Costos estimados" icono={<CalculatorIcon />}>
                <FieldGroup className={s.fields}>
                  <SegmentedControl
                    aria-label="Detalle de costos"
                    value={input.costos.modo ?? "DESGLOSADO"}
                    options={[
                      { value: "TOTAL", label: "Costo total", icon: null },
                      {
                        value: "DESGLOSADO",
                        label: "Desglosar costos",
                        icon: null,
                      },
                    ]}
                    onChange={(modo) => {
                      setMaterialPendiente(false);
                      cambiar({
                        costos: {
                          ...input.costos,
                          modo: modo as "TOTAL" | "DESGLOSADO",
                          totalEstimado: Number.isFinite(
                            input.costos.totalEstimado,
                          )
                            ? input.costos.totalEstimado
                            : undefined,
                        },
                      });
                    }}
                  />
                  {input.costos.modo === "TOTAL" ? (
                    <Field>
                      <FieldLabel htmlFor="medida-costo-total">
                        Costo total aproximado · {opciones.moneda.codigo}
                      </FieldLabel>
                      <Input
                        className={focus.singleBorder}
                        id="medida-costo-total"
                        {...atributosCampo("medida-costo-total")}
                        type="number"
                        min="0"
                        step="any"
                        value={
                          Number.isFinite(input.costos.totalEstimado)
                            ? input.costos.totalEstimado
                            : ""
                        }
                        onChange={(e) =>
                          cambiar({
                            costos: {
                              ...input.costos,
                              totalEstimado:
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                            },
                          })
                        }
                      />
                      {avisoCampo("medida-costo-total")}
                      <FieldDescription>
                        Incluí materiales, mano de obra y máquina. Las horas que
                        cargues sirven para desglosar el importe y no se suman
                        al total.
                      </FieldDescription>
                    </Field>
                  ) : (
                    <>
                      {input.formato?.varianteId && (
                        <FieldDescription>
                          El soporte se calcula con las medidas. Agregá acá solo los insumos adicionales.
                        </FieldDescription>
                      )}
                      <MaterialInventarioEstimado
                        moneda={opciones.moneda}
                        costo={input.costos.materiales}
                        detalle={input.costos.detalleMateriales ?? ""}
                        confirmarRef={confirmarMaterial}
                        onPendiente={setMaterialPendiente}
                        onAgregar={(materiales, detalleMateriales) =>
                          cambiar({
                            costos: {
                              ...input.costos,
                              materiales,
                              detalleMateriales,
                            },
                          })
                        }
                      />
                      {(input.costos.materiales > 0 ||
                        input.costos.detalleMateriales) && (
                        <section
                          className={s.inventory}
                          aria-label="Materiales agregados"
                        >
                          <div className={s.inventoryAmounts}>
                            <span>Subtotal de materiales</span>
                            <strong>{money(input.costos.materiales)}</strong>
                          </div>
                          {input.costos.detalleMateriales && (
                            <p className="whitespace-pre-line break-words text-sm">
                              {input.costos.detalleMateriales}
                            </p>
                          )}
                          <ActionButton
                            className={s.inlineAction}
                            variant="ghost"
                            onPress={() =>
                              cambiar({
                                costos: {
                                  ...input.costos,
                                  materiales: 0,
                                  detalleMateriales: "",
                                },
                              })
                            }
                          >
                            <Trash2Icon aria-hidden />
                            Quitar materiales
                          </ActionButton>
                        </section>
                      )}
                      {input.costos.otros.map((g, i) => (
                        <FieldGroup key={i} className={s.costRow}>
                          <Field>
                            <FieldLabel htmlFor={`gasto-${i}`}>
                              Costo manual
                            </FieldLabel>
                            <Input
                              className={focus.singleBorder}
                              id={`gasto-${i}`}
                              value={g.nombre}
                              placeholder="Ej.: flete o tercerizado"
                              onChange={(e) =>
                                cambiar({
                                  costos: {
                                    ...input.costos,
                                    otros: input.costos.otros.map((v, j) =>
                                      j === i
                                        ? { ...v, nombre: e.target.value }
                                        : v,
                                    ),
                                  },
                                })
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor={`importe-${i}`}>
                              Importe · {opciones.moneda.codigo}
                            </FieldLabel>
                            <Input
                              className={focus.singleBorder}
                              id={`importe-${i}`}
                              type="number"
                              min="0"
                              step="any"
                              value={Number.isFinite(g.costo) ? g.costo : ""}
                              onChange={(e) =>
                                cambiar({
                                  costos: {
                                    ...input.costos,
                                    otros: input.costos.otros.map((v, j) =>
                                      j === i
                                        ? {
                                            ...v,
                                            costo: e.target.valueAsNumber,
                                          }
                                        : v,
                                    ),
                                  },
                                })
                              }
                            />
                          </Field>
                          <ActionButton
                            variant="ghost"
                            isIconOnly
                            aria-label={`Quitar costo ${i + 1}`}
                            onPress={() =>
                              cambiar({
                                costos: {
                                  ...input.costos,
                                  otros: input.costos.otros.filter(
                                    (_, j) => j !== i,
                                  ),
                                },
                              })
                            }
                          >
                            <Trash2Icon />
                          </ActionButton>
                        </FieldGroup>
                      ))}
                      <ActionButton
                        className={s.inlineAction}
                        variant="outline"
                        onPress={() =>
                          cambiar({
                            costos: {
                              ...input.costos,
                              otros: [
                                ...input.costos.otros,
                                { nombre: "", costo: 0 },
                              ],
                            },
                          })
                        }
                      >
                        <PlusIcon aria-hidden />
                        Agregar otro costo
                      </ActionButton>
                    </>
                  )}
                </FieldGroup>
              </Seccion>
              <Seccion titulo="Producción y horas" icono={<RouteIcon />}>
                <FieldGroup className={s.fields}>
                  <Elegir
                    label="Ruta de producción"
                    controlId="medida-ruta"
                    error={errorCampo("medida-ruta")}
                    value={
                      input.recetaRevisionId
                        ? "producto:" + input.recetaRevisionId
                        : (input.rutaOrigenId ?? "")
                    }
                    opciones={[
                      { id: "", nombre: "Armar los pasos de este trabajo" },
                      ...opciones.rutas.filter((r) => r.pasos.length),
                      ...(opciones.recetas ?? []).map((r) => ({
                        id: "producto:" + r.id,
                        nombre: r.nombre,
                      })),
                      ...(receta &&
                      !opciones.recetas?.some((r) => r.id === receta.id)
                        ? [
                            {
                              id: "producto:" + receta.id,
                              nombre: receta.nombre,
                            },
                          ]
                        : []),
                    ]}
                    onChange={(id) => {
                      if (rutaElegida || receta) {
                        setReemplazo(id);
                        return;
                      }
                      void elegirOrigen(id);
                    }}
                  />
                  {reemplazo !== null && (
                    <Alert>
                      <AlertDescription>
                        Se reemplazarán los pasos importados y sus horas. Se
                        conservarán los pasos agregados individualmente.
                        <ActionButton
                          variant="outline"
                          onPress={() => void elegirOrigen(reemplazo)}
                        >
                          Cambiar ruta
                        </ActionButton>
                        <ActionButton
                          variant="ghost"
                          onPress={() => setReemplazo(null)}
                        >
                          Conservar ruta
                        </ActionButton>
                      </AlertDescription>
                    </Alert>
                  )}
                  {cargandoRuta && (
                    <FieldDescription role="status">
                      Cargando pasos…
                    </FieldDescription>
                  )}
                  <Elegir
                    label="Agregar paso existente"
                    value=""
                    opciones={[
                      { id: "", nombre: "Elegí un paso del taller" },
                      ...(opciones.taller ?? []),
                    ]}
                    onChange={(id) => {
                      const p = opciones.taller?.find((t) => t.id === id);
                      if (!p) return;
                      const nueva = operacionDesdePaso(p, "TALLER", opciones);
                      cambiar({ operaciones: [...input.operaciones, nueva] });
                      setSeleccion(nueva.clave);
                    }}
                  />
                  <RecorridoTrabajoMedida
                    filas={filas}
                    seleccion={filaActual?.id}
                    seleccionar={setSeleccion}
                    estaciones={opciones.estaciones ?? []}
                  />
                  <FieldDescription>
                    Horas para el trabajo completo. Tarifas publicadas de{" "}
                    {opciones.periodo}.
                  </FieldDescription>
                  {input.operaciones.map((o, i) => {
                    if (o.clave !== filaActual?.id) return null;
                    const { def, activo, modoActivacion } = filaActual;
                    const nivel =
                      o.nivelCodigo ??
                      (
                        def?.niveles?.find((n) => n.esDefault) ??
                        def?.niveles?.[0]
                      )?.codigo;
                    return (
                      <fieldset key={o.clave} className={s.operation}>
                        <legend>
                          Paso {i + 1} · {o.nombre || "Operación manual"}
                        </legend>
                        {modoActivacion === "OPCIONAL" && (
                          <label className={s.check}>
                            <input
                              type="checkbox"
                              checked={activo}
                              disabled={activo && !o.elegido}
                              onChange={(e) =>
                                operacion(o.clave, {
                                  elegido: e.target.checked,
                                })
                              }
                            />
                            {activo && !o.elegido
                              ? "Activado por dependencia de otro paso"
                              : "Incluir este paso opcional"}
                          </label>
                        )}
                        {activo && !!def?.niveles?.length && (
                          <Elegir
                            label="Nivel del paso"
                            value={nivel ?? ""}
                            opciones={def.niveles.map((n) => ({
                              id: n.codigo,
                              nombre: n.nombre,
                            }))}
                            onChange={(nivelCodigo) =>
                              operacion(o.clave, {
                                nivelCodigo,
                                cargosElegidos: (o.cargosElegidos ?? []).filter(
                                  (id) =>
                                    def.cargos?.some(
                                      (c) =>
                                        c.id === id &&
                                        (!c.nivel || c.nivel === nivelCodigo),
                                    ),
                                ),
                              })
                            }
                          />
                        )}
                        {activo &&
                          def?.cargos
                            ?.filter(
                              (c) =>
                                c.modo === "OPCIONAL" &&
                                (!c.nivel || c.nivel === nivel),
                            )
                            .map((c) => (
                              <label className={s.check} key={c.id}>
                                <input
                                  type="checkbox"
                                  checked={
                                    o.cargosElegidos?.includes(c.id) ?? false
                                  }
                                  onChange={(e) =>
                                    operacion(o.clave, {
                                      cargosElegidos: e.target.checked
                                        ? [...(o.cargosElegidos ?? []), c.id]
                                        : o.cargosElegidos?.filter(
                                            (id) => id !== c.id,
                                          ),
                                    })
                                  }
                                />
                                {c.nombre}
                              </label>
                            ))}
                        {activo && (
                          <>
                            <FieldGroup className={s.twoFields}>
                              <Field>
                                <FieldLabel htmlFor={`operacion-${o.clave}`}>
                                  Operación
                                </FieldLabel>
                                <Input
                                  className={focus.singleBorder}
                                  id={`operacion-${o.clave}`}
                                  {...atributosCampo(`operacion-${o.clave}`)}
                                  value={o.nombre}
                                  onChange={(e) =>
                                    operacion(o.clave, {
                                      nombre: e.target.value,
                                    })
                                  }
                                />
                                {avisoCampo(`operacion-${o.clave}`)}
                              </Field>
                              {!esPasoDeRuta(o) && (
                                <Elegir
                                  controlId={`estacion-${o.clave}`}
                                  error={errorCampo(`estacion-${o.clave}`)}
                                  label="Estación"
                                  value={o.estacionId ?? ""}
                                  opciones={[
                                    { id: "", nombre: "Elegí una estación" },
                                    ...(opciones.estaciones ?? []),
                                  ]}
                                  onChange={(id) =>
                                    operacion(o.clave, {
                                      estacionId: id || null,
                                      maquinaId:
                                        opciones.maquinas.find(
                                          (m) => m.id === o.maquinaId,
                                        )?.estacionId === id
                                          ? o.maquinaId
                                          : null,
                                    })
                                  }
                                />
                              )}
                              <Elegir
                                controlId={`centro-${o.clave}`}
                                error={errorCampo(`centro-${o.clave}`)}
                                label="Centro de costo"
                                value={o.centroCostoId ?? ""}
                                opciones={[
                                  { id: "", nombre: "Sin centro asignado" },
                                  ...opciones.centros.map((c) => ({
                                    id: c.id,
                                    nombre: `${c.nombre} · ${c.tarifaHora == null ? "Sin tarifa vigente" : money(c.tarifaHora) + "/h"}`,
                                  })),
                                ]}
                                onChange={(id) =>
                                  operacion(o.clave, {
                                    centroCostoId: id || null,
                                    maquinaId: null,
                                  })
                                }
                              />
                              <Field>
                                <FieldLabel htmlFor={`horas-${o.clave}`}>
                                  Horas estimadas
                                </FieldLabel>
                                <Input
                                  className={focus.singleBorder}
                                  id={`horas-${o.clave}`}
                                  {...atributosCampo(`horas-${o.clave}`)}
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={o.horas ?? ""}
                                  placeholder="Sin estimar"
                                  onChange={(e) =>
                                    operacion(o.clave, {
                                      horas:
                                        e.target.value === ""
                                          ? null
                                          : Number(e.target.value),
                                    })
                                  }
                                />
                                {avisoCampo(`horas-${o.clave}`)}
                              </Field>
                              <Elegir
                                label="Máquina (opcional)"
                                value={o.maquinaId ?? ""}
                                opciones={[
                                  { id: "", nombre: "Sin máquina" },
                                  ...opciones.maquinas.filter(
                                    (m) =>
                                      m.centroCostoPrincipalId ===
                                        o.centroCostoId &&
                                      (!o.estacionId ||
                                        m.estacionId === o.estacionId),
                                  ),
                                ]}
                                onChange={(id) =>
                                  operacion(o.clave, { maquinaId: id || null })
                                }
                              />
                            </FieldGroup>
                          </>
                        )}
                        <div className={s.operationActions}>
                          <ActionButton
                            isIconOnly
                            variant="ghost"
                            isDisabled={i === 0}
                            aria-label={`Subir paso ${i + 1}`}
                            onPress={() => mover(i, -1)}
                          >
                            <ArrowUpIcon />
                          </ActionButton>
                          <ActionButton
                            isIconOnly
                            variant="ghost"
                            isDisabled={i === input.operaciones.length - 1}
                            aria-label={`Bajar paso ${i + 1}`}
                            onPress={() => mover(i, 1)}
                          >
                            <ArrowDownIcon />
                          </ActionButton>
                          <ActionButton
                            isIconOnly
                            variant="ghost"
                            aria-label={`Quitar paso ${i + 1}`}
                            onPress={() =>
                              cambiar({
                                operaciones: input.operaciones.filter(
                                  (v) => v.clave !== o.clave,
                                ),
                              })
                            }
                          >
                            <Trash2Icon />
                          </ActionButton>
                        </div>
                      </fieldset>
                    );
                  })}
                  <ActionButton
                    className={s.inlineAction}
                    variant="outline"
                    onPress={() => {
                      const clave = crypto.randomUUID();
                      cambiar({
                        operaciones: [
                          ...input.operaciones,
                          {
                            clave,
                            nombre: "",
                            familiaCodigo: "trabajo_manual",
                            horas: null,
                            centroCostoId: null,
                          },
                        ],
                      });
                      setSeleccion(clave);
                    }}
                  >
                    <PlusIcon aria-hidden />
                    Agregar paso
                  </ActionButton>
                  {problemaRuta && !mostrarPendientes && (
                    <FieldDescription>{problemaRuta}</FieldDescription>
                  )}
                </FieldGroup>
              </Seccion>
            </div>
            <div className={s.aside}>
              <Seccion titulo="Precio de venta" icono={<WalletIcon />}>
                <FieldGroup className={s.fields}>
                  <Field>
                    <FieldLabel htmlFor="medida-precio">
                      Precio acordado · {opciones.moneda.codigo}
                    </FieldLabel>
                    <Input
                      className={focus.singleBorder}
                      id="medida-precio"
                      {...atributosCampo("medida-precio")}
                      type="number"
                      min="0"
                      step="any"
                      value={Number.isFinite(input.precio) ? input.precio : ""}
                      onChange={(e) =>
                        cambiar({
                          precio:
                            e.target.value === ""
                              ? Number.NaN
                              : Number(e.target.value),
                        })
                      }
                    />
                    {avisoCampo("medida-precio")}
                  </Field>
                  <FieldGroup className={s.fields}>
                    <Field>
                      <FieldLabel id="medida-base-precio">
                        Precio por
                      </FieldLabel>
                      <SegmentedControl
                        fullWidth
                        aria-labelledby="medida-base-precio"
                        value={input.basePrecio}
                        options={[
                          {
                            value: "TOTAL",
                            label: "Trabajo completo",
                            icon: null,
                          },
                          { value: "UNITARIO", label: "Unidad", icon: null },
                        ]}
                        onChange={(basePrecio) =>
                          cambiar({
                            basePrecio:
                              basePrecio as TrabajoMedidaInput["basePrecio"],
                          })
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel id="medida-tipo-precio">Impuestos</FieldLabel>
                      <SegmentedControl
                        fullWidth
                        aria-labelledby="medida-tipo-precio"
                        value={input.tipoPrecio}
                        options={[
                          { value: "FINAL", label: "Incluidos", icon: null },
                          {
                            value: "NETO",
                            label: "Agregar al neto",
                            icon: null,
                          },
                        ]}
                        onChange={(tipoPrecio) =>
                          cambiar({
                            tipoPrecio:
                              tipoPrecio as TrabajoMedidaInput["tipoPrecio"],
                          })
                        }
                      />
                    </Field>
                  </FieldGroup>
                  <Elegir
                    label="Categoría fiscal"
                    value={input.categoriaFiscal}
                    opciones={[
                      { id: "general", nombre: "General" },
                      { id: "reducida", nombre: "Reducida" },
                      { id: "exento", nombre: "Exento" },
                    ]}
                    onChange={(v) =>
                      cambiar({
                        categoriaFiscal:
                          v as TrabajoMedidaInput["categoriaFiscal"],
                      })
                    }
                  />
                </FieldGroup>
              </Seccion>
              <aside
                ref={resumenRef}
                aria-label="Resumen del trabajo"
                className={s.summaryRegion}
              >
                <Card className={s.summary}>
                  <Card.Header className={s.summaryHeader}>
                    <Card.Title>Resumen del trabajo</Card.Title>
                    <span className={s.currency}>{opciones.moneda.codigo}</span>
                  </Card.Header>
                  <Card.Content
                    className={s.summaryBody}
                    aria-live="polite"
                    aria-busy={calculando}
                  >
                    <dl className={s.amounts}>
                      <div>
                        <dt>Venta neta</dt>
                        <dd>{importeResumen(calculo?.resumen.neto)}</dd>
                      </div>
                      <div>
                        <dt>Impuestos al cliente</dt>
                        <dd>{importeResumen(calculo?.resumen.impuestos)}</dd>
                      </div>
                      <div className={s.total}>
                        <dt>Total al cliente</dt>
                        <dd>{importeResumen(calculo?.resumen.total)}</dd>
                      </div>
                      <div className={s.costTotal}>
                        <dt>Costo estimado</dt>
                        <dd>{importeResumen(calculo?.resumen.costoTotal)}</dd>
                      </div>
                      <div>
                        <dt>Margen estimado</dt>
                        <dd>{importeResumen(calculo?.resumen.margen)}</dd>
                      </div>
                      <div>
                        <dt>Contribución estimada</dt>
                        <dd>{importeResumen(calculo?.resumen.contribucion)}</dd>
                      </div>
                    </dl>
                    {!calculo && (
                      <p>
                        {calculando
                          ? "Calculando importes…"
                          : "Revisá el cálculo para ver los importes."}
                      </p>
                    )}
                  </Card.Content>
                </Card>
                {calculo?.result?.cotizacion.pasos.map((paso) => {
                  const plano = paso.nestingResult;
                  if (!plano) return null;
                  const unidad = plano.unidad === "m_lineales"
                    ? "m lineales"
                    : plano.cantidadCalculada === 1 ? "hoja o placa" : "hojas o placas";
                  return (
                    <div className={s.medidas} key={paso.rutaPasoId}>
                      <strong>{plano.sustrato?.nombre}</strong>
                      <span>
                        {plano.cantidadCalculada.toLocaleString("es-AR", { maximumFractionDigits: 6 })}{" "}
                        {unidad} · {plano.aprovechamientoPct.toLocaleString("es-AR")}% de aprovechamiento
                      </span>
                      <span>Soporte incluido · {money(paso.materiales?.[0]?.costoTotal ?? 0)}</span>
                    </div>
                  );
                })}
                {calculo &&
                  filas.some(({ o, activo }) => activo && o.horas == null) && (
                    <Alert className={s.notice}>
                      <AlertDescription>
                        {input.costos.modo === "TOTAL"
                          ? "Hay horas sin desglosar. El total se conserva y el costo sin asignar a centros se considera variable."
                          : "Hay pasos sin horas estimadas. El margen todavía es parcial."}
                      </AlertDescription>
                    </Alert>
                  )}
                {calculo && calculo.resumen.margen < 0 && (
                  <Alert className={s.notice}>
                    <AlertDescription>
                      El precio no cubre los costos estimados de este trabajo.
                    </AlertDescription>
                  </Alert>
                )}
                {calculo && (
                  <p className={s.summaryHelp}>
                    La contribución resta los costos variables. El margen
                    también resta las horas de los centros.
                  </p>
                )}
              </aside>
            </div>
          </div>
        )
      )}
      {mostrarPendientes && pendientes.length > 0 && (
        <Alert variant="destructive" className={s.error}>
          <AlertDescription>
            Revisá {pendientes.length === 1 ? "este dato" : "estos datos"} antes
            de calcular.
            <ul>
              {pendientes.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => irAPendiente(p)}>
                    {p.mensaje}
                  </button>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className={s.error}>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <footer className={s.footer}>
        <ActionButton variant="ghost" onPress={() => onOpenChange(false)}>
          Cancelar
        </ActionButton>
        <div className={s.footerActions}>
          <ActionButton
            className={s.reviewButton}
            variant="outline"
            isDisabled={cargando || cargandoRuta || !opciones}
            isPending={calculando}
            onPress={() => void revisar()}
          >
            {calculando ? (
              <Spinner size="sm" />
            ) : (
              <CalculatorIcon aria-hidden />
            )}
            {calculando ? "Calculando…" : "Revisar cálculo"}
          </ActionButton>
          <ActionButton
            isDisabled={
              !calculo ||
              calculando ||
              cargando ||
              cargandoRuta ||
              materialPendiente ||
              Boolean(problemaRuta)
            }
            onPress={() => {
              if (calculo)
                onGuardar({
                  ...itemDesdeTrabajoMedida(calculo, item),
                  fechaEntrega: entrega || undefined,
                  archivosPendientes: archivos,
                });
            }}
          >
            {item ? "Guardar trabajo" : "Agregar trabajo"}
          </ActionButton>
        </div>
      </footer>
    </FormDialog>
  );
}
