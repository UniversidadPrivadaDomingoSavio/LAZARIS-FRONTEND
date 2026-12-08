const API_URL = import.meta.env.VITE_API_URL;

export async function pedirApi(
  ruta: string,
  opciones: RequestInit = {},
): Promise<Response> {
  //Ejecutamos fecht() este devuelve un Promise<Response>
  //Await lo desempaqueta y devuelve un Response puro
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    credentials: "include",
  });

  //Luego al retornarlo como es una función ASYNC la misma lo envuelve otra vez en un Promise<Response>
  return respuesta;
}
