import type { CSSProperties } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { CollisionDetection, DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, Plus } from "lucide-react";
import ControlesElemento from "../compartidos/ControlesElemento";
import CampoTexto from "../compartidos/CampoTexto";
import useAlturaFilas from "../compartidos/useAlturaFilas";
import CampoPuntaje from "./CampoPuntaje";
import {
  colorNivel,
  errorMaximo,
  errorPuntaje,
  formato,
  sumarMaximos,
} from "./rubricaUtils";
import type { CeldaBorrador, FilaBorrador, NivelRubrica } from "./types";

interface Props {
  niveles: NivelRubrica[];
  filas: FilaBorrador[];
  bloqueada: boolean;
  soloLectura: boolean;
  onMover: (evento: DragEndEvent) => void;
  onCambiarNivel: (id: number, texto: string) => void;
  onCambiarFila: (id: number, cambios: Partial<FilaBorrador>) => void;
  onCambiarCelda: (
    fila: number,
    nivel: number,
    cambios: Partial<CeldaBorrador>,
  ) => void;
  onInsertarNivel: (indice: number) => void;
  onEliminarNivel: (id: number) => void;
  onInsertarFila: (indice: number) => void;
  onEliminarFila: (id: number) => void;
  onVistaPrevia: () => void;
}
const detectarColision: CollisionDetection = (args) =>
  closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => c.data.current?.tipo === args.active.data.current?.tipo,
    ),
  });

function Nivel({
  nivel,
  indice,
  opciones,
}: {
  nivel: NivelRubrica;
  indice: number;
  opciones: Props;
}) {
  const arrastre = useSortable({
    id: `nivel-${nivel.id}`,
    data: { tipo: "nivel" },
    disabled: opciones.bloqueada,
  });
  return (
    <th
      scope="col"
      ref={arrastre.setNodeRef}
      className={arrastre.isDragging ? "relative z-30" : ""}
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
    >
      <div
        className="instrumento-tarjeta instrumento-nivel"
        style={{ "--nivel-acento": colorNivel(indice) } as CSSProperties}
      >
        {!opciones.soloLectura && (
          <div className="instrumento-utilidades justify-end!">
            <ControlesElemento
              etiqueta={`nivel ${indice + 1}`}
              etiquetaInsertar={`Insertar nivel después del ${indice + 1}`}
              arrastre={arrastre}
              bloqueado={opciones.bloqueada}
              puedeEliminar={opciones.niveles.length > 2}
              onInsertar={() => opciones.onInsertarNivel(indice)}
              onEliminar={() => opciones.onEliminarNivel(nivel.id)}
            />
          </div>
        )}
        <CampoTexto
          name={`nivel-${nivel.id}`}
          aria-label={`Nombre del nivel ${indice + 1}`}
          required
          rows={1}
          maxLength={200}
          maxAltura={112}
          value={nivel.encabezado}
          onChange={(e) => opciones.onCambiarNivel(nivel.id, e.target.value)}
          readOnly={opciones.soloLectura}
          disabled={opciones.bloqueada && !opciones.soloLectura}
          className="instrumento-textarea instrumento-encabezado"
        />
      </div>
    </th>
  );
}
function Fila({
  fila,
  indice,
  opciones,
}: {
  fila: FilaBorrador;
  indice: number;
  opciones: Props;
}) {
  const arrastre = useSortable({
    id: `fila-${fila.id}`,
    data: { tipo: "fila" },
    disabled: opciones.bloqueada,
  });
  return (
    <tr
      ref={arrastre.setNodeRef}
      style={{
        transform: CSS.Transform.toString(arrastre.transform),
        transition: arrastre.transition,
      }}
      className={arrastre.isDragging ? "relative z-30" : ""}
    >
      <th scope="row" className="instrumento-fila-fija">
        <div className="instrumento-tarjeta">
          <div className="instrumento-utilidades">
            <span className="instrumento-indice">{indice + 1}.</span>
            {!opciones.soloLectura && (
              <ControlesElemento
                etiqueta={`fila ${indice + 1}`}
                etiquetaInsertar={`Insertar fila debajo de la ${indice + 1}`}
                arrastre={arrastre}
                bloqueado={opciones.bloqueada}
                puedeEliminar={opciones.filas.length > 1}
                onInsertar={() => opciones.onInsertarFila(indice)}
                onEliminar={() => opciones.onEliminarFila(fila.id)}
              />
            )}
          </div>
          <CampoTexto
            name={`fila-${fila.id}`}
            aria-label={`Aspecto a evaluar de la fila ${indice + 1}`}
            required
            rows={2}
            maxLength={200}
            maxAltura={152}
            value={fila.encabezado}
            onChange={(e) =>
              opciones.onCambiarFila(fila.id, { encabezado: e.target.value })
            }
            readOnly={opciones.soloLectura}
            disabled={opciones.bloqueada && !opciones.soloLectura}
            className="instrumento-textarea instrumento-encabezado"
          />
          <CampoPuntaje
            nombre={`max-${fila.id}`}
            etiqueta={`Máximo de la fila ${indice + 1}`}
            titulo="Máximo"
            valor={fila.puntaje_max}
            soloLectura={opciones.soloLectura}
            bloqueado={opciones.bloqueada}
            onCambiar={(valor) =>
              opciones.onCambiarFila(fila.id, { puntaje_max: valor })
            }
            validar={(valor) => errorMaximo(valor, fila, opciones.filas)}
          />
        </div>
      </th>
      {opciones.niveles.map((nivel, ni) => (
        <td key={nivel.id}>
          <div className="instrumento-tarjeta">
            <CampoTexto
              name={`desc-${fila.id}-${nivel.id}`}
              aria-label={`Descripción de la fila ${indice + 1}, nivel ${ni + 1}`}
              required
              rows={2}
              maxAltura={202}
              value={fila.celdas[nivel.id].descripcion}
              onChange={(e) =>
                opciones.onCambiarCelda(fila.id, nivel.id, {
                  descripcion: e.target.value,
                })
              }
              readOnly={opciones.soloLectura}
              disabled={opciones.bloqueada && !opciones.soloLectura}
              className="instrumento-textarea instrumento-descripcion"
            />
            <CampoPuntaje
              nombre={`score-${fila.id}-${nivel.id}`}
              etiqueta={`Puntaje de la fila ${indice + 1}, nivel ${ni + 1}`}
              titulo="Puntaje"
              valor={fila.celdas[nivel.id].puntaje}
              soloLectura={opciones.soloLectura}
              bloqueado={opciones.bloqueada}
              onCambiar={(valor) =>
                opciones.onCambiarCelda(fila.id, nivel.id, { puntaje: valor })
              }
              validar={(valor) => errorPuntaje(valor, fila)}
            />
          </div>
        </td>
      ))}
    </tr>
  );
}
export default function MatrizRubrica(props: Props) {
  const { niveles, filas, bloqueada, soloLectura } = props;
  const tabla = useAlturaFilas([niveles, filas]);
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const total = sumarMaximos(filas);
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-vista-previa
          onClick={props.onVistaPrevia}
          disabled={bloqueada && !soloLectura}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-slate-600 hover:bg-white disabled:opacity-40"
        >
          <Eye size={16} />
          Vista previa
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-3 py-2 text-xs tabular-nums ${total === 10000 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-500"}`}
            aria-live="polite"
          >
            Total <strong>{formato(total / 100)}</strong> / 100 pts
          </span>
          {!soloLectura && (
            <button
              type="button"
              className="instrumento-agregar"
              disabled={bloqueada}
              onClick={() => props.onInsertarNivel(niveles.length - 1)}
            >
              <Plus size={16} />
              Agregar nivel
            </button>
          )}
        </div>
      </div>
      <DndContext
        sensors={sensores}
        collisionDetection={detectarColision}
        onDragEnd={props.onMover}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Pulsa espacio para tomar el elemento. Usa izquierda o derecha para los niveles, arriba o abajo para las filas y espacio para soltar. Escape cancela.",
          },
        }}
      >
        <div
          className="instrumento-matriz-scroll"
          role="region"
          tabIndex={0}
          aria-label="Matriz de la rúbrica"
        >
          <table
            className="instrumento-matriz"
            ref={tabla}
            style={{
              minWidth: 220 + niveles.length * 230 + (niveles.length + 2) * 8,
            }}
          >
            <caption className="sr-only">
              Aspectos a evaluar por fila y niveles de desempeño por columna
            </caption>
            <colgroup>
              <col style={{ width: 220 }} />
              {niveles.map((n) => (
                <col key={n.id} style={{ width: 230 }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th
                  scope="col"
                  aria-label="Aspectos a evaluar"
                  className="instrumento-fila-fija"
                />
                <SortableContext
                  items={niveles.map((n) => `nivel-${n.id}`)}
                  strategy={horizontalListSortingStrategy}
                >
                  {niveles.map((n, i) => (
                    <Nivel key={n.id} nivel={n} indice={i} opciones={props} />
                  ))}
                </SortableContext>
              </tr>
            </thead>
            <tbody>
              <SortableContext
                items={filas.map((f) => `fila-${f.id}`)}
                strategy={verticalListSortingStrategy}
              >
                {filas.map((f, i) => (
                  <Fila key={f.id} fila={f} indice={i} opciones={props} />
                ))}
              </SortableContext>
            </tbody>
          </table>
        </div>
      </DndContext>
      {!soloLectura && (
        <button
          type="button"
          className="instrumento-agregar mt-3"
          disabled={bloqueada}
          onClick={() => props.onInsertarFila(filas.length - 1)}
        >
          <Plus size={16} />
          Agregar fila
        </button>
      )}
    </div>
  );
}
