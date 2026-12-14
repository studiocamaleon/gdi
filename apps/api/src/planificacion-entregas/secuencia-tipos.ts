/** Contrato de lectura compartido con la previsión comercial. */
export type SecuenciaElegida = {
  esperarCola: boolean;
  terminales: { clave: string; pasos: string[] }[];
  pasos: {
    clave: string;
    nombre: string;
    familiaCodigo: string;
    plantillaCodigo?: string | null;
    tecnologia?: string | null;
    requiereMaquina?: boolean;
    maquinaId?: string;
    centroCostoId: string | null;
    materialSinImpresion: boolean;
    predecesoras: string[];
    duracionMin: number;
    demandaHumana?: unknown;
  }[];
};
