import type { Paso } from "./prueba";
import type { DatosVistaPrevia } from "../instrumentos/compartidos/types";
import { useId } from "react";
import VistaPreviaEscala from "../instrumentos/compartidos/VistaPreviaEscala";
import { num } from "./modelo";

type Eventos = { paso: Paso; cambiar: (fila: number, id: number, multi?: boolean) => void };
type Props = Eventos & { prefijo: string };

function Escala({ paso, cambiar, prefijo }: Props) {
  const { c, tipo, datos } = paso;
  if (!("opciones" in c)) return null;
  const opciones = c.opciones.map((o) => ({ ...o, id: String(o.id), descripcion: "" }));
  const filas = ("items" in c ? c.items : [{ id: 1, indicador: c.indicador }]).map((f) => ({
    id: String(f.id),
    encabezado: f.indicador,
    maximo: 100,
    celdas: opciones,
  }));
  const vista: DatosVistaPrevia = {
    nombre: c.nombre,
    presentacion: "escala",
    calculo: tipo === 1 ? "promedio" : "suma",
    filas,
    niveles: tipo === 1 ? opciones : undefined,
  };
  return (
    <div className="vista-escala pr-scale">
      <VistaPreviaEscala
        datos={vista}
        radio={(f, o) => (
          <input
            className="vista-radio"
            type="radio"
            name={prefijo + "-" + f.id}
            data-respuesta={f.id}
            aria-label={tipo === 1 ? f.encabezado + " · " + o.etiqueta : o.etiqueta}
            checked={datos.respuestas[Number(f.id)] === Number(o.id)}
            onChange={() => cambiar(Number(f.id), Number(o.id))}
          />
        )}
      />
    </div>
  );
}

function Rubrica({ paso, cambiar, prefijo }: Props) {
  const { c, datos } = paso;
  if (!("filas" in c)) return null;
  return (
    <div className="pr-matrix" role="region" aria-label="Rúbrica de evaluación">
      <table style={{ "--n": c.niveles.length } as React.CSSProperties}>
        <thead>
          <tr>
            <th scope="col">Aspecto</th>
            {c.niveles.map((n) => (
              <th key={n.id} scope="col">
                {n.encabezado}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {c.filas.map((f) => (
            <tr key={f.id}>
              <th scope="row">
                {f.encabezado}
                <small>Máx. {num(f.puntaje_max)} pts</small>
              </th>
              {f.celdas.map((o, i) => {
                const nivel = c.niveles[i].encabezado,
                  activa = datos.respuestas[f.id] === o.id;
                return (
                  <td key={o.id}>
                    <label className={"pr-cell" + (activa ? " chosen" : "")}>
                      <strong>{nivel}</strong>
                      <span>{o.descripcion}</span>
                      <span className="pr-cell-score">
                        <input
                          type="radio"
                          name={prefijo + "-" + f.id}
                          aria-label={f.encabezado + " · " + nivel + " · " + num(o.puntaje) + " puntos"}
                          data-respuesta={f.id}
                          checked={activa}
                          onChange={() => cambiar(f.id, o.id)}
                        />
                        <b>{num(o.puntaje)} pts</b>
                      </span>
                    </label>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cuestionario({ paso, cambiar, prefijo }: Props) {
  const { c, datos } = paso;
  if (!("preguntas" in c)) return null;
  return (
    <div className="pr-questions">
      {c.instrucciones && <p>{c.instrucciones}</p>}
      {c.preguntas.map((p, i) => {
        const multi = p.tipo === "SELECCION_MULTIPLE";
        return (
          <fieldset key={p.id}>
            <legend>
              <span className="pr-question">
                <span>
                  {i + 1}. {p.enunciado}
                </span>
                <small>{num(p.puntaje_maximo)} pts</small>
              </span>
            </legend>
            {multi && <small>Puedes elegir varias opciones.</small>}
            {p.opciones.map((o) => (
              <label key={o.id} className="pr-choice">
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={prefijo + "-" + p.id}
                  data-respuesta={p.id}
                  checked={(datos.respuestas[p.id] as number[] | undefined)?.includes(o.id) ?? false}
                  onChange={() => cambiar(p.id, o.id, multi)}
                />
                <span>{o.texto}</span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}

export function Responder({ paso, cambiar }: Eventos) {
  const prefijo = useId();
  const props = { paso, cambiar, prefijo };
  const t = paso.tipo;
  return t === 2 ? (
    <Rubrica {...props} />
  ) : t === 4 ? (
    <Cuestionario {...props} />
  ) : (
    <Escala {...props} />
  );
}
