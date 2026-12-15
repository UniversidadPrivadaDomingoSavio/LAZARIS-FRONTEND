import { useId } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import CampoTexto from "../compartidos/CampoTexto";
import type { OpcionCotejo } from "./types";

interface Props {
  opcion: OpcionCotejo;
  nombreGrupo: string;
  bloqueada: boolean;
  soloLectura: boolean;
  onCambiarTexto: (texto: string) => void;
  onCorrecta: () => void;
}
export default function OpcionCotejoFila({
  opcion,
  nombreGrupo,
  bloqueada,
  soloLectura,
  onCambiarTexto,
  onCorrecta,
}: Props) {
  const id = useId();
  const arrastre = useSortable({
    id: opcion.id,
    disabled: bloqueada || soloLectura,
  });
  return (
    <li
      ref={arrastre.setNodeRef}
      className={`instrumento-tarjeta relative ${arrastre.isDragging ? "z-30 shadow-lg" : ""}`}
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
    >
      <div className="instrumento-utilidades">
        <span className="instrumento-indice">{opcion.orden}.</span>
        {!soloLectura && (
          <div className="instrumento-controles">
            <button
              type="button"
              className="instrumento-asa"
              disabled={bloqueada}
              ref={arrastre.setActivatorNodeRef}
              {...arrastre.attributes}
              {...arrastre.listeners}
              aria-label={`Mover opción ${opcion.orden}`}
              title="Mover opción"
            >
              <GripVertical size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <CampoTexto
        id={id}
        name={`opcion-${opcion.id}`}
        aria-label={`Texto de la opción ${opcion.orden}`}
        maxLength={200}
        rows={1}
        value={opcion.etiqueta}
        maxAltura={150}
        readOnly={soloLectura}
        disabled={bloqueada}
        onChange={(e) => onCambiarTexto(e.target.value)}
        className="instrumento-textarea instrumento-encabezado"
      />
      <div className="instrumento-pie">
        <label
          className={`inline-flex min-h-8 cursor-pointer items-center gap-2 text-[13px] ${opcion.puntaje === 100 ? "text-[#165bc3]" : "text-slate-500"}`}
        >
          <input
            type="radio"
            name={nombreGrupo}
            data-correcta
            checked={opcion.puntaje === 100}
            disabled={bloqueada || soloLectura}
            onChange={onCorrecta}
            aria-label={`Opción ${opcion.orden} correcta`}
            className="h-4 w-4 accent-[#1664db]"
          />
          Correcta
        </label>
        <span
          className="instrumento-puntos"
          aria-label={`Puntaje ${opcion.puntaje}`}
        >
          <span
            className={
              opcion.puntaje === 100 ? "font-semibold text-[#165bc3]" : ""
            }
          >
            {opcion.puntaje}
          </span>
          <small>pts</small>
        </span>
      </div>
    </li>
  );
}
