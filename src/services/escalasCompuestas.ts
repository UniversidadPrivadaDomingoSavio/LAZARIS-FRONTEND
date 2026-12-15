import { solicitar } from "./solicitar";
import type {
  EscalaCompuesta,
  ResumenEscalaCompuesta,
  ServicioEscalaCompuesta,
} from "../components/instrumentos/escala-compuesta/types";

const RUTA = "/api/plantillas/escalas-compuestas";

export async function listarEscalas(
  signal?: AbortSignal,
): Promise<ResumenEscalaCompuesta[]> {
  const datos = await solicitar<{ escalas: ResumenEscalaCompuesta[] }>(RUTA, {
    signal,
  });
  return datos.escalas;
}

export async function eliminarEscala(id: number): Promise<void> {
  await solicitar<null>(`${RUTA}/${id}`, { method: "DELETE" });
}

export const servicioPlantillasEscalaCompuesta: ServicioEscalaCompuesta = {
  async obtener(id, signal) {
    const datos = await solicitar<{ escala: EscalaCompuesta }>(
      `${RUTA}/${id}`,
      {
        signal,
      },
    );
    return datos.escala;
  },
  async crear(escala) {
    const datos = await solicitar<{ escala: EscalaCompuesta }>(RUTA, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(escala),
    });
    return datos.escala;
  },
  async actualizar(id, escala) {
    const datos = await solicitar<{ escala: EscalaCompuesta }>(
      `${RUTA}/${id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(escala),
      },
    );
    return datos.escala;
  },
};
