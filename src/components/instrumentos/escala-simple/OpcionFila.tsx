import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import ControlesElemento from "../compartidos/ControlesElemento";
import CampoTexto from "../compartidos/CampoTexto";
import type { OpcionEscala } from "./types";

interface Props {
  opcion: OpcionEscala;
  puedeEliminar: boolean;
  bloqueada: boolean;
  soloLectura: boolean;
  onCambiarTexto: (id: number, texto: string) => void;
  onInsertar: () => void;
  onEliminar: () => void;
}
export default function OpcionFila({
  opcion,
  puedeEliminar,
  bloqueada,
  soloLectura,
  onCambiarTexto,
  onInsertar,
  onEliminar,
}: Props) {
  const arrastre = useSortable({ id: opcion.id, disabled: bloqueada });
  return (
    <li
      ref={arrastre.setNodeRef}
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
      className={`instrumento-tarjeta relative ${arrastre.isDragging ? "z-30 shadow-lg" : ""}`}
    >
      <div className="instrumento-utilidades">
        <span className="instrumento-indice">{opcion.orden}.</span>
        {!soloLectura && (
          <ControlesElemento
            etiqueta={`opción ${opcion.orden}`}
            etiquetaInsertar={`Insertar opción debajo de la ${opcion.orden}`}
            arrastre={arrastre}
            bloqueado={bloqueada}
            puedeEliminar={puedeEliminar}
            onInsertar={onInsertar}
            onEliminar={onEliminar}
          />
        )}
      </div>
      <CampoTexto
        aria-label={`Texto de la opción ${opcion.orden}`}
        name={`opcion-${opcion.id}`}
        required
        maxLength={200}
        rows={1}
        value={opcion.etiqueta}
        readOnly={soloLectura}
        disabled={bloqueada && !soloLectura}
        onChange={(event) => onCambiarTexto(opcion.id, event.target.value)}
        className="instrumento-textarea instrumento-encabezado"
        maxAltura={150}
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
    </li>
  );
}
