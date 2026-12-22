import type { Nodo, Id, Contenido, Cerrar } from "./types";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, LockKeyhole, Search } from "lucide-react";
import { Modal, aviso } from "./comunes";
import { hijos, nivel, niveles, nombre } from "./modelo";
import { tipos, copiarPlantilla } from "./instrumentos";
import { catalogo } from "../../services/catalogoModelos";
import type { ResumenPlantilla } from "../instrumentos/compartidos/types";

export function CampoFijo({ label, valor }: { label: string; valor: string }) {
  return (
    <label className="laz-field full">
      <span>{label}</span>
      <span className="read-select">
        <select disabled aria-label={label} title={valor} value={valor}>
          <option>{valor}</option>
        </select>
        <ChevronDown size={16} aria-hidden />
      </span>
    </label>
  );
}

// El navegador no siempre permite colorear las opciones deshabilitadas de un select nativo.
export function SelectorPadre({
  nodes,
  k,
  id,
  padre,
  cambiar,
}: {
  nodes: Nodo[];
  k: number;
  id: string;
  padre: Id;
  cambiar: (p: Id) => void;
}) {
  const [abierto, abrir] = useState(false),
    [indice, activar] = useState(0);
  const ref = useRef<HTMLDivElement>(null),
    uid = useId();
  const titulo = niveles[k - 1].titulo;
  const opciones = [
    { id: null, texto: "Sin vincular", ocupado: false },
    ...nivel(nodes, k - 1).map((n) => ({
      id: n.id,
      texto: nombre(n),
      ocupado: k === 3 && hijos(nodes, n.id).some((x) => x.id !== id),
    })),
  ];
  const elegido = Math.max(
    0,
    opciones.findIndex((x) => x.id === padre),
  );
  const sinOpciones = opciones.length === 1;
  const ocupados = !opciones.some((o) => o.id && !o.ocupado);
  useEffect(() => {
    if (!abierto) return;
    const salir = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) abrir(false);
    };
    document.addEventListener("pointerdown", salir);
    return () => document.removeEventListener("pointerdown", salir);
  }, [abierto]);
  useEffect(() => {
    if (abierto) document.getElementById(uid + "-" + indice)?.scrollIntoView({ block: "nearest" });
  }, [abierto, indice, uid]);
  function elegir(i: number) {
    if (opciones[i].ocupado) return;
    cambiar(opciones[i].id);
    abrir(false);
  }
  function teclado(e: React.KeyboardEvent) {
    const key = e.key;
    if (key === "Escape" && abierto) {
      e.preventDefault();
      e.stopPropagation();
      abrir(false);
      return;
    }
    if (key === "Tab") {
      abrir(false);
      return;
    }
    if (abierto && (key === "Enter" || key === " ")) {
      e.preventDefault();
      elegir(indice);
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(key)) return;
    e.preventDefault();
    if (!abierto) {
      abrir(true);
      activar(elegido);
      return;
    }
    const paso = key === "ArrowUp" || key === "End" ? -1 : 1;
    let prox = key === "Home" ? 0 : key === "End" ? opciones.length - 1 : indice + paso;
    while (opciones[prox]?.ocupado) prox += paso;
    if (opciones[prox]) activar(prox);
  }
  return (
    <div ref={ref} className="laz-field full link-picker">
      <span id={uid + "-label"}>{titulo}</span>
      <button
        type="button"
        role="combobox"
        aria-labelledby={uid + "-label"}
        aria-controls={uid}
        aria-expanded={abierto}
        aria-activedescendant={abierto ? uid + "-" + indice : undefined}
        className={"link-select" + (ocupados ? " unavailable" : "")}
        disabled={sinOpciones}
        onClick={() => {
          activar(elegido);
          abrir(!abierto);
        }}
        onKeyDown={teclado}
      >
        <span>
          {ocupados
            ? "Sin " + ["", "dimensiones", "criterios", "indicadores"][k] + " disponibles"
            : opciones[elegido].texto}
        </span>
        <ChevronDown size={17} />
      </button>
      {abierto && (
        <div className="link-options" id={uid} role="listbox" aria-labelledby={uid + "-label"}>
          {opciones.map((item, i) => (
            <div
              key={item.id || "libre"}
              role="option"
              id={uid + "-" + i}
              aria-selected={i === elegido}
              aria-disabled={!!item.ocupado}
              className={i === indice ? "active" : ""}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => elegir(i)}
            >
              <span>{item.texto}</span>
              {item.ocupado ? (
                <small>
                  <LockKeyhole size={12} />
                  Ocupado
                </small>
              ) : i === elegido ? (
                <Check size={16} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const clave = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
type Resumen = ResumenPlantilla & {
  cantidad_opciones?: number;
  valoracion?: string;
  cantidad_items?: number;
  cantidad_filas?: number;
  cantidad_niveles?: number;
  correcta?: string;
  cantidad_preguntas?: number;
  total_puntos?: number;
};
const columnas: [string, keyof Resumen][][] = [
  [
    ["Opciones", "cantidad_opciones"],
    ["Orden", "valoracion"],
  ],
  [
    ["Ítems", "cantidad_items"],
    ["Opciones", "cantidad_opciones"],
  ],
  [
    ["Aspectos", "cantidad_filas"],
    ["Niveles", "cantidad_niveles"],
  ],
  [
    ["Opciones", "cantidad_opciones"],
    ["Correcta", "correcta"],
  ],
  [
    ["Preguntas", "cantidad_preguntas"],
    ["Puntaje", "total_puntos"],
  ],
];
interface ListaProps {
  tipo: number;
  abrir: (base: Contenido) => void;
  filtro: string;
  filtrar: (q: string) => void;
  volver: Cerrar;
  cerrar: Cerrar;
}
export function ListaPlantillas({ tipo, abrir, filtro, filtrar, volver, cerrar }: ListaProps) {
  const [filas, setFilas] = useState<Resumen[] | null>(null);
  const [ocupado, cargar] = useState(false);
  const pendiente = useRef<AbortController>();
  useEffect(() => {
    const ctrl = new AbortController();
    catalogo[tipo]
      .listar(ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) setFilas(items);
      })
      .catch((error) => {
        if (!ctrl.signal.aborted) {
          void aviso(error.message, "No se pudieron cargar las plantillas");
          volver();
        }
      });
    return () => {
      ctrl.abort();
      pendiente.current?.abort();
    };
  }, [tipo]);
  async function elegir(id: number) {
    if (ocupado) return;
    const ctrl = new AbortController();
    pendiente.current = ctrl;
    cargar(true);
    try {
      const base = await catalogo[tipo].obtener(id, ctrl.signal);
      if (!ctrl.signal.aborted) abrir(copiarPlantilla(tipo, base));
    } catch (e) {
      if (!ctrl.signal.aborted) {
        cargar(false);
        void aviso(
          e instanceof Error ? e.message : "Inténtalo de nuevo.",
          "No se pudo abrir la plantilla",
        );
      }
    }
  }
  const lista = filas?.filter((p) => clave(p.nombre).includes(clave(filtro))) ?? [];
  return (
    <Modal
      title={"Plantillas · " + tipos[tipo].nombre}
      onClose={cerrar}
      onBack={volver}
      custom="template-dialog"
    >
      <div className="template-content">
        <div className="small-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Buscar plantilla"
            value={filtro}
            onChange={(e) => filtrar(e.target.value)}
            placeholder="Buscar plantilla…"
          />
        </div>
        <div className="template-wrap">
          <table
            className="template-table"
            aria-label={"Plantillas de " + tipos[tipo].nombre}
            aria-busy={!filas || ocupado}
          >
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                {columnas[tipo].map(([titulo]) => (
                  <th scope="col" key={titulo}>
                    {titulo}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Elegir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id} onClick={() => elegir(p.id)}>
                  <th scope="row">
                    <button
                      type="button"
                      disabled={ocupado}
                      title={
                        "Usar " +
                        p.nombre +
                        (p.es_propia ? " · Propia" : p.es_visible ? " · Compartida" : " · Otro creador")
                      }
                    >
                      {p.nombre}
                    </button>
                  </th>
                  {columnas[tipo].map(([titulo, campo]) => (
                    <td key={titulo}>{p[campo] ?? "—"}</td>
                  ))}
                  <td>
                    <ChevronRight size={16} aria-hidden />
                  </td>
                </tr>
              ))}
              {!lista.length && (
                <tr>
                  <td colSpan={4}>
                    {!filas
                      ? "Cargando plantillas…"
                      : filtro
                        ? "Sin coincidencias"
                        : "No hay plantillas disponibles para este tipo."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
