import type { ItemEscala, OpcionEscala } from "./types";

export function crearItem(id: number): ItemEscala {
  return { id, indicador: "", orden: 0 };
}

export function normalizarItems(items: ItemEscala[]): ItemEscala[] {
  return items.map((item, indice) => ({ ...item, orden: indice + 1 }));
}

export function validarFormulario(
  nombre: string,
  items: ItemEscala[],
  opciones: OpcionEscala[],
) {
  if (!nombre.trim())
    return { mensaje: "Escribe el nombre de la escala.", campo: "nombre" };
  if (nombre.trim().length > 150)
    return {
      mensaje: "El nombre admite hasta 150 caracteres.",
      campo: "nombre",
    };
  if (items.length < 2)
    return { mensaje: "Agrega al menos dos ítems.", campo: "" };
  const item = items.find((actual) => !actual.indicador.trim());
  if (item)
    return {
      mensaje: `Escribe el indicador del ítem ${item.orden}.`,
      campo: `item-${item.id}`,
    };
  if (opciones.length < 2)
    return { mensaje: "Agrega al menos dos opciones.", campo: "" };
  const opcion = opciones.find(
    (actual) => !actual.etiqueta.trim() || actual.etiqueta.trim().length > 200,
  );
  if (opcion)
    return {
      mensaje: !opcion.etiqueta.trim()
        ? `Escribe el texto de la opción ${opcion.orden}.`
        : `La opción ${opcion.orden} admite hasta 200 caracteres.`,
      campo: `opcion-${opcion.id}`,
    };
  return null;
}
