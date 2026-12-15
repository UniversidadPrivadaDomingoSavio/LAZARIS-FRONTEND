import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import ControlesElemento from "../compartidos/ControlesElemento";
import CampoTexto from "../compartidos/CampoTexto";
import type { ItemEscala, OpcionEscala } from "./types";

interface Props {
  item: ItemEscala;
  opciones: OpcionEscala[];
  bloqueada: boolean;
  soloLectura: boolean;
  puedeEliminar: boolean;
  onCambiar: (texto: string) => void;
  onInsertar: () => void;
  onEliminar: () => void;
}
export default function ItemFila({
  item,
  opciones,
  bloqueada,
  soloLectura,
  puedeEliminar,
  onCambiar,
  onInsertar,
  onEliminar,
}: Props) {
  const arrastre = useSortable({
    id: `item-${item.id}`,
    data: { tipo: "item" },
    disabled: bloqueada,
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
            <span className="instrumento-indice">{item.orden}.</span>
            {!soloLectura && (
              <ControlesElemento
                etiqueta={`ítem ${item.orden}`}
                etiquetaInsertar={`Insertar ítem debajo del ${item.orden}`}
                arrastre={arrastre}
                bloqueado={bloqueada}
                puedeEliminar={puedeEliminar}
                onInsertar={onInsertar}
                onEliminar={onEliminar}
              />
            )}
          </div>
          <CampoTexto
            aria-label={`Indicador del ítem ${item.orden}`}
            name={`item-${item.id}`}
            value={item.indicador}
            onChange={(event) => onCambiar(event.target.value)}
            required
            rows={2}
            readOnly={soloLectura}
            disabled={bloqueada && !soloLectura}
            className="instrumento-textarea instrumento-encabezado"
            maxAltura={190}
          />
        </div>
      </th>
      {opciones.map((opcion) => (
        <td key={opcion.id}>
          <div className="instrumento-tarjeta">
            <div className="instrumento-muestra">
              <span aria-hidden="true" className="instrumento-circulo" />
            </div>
          </div>
        </td>
      ))}
    </tr>
  );
}
