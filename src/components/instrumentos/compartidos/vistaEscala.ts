import type { DatosVistaPrevia, OpcionEscala } from "./types";

export function vistaEscalaSimple(
  nombre: string,
  indicador: string,
  opciones: OpcionEscala[],
): DatosVistaPrevia {
  return {
    presentacion: "escala",
    nombre,
    calculo: "suma",
    filas: [
      {
        id: "indicador",
        encabezado: indicador,
        maximo: 100,
        celdas: opciones.map((o) => ({
          id: String(o.id),
          etiqueta: o.etiqueta,
          descripcion: o.etiqueta,
          puntaje: o.puntaje,
        })),
      },
    ],
  };
}
export function vistaEscalaCompuesta(
  nombre: string,
  items: { id: number; indicador: string }[],
  opciones: OpcionEscala[],
): DatosVistaPrevia {
  return {
    presentacion: "escala",
    nombre,
    calculo: "promedio",
    niveles: opciones.map((o) => ({ id: String(o.id), etiqueta: o.etiqueta })),
    filas: items.map((i) => ({
      id: String(i.id),
      encabezado: i.indicador,
      maximo: 100,
      celdas: opciones.map((o) => ({
        id: String(o.id),
        etiqueta: o.etiqueta,
        descripcion: "",
        puntaje: o.puntaje,
      })),
    })),
  };
}
