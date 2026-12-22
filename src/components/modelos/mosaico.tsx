import type { Nodo, AccionesMapa, Id, Colocar, Cerrar, Origen } from "./types";
import type { Modifier, DragStartEvent, DragEndEvent } from "@dnd-kit/core";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import {
  Eye,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  GripVertical,
  Link2Off,
  ListTree,
  Network,
  Plus,
  Settings2,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { buscar, niveles, nombre, textoNodo, pct, num } from "./modelo";
import { hermanos, destinoFila } from "./jerarquia";
import { Icono, Modal, Botones, Campo, aviso } from "./comunes";
import { SelectorPadre } from "./seleccion";
import { tipos } from "./instrumentos";

type PropsMosaico = {
  nodes: Nodo[];
  sel: Id;
  acciones: AccionesMapa;
  colocar: Colocar;
  info: { id: Id } | null;
  plegados: Set<string>;
  setPlegados: React.Dispatch<React.SetStateAction<Set<string>>>;
  herramientas: React.ReactNode;
};
type Contexto = {
  getRows: (id: Id) => Nodo[];
  plegados: Set<string>;
  plegar: (id: string) => void;
  seleccionado: Id;
  acciones: AccionesMapa;
  drag: Origen | null;
  objetivo: ReturnType<typeof destinoFila> | null;
};

const vistas = [
  { id: "diagrama", titulo: "Diagrama", icon: Network },
  { id: "mosaico", titulo: "Mosaico", icon: ListTree },
  { id: "previa", titulo: "Vista previa", icon: Eye },
];
export function Pestanas({ vista, ir }: { vista: string; ir: (v: string) => void }) {
  function teclado(e: React.KeyboardEvent) {
    const key = e.key;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    e.preventDefault();
    const i = vistas.findIndex((v) => v.id === vista);
    const paso = key === "ArrowRight" ? 1 : -1;
    const id =
      vistas[
        key === "Home"
          ? 0
          : key === "End"
            ? vistas.length - 1
            : (i + paso + vistas.length) % vistas.length
      ].id;
    ir(id);
    document.getElementById("tab-" + id)?.focus();
  }
  return (
    <div className="model-tabs" role="tablist" aria-label="Vista del modelo" onKeyDown={teclado}>
      {vistas.map(({ id, titulo, icon: I }) => (
        <button
          type="button"
          key={id}
          role="tab"
          aria-selected={vista === id}
          aria-controls={"vista-" + id}
          id={"tab-" + id}
          tabIndex={vista === id ? 0 : -1}
          onClick={() => ir(id)}
        >
          <I size={16} aria-hidden />
          {titulo}
        </button>
      ))}
    </div>
  );
}

export function MoverElemento({
  nodes,
  n,
  cerrar,
  colocar,
}: {
  nodes: Nodo[];
  n: Nodo;
  cerrar: Cerrar;
  colocar: Colocar;
}) {
  const k = n.data.nivel;
  const [padre, cambiar] = useState(n.data.padre);
  const [pos, poner] = useState(hermanos(nodes, k, padre).indexOf(n));
  const otros = hermanos(nodes, k, padre).filter((x) => x.id !== n.id);
  function mover(e: React.FormEvent) {
    e.preventDefault();
    const referencia = otros[pos]?.id ?? otros[otros.length - 1]?.id;
    if (padre !== n.data.padre || pos !== hermanos(nodes, k, padre).indexOf(n))
      colocar({ id: n.id, k }, { padre, referencia, antes: pos < otros.length });
    cerrar();
  }
  return (
    <Modal title={"Mover " + niveles[k].titulo.toLowerCase()} onClose={cerrar}>
      <form onSubmit={mover}>
        <div className="form-fields">
          <strong className="full moving-name">{nombre(n)}</strong>
          {!!k && (
            <SelectorPadre
              nodes={nodes}
              k={k}
              id={n.id}
              padre={padre}
              cambiar={(p) => {
                cambiar(p);
                poner(hermanos(nodes, k, p).filter((x) => x.id !== n.id).length);
              }}
            />
          )}
          <Campo full label="Posición">
            <select value={pos} onChange={(e) => poner(Number(e.target.value))}>
              <option value={0}>Al inicio</option>
              {otros.map((o, i) => (
                <option key={o.id} value={i + 1}>
                  Después de {nombre(o)}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <Botones cancel={cerrar} label="Mover" />
      </form>
    </Modal>
  );
}

function Pieza({ k, add }: { k: number; add: AccionesMapa["add"] }) {
  const { clase, titulo, icon: I } = niveles[k];
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: "alta-" + k,
    data: { k },
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      aria-label={"Añadir " + titulo.toLowerCase()}
      title={"Arrastra o pulsa para añadir " + titulo.toLowerCase()}
      className={"piece " + clase + (isDragging ? " picked" : "")}
      onClick={() => add(k)}
    >
      <span>
        <I size={17} />
      </span>
      {titulo}
      <GripVertical size={15} aria-hidden />
    </button>
  );
}

function Metas({ d }: { d: Nodo["data"] }) {
  return (
    <span className="tile-goals">
      <span title="Meta individual" aria-label="Meta individual">
        <UserRound size={14} />
        <span>Ind.</span>
        <b>{d.individual == null ? "—" : num(d.individual)}</b>
      </span>
      <span title="Meta global" aria-label="Meta global">
        <UsersRound size={14} />
        <span>Global</span>
        <b>{d.global == null ? "—" : num(d.global)}</b>
      </span>
    </span>
  );
}

function Fila({ n, ctx }: { n: Nodo; ctx: Contexto }) {
  const { id, data: d } = n,
    k = d.nivel,
    meta = niveles[k],
    text = nombre(n);
  const { getRows, plegados, plegar, seleccionado, acciones, drag, objetivo } = ctx;
  const ramas = getRows(id);
  const abierta = !plegados.has(id);
  const alertas = acciones.alertas.get(id),
    vacia = !textoNodo(d);
  const tipo = k === 3 ? tipos[d.tipo ?? -1] : null;
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: "mover-" + id,
    data: { id, k },
  });
  const { setNodeRef: destino, isOver } = useDroppable({ id, data: { id } });
  const objetivoActual = isOver && drag && objetivo && !objetivo.ignorar ? objetivo : null;
  const guia = objetivoActual
    ? objetivoActual.error
      ? " forbidden"
      : objetivoActual.referencia
        ? objetivoActual.antes
          ? " before"
          : " after"
        : " attach"
    : "";
  const marcar = drag && k === drag.k - 1 && (k !== 2 || !ramas.length) && !isOver;
  const expandir = () => plegar(id);
  return (
    <li className={"branch " + meta.clase + (isDragging ? " moving" : "")}>
      <div className={"tile-target" + guia} ref={destino}>
        <div
          className={"tile" + (seleccionado === id ? " active" : "") + (marcar ? " eligible" : "")}
          data-fila={id}
        >
          <div className="tile-key">
            {k < 3 &&
              (ramas.length ? (
                <button
                  type="button"
                  className="tile-fold"
                  aria-expanded={abierta}
                  aria-label={(abierta ? "Contraer " : "Expandir ") + text}
                  onClick={expandir}
                >
                  <ChevronDown size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="tile-fold add-to-row"
                  title={"Añadir " + niveles[k + 1].titulo.toLowerCase()}
                  aria-label={"Añadir " + niveles[k + 1].titulo.toLowerCase() + " a " + text}
                  onClick={() => acciones.add(k + 1, id)}
                >
                  <Plus size={15} />
                </button>
              ))}
            <button
              className="tile-level"
              type="button"
              onClick={() => acciones.activar(id)}
              onDoubleClick={() => acciones.edit(id)}
            >
              {k !== 2 && (
                <b className="tile-weight" title="Ponderación">
                  {pct(d.peso)}
                </b>
              )}
              <span className="tile-kind">
                <meta.icon size={15} aria-hidden />
                {meta.titulo}
              </span>
            </button>
          </div>
          <button
            className="tile-center"
            type="button"
            onClick={() => acciones.activar(id)}
            onDoubleClick={() => acciones.edit(id)}
            aria-pressed={seleccionado === id}
            aria-label={"Seleccionar " + text}
            title={vacia ? text + " · Sin configurar" : text}
          >
            <span className="tile-text">
              <strong className={vacia ? "blank" : ""}>{vacia ? "Sin configurar" : text}</strong>
              {tipo && (
                <span className="tile-type">
                  <tipo.icon size={13} />
                  {tipo.nombre}
                </span>
              )}
            </span>
            {k === 2 && <Metas d={d} />}
            {k === 3 && d.rol && (
              <span className="tile-role">
                <UserRound size={14} />
                {d.rol}
              </span>
            )}
          </button>
          <div className="tile-tools">
            {alertas && (
              <button
                type="button"
                className="node-alert"
                title={alertas.map((a) => a.detalle).join("\n")}
                aria-label={"Revisar " + text}
                onClick={() => acciones.verControl({ id })}
              >
                <CircleAlert size={16} />
              </button>
            )}
            <button
              ref={setNodeRef}
              type="button"
              {...attributes}
              {...listeners}
              className="icon-act tile-drag"
              title="Arrastra o pulsa para mover"
              aria-label={"Mover " + text}
              onClick={() => acciones.mover(id)}
            >
              <GripVertical size={16} />
            </button>
            <Icono icon={Settings2} size={16} label={"Editar " + text} fn={() => acciones.edit(id)} />
            <Icono
              icon={Trash2}
              size={16}
              label={"Eliminar " + text}
              extra="delete"
              fn={() => acciones.eliminar(id)}
            />
          </div>
        </div>
      </div>
      {abierta && ramas.length > 0 && (
        <ul className="branches" aria-label={"Elementos de " + text}>
          {ramas.map((child) => (
            <Fila key={child.id} n={child} ctx={ctx} />
          ))}
        </ul>
      )}
    </li>
  );
}

function ZonaLibre({
  vacio,
  drag,
  add,
}: {
  vacio: boolean;
  drag: Origen | null;
  add: AccionesMapa["add"];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "destino-libre" });
  let texto = "Soltar sin vincular";
  if (drag?.k === 0) texto = drag.id ? "Mover al final" : "Añadir dimensión";
  return (
    <div
      ref={setNodeRef}
      className={
        "tile-free" + (vacio ? " empty" : "") + (isOver ? " over" : "") + (drag ? " dragging" : "")
      }
    >
      {drag ? (
        <span>
          {drag.k === 0 ? <Plus size={18} /> : <Link2Off size={16} />}
          {texto}
        </span>
      ) : vacio ? (
        <div className="board-empty">
          <div>
            <ListTree size={28} />
          </div>
          <button type="button" onClick={() => add(0)}>
            <Plus size={16} />
            Añadir dimensión
          </button>
          <p>O arrastra un elemento al mosaico.</p>
        </div>
      ) : null}
    </div>
  );
}

// El cursor señala el destino incluso si se toma una fila ancha por el extremo derecho.
const juntoAlPuntero: Modifier = ({ activatorEvent: e, activeNodeRect: r, transform: t }) =>
  e instanceof MouseEvent && r
    ? { ...t, x: t.x + e.clientX - r.left + 10, y: t.y + e.clientY - r.top + 10 }
    : t;
const sensores = { activationConstraint: { distance: 6 } };
const accesibilidad = {
  screenReaderInstructions: { draggable: "Pulsa para añadir o mover un elemento." },
  announcements: {
    onDragStart: ({ active }: DragStartEvent) =>
      "Moviendo " + niveles[active.data.current!.k].titulo.toLowerCase(),
    onDragOver: () => undefined,
    onDragEnd: () => "Movimiento finalizado",
    onDragCancel: () => "Movimiento cancelado",
  },
};
export function Mosaico({
  nodes,
  sel,
  acciones,
  colocar,
  info,
  plegados,
  setPlegados,
  herramientas,
}: PropsMosaico) {
  const dom = useRef<HTMLDivElement>(null);
  const sensor = useSensors(useSensor(PointerSensor, sensores));
  const [drag, setDrag] = useState<Origen | null>(null),
    [sobre, apuntar] = useState<Id>(null);
  const grupo = useMemo(() => {
    const ids = new Set(nodes.map((n) => n.id)),
      map = new Map<Id, Nodo[]>();
    for (const n of nodes) {
      const id =
        n.data.nivel === 0 ? null : n.data.padre && ids.has(n.data.padre) ? n.data.padre : "sueltos";
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(n);
    }
    return map;
  }, [nodes]);
  const getRows = (id: Id) => grupo.get(id) || [];
  const raices = getRows(null),
    sueltos = getRows("sueltos");
  function plegar(id: string) {
    setPlegados((old) => {
      const r = new Set(old);
      if (r.has(id)) r.delete(id);
      else r.add(id);
      return r;
    });
  }
  // Se revela también la ruta al navegar desde Propiedades o Control.
  useLayoutEffect(() => {
    const id = info?.id;
    if (!id) return;
    let p = buscar(nodes, id)?.data.padre;
    const visibles = new Set(plegados);
    while (p) {
      visibles.delete(p);
      p = buscar(nodes, p)?.data.padre;
    }
    if (visibles.size !== plegados.size) setPlegados(visibles);
    const timer = requestAnimationFrame(() => {
      const el = [...(dom.current?.querySelectorAll<HTMLElement>("[data-fila]") || [])].find(
        (x) => x.dataset.fila === id,
      );
      if (el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => cancelAnimationFrame(timer);
  }, [info]);
  const objetivo = drag && sobre ? destinoFila(nodes, drag, buscar(nodes, sobre)) : null;
  function terminar({ active, over }: DragEndEvent) {
    const origen = active.data.current as Origen | undefined;
    setDrag(null);
    apuntar(null);
    if (!over || !origen) return;
    const destino = destinoFila(nodes, origen, buscar(nodes, String(over.id)));
    if (destino.error) return aviso(destino.error, "Vínculo no permitido");
    if (!destino.ignorar) colocar(origen, { ...destino, padre: destino.padre ?? null });
  }
  const ctx = { getRows, plegados, plegar, seleccionado: sel, acciones, drag, objetivo };
  const tipo = drag && niveles[drag.k];
  const todos = nodes.filter((n) => getRows(n.id).length);
  return (
    <DndContext
      sensors={sensor}
      collisionDetection={pointerWithin}
      accessibility={accesibilidad}
      onDragStart={({ active }) => setDrag(active.data.current as Origen)}
      onDragOver={({ over }) => apuntar(over ? String(over.id) : null)}
      onDragCancel={() => {
        setDrag(null);
        apuntar(null);
      }}
      onDragEnd={terminar}
    >
      <div className="mosaic-space">
        <div className="tools-flow floating tree-tools">
          <Icono
            icon={ChevronsUpDown}
            label="Expandir todo"
            disabled={!todos.some((n) => plegados.has(n.id))}
            fn={() => setPlegados(new Set())}
          />
          <Icono
            icon={ChevronsDownUp}
            label="Contraer todo"
            disabled={!todos.some((n) => !plegados.has(n.id))}
            fn={() => setPlegados(new Set(todos.map((n) => n.id)))}
          />
          <i />
          {herramientas}
        </div>
        <div className="tile-scroll" ref={dom}>
          <ul className="mosaic-tree" aria-label="Dimensiones">
            {raices.map((n) => (
              <Fila key={n.id} n={n} ctx={ctx} />
            ))}
          </ul>
          {sueltos.length > 0 && (
            <section className="tile-orphans">
              <h3>
                <Link2Off size={15} />
                Sin vincular
              </h3>
              <ul className="mosaic-tree">
                {sueltos.map((n) => (
                  <Fila key={n.id} n={n} ctx={ctx} />
                ))}
              </ul>
            </section>
          )}
          <ZonaLibre vacio={!nodes.length} drag={drag} add={acciones.add} />
        </div>
      </div>
      <aside className="pieces floating" aria-label="Añadir elementos">
        <h2>Añadir</h2>
        {niveles.map((_, k) => (
          <Pieza key={k} k={k} add={acciones.add} />
        ))}
      </aside>
      <DragOverlay dropAnimation={null} modifiers={[juntoAlPuntero]} zIndex={60}>
        {drag && tipo && (
          <div className={"tile-ghost " + tipo.clase}>
            <tipo.icon size={16} />
            <span>{drag.id ? nombre(buscar(nodes, drag.id)!) : tipo.titulo}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
