import type {
  Modelo,
  Facultad,
  DatosModelo,
  Nodo,
  AccionesMapa,
  Id,
  Origen,
  Destino,
  Filtro,
  Accion,
  Cerrar,
} from "./types";
import type { Connection, XYPosition } from "@xyflow/react";
import type { Usuario } from "../../auth/sesion";
import type { Operacion } from "../../services/modelos";
import { useState, useRef, useMemo, useEffect } from "react";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import {
  ArrowLeft,
  LockKeyhole,
  Settings,
  Trash2,
  Save,
  FilePenLine,
  ChevronRight,
  CircleAlert,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { alerta } from "../ui/alertas";
import {
  limpio,
  niveles,
  nombre,
  buscar,
  hijos,
  nivel,
  crearVacio,
  errorEnlace,
  revisar,
  reemplazar,
  libre,
  W,
  H,
} from "./modelo";
import { AccionesVista, Lienzo, reducir } from "./lienzo";
import { aviso, exito, confirmar, Icono, Basics } from "./comunes";
import { EditarNodo } from "./formularios";
import { Panel } from "./panel";
import { Control, Informe } from "./control";
import { recuperar, registrar } from "./temporal";
import { usePrueba } from "./prueba";
import { CabeceraPrueba, VistaModelo } from "./vistaModelo";
import { Mosaico, MoverElemento, Pestanas } from "./mosaico";
import { actualizarMapa, insertar, ordenVisual } from "./jerarquia";

interface Props {
  m: Modelo;
  usuario: Usuario;
  facultades: Facultad[];
  volver: Cerrar;
  datos: (nuevos: DatosModelo) => Promise<boolean>;
  eliminarModelo: (m: Modelo) => void;
  guardar: (modo: Operacion, nodos?: Nodo[]) => Promise<boolean>;
  vistaInicial: string;
}
type Simple = Pick<Props, "m" | "volver">;

function Estudio({
  m,
  volver,
  datos,
  eliminarModelo,
  guardar,
  usuario,
  facultades,
  vistaInicial = "diagrama",
}: Props) {
  const init = () => recuperar(usuario.id, m) ?? m.borrador ?? m.config ?? [];
  const [nodes, setNodes] = useState(init);
  const [sel, elegir] = useState<Id>(() => nodes[0]?.id ?? null);
  const [vista, cambiarVista] = useState(vistaInicial);
  const previa = vista === "previa";
  const ultimaEdicion = useRef("diagrama");
  const mosaico = vista === "mosaico";
  const [plegados, setPlegados] = useState(() => new Set<string>());
  const [info, revelar] = useState<{ id: Id } | null>(null);
  const recalcular = useRef(false);
  const [panel, mostrar] = useState(false);
  const [amplio, ampliar] = useState(false);
  const [editado, editar] = useState<Nodo | null>(null);
  const [modal, abrir] = useState("");
  const [filtro, filtrar] = useState<Filtro>({});
  function verControl(filtro: Filtro = {}) {
    filtrar(filtro);
    abrir("revisar");
  }
  const [status, estado] = useState(() =>
    recuperar(usuario.id, m) ? "temporal" : m.borrador ? "borrador" : m.config ? "guardado" : "nuevo",
  );
  const [prev, setPrev] = useState<Nodo[][]>([]),
    [next, setNext] = useState<Nodo[][]>([]);
  const flow = useReactFlow<Nodo>(),
    box = useRef<HTMLDivElement>(null);
  const live = useRef(nodes);
  live.current = nodes;
  const control = useMemo(() => revisar(nodes), [nodes]);
  const prueba = usePrueba(previa ? nodes : null, control);
  function revisarModelo() {
    cambiarTab(ultimaEdicion.current);
    verControl();
  }
  const mobile = () => window.innerWidth < 1024;
  // El lienzo sigue por debajo de la ficha. Encuadrar solo en la zona libre.
  function areaLibre() {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    const ficha = box.current!.parentElement!.querySelector<HTMLElement>(
      ".prop-panel[aria-hidden=false]",
    );
    const width = ficha && !mobile() ? ficha.getBoundingClientRect().left - rect.left : rect.width;
    return { width, height: rect.height };
  }
  function fit(list = live.current, anim = true, modo = "general", id?: Id) {
    const rect = areaLibre();
    if (!rect || !list.length) return;
    const x = Math.min(...list.map((n) => n.position.x)),
      y = Math.min(...list.map((n) => n.position.y));
    const w = Math.max(...list.map((n) => n.position.x)) + W - x,
      h = Math.max(...list.map((n) => n.position.y)) + H - y;
    if (modo === "lectura" && rect.width < 670 && mobile()) {
      const n = buscar(list, id) || list.find((x) => x.data.nivel === 0) || list[0];
      const z = Math.max(0.8, Math.min(0.94, rect.width / 465, (rect.height - 174) / h));
      const left = n.data.nivel === 0 ? 22 : (rect.width - W * z) / 2;
      const centro = h * z <= rect.height - 174 ? y + h / 2 : n.position.y + H / 2;
      flow.setViewport(
        { x: left - n.position.x * z, y: rect.height / 2 - 12 - centro * z, zoom: z },
        { duration: anim ? reducir() : 0 },
      );
      return;
    }
    let z = Math.min(1.08, (rect.width - 46) / w, (rect.height - 174) / h);
    let cx = rect.width / 2,
      cy = rect.height / 2 - 6;
    // Encuadrar por encima del control o a su izquierda según dónde se lea mejor.
    const control = box.current!.parentElement!.querySelector<HTMLElement>(".checklist");
    if (control?.offsetWidth && control.offsetLeft < rect.width) {
      const derecha = control.offsetLeft - 16,
        abajo = control.offsetTop - 14;
      if (cx + (w * z) / 2 > derecha && cy + (h * z) / 2 > abajo) {
        const aLaIzquierda = (derecha - 20) / w,
          arriba = (abajo - 78) / h;
        z = Math.min(z, Math.max(aLaIzquierda, arriba));
        if (aLaIzquierda >= arriba) cx = derecha - (w * z) / 2;
        else cy = abajo - (h * z) / 2;
      }
    }
    z = Math.max(0.16, z);
    flow.setViewport(
      { x: cx - (x + w / 2) * z, y: cy - (y + h / 2) * z, zoom: z },
      { duration: anim ? reducir() : 0 },
    );
  }
  const ajustar = () => requestAnimationFrame(() => fit());
  function cambiarTab(v: string) {
    if (v === vista) return;
    if (v !== "previa") ultimaEdicion.current = v;
    cambiarVista(v);
    if (mobile()) mostrar(false);
    if (v === "mosaico") revelar({ id: sel });
    if (v === "diagrama" && (recalcular.current || previa)) {
      recalcular.current = false;
      requestAnimationFrame(() => fit(live.current, false, "lectura", sel));
    }
  }
  useEffect(() => {
    if (!mobile()) ajustar();
  }, [panel]);
  useEffect(() => {
    const mq = matchMedia("(min-width:1024px)");
    const change = () => mostrar(false);
    mq.addEventListener("change", change);
    let id: ReturnType<typeof setTimeout>;
    const resize = new ResizeObserver(() => {
      clearTimeout(id);
      id = setTimeout(() => fit(live.current, false, "lectura"), 120);
    });
    resize.observe(box.current!);
    return () => {
      clearTimeout(id);
      resize.disconnect();
      mq.removeEventListener("change", change);
    };
  }, []);
  function write(lista: Nodo[]) {
    if (mosaico) recalcular.current = true;
    const datos = limpio(lista);
    const guardado = JSON.stringify(datos) === JSON.stringify(limpio(m.config || []));
    const anterior = m.borrador;
    if (anterior && JSON.stringify(limpio(anterior)) === JSON.stringify(datos)) {
      registrar(usuario.id, m, null);
      estado("borrador");
    } else if (!anterior && guardado) {
      registrar(usuario.id, m, null);
      estado(m.config ? "guardado" : "nuevo");
    } else {
      const ok = registrar(usuario.id, m, datos);
      estado(ok ? "temporal" : "memoria");
    }
    setNodes(lista);
    live.current = lista;
    if (sel && !buscar(lista, sel)) elegir(null);
  }
  function commit(lista: Nodo[], antes = live.current) {
    if (mosaico) lista = actualizarMapa(antes, lista);
    setPrev((p) => [...p.slice(-39), limpio(antes)]);
    setNext([]);
    write(lista);
  }
  function undo() {
    if (!prev.length) return;
    setNext((f) => [limpio(nodes), ...f]);
    write(prev[prev.length - 1]);
    setPrev(prev.slice(0, -1));
  }
  function redo() {
    if (!next.length) return;
    setPrev((p) => [...p, limpio(nodes)]);
    write(next[0]);
    setNext(next.slice(1));
  }
  function activar(id: string) {
    elegir(id);
    if (mobile()) mostrar(true);
  }
  function focus(id: string) {
    const n = buscar(nodes, id);
    if (!n) return;
    elegir(id);
    if (mobile()) mostrar(false);
    if (mosaico) {
      revelar({ id });
      return;
    }
    const area = areaLibre(),
      zoom = Math.max(0.85, flow.getZoom());
    if (!area) return;
    flow.setViewport(
      {
        x: area.width / 2 - (n.position.x + W / 2) * zoom,
        y: area.height / 2 - (n.position.y + H / 2) * zoom,
        zoom,
      },
      { duration: reducir() },
    );
  }
  function colocar({ id, k }: Origen, destino: Destino) {
    const { padre } = destino;
    const actual = buscar(nodes, id);
    if (padre && buscar(nodes, padre)?.data.nivel !== k - 1)
      return aviso("Elige un elemento del nivel anterior.");
    if (k === 3 && padre && hijos(nodes, padre).some((n) => n.id !== id))
      return aviso("Este indicador ya tiene un instrumento.");
    const n = actual || crearVacio(nodes, k, padre, libre(nodes, k, padre));
    const lista = insertar(nodes, n, destino);
    if (!actual || actual.data.padre !== padre || lista.some((v, i) => v.id !== nodes[i].id))
      commit(lista);
    elegir(n.id);
    revelar({ id: n.id });
    if (mobile()) mostrar(false);
  }
  function add(k: number, parent?: Id, position?: XYPosition) {
    let padre: Id = null;
    if (k > 0 && !position) {
      const posibles = nivel(nodes, k - 1).filter((a) => k !== 3 || !hijos(nodes, a.id).length);
      const elegido = posibles.find((a) => a.id === (parent || sel));
      padre = elegido?.id ?? (posibles.length === 1 ? posibles[0].id : null);
    }
    if (mosaico) return colocar({ k }, { padre });
    const nuevo = crearVacio(nodes, k, padre, position ?? libre(nodes, k, padre));
    commit([...nodes, nuevo]);
    elegir(nuevo.id);
    if (mobile()) mostrar(false);
    if (!position) requestAnimationFrame(() => fit(live.current, true, "lectura", nuevo.id));
  }
  function aceptar(n: Nodo) {
    commit(reemplazar(nodes, n));
    editar(null);
    elegir(n.id);
    if (mosaico) revelar({ id: n.id });
    if (mobile()) mostrar(false);
  }
  function resolver(item: Accion) {
    abrir("");
    if (item.accion === "agregar") {
      add(item.nivel!, item.id);
      return;
    }
    if (item.accion === "vincular") {
      conectar({ source: item.id!, target: item.destino! });
      focus(item.destino!);
      return;
    }
    const n = buscar(nodes, item.id);
    if (!n) return;
    focus(n.id);
    if (item.accion !== "ubicar") editar(n);
  }
  async function quitar(id: string) {
    const n = buscar(nodes, id);
    if (!n) return;
    const dependientes = hijos(nodes, id).length;
    if (
      !(await confirmar(
        "¿Eliminar " + niveles[n.data.nivel].titulo.toLowerCase() + "?",
        dependientes ? "Los elementos inferiores quedarán sin vincular." : nombre(n),
      ))
    )
      return;
    commit(
      nodes
        .filter((o) => o.id !== id)
        .map((o) => (o.data.padre === id ? { ...o, data: { ...o.data, padre: null } } : o)),
    );
    if (mobile()) mostrar(false);
  }
  function conectar({ source, target }: Pick<Connection, "source" | "target">) {
    const problema = errorEnlace(nodes, source, target);
    if (problema) return aviso(problema, "Vínculo no permitido");
    const n = buscar(nodes, target)!;
    commit(reemplazar(nodes, { ...n, data: { ...n.data, padre: source } }));
    elegir(target);
    if (mosaico) revelar({ id: target });
  }
  async function desvincular(n?: Nodo) {
    if (!n?.data.padre) return;
    if (
      !(await confirmar(
        "¿Quitar el vínculo?",
        "Los dos elementos seguirán en el diagrama.",
        "Desvincular",
      ))
    )
      return;
    commit(reemplazar(nodes, { ...n, data: { ...n.data, padre: null } }));
    elegir(n.id);
    if (mosaico) revelar({ id: n.id });
  }
  async function guardarBorrador() {
    if (!(await guardar("borrador", limpio(nodes)))) return;
    estado("borrador");
    await exito("Borrador guardado");
  }
  async function descartar() {
    if (
      !(await confirmar(
        "¿Descartar el borrador?",
        m.config
          ? "Volverás a la última configuración guardada."
          : "Se mantendrán el nombre y los datos iniciales.",
        "Descartar",
      ))
    )
      return;
    if (!(await guardar("descartar"))) return;
    prueba.limpiar();
    live.current = m.config || [];
    setNodes(live.current);
    setPrev([]);
    setNext([]);
    setPlegados(new Set());
    elegir(null);
    estado(m.config ? "guardado" : "nuevo");
    ajustar();
  }
  async function terminar() {
    if (control.issues.length) {
      verControl();
      return;
    }
    if (
      !(await confirmar(
        "¿Guardar el modelo completo?",
        "Se guardará la configuración y se eliminará el borrador. El modelo seguirá sin publicar.",
        "Guardar modelo",
      ))
    )
      return;
    if (!(await guardar("configuracion", limpio(nodes)))) return;
    estado("guardado");
    setPrev([]);
    setNext([]);
    await exito("Modelo guardado");
    volver();
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (previa) {
        if (e.key === "Escape" && !e.defaultPrevented && !alerta.isVisible() && amplio) ampliar(false);
        return;
      }
      if (
        editado ||
        modal ||
        alerta.isVisible() ||
        (e.target as Element)?.closest("input,select,textarea,[contenteditable=true]")
      )
        return;
      const card = (e.target as Element)?.closest(".react-flow__node");
      if (card && e.target === card) {
        const id = card.getAttribute("data-id")!,
          n = buscar(nodes, id);
        if (n && e.key === "Enter") {
          e.preventDefault();
          activar(id);
          mostrar(true);
        }
        const dir: number[] | undefined = (
          { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<
            string,
            number[]
          >
        )[e.key];
        if (dir && n) {
          e.preventDefault();
          const step = e.shiftKey ? 32 : 8;
          commit(
            ordenVisual(
              reemplazar(nodes, {
                ...n,
                position: { x: n.position.x + dir[0] * step, y: n.position.y + dir[1] * step },
              }),
              id,
            ),
          );
          elegir(id);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
      if (e.key === "Delete" && sel) {
        e.preventDefault();
        quitar(sel);
      }
      if (e.key === "Escape") {
        if (amplio) ampliar(false);
        else if (panel) mostrar(false);
        else elegir(null);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const comunes = (
    <AccionesVista
      undo={undo}
      redo={redo}
      canUndo={prev.length > 0}
      canRedo={next.length > 0}
      full={amplio}
      toggle={() => ampliar(!amplio)}
    />
  );
  const contexto: AccionesMapa = {
    add,
    mover: (id) => {
      elegir(id);
      abrir("mover");
    },
    edit: (id) => {
      elegir(id);
      editar(buscar(nodes, id) ?? null);
    },
    eliminar: quitar,
    activar,
    alertas: control.porNodo,
    verControl,
  };
  const light = status === "borrador" || status === "temporal" || status === "memoria";
  return (
    <div className={"diagram-shell " + (amplio ? "maximized" : "")}>
      <header className="workspace-header">
        <div className={"laz-title editor-title" + (previa ? " en-previa" : "")}>
          <Icono icon={ArrowLeft} label="Volver a modelos" size={21} fn={volver} />
          <h1 title={m.nombre}>{m.nombre}</h1>
          {previa ? (
            <CabeceraPrueba prueba={prueba} revisar={revisarModelo} amplio={amplio} ampliar={ampliar} />
          ) : (
            <div className="title-buttons">
              <Icono icon={Settings} label="Datos del modelo" size={19} fn={() => abrir("datos")} />
              <Icono icon={Trash2} label="Eliminar modelo" size={18} fn={() => eliminarModelo(m)} />
              <button
                className="save-draft"
                title="Guardar como borrador"
                aria-label="Guardar como borrador"
                onClick={guardarBorrador}
              >
                <FilePenLine size={17} />
                <span>Guardar como borrador</span>
              </button>
              <button
                className="save-model"
                title="Guardar modelo"
                aria-label="Guardar modelo"
                onClick={terminar}
              >
                <Save size={17} />
                <span>Guardar modelo</span>
              </button>
            </div>
          )}
        </div>
        <Pestanas vista={vista} ir={cambiarTab} />
      </header>
      <div
        className={
          "stage" +
          (panel ? " panel-abierto" : "") +
          (mosaico ? " show-mosaic" : previa ? " show-preview" : "")
        }
      >
        <Lienzo
          contexto={contexto}
          nodes={nodes}
          sel={sel}
          vista={vista}
          box={box}
          live={live}
          setNodes={setNodes}
          elegir={elegir}
          commit={commit}
          fit={fit}
          ajustar={ajustar}
          conectar={conectar}
          desvincular={desvincular}
          comunes={comunes}
          deseleccionar={() => {
            elegir(null);
            if (mobile()) mostrar(false);
          }}
        />
        <div
          className="mosaic-pane"
          id="vista-mosaico"
          role="tabpanel"
          aria-labelledby="tab-mosaico"
          hidden={!mosaico}
        >
          {mosaico && (
            <Mosaico
              nodes={nodes}
              sel={sel}
              acciones={contexto}
              colocar={colocar}
              info={info}
              plegados={plegados}
              setPlegados={setPlegados}
              herramientas={comunes}
            />
          )}
        </div>
        <section
          className="preview-pane"
          id="vista-previa"
          role="tabpanel"
          aria-labelledby="tab-previa"
          hidden={!previa}
        >
          {previa && <VistaModelo prueba={prueba} revisar={revisarModelo} />}
        </section>
        {!previa && (
          <>
            <Panel
              abierto={panel}
              mostrar={mostrar}
              m={m}
              nodes={nodes}
              sel={sel}
              edit={editar}
              remove={quitar}
              modelRemove={() => eliminarModelo(m)}
              focus={focus}
              unlink={desvincular}
              add={add}
              modelEdit={() => abrir("datos")}
            />
            <Control control={control} report={verControl} />
          </>
        )}
      </div>
      {!previa && (
        <div className="status-line">
          <div className="draft-label">
            <span className={"led " + (status === "guardado" ? "ready" : "")} />
            {
              {
                nuevo: "Sin configurar",
                guardado: "Modelo guardado",
                borrador: "Borrador guardado",
                temporal: "Cambios en esta pestaña",
                memoria: "Cambios solo en memoria",
              }[status]
            }
          </div>
          {light && (
            <button
              title="Descartar borrador"
              aria-label="Descartar borrador"
              className="reset-draft"
              onClick={descartar}
            >
              <RotateCcw size={13} />
              <span>Descartar borrador</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Control del modelo"
            className={"quick-status " + (control.issues.length ? "is-error" : "is-ok")}
            onClick={() => verControl({ vista: "resumen" })}
          >
            {control.issues.length ? <CircleAlert size={15} /> : <CheckCircle2 size={15} />}Control
            <ChevronRight size={14} />
          </button>
        </div>
      )}
      {modal === "mover" && sel && (
        <MoverElemento
          nodes={nodes}
          n={buscar(nodes, sel)!}
          cerrar={() => abrir("")}
          colocar={colocar}
        />
      )}
      {editado && (
        <EditarNodo initial={editado} nodes={nodes} aceptar={aceptar} cancelar={() => editar(null)} />
      )}
      {modal === "revisar" && (
        <Informe
          nodes={nodes}
          control={control}
          filtro={filtro}
          resolver={resolver}
          close={() => abrir("")}
        />
      )}
      {modal === "datos" && (
        <Basics
          m={m}
          facultades={facultades}
          administrador={usuario.es_administrador}
          cancel={() => abrir("")}
          accept={async (nuevos) => {
            if (await datos(nuevos)) abrir("");
          }}
        />
      )}
    </div>
  );
}
// La consulta solo carga la última configuración completa, sin recuperar borradores.
function Consulta({ m, volver }: Simple) {
  const [amplio, ampliar] = useState(false);
  const nodes = m.config ?? [];
  const control = useMemo(() => revisar(nodes), [nodes]);
  const prueba = usePrueba(nodes, control);
  const revisarModelo = () =>
    aviso("El modelo todavía no tiene una configuración completa.", "Vista previa no disponible");
  useEffect(() => {
    const salir = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !alerta.isVisible()) ampliar(false);
    };
    window.addEventListener("keydown", salir);
    return () => window.removeEventListener("keydown", salir);
  }, []);
  return (
    <div className={"diagram-shell consulta-publicada" + (amplio ? " maximized" : "")}>
      <header className="laz-title editor-title en-previa">
        <Icono icon={ArrowLeft} label="Volver a modelos" size={21} fn={volver} />
        <h1 title={m.nombre}>
          <LockKeyhole size={16} aria-label={m.publicado ? "Publicado" : "Solo lectura"} />
          {m.nombre}
        </h1>
        <CabeceraPrueba prueba={prueba} revisar={revisarModelo} amplio={amplio} ampliar={ampliar} />
      </header>
      <div className="stage show-preview">
        <section className="preview-pane" aria-label="Vista previa del modelo">
          <VistaModelo prueba={prueba} revisar={revisarModelo} />
        </section>
      </div>
    </div>
  );
}
export default function Diagrama(props: Props) {
  if (!props.m.puede_editar) return <Consulta m={props.m} volver={props.volver} />;
  return (
    <ReactFlowProvider>
      <Estudio {...props} />
    </ReactFlowProvider>
  );
}
