import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Check, RotateCcw } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import { alerta } from "../../ui/alertas";
import useAlturaFilas from "./useAlturaFilas";
import VistaPreviaEscala from "./VistaPreviaEscala";
import type {
  CeldaVistaPrevia,
  DatosVistaPrevia,
  FilaVistaPrevia,
} from "./types";

interface Props {
  tipo: string;
  datos: DatosVistaPrevia;
  onVolver: () => void;
}
const formato = (n: number) =>
  n.toLocaleString("es", { maximumFractionDigits: 2 });

export default function VistaPreviaInstrumento({
  tipo,
  datos,
  onVolver,
}: Props) {
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const formulario = useRef<HTMLFormElement>(null);
  const avisando = useRef(false);
  const prefijo = useId();
  const tabla = useAlturaFilas(datos.filas);
  const esEscala = datos.presentacion === "escala";
  const completadas = datos.filas.filter(
    (f) => respuestas[f.id] !== undefined,
  ).length;
  const suma = datos.filas.reduce(
    (total, fila) =>
      total +
      Math.round(
        (fila.celdas.find((c) => c.id === respuestas[fila.id])?.puntaje ?? 0) *
          100,
      ),
    0,
  );
  // Los ítems pendientes cuentan como cero en el avance; la nota final requiere todas las filas.
  const total =
    datos.calculo === "promedio"
      ? Math.round(suma / datos.filas.length) / 100
      : suma / 100;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function calificar(evento: FormEvent) {
    evento.preventDefault();
    if (avisando.current) return;
    avisando.current = true;
    try {
      const pendiente = datos.filas.find((f) => respuestas[f.id] === undefined);
      if (pendiente) {
        await alerta.fire({
          icon: "warning",
          titleText: "Completa la evaluación",
          text: `Selecciona una opción para «${pendiente.encabezado}».`,
          returnFocus: false,
        });
        formulario.current
          ?.querySelector<HTMLInputElement>(
            `input[data-fila="${pendiente.id}"]`,
          )
          ?.focus();
      } else {
        await alerta.fire({
          icon: "success",
          titleText: "Calificación de prueba",
          text: `${formato(total)} / 100 puntos.`,
        });
      }
    } finally {
      avisando.current = false;
    }
  }

  function radio(fila: FilaVistaPrevia, celda: CeldaVistaPrevia) {
    return (
      <input
        type="radio"
        className="vista-radio"
        name={`${prefijo}-${fila.id}`}
        data-fila={fila.id}
        aria-label={`${fila.encabezado}: ${celda.etiqueta}${esEscala ? "" : `, ${formato(celda.puntaje)} puntos`}`}
        checked={respuestas[fila.id] === celda.id}
        onChange={() =>
          setRespuestas((actual) => ({ ...actual, [fila.id]: celda.id }))
        }
      />
    );
  }

  function opcion(fila: FilaVistaPrevia, celda: CeldaVistaPrevia) {
    const selector = radio(fila, celda);
    return (
      <label className="instrumento-tarjeta vista-opcion">
        {celda.descripcion ? (
          <span className="vista-texto">{celda.descripcion}</span>
        ) : (
          <span className="instrumento-muestra">{selector}</span>
        )}
        <span className="instrumento-pie">
          {celda.descripcion ? selector : <span>Puntaje</span>}
          <span className="instrumento-puntos">
            {formato(celda.puntaje)} <small>pts</small>
          </span>
        </span>
      </label>
    );
  }

  return (
    <PanelContenido
      titulo={`Vista previa: ${tipo}`}
      onVolver={onVolver}
      compacto={esEscala}
    >
      <form
        ref={formulario}
        onSubmit={calificar}
        noValidate
        className={esEscala ? "vista-escala" : undefined}
      >
        {!esEscala && <h2 className="vista-nombre">{datos.nombre}</h2>}
        {esEscala ? (
          <VistaPreviaEscala datos={datos} radio={radio} />
        ) : datos.niveles ? (
          <div
            className="instrumento-matriz-scroll"
            role="region"
            aria-label={`Vista previa de ${tipo}`}
            tabIndex={0}
          >
            <table
              className="instrumento-matriz"
              ref={tabla}
              style={{
                minWidth:
                  220 +
                  datos.niveles.length * 230 +
                  (datos.niveles.length + 2) * 8,
              }}
            >
              <caption className="sr-only">
                Selecciona una celda por fila
              </caption>
              <colgroup>
                <col style={{ width: 220 }} />
                {datos.niveles.map((n) => (
                  <col key={n.id} style={{ width: 230 }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" aria-label="Aspectos a evaluar" />
                  {datos.niveles.map((n) => (
                    <th key={n.id} scope="col">
                      <div
                        className={`instrumento-tarjeta ${n.color ? "instrumento-nivel" : ""}`}
                        style={{ "--nivel-acento": n.color } as CSSProperties}
                      >
                        <div className="vista-nivel">{n.etiqueta}</div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {datos.filas.map((fila) => (
                  <tr key={fila.id}>
                    <th scope="row">
                      <div className="instrumento-tarjeta">
                        <span className="vista-texto font-bold">
                          {fila.encabezado}
                        </span>
                        <span className="instrumento-pie">
                          Máximo
                          <span className="instrumento-puntos">
                            {formato(fila.maximo)} <small>pts</small>
                          </span>
                        </span>
                      </div>
                    </th>
                    {fila.celdas.map((c) => (
                      <td key={c.id}>{opcion(fila, c)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div
          className={
            esEscala
              ? "vista-escala-acciones"
              : "mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-4"
          }
        >
          {!esEscala && (
            <div
              aria-live="polite"
              aria-atomic="true"
              className="flex flex-wrap items-baseline gap-3 text-sm text-slate-500"
            >
              <span>
                Puntaje{" "}
                <strong
                  className="ml-1 text-xl font-semibold text-[#165bc3]"
                  data-puntaje-total
                >
                  {formato(total)}
                </strong>{" "}
                / 100
              </span>
              <span className="text-xs">
                {completadas} de {datos.filas.length}{" "}
                {datos.filas.length === 1 ? "aspecto" : "aspectos"}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRespuestas({})}
              disabled={!completadas}
              className={
                esEscala
                  ? "vista-escala-boton vista-escala-reiniciar"
                  : "inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs text-slate-500 hover:bg-white disabled:opacity-40"
              }
            >
              {!esEscala && <RotateCcw size={15} />}
              Reiniciar
            </button>
            <button
              type="submit"
              className={
                esEscala
                  ? "vista-escala-boton vista-escala-calificar"
                  : "inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1e1e24] px-5 text-sm text-white shadow-sm"
              }
            >
              {!esEscala && <Check size={16} />}
              Calificar
            </button>
          </div>
        </div>
      </form>
    </PanelContenido>
  );
}
