import { solicitar } from "./solicitar";
import type {
  Rubrica,
  ServicioRubrica,
} from "../components/instrumentos/rubrica/types";
import type { ResumenPlantilla } from "../components/instrumentos/compartidos/types";

const RUTA = "/api/plantillas/rubricas";
export async function listarRubricas(
  signal?: AbortSignal,
): Promise<ResumenPlantilla[]> {
  return (await solicitar<{ rubricas: ResumenPlantilla[] }>(RUTA, { signal }))
    .rubricas;
}
export async function eliminarRubrica(id: number): Promise<void> {
  await solicitar<null>(`${RUTA}/${id}`, { method: "DELETE" });
}
export const servicioPlantillasRubrica: ServicioRubrica = {
  async obtener(id, signal) {
    return (await solicitar<{ rubrica: Rubrica }>(`${RUTA}/${id}`, { signal }))
      .rubrica;
  },
  async crear(datos) {
    return (
      await solicitar<{ rubrica: Rubrica }>(RUTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).rubrica;
  },
  async actualizar(id, datos) {
    return (
      await solicitar<{ rubrica: Rubrica }>(`${RUTA}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).rubrica;
  },
};
