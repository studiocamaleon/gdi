import { apiRequest } from "./api";
import type { TrabajoMedidaInput } from "./trabajos-medida-api";

export type PlantillaMedida = {
  id: string;
  nombre: string;
  version: number;
  trabajo: TrabajoMedidaInput;
};
const url = "/trabajos-medida/plantillas";
export const listarPlantillas = () => apiRequest<PlantillaMedida[]>(url);
export const guardarPlantilla = (
  nombre: string,
  trabajo: TrabajoMedidaInput,
  anterior?: PlantillaMedida,
) =>
  apiRequest<PlantillaMedida>(anterior ? `${url}/${encodeURIComponent(anterior.id)}` : url, {
    method: anterior ? "PUT" : "POST",
    body: JSON.stringify({ nombre, trabajo, version: anterior?.version }),
  });
export const eliminarPlantilla = ({ id, version }: PlantillaMedida) =>
  apiRequest<{ id: string }>(`${url}/${encodeURIComponent(id)}?version=${version}`, {
    method: "DELETE",
  });
