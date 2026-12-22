import { createContext, useContext, useMemo, useRef, useCallback } from "react";
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  MarkerType,
  useReactFlow,
  applyNodeChanges,
  useViewport,
} from "@xyflow/react";
import type { Connection, NodeChange, NodeProps } from "@xyflow/react";
import {
  Settings2,
  Trash2,
  Plus,
  Minus,
  Undo2,
  Redo2,
  Scan,
  Network,
  Maximize,
  Minimize,
  CircleAlert,
  GripVertical,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Icono, aviso } from "./comunes";
import type { Nodo, Id, AccionesMapa, Cerrar } from "./types";
import { tipos } from "./instrumentos";
import { nombre, niveles, textoNodo, num, pct, limpio, ordenar, buscar, W, H } from "./modelo";
import { ordenVisual } from "./jerarquia";

const Acciones = createContext<AccionesMapa | null>(null);
function Bloque({ id, data, selected }: NodeProps<Nodo>) {
  const { edit, eliminar, alertas, verControl } = useContext(Acciones)!;
  const k = data.nivel,
    t = niveles[k],
    text = nombre({ data }),
    vacio = !textoNodo(data);
  const avisos = alertas.get(id),
    tipo = k === 3 ? tipos[data.tipo ?? -1] : null;
  const ayuda = avisos?.map((x) => x.titulo + " · " + x.detalle).join("\n");
  return (
    <div
      className={"block-node " + t.clase + (selected ? " chosen" : "")}
      onDoubleClick={(e) => {
        e.stopPropagation();
        edit(id);
      }}
    >
      {k > 0 && <Handle type="target" position={Position.Left} aria-label="Entrada" title="Entrada" />}
      <div className="node-title">
        <t.icon size={17} />
        <strong>{vacio ? text : t.titulo}</strong>
        {avisos && (
          <button
            type="button"
            className="node-alert nodrag nopan"
            aria-label={"Revisar " + text}
            title={ayuda}
            onClick={(e) => {
              e.stopPropagation();
              verControl({ id });
            }}
          >
            <CircleAlert size={17} aria-hidden />
          </button>
        )}
        <Icono
          icon={Settings2}
          size={16}
          label={"Editar " + text}
          extra="nodrag nopan"
          fn={(e) => {
            e.stopPropagation();
            edit(id);
          }}
        />
        <Icono
          icon={Trash2}
          size={15}
          label={"Eliminar " + text}
          extra="nodrag nopan delete"
          fn={(e) => {
            e.stopPropagation();
            eliminar(id);
          }}
        />
      </div>
      <div className="node-desc" title={text}>
        {tipo && (
          <span className="node-type">
            <tipo.icon size={13} />
            {tipo.nombre}
          </span>
        )}
        <strong className={vacio ? "empty-node" : ""}>{vacio ? "Sin configurar" : text}</strong>
      </div>
      <div className="node-foot">
        {k === 2 ? (
          <>
            <span title="Meta individual">
              <UserRound size={14} />
              Ind. <b>{data.individual == null ? "—" : num(data.individual)}</b>
            </span>
            <span title="Meta global">
              <UsersRound size={14} />
              Global <b>{data.global == null ? "—" : num(data.global)}</b>
            </span>
          </>
        ) : (
          <>
            <span>
              {k === 3 && data.rol ? (
                <>
                  <UserRound size={14} />
                  {data.rol}
                </>
              ) : (
                "Ponderación"
              )}
            </span>
            <b>{pct(data.peso)}</b>
          </>
        )}
      </div>
      {k < 3 && (
        <Handle
          type="source"
          position={Position.Right}
          aria-label="Salida"
          title="Arrastra al siguiente nivel"
        />
      )}
    </div>
  );
}
const nodeTypes = { bloque: Bloque };
export const reducir = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 265);
export function AccionesVista({
  undo,
  redo,
  canUndo,
  canRedo,
  full,
  toggle,
}: {
  undo: Cerrar;
  redo: Cerrar;
  canUndo: boolean;
  canRedo: boolean;
  full: boolean;
  toggle: Cerrar;
}) {
  return (
    <>
      <Icono icon={Undo2} label="Deshacer" disabled={!canUndo} fn={undo} />
      <Icono icon={Redo2} label="Rehacer" disabled={!canRedo} fn={redo} />
      <i className="on-tablet" />
      <Icono
        icon={full ? Minimize : Maximize}
        label={full ? "Salir de pantalla completa" : "Ampliar espacio de trabajo"}
        fn={toggle}
        extra="on-tablet"
      />
    </>
  );
}
function Herramientas({
  fit,
  orden,
  children,
}: {
  fit: Cerrar;
  orden: Cerrar;
  children: React.ReactNode;
}) {
  const { zoom } = useViewport();
  const flow = useReactFlow();
  return (
    <div className="tools-flow floating">
      <Icono icon={Minus} label="Alejar" fn={() => flow.zoomOut({ duration: reducir() })} />
      <button
        className="zoomnum"
        title="Zoom al 100 %"
        onClick={() => flow.zoomTo(1, { duration: reducir() })}
      >
        {Math.round(zoom * 100)}%
      </button>
      <Icono icon={Plus} label="Acercar" fn={() => flow.zoomIn({ duration: reducir() })} />
      <i />
      <Icono icon={Scan} label="Ajustar a la pantalla" fn={fit} />
      <Icono icon={Network} label="Organizar diagrama" fn={orden} />
      <i />
      {children}
    </div>
  );
}

interface Props {
  contexto: AccionesMapa;
  nodes: Nodo[];
  sel: Id;
  vista: string;
  box: React.RefObject<HTMLDivElement>;
  live: React.MutableRefObject<Nodo[]>;
  setNodes: React.Dispatch<React.SetStateAction<Nodo[]>>;
  elegir: (id: Id) => void;
  commit: (lista: Nodo[], antes?: Nodo[]) => void;
  fit: (lista?: Nodo[], anim?: boolean, modo?: string, id?: Id) => void;
  ajustar: Cerrar;
  conectar: (c: Connection) => void;
  desvincular: (n?: Nodo) => void;
  deseleccionar: Cerrar;
  comunes: React.ReactNode;
}
export function Lienzo({
  contexto,
  nodes,
  sel,
  vista,
  box,
  live,
  setNodes,
  elegir,
  commit,
  fit,
  ajustar,
  conectar,
  desvincular,
  deseleccionar,
  comunes,
}: Props) {
  const { add, activar } = contexto;
  const flow = useReactFlow<Nodo>();
  const drag = useRef<Nodo[] | null>(null);
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const val = e.dataTransfer.getData("application/lazaris");
    if (!/^[0-3]$/.test(val)) return;
    const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    add(+val, null, { x: Math.round(p.x - W / 2), y: Math.round(p.y - H / 2) });
  }
  const edges = useMemo(
    () =>
      nodes
        .filter((n) => n.data.padre)
        .map((n) => {
          const { padre } = n.data,
            hit = sel === n.id || sel === padre,
            stroke = hit ? "#6094df" : "#8a9db7";
          return {
            id: "e-" + n.id,
            source: padre!,
            target: n.id,
            type: "default",
            style: { stroke, strokeWidth: hit ? 2.4 : 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 16, height: 16 },
            interactionWidth: 22,
            ariaLabel: "Vínculo con " + nombre(n),
          };
        }),
    [nodes, sel],
  );
  const visuales = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        selected: sel === n.id,
        ariaLabel: niveles[n.data.nivel].titulo + " · " + nombre(n),
      })),
    [nodes, sel],
  );
  const cambios = useCallback((ch: NodeChange<Nodo>[]) => {
    const utiles = ch.filter((c) => c.type === "position" || c.type === "dimensions");
    if (utiles.length) setNodes((arr) => applyNodeChanges(utiles, arr));
  }, []);
  function iniciarDrag(_: unknown, n: Nodo) {
    drag.current = limpio(live.current);
    elegir(n.id);
  }
  function finalizarDrag(_: unknown, n: Nodo) {
    const before = drag.current;
    drag.current = null;
    if (!before) return;
    const post = live.current.map((x) =>
      x.id === n.id ? { ...x, position: n.position, dragging: false } : x,
    );
    if (JSON.stringify(before) !== JSON.stringify(limpio(post))) commit(ordenVisual(post, n.id), before);
  }
  function ordenarTodo() {
    const nuevo = ordenar(nodes);
    if (JSON.stringify(limpio(nodes)) !== JSON.stringify(limpio(nuevo))) commit(nuevo);
    ajustar();
  }
  return (
    <div
      className="board"
      id="vista-diagrama"
      role="tabpanel"
      aria-labelledby="tab-diagrama"
      aria-hidden={vista !== "diagrama"}
      {...(vista !== "diagrama" ? { inert: "" } : {})}
      ref={box}
      onDrop={onDrop}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
    >
      <Acciones.Provider value={contexto}>
        <ReactFlow<Nodo>
          nodes={visuales}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={cambios}
          onConnect={conectar}
          onNodeDragStart={iniciarDrag}
          onNodeDragStop={finalizarDrag}
          onNodeClick={(_, n) => activar(n.id)}
          onPaneClick={deseleccionar}
          onEdgeClick={(_, edge) => desvincular(buscar(nodes, edge.target))}
          onInit={() => fit(live.current, false, "lectura")}
          onConnectEnd={(_, state) => {
            if (state.fromNode && state.toNode && state.isValid === false)
              aviso(
                "Une la salida derecha con la entrada izquierda del nivel siguiente.",
                "Vínculo no permitido",
              );
          }}
          connectionRadius={26}
          minZoom={0.16}
          maxZoom={2}
          zoomOnDoubleClick={false}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          nodesFocusable={true}
          disableKeyboardA11y
          edgesFocusable={false}
          selectionKeyCode={null}
          panOnDrag={true}
          attributionPosition="bottom-right"
          connectionLineStyle={{ stroke: "#2563eb", strokeWidth: 2 }}
          aria-label="Diagrama del modelo"
        >
          <Background gap={21} size={1.15} color="#cbd7e9" />
        </ReactFlow>
      </Acciones.Provider>
      {vista === "diagrama" && !nodes.length && (
        <div className="board-empty">
          <div>
            <Network size={29} />
          </div>
          <button aria-label="Comenzar con una dimensión" onClick={() => add(0)}>
            <Plus size={16} />
            Añadir dimensión
          </button>
          <p>O arrastra un elemento al diagrama.</p>
        </div>
      )}
      {vista === "diagrama" && (
        <>
          <Herramientas fit={() => fit()} orden={ordenarTodo}>
            {comunes}
          </Herramientas>
          <div className="dock floating" aria-label="Añadir elementos">
            {niveles.map(({ titulo, icon: I, clase }, i) => (
              <button
                key={i}
                aria-label={"Añadir " + titulo.toLowerCase()}
                className={"dock-item " + clase}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/lazaris", String(i));
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => add(i)}
                title={"Arrastra o haz clic para añadir " + titulo.toLowerCase()}
              >
                <span>
                  <I size={18} />
                </span>
                {titulo}
                <GripVertical size={14} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
