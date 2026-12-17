import type { ReactNode } from "react";
import styles from "./ruta-workflow-editor.module.css";

export function LienzoRutaProduccion({
  children,
  zoom = 100,
  compacto = false,
}: {
  children: ReactNode;
  zoom?: number;
  compacto?: boolean;
}) {
  return (
    <div className={styles.viewport} data-compacto={compacto || undefined}>
      <div
        className={styles.canvas}
        style={zoom === 100 ? undefined : { transform: `scale(${zoom / 100})` }}
      >
        <div className={styles.endpoint}>
          <span />
          <b>INICIO</b>
        </div>
        {children}
        <div className={`${styles.endpoint} ${styles.end}`}>
          <span />
          <b>FIN</b>
        </div>
      </div>
    </div>
  );
}
