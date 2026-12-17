"use client";

import { useState } from "react";
import { NestingViewer } from "@/components/nesting/nesting-viewer";
import type { NestingViewerInput } from "@/lib/productos-servicios-api";
import type { LoteNestingCompuestoSnapshot } from "../../../apps/api/src/motor-universal/tipos";

export function PlanoLoteOrden({ snapshot }: { snapshot: unknown }) {
  const [abierto, setAbierto] = useState(false);
  const lote = snapshot as LoteNestingCompuestoSnapshot | null;
  if (!lote?.participantes?.length || !lote.nestingResult?.placements?.length) return null;
  const piezas = new Map(
    lote.nestingResult.placements.map((p) => [
      p.pieceId,
      p.meta as { productoNombre?: string } | undefined,
    ]),
  );
  return (
    <details onToggle={(e) => setAbierto(e.currentTarget.open)}>
      <summary>
        Plano compartido · {lote.materialNombre} · {piezas.size} piezas
      </summary>
      <ul>
        {lote.participantes.map((p) => (
          <li key={p.componenteCodigo}>
            <strong>
              {p.componenteCodigo} · {piezas.get(p.piezas[0])?.productoNombre}
            </strong>
            {" · "}
            {p.piezas.length} {p.piezas.length === 1 ? "pieza" : "piezas"}
          </li>
        ))}
      </ul>
      {abierto && <NestingViewer result={lote.nestingResult as NestingViewerInput} maxPx={430} />}
    </details>
  );
}
