import { solicitar } from "./solicitar";
import type {
  Cuestionario,
  ServicioCuestionario,
} from "../components/instrumentos/cuestionario/types";
import type { ResumenPlantilla } from "../components/instrumentos/compartidos/types";

const RUTA = "/api/plantillas/cuestionarios";
export async function listarCuestionarios(
  signal?: AbortSignal,
): Promise<ResumenPlantilla[]> {
  return (
    await solicitar<{ cuestionarios: ResumenPlantilla[] }>(RUTA, { signal })
  ).cuestionarios;
}
export async function eliminarCuestionario(id: number): Promise<void> {
  await solicitar(`${RUTA}/${id}`, { method: "DELETE" });
}
export const servicioPlantillasCuestionario: ServicioCuestionario = {
  async obtener(id, signal) {
    return (
      await solicitar<{ cuestionario: Cuestionario }>(`${RUTA}/${id}`, {
        signal,
      })
    ).cuestionario;
  },
  async crear(datos) {
    return (
      await solicitar<{ cuestionario: Cuestionario }>(RUTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).cuestionario;
  },
  async actualizar(id, datos) {
    return (
      await solicitar<{ cuestionario: Cuestionario }>(`${RUTA}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).cuestionario;
  },
};
