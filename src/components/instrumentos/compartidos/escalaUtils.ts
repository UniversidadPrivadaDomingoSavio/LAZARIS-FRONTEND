import type { OpcionEscala, SentidoValoracion } from "./types";

export function calcularPuntaje(
  indice: number,
  total: number,
  sentido: SentidoValoracion,
): number {
  if (total < 2) return 0;
  const valor = (indice / (total - 1)) * 100;
  return (
    Math.round((sentido === "ascendente" ? valor : 100 - valor) * 100) / 100
  );
}

export function normalizar(
  opciones: OpcionEscala[],
  sentido: SentidoValoracion,
): OpcionEscala[] {
  return opciones.map((opcion, indice) => ({
    ...opcion,
    orden: indice + 1,
    puntaje: calcularPuntaje(indice, opciones.length, sentido),
  }));
}

export function deducirSentido(opciones: OpcionEscala[]): SentidoValoracion {
  const ordenadas = [...opciones].sort((a, b) => a.orden - b.orden);
  return ordenadas.length >= 2 &&
    ordenadas[0].puntaje > ordenadas[ordenadas.length - 1].puntaje
    ? "descendente"
    : "ascendente";
}

export function crearOpcion(id: number): OpcionEscala {
  return { id, etiqueta: "", orden: 0, puntaje: 0 };
}
