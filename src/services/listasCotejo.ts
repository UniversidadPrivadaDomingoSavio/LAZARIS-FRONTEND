import { solicitar } from "./solicitar";
import type { ResumenPlantilla } from "../components/instrumentos/compartidos/types";
import type {
  ListaCotejo,
  ServicioListaCotejo,
} from "../components/instrumentos/lista-cotejo/types";
const RUTA = "/api/plantillas/listas-cotejo";
export async function listarListasCotejo(
  signal?: AbortSignal,
): Promise<ResumenPlantilla[]> {
  return (await solicitar<{ listas: ResumenPlantilla[] }>(RUTA, { signal }))
    .listas;
}
export async function eliminarListaCotejo(id: number): Promise<void> {
  await solicitar(`${RUTA}/${id}`, { method: "DELETE" });
}
export const servicioPlantillasListaCotejo: ServicioListaCotejo = {
  async obtener(id, signal) {
    return (
      await solicitar<{ lista: ListaCotejo }>(`${RUTA}/${id}`, { signal })
    ).lista;
  },
  async crear(datos) {
    return (
      await solicitar<{ lista: ListaCotejo }>(RUTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).lista;
  },
  async actualizar(id, datos) {
    return (
      await solicitar<{ lista: ListaCotejo }>(`${RUTA}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      })
    ).lista;
  },
};
