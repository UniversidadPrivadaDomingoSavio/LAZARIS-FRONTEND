import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import CampoPuntaje from "./CampoPuntaje";
import TipoPreguntaIcono from "./TipoPreguntaIcono";
import OrdenarLista from "./OrdenarLista";
import {
  TIPOS,
  centesimas,
  estadoRecuento,
  formato,
  sumarPreguntas,
} from "./cuestionarioUtils";
import type { PreguntaBorrador } from "./types";

interface Props {
  preguntas: PreguntaBorrador[];
  bloqueado: boolean;
  soloLectura: boolean;
  onCambiar: (preguntas: PreguntaBorrador[]) => void;
  onAgregar: () => void;
  onEditar: (pregunta: PreguntaBorrador) => void;
  onEliminar: (pregunta: PreguntaBorrador) => void;
}
function TarjetaPregunta({
  pregunta,
  indice,
  excedido,
  ...props
}: Omit<Props, "preguntas" | "onAgregar"> & {
  pregunta: PreguntaBorrador;
  indice: number;
  excedido: boolean;
}) {
  const arrastre = useSortable({
    id: pregunta.id,
    disabled: props.bloqueado || props.soloLectura,
  });
  const valor = centesimas(pregunta.puntaje_maximo);
  return (
    <article
      ref={arrastre.setNodeRef}
      className="question-card"
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
        zIndex: arrastre.isDragging ? 2 : undefined,
      }}
    >
      <span className="question-number">Pregunta {indice + 1}</span>
      <div className="question-main">
        <div className="question-info">
          <h2 className="question-name">{pregunta.nombre}</h2>
        </div>
        <div className="tools">
          {!props.soloLectura && (
            <button
              type="button"
              className="icon-button grip"
              aria-label={`Mover pregunta ${indice + 1}`}
              title="Mover pregunta"
              disabled={props.bloqueado}
              ref={arrastre.setActivatorNodeRef}
              {...arrastre.attributes}
              {...arrastre.listeners}
            >
              <GripVertical aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            disabled={props.bloqueado}
            aria-label={`${props.soloLectura ? "Ver" : "Editar"} pregunta ${indice + 1}`}
            title={props.soloLectura ? "Ver" : "Editar"}
            onClick={() => props.onEditar(pregunta)}
          >
            {props.soloLectura ? (
              <Eye aria-hidden="true" />
            ) : (
              <Pencil aria-hidden="true" />
            )}
          </button>
          {!props.soloLectura && (
            <button
              type="button"
              className="icon-button danger"
              disabled={props.bloqueado}
              aria-label={`Eliminar pregunta ${indice + 1}`}
              title="Eliminar"
              onClick={() => props.onEliminar(pregunta)}
            >
              <Trash2 aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="question-footer">
        <span className="question-type">
          <TipoPreguntaIcono tipo={pregunta.tipo} />
          {TIPOS[pregunta.tipo].nombre}
        </span>
        <div className="question-value">
          <span>Valor</span>
          <CampoPuntaje
            nombre={`valor-${pregunta.id}`}
            etiqueta={`Valor de la pregunta ${indice + 1}`}
            valor={pregunta.puntaje_maximo}
            invalido={excedido || valor === null || valor <= 0 || valor > 10000}
            bloqueado={props.bloqueado || props.soloLectura}
            onCambiar={(puntaje_maximo) =>
              props.onCambiar([{ ...pregunta, puntaje_maximo }])
            }
          />
        </div>
      </div>
    </article>
  );
}
export default function BancoPreguntas(props: Props) {
  const total = sumarPreguntas(props.preguntas);
  return (
    <>
      <div className="toolbar">
        <span className="summary-box">
          Total: <strong>100</strong>
        </span>
        <span
          className="summary-box summary-recount"
          data-status={estadoRecuento(total)}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          Recuento: <strong>{formato(total / 100)}</strong>
        </span>
      </div>
      <OrdenarLista
        elementos={props.preguntas}
        onCambiar={props.onCambiar}
        bloqueado={props.bloqueado || props.soloLectura}
      >
        <div className="question-list">
          {props.preguntas.map((pregunta, indice) => (
            <TarjetaPregunta
              key={pregunta.id}
              {...props}
              pregunta={pregunta}
              indice={indice}
              excedido={total > 10000}
              onCambiar={([cambiada]) =>
                props.onCambiar(
                  props.preguntas.map((p) =>
                    p.id === cambiada.id ? cambiada : p,
                  ),
                )
              }
            />
          ))}
          {!props.preguntas.length && <p className="empty">Sin preguntas</p>}
        </div>
      </OrdenarLista>
      {!props.soloLectura && (
        <div className="add-row">
          <button
            type="button"
            className="button button-add"
            disabled={props.bloqueado}
            onClick={props.onAgregar}
          >
            <Plus aria-hidden="true" />
            Añadir pregunta
          </button>
        </div>
      )}
    </>
  );
}
