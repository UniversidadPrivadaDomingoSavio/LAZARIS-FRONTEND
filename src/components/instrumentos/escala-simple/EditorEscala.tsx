import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Eye, LoaderCircle, Plus, Save } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import VistaPreviaInstrumento from "../compartidos/VistaPreviaInstrumento";
import { vistaEscalaSimple } from "../compartidos/vistaEscala";
import { alerta, mostrarEspera } from "../../ui/alertas";
import { servicioPlantillasEscala } from "../../../services/escalasSimples";
import OpcionFila from "./OpcionFila";
import ValoracionEscala from "../compartidos/ValoracionEscala";
import { crearOpcion, deducirSentido, normalizar } from "./escalaUtils";
import type {
  EscalaSimple,
  OpcionEscala,
  SentidoValoracion,
  ServicioEscala,
} from "./types";

interface Props {
  idEscala?: number;
  servicio?: ServicioEscala;
  puedeCambiarVisibilidad?: boolean;
  enModelo?: boolean;
  onGuardado?: (escala: EscalaSimple) => void;
  onCancelar?: () => void;
}

export default function EditorEscala({
  idEscala,
  servicio = servicioPlantillasEscala,
  puedeCambiarVisibilidad = false,
  enModelo = false,
  onGuardado,
  onCancelar,
}: Props) {
  const [idActual, setIdActual] = useState(idEscala);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const formularioRef = useRef<HTMLFormElement>(null);
  const [nombre, setNombre] = useState("");
  const [indicador, setIndicador] = useState("");
  const [visible, setVisible] = useState(false);
  const [sentido, setSentido] = useState<SentidoValoracion>("ascendente");
  const [opciones, setOpciones] = useState<OpcionEscala[]>([]);
  const [soloLectura, setSoloLectura] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const [reintento, setReintento] = useState(0);
  const temporal = useRef(-3);
  const envioEnCurso = useRef(false);
  const vigente = useRef(0);
  const prefijo = useId();

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    const controlador = new AbortController();
    const version = ++vigente.current;
    setCargando(true);
    setErrorCarga(false);
    setGuardando(false);
    envioEnCurso.current = false;
    setIdActual(idEscala);
    setVistaPrevia(false);
    temporal.current = -3;

    async function cargar() {
      try {
        if (idEscala === undefined) {
          setNombre("");
          setIndicador("");
          setVisible(false);
          setSentido("ascendente");
          setOpciones(
            normalizar([crearOpcion(-1), crearOpcion(-2)], "ascendente"),
          );
          setSoloLectura(false);
        } else {
          const escala = await servicio.obtener(idEscala, controlador.signal);
          if (controlador.signal.aborted || vigente.current !== version) return;
          setNombre(escala.nombre);
          setIndicador(escala.indicador);
          setVisible(escala.es_visible);
          setSentido(deducirSentido(escala.opciones));
          setOpciones([...escala.opciones].sort((a, b) => a.orden - b.orden));
          setSoloLectura(!escala.puede_editar);
        }
      } catch (fallo) {
        if (controlador.signal.aborted || vigente.current !== version) return;
        setErrorCarga(true);
        void alerta.fire({
          icon: "error",
          titleText: "No se pudo cargar la escala",
          text:
            fallo instanceof Error ? fallo.message : "Inténtalo nuevamente.",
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
      if (envioEnCurso.current) alerta.close();
    };
  }, [idEscala, servicio, reintento]);

  function cambiarSentido(nuevo: SentidoValoracion) {
    setSentido(nuevo);
    setOpciones((actuales) => normalizar(actuales, nuevo));
  }

  function insertar(indice: number) {
    const nueva = crearOpcion(temporal.current--);
    setOpciones((actuales) =>
      normalizar(
        [
          ...actuales.slice(0, indice + 1),
          nueva,
          ...actuales.slice(indice + 1),
        ],
        sentido,
      ),
    );
  }

  function alArrastrar({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id || guardando || soloLectura) return;
    setOpciones((actuales) => {
      const desde = actuales.findIndex((opcion) => opcion.id === active.id);
      const hasta = actuales.findIndex((opcion) => opcion.id === over.id);
      if (desde < 0 || hasta < 0) return actuales;
      return normalizar(arrayMove(actuales, desde, hasta), sentido);
    });
  }

  function validarFormulario() {
    if (!nombre.trim())
      return { mensaje: "Escribe el nombre de la escala.", campo: "nombre" };
    if (nombre.trim().length > 150)
      return {
        mensaje: "El nombre admite hasta 150 caracteres.",
        campo: "nombre",
      };
    if (!indicador.trim())
      return {
        mensaje: "Escribe el indicador o la descripción.",
        campo: "indicador",
      };
    if (opciones.length < 2)
      return { mensaje: "Agrega al menos dos opciones.", campo: "" };
    const indice = opciones.findIndex(
      (opcion) =>
        !opcion.etiqueta.trim() || opcion.etiqueta.trim().length > 200,
    );
    if (indice !== -1)
      return {
        mensaje: !opciones[indice].etiqueta.trim()
          ? `Escribe el texto de la opción ${indice + 1}.`
          : `La opción ${indice + 1} admite hasta 200 caracteres.`,
        campo: `opcion-${opciones[indice].id}`,
      };
    return null;
  }

  async function abrirVistaPrevia() {
    if (envioEnCurso.current || guardando || alerta.isVisible()) return;
    envioEnCurso.current = true;
    const version = vigente.current;
    try {
      const validacion = validarFormulario();
      if (validacion) {
        await alerta.fire({
          icon: "warning",
          titleText: "Revisa los datos",
          text: validacion.mensaje,
          returnFocus: false,
        });
        if (version === vigente.current) {
          const campo = formularioRef.current?.elements.namedItem(
            validacion.campo,
          );
          if (campo instanceof HTMLElement) campo.focus();
        }
      } else {
        setVistaPrevia(true);
      }
    } finally {
      if (version === vigente.current) envioEnCurso.current = false;
    }
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (envioEnCurso.current || soloLectura) return;
    envioEnCurso.current = true;
    const formulario = evento.currentTarget;
    const version = vigente.current;
    const esNueva = idActual === undefined;

    try {
      const validacion = validarFormulario();
      if (validacion) {
        await alerta.fire({
          icon: "warning",
          titleText: "Revisa los datos",
          text: validacion.mensaje,
          returnFocus: false,
        });
        if (vigente.current === version) {
          const campo = formulario.elements.namedItem(validacion.campo);
          if (campo instanceof HTMLElement) campo.focus();
        }
        return;
      }

      setGuardando(true);
      mostrarEspera(
        enModelo
          ? "Aplicando cambios…"
          : esNueva
            ? "Agregando escala…"
            : "Guardando cambios…",
      );
      const datos = {
        nombre: nombre.trim(),
        indicador: indicador.trim(),
        sentido,
        ...(puedeCambiarVisibilidad ? { es_visible: visible } : {}),
        opciones: opciones.map((opcion) => ({
          ...(opcion.id > 0 ? { id: opcion.id } : {}),
          etiqueta: opcion.etiqueta.trim(),
        })),
      };
      const escala =
        idActual === undefined
          ? await servicio.crear(datos)
          : await servicio.actualizar(idActual, datos);
      if (vigente.current !== version) return;
      setIdActual(escala.id);
      setNombre(escala.nombre);
      setIndicador(escala.indicador);
      setOpciones(escala.opciones);
      setVisible(escala.es_visible);
      await alerta.fire({
        icon: "success",
        titleText: enModelo
          ? "Instrumento aplicado al modelo"
          : esNueva
            ? "Escala agregada"
            : "Cambios guardados",
        timer: 1200,
        showConfirmButton: false,
      });
      if (vigente.current === version) onGuardado?.(escala);
    } catch (fallo) {
      if (vigente.current !== version) return;
      await alerta.fire({
        icon: "error",
        titleText: "No se pudo guardar",
        text: fallo instanceof Error ? fallo.message : "Inténtalo nuevamente.",
      });
    } finally {
      if (vigente.current === version) {
        envioEnCurso.current = false;
        setGuardando(false);
      }
    }
  }

  if (vistaPrevia)
    return (
      <VistaPreviaInstrumento
        tipo="Escala Simple"
        datos={vistaEscalaSimple(nombre, indicador, opciones)}
        onVolver={() => {
          setVistaPrevia(false);
          requestAnimationFrame(() =>
            formularioRef.current
              ?.querySelector<HTMLButtonElement>("[data-vista-previa]")
              ?.focus(),
          );
        }}
      />
    );

  const titulo = enModelo
    ? "Configurar Escala Simple"
    : soloLectura
      ? "Consultar Escala Simple"
      : idActual === undefined
        ? "Agregar Escala Simple"
        : "Editar Escala Simple";

  return (
    <PanelContenido
      titulo={titulo}
      onVolver={onCancelar}
      volverDeshabilitado={guardando}
    >
      {cargando ? (
        <p
          role="status"
          className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400"
        >
          <LoaderCircle className="animate-spin" size={17} /> Cargando…
        </p>
      ) : errorCarga ? (
        <div className="py-12 text-center">
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <form
          ref={formularioRef}
          onSubmit={guardar}
          noValidate
          aria-busy={guardando}
          className="mx-auto max-w-3xl space-y-6"
        >
          <fieldset disabled={guardando} className="min-w-0 space-y-5">
            <div>
              <label
                htmlFor={`${prefijo}-nombre`}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nombre de la escala
              </label>
              <input
                id={`${prefijo}-nombre`}
                name="nombre"
                value={nombre}
                required
                maxLength={150}
                readOnly={soloLectura}
                onChange={(event) => setNombre(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor={`${prefijo}-indicador`}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Indicador o descripción
              </label>
              <textarea
                id={`${prefijo}-indicador`}
                name="indicador"
                value={indicador}
                required
                rows={3}
                readOnly={soloLectura}
                onChange={(event) => setIndicador(event.target.value)}
                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            {puedeCambiarVisibilidad && !soloLectura && (
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(event) => setVisible(event.target.checked)}
                  className="h-4 w-4 rounded accent-[#165bc3]"
                />
                Visible para todos
              </label>
            )}
          </fieldset>

          <div className="flex justify-end">
            <button
              type="button"
              data-vista-previa
              onClick={() => void abrirVistaPrevia()}
              disabled={guardando}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-600 hover:bg-white disabled:opacity-40"
            >
              <Eye size={16} aria-hidden="true" /> Vista previa
            </button>
          </div>

          <ValoracionEscala
            sentido={sentido}
            bloqueada={guardando || soloLectura}
            onCambiar={cambiarSentido}
          />

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-slate-700">Opciones</h2>
              {!soloLectura && (
                <button
                  type="button"
                  onClick={() => insertar(opciones.length - 1)}
                  disabled={guardando}
                  className="instrumento-agregar"
                >
                  <Plus size={16} aria-hidden="true" /> Agregar opción
                </button>
              )}
            </div>
            <DndContext
              sensors={sensores}
              collisionDetection={closestCenter}
              onDragEnd={alArrastrar}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    "Pulsa espacio para tomar una opción, usa las flechas para moverla y pulsa espacio para soltarla. Escape cancela el movimiento.",
                },
              }}
            >
              <SortableContext
                items={opciones.map((opcion) => opcion.id)}
                strategy={verticalListSortingStrategy}
              >
                <ul className="space-y-3">
                  {opciones.map((opcion, indice) => (
                    <OpcionFila
                      key={opcion.id}
                      opcion={opcion}
                      bloqueada={guardando || soloLectura}
                      soloLectura={soloLectura}
                      puedeEliminar={opciones.length > 2}
                      onCambiarTexto={(id, texto) =>
                        setOpciones((actuales) =>
                          actuales.map((item) =>
                            item.id === id
                              ? { ...item, etiqueta: texto }
                              : item,
                          ),
                        )
                      }
                      onInsertar={() => insertar(indice)}
                      onEliminar={() =>
                        setOpciones((actuales) =>
                          normalizar(
                            actuales.filter((item) => item.id !== opcion.id),
                            sentido,
                          ),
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
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1e1e24] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-wait disabled:opacity-40"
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
