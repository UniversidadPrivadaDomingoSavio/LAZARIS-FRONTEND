import { solicitar } from "./solicitar";
import type {
  EscalaSimple,
  ResumenEscala,
  ServicioEscala,
} from "../components/instrumentos/escala-simple/types";

const RUTA = "/api/plantillas/escalas-simples";

export async function listarEscalas(
  signal?: AbortSignal,
): Promise<ResumenEscala[]> {
  const datos = await solicitar<{ escalas: ResumenEscala[] }>(RUTA, { signal });
  return datos.escalas;
}

export async function eliminarEscala(id: number): Promise<void> {
  await solicitar<null>(`${RUTA}/${id}`, { method: "DELETE" });
}

export const servicioPlantillasEscala: ServicioEscala = {
  async obtener(id, signal) {
    const datos = await solicitar<{ escala: EscalaSimple }>(`${RUTA}/${id}`, {
      signal,
    });
    return datos.escala;
  },
  async crear(escala) {
    const datos = await solicitar<{ escala: EscalaSimple }>(RUTA, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(escala),
    });
    return datos.escala;
  },
  async actualizar(id, escala) {
    const datos = await solicitar<{ escala: EscalaSimple }>(`${RUTA}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(escala),
    });
    return datos.escala;
  },
};
