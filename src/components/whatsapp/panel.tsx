"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Estado =
  | "listo"
  | "guardando"
  | "libre"
  | "cancelar"
  | "guardado"
  | "cerrar";
type Panel = {
  avisar: (estado: Estado) => void;
  completar: (mensaje: string) => void;
};
const Contexto = createContext<Panel | null>(null);
export const usePanelWhatsApp = () => useContext(Contexto);

/** La extensión sólo recibe estados. Los formularios y sus datos viven en la web. */
export function PanelWhatsApp({
  origen,
  children,
}: {
  origen: string;
  children: ReactNode;
}) {
  const [resultado, setResultado] = useState("");
  const avisar = useCallback(
    (estado: Estado) => {
      if (
        window.parent !== window &&
        window.parent === window.top &&
        location.ancestorOrigins?.[0] === origen
      )
        window.parent.postMessage(
          { tipo: "grafoprint:formulario", estado },
          origen,
        );
    },
    [origen],
  );
  const panel = useMemo(
    () => ({
      avisar,
      completar(mensaje: string) {
        setResultado(mensaje);
        avisar("guardado");
      },
    }),
    [avisar],
  );
  useEffect(() => {
    avisar("listo");
  }, [avisar]);

  return (
    <Contexto.Provider value={panel}>
      {resultado ? (
        <section className="p-5 text-center" role="status">
          <p className="font-semibold mb-4">{resultado}</p>
          <button
            type="button"
            className="rounded-lg bg-foreground px-4 py-2 text-background"
            onClick={() => avisar("cerrar")}
          >
            Volver al chat
          </button>
        </section>
      ) : (
        children
      )}
    </Contexto.Provider>
  );
}
