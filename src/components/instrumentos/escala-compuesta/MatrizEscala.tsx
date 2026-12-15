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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import useAlturaFilas from "../compartidos/useAlturaFilas";
import OpcionColumna from "./OpcionColumna";
import ItemFila from "./ItemFila";
import type { ItemEscala, OpcionEscala } from "./types";

interface Props {
  items: ItemEscala[];
  opciones: OpcionEscala[];
  bloqueada: boolean;
  soloLectura: boolean;
  onMover: (evento: DragEndEvent) => void;
  onCambiarItem: (id: number, texto: string) => void;
  onInsertarItem: (indice: number) => void;
  onEliminarItem: (id: number) => void;
  onCambiarOpcion: (id: number, texto: string) => void;
  onInsertarOpcion: (indice: number) => void;
  onEliminarOpcion: (id: number) => void;
}

// Las filas solo se ordenan entre filas; las opciones, entre columnas.
const detectarColision: CollisionDetection = (argumentos) =>
  closestCenter({
    ...argumentos,
    droppableContainers: argumentos.droppableContainers.filter(
      (contenedor) =>
        contenedor.data.current?.tipo === argumentos.active.data.current?.tipo,
    ),
  });

export default function MatrizEscala({
  items,
  opciones,
  bloqueada,
  soloLectura,
  onMover,
  onCambiarItem,
  onInsertarItem,
  onEliminarItem,
  onCambiarOpcion,
  onInsertarOpcion,
  onEliminarOpcion,
}: Props) {
  const tabla = useAlturaFilas([items, opciones]);
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span />
        {!soloLectura && (
          <button
            type="button"
            onClick={() => onInsertarOpcion(opciones.length - 1)}
            disabled={bloqueada}
            className="instrumento-agregar"
          >
            <Plus size={16} aria-hidden="true" /> Agregar opción
          </button>
        )}
      </div>
      <DndContext
        sensors={sensores}
        collisionDetection={detectarColision}
        onDragEnd={onMover}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Pulsa espacio para tomar el elemento. Mueve las opciones con las flechas izquierda y derecha, y los ítems con arriba y abajo. Pulsa espacio para soltar o Escape para cancelar.",
          },
        }}
      >
        <div
          role="region"
          aria-label="Matriz de escala compuesta"
          tabIndex={0}
          className="instrumento-matriz-scroll outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          <table
            ref={tabla}
            className="instrumento-matriz"
            style={{
              minWidth: `${260 + opciones.length * 190 + (opciones.length + 2) * 8}px`,
            }}
          >
            <caption className="sr-only">
              Configuración de ítems y opciones compartidas
            </caption>
            <colgroup>
              <col style={{ width: 260 }} />
              {opciones.map((opcion) => (
                <col key={opcion.id} style={{ width: 190 }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="instrumento-fila-fija align-bottom! px-3! pb-3! text-sm text-slate-500"
                >
                  Indicador
                </th>
                <SortableContext
                  items={opciones.map((opcion) => `opcion-${opcion.id}`)}
                  strategy={horizontalListSortingStrategy}
                >
                  {opciones.map((opcion, indice) => (
                    <OpcionColumna
                      key={opcion.id}
                      opcion={opcion}
                      bloqueada={bloqueada}
                      soloLectura={soloLectura}
                      puedeEliminar={opciones.length > 2}
                      onCambiar={(texto) => onCambiarOpcion(opcion.id, texto)}
                      onInsertar={() => onInsertarOpcion(indice)}
                      onEliminar={() => onEliminarOpcion(opcion.id)}
                    />
                  ))}
                </SortableContext>
              </tr>
            </thead>
            <tbody>
              <SortableContext
                items={items.map((item) => `item-${item.id}`)}
                strategy={verticalListSortingStrategy}
              >
                {items.map((item, indice) => (
                  <ItemFila
                    key={item.id}
                    item={item}
                    opciones={opciones}
                    bloqueada={bloqueada}
                    soloLectura={soloLectura}
                    puedeEliminar={items.length > 2}
                    onCambiar={(texto) => onCambiarItem(item.id, texto)}
                    onInsertar={() => onInsertarItem(indice)}
                    onEliminar={() => onEliminarItem(item.id)}
                  />
                ))}
              </SortableContext>
            </tbody>
          </table>
        </div>
      </DndContext>
      {!soloLectura && (
        <button
          type="button"
          onClick={() => onInsertarItem(items.length - 1)}
          disabled={bloqueada}
          className="instrumento-agregar mt-3"
        >
          <Plus size={16} aria-hidden="true" /> Agregar ítem
        </button>
      )}
    </div>
  );
}
