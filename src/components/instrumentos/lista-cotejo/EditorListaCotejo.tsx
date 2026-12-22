import { useEffect, useId, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Eye, LoaderCircle, Save } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import { alerta, mostrarEspera } from "../../ui/alertas";
import CampoTexto from "../compartidos/CampoTexto";
import VistaPreviaInstrumento from "../compartidos/VistaPreviaInstrumento";
import { vistaEscalaSimple } from "../compartidos/vistaEscala";
import { servicioPlantillasListaCotejo } from "../../../services/listasCotejo";
import OpcionCotejoFila from "./OpcionCotejoFila";
import {
  crearOpciones,
  ordenarOpciones,
  validarFormulario,
} from "./listaCotejoUtils";
import type { ListaCotejo, OpcionCotejo, ServicioListaCotejo } from "./types";

interface Props {
  idListaCotejo?: number;
  servicio?: ServicioListaCotejo;
  puedeCambiarVisibilidad?: boolean;
  enModelo?: boolean;
  onGuardado?: (lista: ListaCotejo) => void;
  onCancelar?: () => void;
}
export default function EditorListaCotejo({
  idListaCotejo,
  servicio = servicioPlantillasListaCotejo,
  puedeCambiarVisibilidad = false,
  enModelo = false,
  onGuardado,
  onCancelar,
}: Props) {
  const [idActual, setIdActual] = useState(idListaCotejo);
  const [nombre, setNombre] = useState("");
  const [indicador, setIndicador] = useState("");
  const [visible, setVisible] = useState(false);
  const [opciones, setOpciones] = useState<OpcionCotejo[]>(crearOpciones);
  const [soloLectura, setSoloLectura] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [previa, setPrevia] = useState(false);
  const vigente = useRef(0),
    ocupado = useRef(false);
  const inicial = useRef("");
  const formulario = useRef<HTMLFormElement>(null);
  const prefijo = useId();
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const serializar = (n: string, i: string, v: boolean, o: OpcionCotejo[]) =>
    JSON.stringify({ nombre: n, indicador: i, visible: v, opciones: o });
  function aplicar(lista: ListaCotejo) {
    const ordenadas = [...lista.opciones].sort((a, b) => a.orden - b.orden);
    if (
      ordenadas.length !== 2 ||
      ordenadas.filter((o) => o.puntaje === 100).length !== 1 ||
      ordenadas.filter((o) => o.puntaje === 0).length !== 1
    )
      throw new Error(
        "La lista guardada no cumple la estructura binaria de dos opciones.",
      );
    setIdActual(lista.id);
    setNombre(lista.nombre);
    setIndicador(lista.indicador);
    setVisible(lista.es_visible);
    setOpciones(ordenadas);
    setSoloLectura(!lista.puede_editar);
    inicial.current = serializar(
      lista.nombre,
      lista.indicador,
      lista.es_visible,
      ordenadas,
    );
  }
  useEffect(() => {
    const controlador = new AbortController(),
      version = ++vigente.current;
    setCargando(true);
    setErrorCarga(false);
    setGuardando(false);
    setPrevia(false);
    ocupado.current = false;
    async function cargar() {
      try {
        if (idListaCotejo === undefined) {
          const nuevas = crearOpciones();
          setIdActual(undefined);
          setNombre("");
          setIndicador("");
          setVisible(false);
          setOpciones(nuevas);
          setSoloLectura(false);
          inicial.current = serializar("", "", false, nuevas);
        } else {
          const lista = await servicio.obtener(
            idListaCotejo,
            controlador.signal,
          );
          if (controlador.signal.aborted || vigente.current !== version) return;
          aplicar(lista);
        }
      } catch (error) {
        if (controlador.signal.aborted || vigente.current !== version) return;
        setErrorCarga(true);
        void alerta.fire({
          icon: "error",
          titleText: "No se pudo cargar la lista de cotejo",
          text:
            error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
      } finally {
        if (!controlador.signal.aborted && vigente.current === version)
          setCargando(false);
      }
    }
    void cargar();
    return () => {
      controlador.abort();
      vigente.current++;
      if (ocupado.current) alerta.close();
    };
  }, [idListaCotejo, servicio, reintento]);

  async function revisar(version: number) {
    const error = validarFormulario(nombre, indicador, opciones);
    if (!error) return true;
    await alerta.fire({
      icon: "warning",
      titleText: "Revisa los datos",
      text: error.mensaje,
      returnFocus: false,
    });
    if (vigente.current === version) {
      const campo =
        error.campo === "correcta"
          ? formulario.current?.querySelector("[data-correcta]")
          : formulario.current?.elements.namedItem(error.campo);
      if (campo instanceof HTMLElement) campo.focus();
    }
    return false;
  }
  async function abrirPrevia() {
    if (ocupado.current || alerta.isVisible()) return;
    const version = vigente.current;
    ocupado.current = true;
    try {
      if ((await revisar(version)) && vigente.current === version)
        setPrevia(true);
    } finally {
      if (vigente.current === version) ocupado.current = false;
    }
  }
  async function volver() {
    if (ocupado.current || alerta.isVisible()) return;
    const version = vigente.current;
    ocupado.current = true;
    try {
      if (
        !cargando &&
        !errorCarga &&
        !soloLectura &&
        serializar(nombre, indicador, visible, opciones) !== inicial.current
      ) {
        const r = await alerta.fire({
          icon: "question",
          titleText: "¿Descartar los cambios?",
          showCancelButton: true,
          confirmButtonText: "Descartar",
          cancelButtonText: "Seguir editando",
          focusCancel: true,
        });
        if (!r.isConfirmed) return;
      }
      if (vigente.current === version) onCancelar?.();
    } finally {
      if (vigente.current === version) ocupado.current = false;
    }
  }
  async function guardar() {
    if (ocupado.current || soloLectura || alerta.isVisible()) return;
    const version = vigente.current,
      nueva = idActual === undefined;
    ocupado.current = true;
    try {
      if (!(await revisar(version)) || vigente.current !== version) return;
      setGuardando(true);
      mostrarEspera(
        enModelo
          ? "Aplicando cambios…"
          : nueva
            ? "Agregando lista de cotejo…"
            : "Guardando cambios…",
      );
      const datos = {
        nombre: nombre.trim(),
        indicador: indicador.trim(),
        ...(puedeCambiarVisibilidad ? { es_visible: visible } : {}),
        opciones: opciones.map((o) => ({
          ...(o.id > 0 ? { id: o.id } : {}),
          etiqueta: o.etiqueta.trim(),
          puntaje: o.puntaje,
        })),
      };
      const lista =
        idActual === undefined
          ? await servicio.crear(datos)
          : await servicio.actualizar(idActual, datos);
      if (vigente.current !== version) return;
      aplicar(lista);
      await alerta.fire({
        icon: "success",
        titleText: enModelo
          ? "Instrumento aplicado al modelo"
          : nueva
            ? "Lista de cotejo agregada"
            : "Cambios guardados",
        timer: 1200,
        showConfirmButton: false,
      });
      if (vigente.current === version) onGuardado?.(lista);
    } catch (error) {
      if (vigente.current === version)
        await alerta.fire({
          icon: "error",
          titleText: "No se pudo guardar",
          text:
            error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
    } finally {
      if (vigente.current === version) {
        ocupado.current = false;
        setGuardando(false);
      }
    }
  }
  if (previa)
    return (
      <VistaPreviaInstrumento
        tipo="Lista de Cotejo"
        datos={vistaEscalaSimple(nombre, indicador, opciones)}
        onVolver={() => {
          setPrevia(false);
          requestAnimationFrame(() =>
            formulario.current
              ?.querySelector<HTMLButtonElement>("[data-vista-previa]")
              ?.focus(),
          );
        }}
      />
    );
  return (
    <PanelContenido
      titulo={`${enModelo ? "Configurar" : soloLectura ? "Consultar" : idActual === undefined ? "Agregar" : "Editar"} Lista de Cotejo`}
      onVolver={onCancelar ? () => void volver() : undefined}
      volverDeshabilitado={guardando}
    >
      {cargando ? (
        <p
          role="status"
          className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400"
        >
          <LoaderCircle size={17} className="animate-spin" />
          Cargando…
        </p>
      ) : errorCarga ? (
        <div className="py-12 text-center">
          <button
            type="button"
            className="instrumento-agregar"
            onClick={() => setReintento((n) => n + 1)}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <form
          ref={formulario}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void guardar();
          }}
          aria-busy={guardando}
          className="mx-auto max-w-3xl space-y-6"
        >
          <fieldset disabled={guardando} className="min-w-0 space-y-5">
            <div>
              <label
                htmlFor={`${prefijo}-nombre`}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nombre de la lista de cotejo
              </label>
              <input
                id={`${prefijo}-nombre`}
                name="nombre"
                maxLength={150}
                value={nombre}
                readOnly={soloLectura}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor={`${prefijo}-indicador`}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Indicador o descripción
              </label>
              <CampoTexto
                id={`${prefijo}-indicador`}
                name="indicador"
                rows={3}
                maxAltura={220}
                value={indicador}
                readOnly={soloLectura}
                onChange={(e) => setIndicador(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            {puedeCambiarVisibilidad && !soloLectura && (
              <label className="inline-flex min-h-10 items-center gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 accent-[#165bc3]"
                />
                Visible para todos
              </label>
            )}
          </fieldset>
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-slate-700">Opciones</h2>
              <button
                type="button"
                data-vista-previa
                disabled={guardando}
                onClick={() => void abrirPrevia()}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-600 hover:bg-white disabled:opacity-40"
              >
                <Eye size={16} aria-hidden="true" />
                Vista previa
              </button>
            </div>
            <DndContext
              sensors={sensores}
              collisionDetection={closestCenter}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    "Pulsa espacio para tomar una opción, usa las flechas para moverla y pulsa espacio para soltarla. Escape cancela el movimiento.",
                },
              }}
              onDragEnd={({ active, over }) => {
                if (!over || active.id === over.id || guardando || soloLectura)
                  return;
                setOpciones((actual) => {
                  const a = actual.findIndex((o) => o.id === active.id),
                    b = actual.findIndex((o) => o.id === over.id);
                  return a < 0 || b < 0
                    ? actual
                    : ordenarOpciones(arrayMove(actual, a, b));
                });
              }}
            >
              <SortableContext
                items={opciones.map((o) => o.id)}
                strategy={verticalListSortingStrategy}
              >
                <ul className="space-y-3">
                  {opciones.map((o) => (
                    <OpcionCotejoFila
                      key={o.id}
                      opcion={o}
                      nombreGrupo={`${prefijo}-correcta`}
                      bloqueada={guardando}
                      soloLectura={soloLectura}
                      onCambiarTexto={(etiqueta) =>
                        setOpciones((actual) =>
                          actual.map((x) =>
                            x.id === o.id ? { ...x, etiqueta } : x,
                          ),
                        )
                      }
                      onCorrecta={() =>
                        setOpciones((actual) =>
                          actual.map((x) => ({
                            ...x,
                            puntaje: x.id === o.id ? 100 : 0,
                          })),
                        )
                      }
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          </div>
          {!soloLectura && (
            <div className="flex justify-end border-t border-slate-200/80 pt-5">
              <button
                type="submit"
                disabled={guardando}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1e1e24] px-5 text-sm font-medium text-white shadow-sm hover:bg-slate-700 disabled:opacity-40"
              >
                {guardando ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} aria-hidden="true" />
                )}
                {guardando
                  ? "Guardando…"
                  : enModelo
                    ? "Aplicar al modelo"
                    : idActual === undefined
                      ? "Agregar"
                      : "Guardar cambios"}
              </button>
            </div>
          )}
        </form>
      )}
    </PanelContenido>
  );
}
