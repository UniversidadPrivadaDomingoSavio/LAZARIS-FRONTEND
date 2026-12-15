import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import ControlesElemento from "../compartidos/ControlesElemento";
import CampoTexto from "../compartidos/CampoTexto";
import type { OpcionEscala } from "./types";

interface Props {
  opcion: OpcionEscala;
  bloqueada: boolean;
  soloLectura: boolean;
  puedeEliminar: boolean;
  onCambiar: (texto: string) => void;
  onInsertar: () => void;
  onEliminar: () => void;
}
export default function OpcionColumna({
  opcion,
  bloqueada,
  soloLectura,
  puedeEliminar,
  onCambiar,
  onInsertar,
  onEliminar,
}: Props) {
  const arrastre = useSortable({
    id: `opcion-${opcion.id}`,
    data: { tipo: "opcion" },
    disabled: bloqueada,
  });
  return (
    <th
      scope="col"
      ref={arrastre.setNodeRef}
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
      className={arrastre.isDragging ? "relative z-30" : ""}
    >
      <div className="instrumento-tarjeta">
        {!soloLectura && (
          <div className="instrumento-utilidades justify-end!">
            <ControlesElemento
              etiqueta={`opción ${opcion.orden}`}
              etiquetaInsertar={`Insertar opción después de la ${opcion.orden}`}
              arrastre={arrastre}
              bloqueado={bloqueada}
              puedeEliminar={puedeEliminar}
              onInsertar={onInsertar}
              onEliminar={onEliminar}
            />
          </div>
        )}
        <CampoTexto
          aria-label={`Texto de la opción ${opcion.orden}`}
          name={`opcion-${opcion.id}`}
          value={opcion.etiqueta}
          onChange={(event) => onCambiar(event.target.value)}
          required
          maxLength={200}
          rows={1}
          readOnly={soloLectura}
          disabled={bloqueada && !soloLectura}
          className="instrumento-textarea instrumento-encabezado"
          maxAltura={112}
        />
        <div className="instrumento-pie">
          <span>Puntaje</span>
          <span
            className="instrumento-puntos"
            aria-label={`Puntaje ${opcion.puntaje}`}
          >
            {opcion.puntaje.toLocaleString("es", { maximumFractionDigits: 2 })}
            <small>pts</small>
          </span>
        </div>
      </div>
    </th>
  );
}
