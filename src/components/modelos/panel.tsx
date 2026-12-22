import type { Nodo, DatosNodo, Modelo, Id, Cerrar, AccionesMapa } from "./types";
import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  PanelRightOpen,
  X,
  ChevronRight,
  Unlink,
  Plus,
  Minus,
  ListPlus,
  Trash2,
  Network,
  Settings,
} from "lucide-react";
import { Icono } from "./comunes";
import { buscar, hijos, nivel, niveles, nombre, puntos, pct } from "./modelo";
import { tipos, resumen } from "./instrumentos";

type Propiedad = { label: string; texto: React.ReactNode; lineas?: number };
type Foco = (id: string) => void;

function Texto({ label, valor, lineas }: { label: string; valor: React.ReactNode; lineas: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    id = useId();
  const [largo, marcar] = useState(false),
    [abierto, expandir] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current!;
    // Medir el valor con todo el ancho de la celda, sin reservar lugar para el botón.
    function medir() {
      el.parentElement!.setAttribute("data-medir", "");
      const excede = el.scrollHeight > el.clientHeight + 1;
      el.parentElement!.removeAttribute("data-medir");
      marcar(excede);
      if (!excede) expandir(false);
    }
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(el.parentElement!);
    document.fonts?.addEventListener("loadingdone", medir);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", medir);
    };
  }, [valor, lineas]);
  return (
    <div
      className={"prop-text" + (largo ? " largo" : "") + (abierto ? " abierto" : "")}
      style={{ "--lineas": lineas } as React.CSSProperties}
    >
      {largo && (
        <Icono
          icon={abierto ? Minus : Plus}
          size={15}
          extra="prop-more"
          label={(abierto ? "Contraer " : "Ampliar ") + label.toLowerCase()}
          aria-expanded={abierto}
          aria-controls={id}
          fn={() => expandir(!abierto)}
        />
      )}
      <span ref={ref} id={id}>
        {valor || "—"}
      </span>
    </div>
  );
}

function Datos({
  campos,
  titulo,
}: {
  campos: (Propiedad | false | undefined | null | "")[];
  titulo: string;
}) {
  const items = campos.filter((x): x is Propiedad => !!x);
  const valor = ({ label, texto, lineas }: Propiedad) =>
    lineas ? <Texto key={String(texto)} label={label} valor={texto} lineas={lineas} /> : texto;
  return (
    <table className="prop-table" aria-label={"Propiedades de " + titulo}>
      <tbody>
        {items.map((c) => (
          <tr key={c.label}>
            <th scope="row">{c.label}</th>
            <td>{valor(c)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Vinculo({ n, focus, peso = false }: { n?: Nodo; focus: Foco; peso?: boolean }) {
  if (!n) return <span className="warn">Sin vincular</span>;
  return (
    <button type="button" className="prop-link" onClick={() => focus(n.id)} title={"Ir a " + nombre(n)}>
      <span>{nombre(n)}</span>
      {peso && <b aria-label={"Ponderación " + pct(n.data.peso)}>{pct(n.data.peso)}</b>}
      <ChevronRight size={14} aria-hidden />
    </button>
  );
}

function Relaciones({
  nivelHijo,
  lista,
  focus,
  agregar,
}: {
  nivelHijo: number;
  lista: Nodo[];
  focus: Foco;
  agregar: Cerrar | null;
}) {
  const titulo = ["Dimensiones", "Criterios", "Indicadores", "Instrumento"][nivelHijo];
  const singular = niveles[nivelHijo].titulo.toLowerCase();
  return (
    <section className="prop-rel" aria-label={titulo}>
      <div>
        <h3>{titulo}</h3>
        {agregar && (nivelHijo !== 3 || !lista.length) && (
          <Icono icon={ListPlus} size={18} label={"Añadir " + singular} fn={agregar} />
        )}
      </div>
      {lista.length ? (
        <ul>
          {lista.map((n) => (
            <li key={n.id}>
              <Vinculo n={n} focus={focus} peso={nivelHijo !== 2} />
            </li>
          ))}
        </ul>
      ) : (
        <p>{nivelHijo === 3 ? "Sin vincular" : "Sin " + titulo.toLowerCase()}</p>
      )}
    </section>
  );
}

export function Panel({
  m,
  nodes,
  sel,
  edit,
  remove,
  modelEdit,
  modelRemove,
  unlink,
  abierto,
  mostrar,
  focus,
  add,
}: {
  m: Modelo;
  nodes: Nodo[];
  sel: Id;
  edit: (n: Nodo) => void;
  remove: Foco;
  modelEdit: Cerrar;
  modelRemove: Cerrar;
  unlink: (n: Nodo) => void;
  abierto: boolean;
  mostrar: (v: boolean) => void;
  focus: Foco;
  add: AccionesMapa["add"];
}) {
  const a = buscar(nodes, sel),
    d: DatosNodo = a?.data ?? { nivel: -1, padre: null, nombre: m.nombre, descripcion: m.descripcion },
    k = d.nivel;
  const tipo = niveles[k] ?? { titulo: "Modelo", clase: "dim", icon: Network };
  const padre = buscar(nodes, d.padre);
  const lista = a ? hijos(nodes, a.id) : nivel(nodes, 0);
  const titulo = tipo.titulo.toLowerCase();
  const campos = [
    k !== 2 && { label: "Nombre", texto: d.nombre, lineas: 2 },
    k < 3 && { label: "Descripción", texto: d.descripcion, lineas: 3 },
    k === -1 && { label: "Facultad", texto: m.facultad ?? "Todas las facultades" },
    k === -1 && { label: "Visibilidad", texto: m.es_visible ? "Visible" : "Privado" },
    k === 3 && { label: "Tipo", texto: tipos[d.tipo ?? -1]?.nombre || "—" },
    k >= 0 && k !== 2 && { label: "Ponderación", texto: <b>{pct(d.peso)}</b> },
    k === 2 && { label: "Meta individual", texto: puntos(d.individual) },
    k === 2 && { label: "Meta global", texto: puntos(d.global) },
    k > 0 && { label: niveles[k - 1].titulo, texto: <Vinculo n={padre} focus={focus} /> },
    k === 3 && { label: "Responde", texto: d.rol || "—" },
    k === 3 && d.rol === "Evaluador" && { label: "Evidencia", texto: d.evidencia ? "Sí" : "No" },
    k === 3 &&
      d.rol === "Evaluador" && { label: "Retro\u00adalimentación", texto: d.retro ? "Sí" : "No" },
    k === 3 && d.origen && { label: "Copia de", texto: d.origen, lineas: 2 },
    k === 3 &&
      d.contenido &&
      "indicador" in d.contenido &&
      d.contenido.indicador && { label: "Enunciado", texto: d.contenido.indicador, lineas: 3 },
    k === 3 && {
      label: d.tipo === 0 || d.tipo === 3 ? "Opciones" : "Contenido",
      texto: resumen(d.contenido),
      lineas: 3,
    },
  ];
  return (
    <>
      {abierto ? (
        <div className="prop-shade" onClick={() => mostrar(false)} />
      ) : (
        <button
          type="button"
          className="reveal-panel floating"
          onClick={() => mostrar(true)}
          aria-label="Mostrar propiedades"
          aria-expanded="false"
          title="Mostrar propiedades"
        >
          <PanelRightOpen size={18} />
          <span>Propiedades</span>
        </button>
      )}
      <aside className="prop-panel con-tabla" aria-label="Propiedades" aria-hidden={!abierto}>
        <span className="prop-legend">Propiedades</span>
        <Icono
          icon={X}
          size={18}
          label="Minimizar propiedades"
          extra="prop-dismiss"
          fn={() => mostrar(false)}
        />
        <div className="prop-head">
          <h2>
            <i>
              <tipo.icon size={19} aria-hidden />
            </i>
            {tipo.titulo}
          </h2>
        </div>
        <div className="prop-scroll" key={a?.id || "global"}>
          <Datos campos={campos} titulo={titulo} />
          {k < 3 && (
            <Relaciones
              nivelHijo={k + 1}
              lista={lista}
              focus={focus}
              agregar={a ? () => add(k + 1, a.id) : null}
            />
          )}
        </div>
        <div className="prop-actions">
          <div>
            <h3>Acciones</h3>
            {padre && <Icono icon={Unlink} size={15} label="Desvincular" fn={() => unlink(a!)} />}
          </div>
          <div className="prop-buttons">
            <button
              type="button"
              className="prop-edit"
              title={"Editar " + titulo}
              onClick={a ? () => edit(a) : modelEdit}
            >
              Editar
              <Settings size={17} aria-hidden />
            </button>
            <button
              type="button"
              className="prop-delete"
              title={"Eliminar " + titulo}
              onClick={a ? () => remove(a.id) : modelRemove}
            >
              Eliminar
              <Trash2 size={17} aria-hidden />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
