import { solicitar } from "./solicitar";
import type { DatosModelo, Facultad, ResumenModelo, Modelo, Nodo } from "../components/modelos/types";

const ruta = "/api/modelos";
type Cabecera = Omit<Modelo, "config">;
type Version = Pick<Modelo, "id" | "revision">;
export type Operacion = "borrador" | "configuracion" | "descartar";

export async function listarModelos(signal?: AbortSignal) {
  return (await solicitar<{ modelos: ResumenModelo[] }>(ruta, { signal })).modelos;
}
export async function listarFacultades(signal?: AbortSignal) {
  return (await solicitar<{ facultades: Facultad[] }>(ruta + "/facultades", { signal })).facultades;
}
export async function obtenerModelo(id: number, signal?: AbortSignal) {
  return (await solicitar<{ modelo: Modelo }>(ruta + "/" + id, { signal })).modelo;
}
function opciones(method: string, revision?: string, datos?: unknown): RequestInit {
  return {
    method,
    headers: {
      ...(revision ? { "If-Match": '"' + revision + '"' } : {}),
      ...(datos ? { "Content-Type": "application/json" } : {}),
    },
    body: datos ? JSON.stringify(datos) : undefined,
  };
}
export async function guardarDatos(datos: DatosModelo, modelo?: Version) {
  const destino = modelo ? ruta + "/" + modelo.id : ruta;
  return (
    await solicitar<{ modelo: Cabecera }>(
      destino,
      opciones(modelo ? "PUT" : "POST", modelo?.revision, datos),
    )
  ).modelo;
}
export async function guardarMapa(m: Version, modo: Operacion, nodos?: Nodo[]) {
  const descartar = modo === "descartar";
  const destino = ruta + "/" + m.id + "/" + (descartar ? "borrador" : modo);
  return (
    await solicitar<{ modelo: Cabecera }>(
      destino,
      opciones(descartar ? "DELETE" : "PUT", m.revision, descartar ? undefined : { nodos }),
    )
  ).modelo;
}
export async function eliminarModelo(m: Version) {
  await solicitar<null>(ruta + "/" + m.id, opciones("DELETE", m.revision));
}
