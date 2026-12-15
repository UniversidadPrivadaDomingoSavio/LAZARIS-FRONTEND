import { pedirApi } from "../conexion/conexion";

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  permisos: string[];
  id_persona: number | null;
  es_administrador: boolean;
}

export async function consultarSesion(): Promise<Usuario | null> {
  const respuesta = await pedirApi("/api/auth/me", {
    method: "GET",
    cache: "no-cache",
  });

  if (respuesta.status === 401) {
    return null; // No es un fallo técnico; simplemente no hay sesión iniciada.
  }

  if (!respuesta.ok) {
    throw new Error("No se pudo consultar la Sesion"); //Aqui si cae si hay algun error 500 - 400: 401, 402, 403, 404 por eso el 401 esta antes;
  }

  //hay un await porque puede que el json de respuesta sea muy largo y tarde un poco en leerse
  const datos: { usuario: Usuario } = await respuesta.json();

  return datos.usuario;
}

export async function iniciarSesion(
  correo: string,
  password: string,
): Promise<Usuario> {
  const respuesta = await pedirApi("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, password }),
  });

  //recogemos la respuesta del backend en caso de error
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => null);

    let mensaje = "No se pudo iniciar sesión.";

    if (typeof datos?.mensaje === "string") {
      mensaje = datos.mensaje;
    }

    throw new Error(mensaje);
  }

  //si la misma fue exitosa recuperamos el usuario llamando a consultar sesión
  const usuario = await consultarSesion();

  if (usuario === null) {
    throw new Error(
      "El servidor aceptó el ingreso, pero no se pudo recuperar la sesión.",
    );
  }

  return usuario;
}

export async function cerrarSesion(): Promise<void> {
  const respuesta = await pedirApi("/api/auth/logout", {
    method: "POST",
  });

  if (respuesta.status !== 204) {
    throw new Error("No se pudo cerrar la sesión. Vuelve a intentarlo.");
  }
}
