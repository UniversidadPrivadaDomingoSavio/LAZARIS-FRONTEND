import { useId } from "react";

interface Props {
  nombre: string;
  etiqueta: string;
  valor: string;
  onCambiar: (valor: string) => void;
  invalido?: boolean;
  bloqueado?: boolean;
  unidad?: string;
}
export default function CampoPuntaje({
  nombre,
  etiqueta,
  valor,
  onCambiar,
  invalido = false,
  bloqueado = false,
  unidad = "pts",
}: Props) {
  const id = useId();
  return (
    <span className="number" data-invalid={invalido || undefined}>
      <input
        id={id}
        name={nombre}
        aria-label={etiqueta}
        aria-invalid={invalido || undefined}
        type="number"
        inputMode="decimal"
        min="0.01"
        step="0.01"
        value={valor}
        readOnly={bloqueado}
        onChange={(e) => onCambiar(e.target.value)}
      />
      <span>{unidad}</span>
    </span>
  );
}
