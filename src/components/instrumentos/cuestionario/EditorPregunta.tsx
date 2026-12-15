import { useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus, Save } from "lucide-react";
import CampoTexto from "../compartidos/CampoTexto";
import ControlesElemento from "../compartidos/ControlesElemento";
import { alerta } from "../../ui/alertas";
import CampoPuntaje from "./CampoPuntaje";
import OrdenarLista from "./OrdenarLista";
import {
  centesimas,
  crearOpcion,
  formato,
  sumarOpciones,
  validarPregunta,
} from "./cuestionarioUtils";
import type { OpcionBorrador, PreguntaBorrador } from "./types";

interface OpcionProps {
  opcion: OpcionBorrador;
  indice: number;
  multiple: boolean;
  soloLectura: boolean;
  puedeEliminar: boolean;
  onCambiar: (cambio: Partial<OpcionBorrador>) => void;
  onCorrecta: (correcta: boolean) => void;
  onInsertar: () => void;
  onEliminar: () => void;
}
function OpcionPregunta({
  opcion,
  indice,
  multiple,
  soloLectura,
  puedeEliminar,
  onCambiar,
  onCorrecta,
  onInsertar,
  onEliminar,
}: OpcionProps) {
  const arrastre = useSortable({ id: opcion.id, disabled: soloLectura });
  return (
    <article
      ref={arrastre.setNodeRef}
      className="option-row"
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
    >
      <div className="option-top">
        <label htmlFor={`opcion-${opcion.id}`}>Opción {indice + 1}</label>
        {!soloLectura && (
          <ControlesElemento
            etiqueta={`opción ${indice + 1}`}
            etiquetaInsertar={`Insertar opción después de ${indice + 1}`}
            bloqueado={false}
            puedeEliminar={puedeEliminar}
            arrastre={arrastre}
            onInsertar={onInsertar}
            onEliminar={onEliminar}
          />
        )}
      </div>
      <CampoTexto
        id={`opcion-${opcion.id}`}
        name={`texto-${opcion.id}`}
        aria-label={`Texto de la opción ${indice + 1}`}
        className="option-text"
        rows={1}
        maxAltura={144}
        value={opcion.texto}
        readOnly={soloLectura}
        onChange={(e) => onCambiar({ texto: e.target.value })}
      />
      <div className="option-footer">
        <label className="answer-choice">
          <input
            type={multiple ? "checkbox" : "radio"}
            name="correcta"
            id={`correcta-${opcion.id}`}
            aria-label={`Opción ${indice + 1} correcta`}
            checked={opcion.es_correcta}
            disabled={soloLectura}
            onChange={(e) => onCorrecta(e.target.checked)}
          />
          Correcta
        </label>
        {multiple && opcion.es_correcta && (
          <span className="option-value">
            Valor{" "}
            <CampoPuntaje
              nombre={`peso-${opcion.id}`}
              etiqueta={`Porcentaje de la opción ${indice + 1}`}
              unidad="%"
              valor={opcion.puntaje}
              bloqueado={soloLectura}
              onCambiar={(puntaje) => onCambiar({ puntaje })}
            />
          </span>
        )}
      </div>
    </article>
  );
}
interface Props {
  pregunta: PreguntaBorrador;
  existente: boolean;
  soloLectura: boolean;
  totalOtras: number;
  siguienteId: () => number;
  onCambiar: (p: PreguntaBorrador) => void;
  onGuardar: () => void;
  onCancelar: () => void;
}
export default function EditorPregunta({
  pregunta: p,
  existente,
  soloLectura,
  totalOtras,
  siguienteId,
  onCambiar,
  onGuardar,
  onCancelar,
}: Props) {
  const form = useRef<HTMLFormElement>(null);
  const multiple = p.tipo === "SELECCION_MULTIPLE",
    binaria = p.tipo === "VERDADERO_FALSO";
  const cambiar = (cambios: Partial<PreguntaBorrador>) =>
    onCambiar({ ...p, ...cambios });
  const cambiarOpcion = (id: number, cambios: Partial<OpcionBorrador>) =>
    cambiar({
      opciones: p.opciones.map((o) => (o.id === id ? { ...o, ...cambios } : o)),
    });
  function correcta(id: number, valor: boolean) {
    cambiar({
      opciones: p.opciones.map((o) => {
        if (multiple)
          return o.id === id
            ? { ...o, es_correcta: valor, puntaje: valor ? "" : "0" }
            : o;
        return {
          ...o,
          es_correcta: o.id === id,
          puntaje: o.id === id ? "100" : "0",
        };
      }),
    });
  }
  function insertar(indice: number) {
    cambiar({
      opciones: [
        ...p.opciones.slice(0, indice + 1),
        crearOpcion(siguienteId()),
        ...p.opciones.slice(indice + 1),
      ],
    });
  }
  return (
    <form
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (soloLectura || alerta.isVisible()) return;
        const error = validarPregunta(p);
        if (error) {
          await alerta.fire({
            icon: "warning",
            titleText: "Revisa la pregunta",
            text: error.mensaje,
            returnFocus: false,
          });
          const campo =
            form.current?.elements.namedItem(error.campo) ??
            form.current?.querySelector(`[id="${error.campo}"]`);
          if (campo instanceof HTMLElement) campo.focus();
          return;
        }
        // Incorporar al banco solo cambia el borrador. El total se comprueba al guardar el cuestionario.
        onGuardar();
      }}
    >
      <div className="question-fields">
        <div className="field">
          <label htmlFor="nombre-pregunta">Nombre de la pregunta</label>
          <input
            id="nombre-pregunta"
            name="nombre-pregunta"
            type="text"
            maxLength={150}
            value={p.nombre}
            readOnly={soloLectura}
            onChange={(e) => cambiar({ nombre: e.target.value })}
          />
        </div>
        <div className="field">
          <span className="field-label">Valor de la pregunta</span>
          <CampoPuntaje
            nombre="valor-pregunta"
            etiqueta="Valor de la pregunta"
            valor={p.puntaje_maximo}
            bloqueado={soloLectura}
            invalido={totalOtras + (centesimas(p.puntaje_maximo) ?? 0) > 10000}
            onCambiar={(puntaje_maximo) => cambiar({ puntaje_maximo })}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="enunciado">Enunciado</label>
        <CampoTexto
          id="enunciado"
          name="enunciado"
          rows={3}
          maxAltura={220}
          value={p.enunciado}
          readOnly={soloLectura}
          onChange={(e) => cambiar({ enunciado: e.target.value })}
        />
      </div>
      <div className="option-heading">
        <h2>{binaria ? "Respuesta correcta" : "Opciones"}</h2>
        {multiple && (
          <span
            className={`distribution ${sumarOpciones(p) === 10000 ? "complete" : ""}`}
            role="status"
          >
            Distribución:{" "}
            <strong>{formato(sumarOpciones(p) / 100)} / 100 %</strong>
          </span>
        )}
      </div>
      {binaria ? (
        <div className="binary-options">
          {p.opciones.map((o) => (
            <label key={o.id} className="answer-choice">
              <input
                id={`correcta-${o.id}`}
                type="radio"
                name="correcta"
                checked={o.es_correcta}
                disabled={soloLectura}
                onChange={() => correcta(o.id, true)}
              />
              {o.texto}
            </label>
          ))}
        </div>
      ) : (
        <>
          <OrdenarLista
            elementos={p.opciones}
            onCambiar={(opciones) => cambiar({ opciones })}
            bloqueado={soloLectura}
          >
            <div className="option-list">
              {p.opciones.map((o, indice) => (
                <OpcionPregunta
                  key={o.id}
                  opcion={o}
                  indice={indice}
                  multiple={multiple}
                  soloLectura={soloLectura}
                  puedeEliminar={p.opciones.length > 2}
                  onCambiar={(cambios) => cambiarOpcion(o.id, cambios)}
                  onCorrecta={(valor) => correcta(o.id, valor)}
                  onInsertar={() => insertar(indice)}
                  onEliminar={() => {
                    if (p.opciones.length > 2)
                      cambiar({
                        opciones: p.opciones.filter((x) => x.id !== o.id),
                      });
                  }}
                />
              ))}
            </div>
          </OrdenarLista>
          {!soloLectura && (
            <div className="add-row">
              <button
                type="button"
                className="button button-add"
                onClick={() => insertar(p.opciones.length - 1)}
              >
                <Plus aria-hidden="true" />
                Añadir opción
              </button>
            </div>
          )}
        </>
      )}
      <footer className="form-footer">
        <button
          type="button"
          className="button button-quiet"
          onClick={onCancelar}
        >
          {soloLectura ? "Volver al banco" : "Cancelar"}
        </button>
        {!soloLectura && (
          <button type="submit" className="button button-primary">
            <Save aria-hidden="true" />
            {existente ? "Guardar pregunta" : "Agregar pregunta"}
          </button>
        )}
      </footer>
    </form>
  );
}
