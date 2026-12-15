import { useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PanelContenido from "../../ui/PanelContenido";
import { alerta } from "../../ui/alertas";
import { calificarCuestionario, formato } from "./cuestionarioUtils";
import type { CuestionarioBorrador } from "./types";

export default function VistaPreviaCuestionario({
  datos,
  onVolver,
}: {
  datos: CuestionarioBorrador;
  onVolver: () => void;
}) {
  const [respuestas, setRespuestas] = useState<Record<number, number[]>>({});
  const form = useRef<HTMLFormElement>(null);
  return (
    <PanelContenido
      titulo="Vista previa: Cuestionario"
      onVolver={onVolver}
      compacto
    >
      <div className="cuestionario">
        <form
          ref={form}
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (alerta.isVisible()) return;
            const falta = datos.preguntas.find(
              (p) => !respuestas[p.id]?.length,
            );
            if (falta) {
              await alerta.fire({
                icon: "warning",
                titleText: "Completa la evaluación",
                text: "Selecciona al menos una respuesta en cada pregunta.",
                returnFocus: false,
              });
              form.current
                ?.querySelector<HTMLInputElement>(
                  `[name="respuesta-${falta.id}"]`,
                )
                ?.focus();
              return;
            }
            const nota = calificarCuestionario(datos, respuestas);
            await alerta.fire({
              titleText: "Calificación de prueba",
              html: renderToStaticMarkup(
                <div className="cuestionario">
                  <p className="result-total">
                    {formato(nota.total / 100)} <small>/ 100 puntos</small>
                  </p>
                  <table className="score-table">
                    <tbody>
                      {datos.preguntas.map((p, i) => (
                        <tr key={p.id}>
                          <td>Pregunta {i + 1}</td>
                          <td>
                            {formato(nota.notas[i] / 100)} /{" "}
                            {formato(Number(p.puntaje_maximo))} pts
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>,
              ),
            });
          }}
        >
          <h2 className="preview-name">{datos.nombre}</h2>
          <p className="preview-instructions">{datos.instrucciones}</p>
          <div>
            {datos.preguntas.map((p, indice) => (
              <fieldset className="preview-question" key={p.id}>
                <legend>
                  <span className="preview-title">
                    <span>
                      {indice + 1}. {p.enunciado}
                    </span>
                    <span className="preview-max">
                      {formato(Number(p.puntaje_maximo))} pts
                    </span>
                  </span>
                </legend>
                <div className="preview-choices">
                  {p.opciones.map((o) => (
                    <label className="answer-choice" key={o.id}>
                      <input
                        type={
                          p.tipo === "SELECCION_MULTIPLE" ? "checkbox" : "radio"
                        }
                        name={`respuesta-${p.id}`}
                        checked={(respuestas[p.id] ?? []).includes(o.id)}
                        onChange={(e) =>
                          setRespuestas((actual) => ({
                            ...actual,
                            [p.id]:
                              p.tipo !== "SELECCION_MULTIPLE"
                                ? [o.id]
                                : e.target.checked
                                  ? [...(actual[p.id] ?? []), o.id]
                                  : (actual[p.id] ?? []).filter(
                                      (id) => id !== o.id,
                                    ),
                          }))
                        }
                      />
                      <span>{o.texto}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <footer className="form-footer preview-footer">
            <button
              type="button"
              className="button button-quiet"
              onClick={() => setRespuestas({})}
            >
              Reiniciar
            </button>
            <button type="submit" className="button button-primary">
              Calificar
            </button>
          </footer>
        </form>
      </div>
    </PanelContenido>
  );
}
