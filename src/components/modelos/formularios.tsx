import type { DatosNodo, Nodo, Id, Cerrar, Contenido } from "./types";
import { useState } from "react";
import { Copy, FilePlus2, Pencil, Check, RefreshCw } from "lucide-react";
import { Modal, Campo, Botones, Switch, aviso, confirmar } from "./comunes";
import {
  buscar,
  hijos,
  nivel,
  niveles,
  suma,
  instrumentos,
  pct,
  cents,
  segunRespondiente,
} from "./modelo";
import { tipos, CopiaInstrumento, copia } from "./instrumentos";
import { CampoFijo, SelectorPadre, ListaPlantillas } from "./seleccion";

type Entrada = Omit<DatosNodo, "peso" | "individual" | "global"> & {
  peso?: number | string | null;
  individual?: number | string | null;
  global?: number | string | null;
};
type Reparto = { grupo: string; usado: number } | null;

function reparto(nodes: Nodo[], id: string, d: Entrada): Reparto {
  const { padre, nivel: k } = d;
  const otros = nodes.filter((n) => n.id !== id);
  if (k === 0) return { usado: suma(nivel(otros, 0)), grupo: "Dimensiones del modelo" };
  if (k === 1 && padre) return { usado: suma(hijos(otros, padre)), grupo: "Criterios de la dimensión" };
  const criterio = k === 3 && buscar(nodes, padre)?.data.padre;
  if (criterio)
    return { usado: suma(instrumentos(otros, criterio)), grupo: "Instrumentos del criterio" };
  return null;
}
function disponible(grupo: Reparto) {
  const usado = grupo?.usado || 0;
  return usado < 100 ? (10000 - cents(usado)) / 100 : "";
}
const vacio = (v: unknown) => v == null || String(v).trim() === "";
const valido = (v: unknown) =>
  /^(?:\d+(?:[.]\d{1,2})?|[.]\d{1,2})$/.test(String(v)) && Number.isSafeInteger(cents(v));
const valorNumerico = (v: unknown) => (vacio(v) ? null : Number(v));
function Numero({
  label,
  value,
  onChange,
  unit = "pts",
  help,
  full,
  alerta,
}: {
  label: string;
  value?: number | string | null;
  onChange: (v: string) => void;
  unit?: string;
  help?: React.ReactNode;
  full?: boolean;
  alerta?: boolean;
}) {
  return (
    <Campo label={label} help={help} full={full}>
      <div className={"laz-num" + (alerta ? " over-limit" : "")}>
        <input
          aria-label={label}
          type="text"
          inputMode="decimal"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value.replace(",", "."))}
        />
        <span>{unit}</span>
      </div>
    </Campo>
  );
}

export function EditarNodo({
  initial,
  nodes,
  aceptar,
  cancelar,
}: {
  initial: Nodo;
  nodes: Nodo[];
  aceptar: (n: Nodo) => void;
  cancelar: Cerrar;
}) {
  const { id, data } = initial,
    k = data.nivel;
  const [d, set] = useState<Entrada>(() => {
    const estado: Entrada = { ...data };
    if (k !== 2 && data.peso === undefined) estado.peso = disponible(reparto(nodes, id, data));
    if (k === 3)
      Object.assign(estado, {
        tipo: data.tipo ?? 0,
        rol: data.rol ?? "Evaluador",
        retro: !!data.retro,
        evidencia: !!data.evidencia,
      });
    return segunRespondiente(estado);
  });
  const [previo, respaldar] = useState<Entrada | null>(null);
  const [ruta, ir] = useState("datos"),
    [filtro, filtrar] = useState(""),
    [config, establecer] = useState<{ datos: DatosNodo; desde: string } | null>(null);
  const [sugerir, sugerencia] = useState(data.peso === undefined);
  const valor = (key: keyof Entrada, v: unknown) =>
    set((old) => segunRespondiente({ ...old, [key]: v }));
  const grupo = reparto(nodes, id, d);
  const total = grupo ? (cents(grupo.usado) + (valido(d.peso) ? cents(d.peso) : 0)) / 100 : null;
  const excedido = (total ?? 0) > 100 || Number(d.peso) > 100;
  const detalle = grupo ? (
    <span className={"group-sum" + (excedido ? " excess" : "")}>
      <span>{grupo.grupo}</span>
      <b>{pct(total)} de 100 %</b>
    </span>
  ) : null;
  const conContenido = k === 3 && !!d.contenido;
  const esInicial = k === 3 ? !data.contenido : !data.nombre && !data.descripcion;
  const titulo = previo
    ? "Reemplazar instrumento"
    : (esInicial ? "Agregar " : "Editar ") + niveles[k].titulo.toLowerCase();
  function cambiarPadre(padre: Id) {
    const nuevo = { ...d, padre };
    if (sugerir && k !== 2) nuevo.peso = disponible(reparto(nodes, id, nuevo));
    set(nuevo);
  }
  function datos(): DatosNodo | undefined {
    const out = { ...d };
    if (k < 2) out.nombre = d.nombre?.trim() || "";
    if (k < 3) out.descripcion = d.descripcion?.trim() || "";
    if (k === 2) {
      if ([d.individual, d.global].some((v) => !vacio(v) && (!valido(v) || Number(v) > 100))) {
        aviso("Usa metas entre 0 y 100 con hasta dos decimales.");
        return;
      }
      out.individual = valorNumerico(d.individual);
      out.global = valorNumerico(d.global);
    } else {
      if (!vacio(d.peso) && !valido(d.peso)) {
        aviso("Escribe un peso no negativo con hasta dos decimales.");
        return;
      }
      out.peso = valorNumerico(d.peso);
    }
    if (k === 3 && out.padre && hijos(nodes, out.padre).some((n) => n.id !== id)) {
      aviso("Este indicador ya tiene un instrumento.");
      return;
    }
    return segunRespondiente(out as DatosNodo);
  }
  function aplicar(e: React.FormEvent) {
    e.preventDefault();
    const out = datos();
    if (out) aceptar({ ...initial, data: out });
  }
  function abrir(base: "editar" | Contenido | null) {
    const out = datos();
    if (!out) return;
    if (base !== "editar") {
      out.origen = base?.nombre ?? null;
      out.contenido = base ? copia(base) : null;
    } else out.contenido = copia(d.contenido);
    establecer({ datos: out, desde: ruta });
    ir("editor");
  }
  function reemplazar() {
    respaldar(d);
    set({ ...d, origen: null, contenido: null, nombre: "" });
  }
  function deshacerReemplazo() {
    if (previo) set(previo);
    respaldar(null);
  }
  const atras = () => ir(config!.desde);
  async function salirEditor() {
    if (
      await confirmar(
        "¿Volver al paso anterior?",
        "Se perderán los cambios de contenido que no hayas aplicado.",
        "Volver",
      )
    )
      atras();
  }
  if (ruta === "editor" && config)
    return (
      <Modal key="editor" wide custom="instrument-dialog" title="" onClose={salirEditor}>
        <CopiaInstrumento
          info={config.datos}
          onCancel={atras}
          onComplete={(contenido) =>
            aceptar({
              ...initial,
              data: { ...config.datos, nombre: contenido.nombre, contenido: copia(contenido) },
            })
          }
        />
      </Modal>
    );
  if (ruta === "lista")
    return (
      <ListaPlantillas
        tipo={d.tipo ?? 0}
        abrir={abrir}
        filtro={filtro}
        filtrar={filtrar}
        volver={() => ir("datos")}
        cerrar={cancelar}
      />
    );
  return (
    <Modal
      key="datos"
      title={titulo}
      onBack={previo ? deshacerReemplazo : undefined}
      onClose={cancelar}
      custom={k === 3 ? "for-instrument" : ""}
    >
      <form
        onSubmit={(e) => {
          if (previo) {
            e.preventDefault();
            return;
          }
          aplicar(e);
        }}
        noValidate
      >
        <div className="form-fields">
          {k < 2 && (
            <Campo label={"Nombre " + (k === 0 ? "de la dimensión" : "del criterio")} full>
              <input
                name="nombre"
                value={d.nombre || ""}
                maxLength={160}
                onChange={(e) => valor("nombre", e.target.value)}
              />
            </Campo>
          )}
          {k < 3 && (
            <Campo label="Descripción" full>
              <textarea
                name="descripcion"
                rows={3}
                value={d.descripcion || ""}
                onChange={(e) => valor("descripcion", e.target.value)}
              />
            </Campo>
          )}
          {conContenido && (
            <>
              <CampoFijo label="Tipo de instrumento" valor={tipos[d.tipo ?? 0].nombre} />
              <div className="full instrument-name">
                <CampoFijo label="Nombre del instrumento" valor={d.contenido!.nombre} />
                <button type="button" className="quiet mini" onClick={() => abrir("editar")}>
                  <Pencil size={14} />
                  Editar contenido
                </button>
              </div>
            </>
          )}
          {k === 3 && !conContenido && (
            <div className="full type-grid-model" role="group" aria-label="Tipo de instrumento">
              {tipos.map(({ nombre, icon: I }, i) => (
                <button
                  type="button"
                  key={i}
                  className="type-option"
                  aria-pressed={d.tipo === i}
                  onClick={() => valor("tipo", i)}
                >
                  <I size={20} />
                  {nombre}
                </button>
              ))}
            </div>
          )}
          {k > 0 && <SelectorPadre nodes={nodes} k={k} id={id} padre={d.padre} cambiar={cambiarPadre} />}
          {k !== 2 && (
            <Numero
              label="Ponderación"
              unit="%"
              value={d.peso}
              onChange={(v) => {
                sugerencia(false);
                valor("peso", v);
              }}
              full
              help={detalle}
              alerta={excedido}
            />
          )}
          {k === 2 && (
            <>
              <Numero
                label="Meta individual"
                value={d.individual}
                onChange={(v) => valor("individual", v)}
                help="Por participante"
              />
              <Numero
                label="Meta global"
                value={d.global}
                onChange={(v) => valor("global", v)}
                help="Para todo el grupo"
              />
            </>
          )}
          {k === 3 && (
            <>
              <div className="laz-field full">
                <span>Responde</span>
                <div className="segmented" role="group" aria-label="Responde">
                  {["Evaluador", "Evaluado"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={d.rol === r}
                      onClick={() => valor("rol", r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="full switchrow">
                <Switch
                  text="Evidencia"
                  on={!!d.evidencia}
                  disabled={d.rol !== "Evaluador"}
                  change={(v) => valor("evidencia", v)}
                />
                <Switch
                  text="Retroalimentación"
                  on={!!d.retro}
                  disabled={d.rol !== "Evaluador"}
                  change={(v) => valor("retro", v)}
                />
              </div>
            </>
          )}
        </div>
        {k !== 3 ? (
          <Botones label="Aplicar cambios" cancel={cancelar} />
        ) : conContenido ? (
          <div className="modal-actions">
            <button type="button" className="quiet left-btn" onClick={reemplazar}>
              <RefreshCw size={15} />
              Reemplazar
            </button>
            <button className="solid" type="submit">
              <Check size={16} />
              Aplicar cambios
            </button>
          </div>
        ) : (
          <div key="origen" className="modal-actions origin-actions">
            {!previo && (
              <button
                type="submit"
                className="quiet left-btn"
                title="Aplicar los datos y completar el contenido después"
              >
                Aplicar datos
              </button>
            )}
            <button type="button" className="outline-btn" onClick={() => abrir(null)}>
              <FilePlus2 size={17} />
              Crear desde cero
            </button>
            <button
              type="button"
              className="solid"
              onClick={() => {
                if (datos()) {
                  filtrar("");
                  ir("lista");
                }
              }}
            >
              <Copy size={16} />
              Utilizar plantilla
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
