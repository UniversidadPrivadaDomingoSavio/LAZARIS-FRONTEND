import type { Nodo, ResumenModelo } from "./types";
import { guardarMapa } from "../../services/modelos";
import { alerta, mostrarEspera } from "../ui/alertas";

type Cambio = { id: number; revision: string; nodos: Nodo[] };
const prefijo = (usuario: number) => "lazaris:modelos:temporal:" + usuario + ":";
const clave = (usuario: number, id: number) => prefijo(usuario) + id;
function leer(key: string): Cambio | null {
  try {
    const valor = sessionStorage.getItem(key);
    if (!valor) return null;
    const cambio = JSON.parse(valor);
    return Array.isArray(cambio?.nodos) ? cambio : null;
  } catch {
    return null;
  }
}
// Esta copia solo protege la edición de la pestaña. El borrador vive en PostgreSQL.
export function recuperar(usuario: number, m: ResumenModelo) {
  if (!m.puede_editar) return null;
  const cambio = leer(clave(usuario, m.id));
  return cambio?.revision === m.revision ? cambio.nodos : null;
}
export function registrar(usuario: number, m: ResumenModelo, nodos: Nodo[] | null) {
  const key = clave(usuario, m.id);
  try {
    if (nodos === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify({ id: m.id, revision: m.revision, nodos }));
    return true;
  } catch {
    return false;
  }
}
export async function resolverSalida(usuario: number) {
  let claves: string[];
  try {
    claves = Object.keys(sessionStorage).filter((k) => k.startsWith(prefijo(usuario)));
  } catch {
    return true;
  }
  if (!claves.length) return true;
  const r = await alerta.fire({
    titleText: "Hay modelos con cambios en esta pestaña",
    text: "¿Quieres guardarlos como borrador antes de cerrar sesión?",
    showDenyButton: true,
    showCancelButton: true,
    confirmButtonText: "Guardar y salir",
    denyButtonText: "Salir sin guardar",
    cancelButtonText: "Cancelar",
  });
  if (!r.isConfirmed && !r.isDenied) return false;
  if (r.isConfirmed) mostrarEspera("Guardando borradores…");
  try {
    for (const key of claves) {
      const cambio = leer(key);
      if (r.isConfirmed && cambio) await guardarMapa(cambio, "borrador", cambio.nodos);
      sessionStorage.removeItem(key);
    }
    return true;
  } catch (e) {
    await alerta.fire({
      icon: "error",
      titleText: "No se pudo guardar el borrador",
      text: e instanceof Error ? e.message : "Revisa tu conexión.",
    });
    return false;
  }
}
