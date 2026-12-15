import type { OpcionCotejo } from "./types";

export const crearOpciones = (): OpcionCotejo[] =>
  [-1, -2].map((id, i) => ({ id, orden: i + 1, etiqueta: "", puntaje: 0 }));
// El orden no determina la respuesta correcta: los puntos permanecen asociados a su opción.
export const ordenarOpciones = (opciones: OpcionCotejo[]) =>
  opciones.map((o, i) => ({ ...o, orden: i + 1 }));
export function validarFormulario(
  nombre: string,
  indicador: string,
  opciones: OpcionCotejo[],
) {
  if (!nombre.trim() || nombre.trim().length > 150)
    return {
      mensaje:
        "Escribe el nombre de la lista de cotejo (hasta 150 caracteres).",
      campo: "nombre",
    };
  if (!indicador.trim())
    return {
      mensaje: "Escribe el indicador o la descripción.",
      campo: "indicador",
    };
  if (opciones.length !== 2)
    return {
      mensaje: "La lista de cotejo debe tener exactamente dos opciones.",
      campo: "",
    };
  for (const [i, o] of opciones.entries()) {
    if (!o.etiqueta.trim() || o.etiqueta.trim().length > 200)
      return {
        mensaje: `Completa el texto de la opción ${i + 1} (hasta 200 caracteres).`,
        campo: `opcion-${o.id}`,
      };
  }
  if (
    opciones[0].etiqueta.trim().toLocaleLowerCase() ===
    opciones[1].etiqueta.trim().toLocaleLowerCase()
  )
    return {
      mensaje: "Las dos opciones deben tener textos distintos.",
      campo: `opcion-${opciones[1].id}`,
    };
  if (
    opciones.filter((o) => o.puntaje === 100).length !== 1 ||
    opciones.filter((o) => o.puntaje === 0).length !== 1
  )
    return {
      mensaje: "Selecciona cuál de las dos opciones es correcta.",
      campo: "correcta",
    };
  return null;
}
