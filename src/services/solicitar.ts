import { pedirApi } from "../conexion/conexion";

export async function solicitar<T>(
  ruta: string,
  opciones?: RequestInit,
): Promise<T> {
  const respuesta = await pedirApi(ruta, opciones);
  const datos =
    respuesta.status === 204 ? null : await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const mensaje =
      respuesta.status === 401
        ? "Tu sesión terminó. Recarga la página para volver a iniciar sesión."
        : (datos?.mensaje ??
          "No se pudo completar la solicitud. Inténtalo nuevamente.");
    throw new Error(mensaje);
  }
  return datos as T;
}
