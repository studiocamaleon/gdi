"use client";

import { CalendarDays, Folder, Pencil, User } from "lucide-react";
import { IdentityAvatar } from "@/components/design-system/identity-avatar";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/design-system/action-button";
import { CopiarTelefonoCliente } from "./copiar-telefono-cliente";
import s from "./orden-summary-details.module.css";

/** Resumen de lectura: la edición mantiene sus controles en Datos. */
export function OrdenSummaryDetails({
  cliente,
  clienteTelefono,
  campana,
  fecha,
  fechaSugerida,
  vendedor,
  onShowData,
  children,
}: {
  cliente?: string;
  clienteTelefono?: string | null;
  campana?: string;
  fecha: string;
  fechaSugerida?: boolean;
  vendedor: string;
  onShowData?: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <h2 className={s.title}>Resumen de la orden</h2>
      <dl className={s.details}>
        <div className={s.field}>
          <User aria-hidden />
          <div>
            <dt>Cliente</dt>
            <dd className={s.client}>
              <span>{cliente || "Sin cliente asignado"}</span>
              {cliente && <CopiarTelefonoCliente telefono={clienteTelefono} />}
            </dd>
          </div>
        </div>
        {campana && (
          <div className={s.field}>
            <Folder aria-hidden />
            <div>
              <dt>Campaña</dt>
              <dd>{campana}</dd>
            </div>
          </div>
        )}
        <div className={s.field}>
          <CalendarDays aria-hidden />
          <div>
            <dt>{fechaSugerida ? "Entrega sugerida" : "Fecha de entrega"}</dt>
            <dd className={s.date}>
              <span>{fecha}</span>
              {onShowData ? (
                <ActionButton
                  variant="ghost"
                  isIconOnly
                  aria-label="Ver datos de entrega"
                  onPress={onShowData}
                >
                  <Pencil />
                </ActionButton>
              ) : null}
            </dd>
          </div>
        </div>
        <div className={s.field}>
          <User aria-hidden />
          <div>
            <dt>Vendedor</dt>
            <dd className={s.seller}>
              <IdentityAvatar name={vendedor} />
              <span>{vendedor}</span>
            </dd>
          </div>
        </div>
      </dl>
      {children}
    </>
  );
}
