"use client";

import { useMemo, useState } from "react";
import { Input } from "@heroui/react";
import { PlusIcon, Ruler, Trash2Icon } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { SelectField } from "@/components/design-system/select-field";
import { Field, FieldLabel, FieldDescription } from "@/components/ui/field";
import { normalizarBusqueda } from "@/lib/busqueda-texto";
import { dimensionesMaterial, materialPriceContext } from "@/lib/material-units";
import type { MateriaPrimaStock } from "@/lib/materias-primas";
import { getMateriaPrimaVarianteLabel } from "@/lib/materias-primas-variantes-display";
import type { TrabajoMedidaInput } from "@/lib/trabajos-medida-api";
import {
  MAX_PIEZAS_ACOMODO,
  medirPiezas,
  type FormatoMedida,
} from "../../../apps/api/src/trabajos-medida/piezas-medida";
import { CatalogoMaterialMedida } from "./material-inventario-estimado";
import s from "./trabajo-medida-dialog.module.css";

type Cambio = (valor: Partial<FormatoMedida>) => void;
const medidaNueva = () => ({ anchoMm: NaN, altoMm: NaN, cantidad: 1 });

export function validarFormatoTrabajo(input: TrabajoMedidaInput) {
  const f = input.formato;
  if (!f) return "";
  const total = medirPiezas(f.piezas);
  if (!total)
    return "Completá cada medida entre 1 y 100.000 mm y la cantidad de piezas en números enteros.";
  if (input.unidad === "m2" && total.facturable === 0)
    return "El área total es inferior a la precisión comercial. Revisá las medidas o usá unidades.";
  if (!f.varianteId) return "";
  if (total.unidades > MAX_PIEZAS_ACOMODO)
    return `Para el aprovechamiento dividí el trabajo en grupos de hasta ${MAX_PIEZAS_ACOMODO} piezas.`;
  if (![f.margenMm, f.separacionMm].every((v) => Number.isFinite(v) && v >= 0 && v <= 1000))
    return "Completá el margen y la separación entre 0 y 1.000 mm.";
  if (!input.operaciones.some((o) => o.clave === f.operacionClave))
    return "Elegí el paso de producción que consume el soporte.";
  return "";
}

function Soportes({
  catalogo,
  formato,
  cambiar,
}: {
  catalogo: MateriaPrimaStock[];
  formato: FormatoMedida;
  cambiar: Cambio;
}) {
  const [buscar, setBuscar] = useState("");
  const opciones = useMemo(
    () =>
      catalogo
        .filter((m) => m.activo)
        .flatMap((m) =>
          m.variantes
            .filter((v) => v.activo)
            .flatMap((v) => {
              const contexto = materialPriceContext({
                ...v,
                materiaPrima: m,
                atributosVarianteJson: v.atributosVariante,
              });
              const { width, height, isRoll } = dimensionesMaterial(contexto);
              if (!width || (!isRoll && !height)) return [];
              const nombre = getMateriaPrimaVarianteLabel(m, v);
              return [
                {
                  value: v.id,
                  label: nombre,
                  busqueda: normalizarBusqueda([nombre, m.codigo, v.sku].join(" ")),
                },
              ];
            }),
        ),
    [catalogo],
  );
  const elegida = opciones.find((o) => o.value === formato.varianteId);
  const palabras = normalizarBusqueda(buscar).split(/\s+/);
  const filtradas = opciones.filter((o) => palabras.every((p) => o.busqueda.includes(p)));
  if (formato.varianteId)
    return <strong>{elegida?.label ?? "Soporte por revisar en Inventario"}</strong>;
  return (
    <>
      {opciones.length > 12 && (
        <Input
          aria-label="Filtrar soportes"
          placeholder="Filtrar por material o SKU…"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
        />
      )}
      <SelectField
        id="medida-soporte"
        aria-label="Soporte del inventario"
        className={s.select}
        value=""
        options={[{ value: "", label: "Sin soporte vinculado" }, ...filtradas.slice(0, 80)]}
        onChange={(v) => cambiar({ varianteId: v || undefined })}
      />
      {(!filtradas.length || filtradas.length > 80) && (
        <FieldDescription>
          {!filtradas.length
            ? "No hay soportes con medidas disponibles para esta búsqueda."
            : "Se muestran las primeras 80 variantes. Afiná la búsqueda por material o SKU."}
        </FieldDescription>
      )}
    </>
  );
}

export function MedidasTrabajo({
  input,
  onChange,
}: {
  input: TrabajoMedidaInput;
  onChange: (v: Partial<TrabajoMedidaInput>) => void;
}) {
  if (!["m2", "unidad"].includes(input.unidad)) return null;
  const f = input.formato;
  if (!f)
    return (
      <div className={s.fullRow}>
        <ActionButton
          size="sm"
          variant="outline"
          onPress={() =>
            onChange({
              formato: { piezas: [medidaNueva()], margenMm: 0, separacionMm: 0, rotar: false },
            })
          }
        >
          <Ruler /> Calcular por medidas
        </ActionButton>
      </div>
    );
  const total = medirPiezas(f.piezas);
  const cambiar: Cambio = (v) => onChange({ formato: { ...f, ...v } });
  return (
    <section className={`${s.fullRow} ${s.medidas}`} aria-label="Medidas y aprovechamiento">
      <div className={s.medidasTitulo}>
        <strong>Medidas y aprovechamiento</strong>
        <ActionButton
          variant="ghost"
          size="sm"
          onPress={() => onChange({ formato: undefined, cantidad: input.cantidad || 1 })}
        >
          Usar cantidad manual
        </ActionButton>
      </div>
      {f.piezas.map((p, i) => (
        <div className={s.pieza} key={i}>
          {(["anchoMm", "altoMm", "cantidad"] as const).map((k, j) => (
            <Field key={k}>
              <FieldLabel htmlFor={`medida-${k}-${i}`}>
                {["Ancho (mm)", "Alto (mm)", "Piezas"][j]}
              </FieldLabel>
              <Input
                id={`medida-${k}-${i}`}
                type="number"
                min={1}
                max={100000}
                step={j === 2 ? 1 : "any"}
                value={Number.isFinite(p[k]) ? p[k] : ""}
                onChange={(e) =>
                  cambiar({
                    piezas: f.piezas.map((ant, n) =>
                      i === n ? { ...ant, [k]: e.target.valueAsNumber } : ant,
                    ),
                  })
                }
              />
            </Field>
          ))}
          <ActionButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={`Quitar medida ${i + 1}`}
            isDisabled={f.piezas.length === 1}
            onPress={() => cambiar({ piezas: f.piezas.filter((_, n) => i !== n) })}
          >
            <Trash2Icon />
          </ActionButton>
        </div>
      ))}
      <div className={s.medidasTitulo}>
        <ActionButton
          size="sm"
          variant="outline"
          isDisabled={f.piezas.length >= 40}
          onPress={() => cambiar({ piezas: [...f.piezas, medidaNueva()] })}
        >
          <PlusIcon /> Otra medida
        </ActionButton>
        <strong aria-live="polite">
          {total
            ? `${total.unidades} pzas · ${total.m2.toLocaleString("es-AR", { maximumFractionDigits: 6 })} m² netos`
            : "Completá las medidas"}
        </strong>
      </div>
      {input.unidad === "m2" && (
        <FieldDescription>
          La cantidad comercial se redondea a dos decimales sobre el área total.
        </FieldDescription>
      )}
      <CatalogoMaterialMedida>
        {(catalogo) => (
          <>
            <FieldLabel htmlFor={f.varianteId ? undefined : "medida-soporte"}>
              Soporte del inventario · opcional
            </FieldLabel>
            <Soportes catalogo={catalogo} formato={f} cambiar={cambiar} />
          </>
        )}
      </CatalogoMaterialMedida>
      {f.varianteId && (
        <>
          <div className={s.medidasTitulo}>
            <FieldLabel htmlFor="medida-paso-soporte">Paso que consume el soporte</FieldLabel>
            <ActionButton
              size="sm"
              variant="ghost"
              onPress={() =>
                cambiar({
                  varianteId: undefined,
                  operacionClave: undefined,
                  margenMm: 0,
                  separacionMm: 0,
                  rotar: false,
                })
              }
            >
              Desvincular soporte
            </ActionButton>
          </div>
          <SelectField
            id="medida-paso-soporte"
            aria-label="Paso que consume el soporte"
            className={s.select}
            value={f.operacionClave ?? ""}
            options={[
              {
                value: "",
                label: input.operaciones.length
                  ? "Elegir paso"
                  : "Agregá un paso en Producción y horas",
              },
              ...input.operaciones.map((o, i) => ({
                value: o.clave,
                label: `${i + 1} · ${o.nombre || "Paso manual"}`,
              })),
            ]}
            onChange={(operacionClave) => cambiar({ operacionClave: operacionClave || undefined })}
          />
          <div className={s.twoFields}>
            {(["margenMm", "separacionMm"] as const).map((k, i) => (
              <Field key={k}>
                <FieldLabel htmlFor={k}>{i ? "Separación (mm)" : "Margen por lado (mm)"}</FieldLabel>
                <Input
                  id={k}
                  type="number"
                  min={0}
                  max={1000}
                  step="any"
                  value={Number.isFinite(f[k]) ? f[k] : ""}
                  onChange={(e) => cambiar({ [k]: e.target.valueAsNumber })}
                />
              </Field>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={f.rotar}
              onChange={(e) => cambiar({ rotar: e.target.checked })}
            />{" "}
            Permitir girar las piezas 90°
          </label>
          <FieldDescription>
            El cálculo usa el soporte físico completo.{" "}
            {input.costos.modo === "TOTAL"
              ? "Incluí su costo en el total estimado."
              : "Se suma al costo desglosado. Cargá sólo los demás insumos en Materiales."}{" "}
            Al emitir, se aplica la política de reservas de la empresa.
          </FieldDescription>
        </>
      )}
    </section>
  );
}
