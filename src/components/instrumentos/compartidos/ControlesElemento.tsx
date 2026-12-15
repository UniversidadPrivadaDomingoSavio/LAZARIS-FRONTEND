import type { useSortable } from "@dnd-kit/sortable";
import { GripVertical, Plus, X } from "lucide-react";

interface Props {
  etiqueta: string;
  etiquetaInsertar: string;
  bloqueado: boolean;
  puedeEliminar: boolean;
  arrastre: Pick<
    ReturnType<typeof useSortable>,
    "attributes" | "listeners" | "setActivatorNodeRef"
  >;
  onInsertar: () => void;
  onEliminar: () => void;
}

export default function ControlesElemento({
  etiqueta,
  etiquetaInsertar,
  bloqueado,
  puedeEliminar,
  arrastre,
  onInsertar,
  onEliminar,
}: Props) {
  return (
    <div
      className="instrumento-controles"
      role="group"
      aria-label={`Acciones de ${etiqueta}`}
    >
      <button
        type="button"
        ref={arrastre.setActivatorNodeRef}
        {...arrastre.attributes}
        {...arrastre.listeners}
        disabled={bloqueado}
        aria-label={`Mover ${etiqueta}`}
        title={`Mover ${etiqueta}`}
        className="instrumento-asa"
      >
        <GripVertical size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={bloqueado}
        onClick={onInsertar}
        aria-label={etiquetaInsertar}
        title={etiquetaInsertar}
      >
        <Plus size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={bloqueado || !puedeEliminar}
        onClick={onEliminar}
        aria-label={`Quitar ${etiqueta}`}
        title={`Quitar ${etiqueta}`}
        className="instrumento-quitar"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
