import {
  simularEscenarios,
  type EntradaEscenarios,
  type RespuestaEscenarios,
} from "../lib/escenarios-ot";

self.onmessage = ({ data }: MessageEvent<EntradaEscenarios>) => {
  let salida: RespuestaEscenarios;
  try {
    salida = { resultado: simularEscenarios(data) };
  } catch (error) {
    salida = {
      error: error instanceof Error ? error.message : "No se pudo comparar la carga del taller.",
    };
  }
  self.postMessage(salida);
};
