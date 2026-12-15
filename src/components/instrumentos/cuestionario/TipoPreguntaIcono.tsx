import { CircleDot, ListChecks, ListTodo } from "lucide-react";
import type { TipoPregunta } from "./types";

export default function TipoPreguntaIcono({
  tipo,
  size = 15,
}: {
  tipo: TipoPregunta;
  size?: number;
}) {
  const Icono =
    tipo === "VERDADERO_FALSO"
      ? ListTodo
      : tipo === "SELECCION_UNICA"
        ? CircleDot
        : ListChecks;
  return <Icono size={size} aria-hidden="true" />;
}
