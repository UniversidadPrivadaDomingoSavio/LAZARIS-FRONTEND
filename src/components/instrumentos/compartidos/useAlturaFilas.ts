import { useLayoutEffect, useRef } from "react";

// Mantiene las tarjetas de cada fila alineadas. Los campos desplazan su texto a partir de 240 px.
export default function useAlturaFilas(datos: unknown) {
  const ref = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const tabla = ref.current;
    if (!tabla) return;
    function ajustar() {
      if (!tabla) return;
      tabla
        .querySelectorAll<HTMLElement>("tbody .instrumento-tarjeta")
        .forEach((c) => {
          c.style.height = "auto";
        });
      tabla.querySelectorAll("tbody tr").forEach((fila) => {
        const tarjetas = [
          ...fila.querySelectorAll<HTMLElement>(".instrumento-tarjeta"),
        ];
        const alto = Math.min(
          240,
          Math.ceil(
            Math.max(
              0,
              ...tarjetas.map((c) => c.getBoundingClientRect().height),
            ),
          ),
        );
        tarjetas.forEach((c) => {
          c.style.height = `${alto}px`;
        });
      });
    }
    ajustar();
    let ancho = tabla.clientWidth;
    const observador = new ResizeObserver(() => {
      if (tabla.clientWidth !== ancho) {
        ancho = tabla.clientWidth;
        ajustar();
      }
    });
    observador.observe(tabla);
    return () => observador.disconnect();
  }, [datos]);
  return ref;
}
