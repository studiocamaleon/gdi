"use client";

import { useRef, useState } from "react";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { GdiSpinner } from "@/components/brand/gdi-spinner";
import { ActionButton } from "@/components/design-system/action-button";
import header from "./planificacion-header.module.css";

export function BotonPrioridadesTaller() {
  const enCurso = useRef(false);
  const [generando, setGenerando] = useState(false);

  async function descargar() {
    if (enCurso.current) return;
    enCurso.current = true;
    setGenerando(true);
    try {
      const respuesta = await fetch(
        "/api/backend/ordenes-trabajo/planificacion/prioridades.pdf",
        { cache: "no-store", headers: { Accept: "application/pdf" } },
      );
      if (respuesta.status === 204) {
        toast.info("No hay órdenes pendientes ni en producción para imprimir.");
        return;
      }
      if (respuesta.status === 401) {
        toast.error(
          "Tu sesión venció. Volvé a ingresar para descargar el PDF.",
        );
        return;
      }
      if (respuesta.status === 403) {
        toast.error(
          "No tenés permiso para descargar las prioridades de taller.",
        );
        return;
      }
      if (
        !respuesta.ok ||
        !respuesta.headers.get("content-type")?.startsWith("application/pdf")
      ) {
        throw new Error("Respuesta de PDF inválida");
      }
      const archivo = await respuesta.blob();
      if (!archivo.size) throw new Error("PDF vacío");
      const nombre = respuesta.headers
        .get("content-disposition")
        ?.match(/prioridades-taller-\d{4}-\d{2}-\d{2}\.pdf/)?.[0];
      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      try {
        enlace.href = url;
        enlace.download = nombre ?? "prioridades-taller.pdf";
        document.body.append(enlace);
        enlace.click();
      } finally {
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      toast.error(
        "No se pudo descargar el PDF de prioridades. Volvé a intentarlo.",
      );
    } finally {
      enCurso.current = false;
      setGenerando(false);
    }
  }

  return (
    <ActionButton
      variant="outline"
      onPress={() => void descargar()}
      isDisabled={generando}
      aria-busy={generando}
      aria-label={
        generando
          ? "Generando PDF de prioridades"
          : "Descargar PDF de prioridades"
      }
      title="Incluye todas las OT pendientes y en producción, sin aplicar los filtros del calendario."
    >
      {generando ? (
        <GdiSpinner size={15} aria-hidden />
      ) : (
        <FileDown size={15} aria-hidden />
      )}
      <span className={header.optionsLabel}>
        {generando ? "Generando…" : "PDF de prioridades"}
      </span>
    </ActionButton>
  );
}
