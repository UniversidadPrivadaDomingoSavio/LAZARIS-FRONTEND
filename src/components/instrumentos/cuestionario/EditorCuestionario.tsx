import { useEffect, useId, useRef, useState } from "react";
import { Eye, LoaderCircle, Save } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import { alerta, mostrarEspera } from "../../ui/alertas";
import CampoTexto from "../compartidos/CampoTexto";
import { servicioPlantillasCuestionario } from "../../../services/cuestionarios";
import BancoPreguntas from "./BancoPreguntas";
import EditorPregunta from "./EditorPregunta";
import VistaPreviaCuestionario from "./VistaPreviaCuestionario";
import { elegirTipoPregunta } from "./modales";
import {
  TIPOS,
  cargarBorrador,
  crearCuestionario,
  crearPregunta,
  datosGuardar,
  sumarPreguntas,
  validarCuestionario,
} from "./cuestionarioUtils";
import type {
  Cuestionario,
  CuestionarioBorrador,
  PreguntaBorrador,
  ServicioCuestionario,
} from "./types";
import "./cuestionario.css";

interface Props {
  idCuestionario?: number;
  servicio?: ServicioCuestionario;
  puedeCambiarVisibilidad?: boolean;
  enModelo?: boolean;
  onGuardado?: (cuestionario: Cuestionario) => void;
  onCancelar?: () => void;
}
export default function EditorCuestionario({
  idCuestionario,
  servicio = servicioPlantillasCuestionario,
  puedeCambiarVisibilidad = false,
  enModelo = false,
  onGuardado,
  onCancelar,
}: Props) {
  const [idActual, setIdActual] = useState(idCuestionario);
  const [datos, setDatos] = useState<CuestionarioBorrador>(crearCuestionario);
  const [tab, setTab] = useState<"cuestionario" | "banco">("cuestionario");
  const [pregunta, setPregunta] = useState<PreguntaBorrador | null>(null);
  const [previa, setPrevia] = useState(false);
  const [soloLectura, setSoloLectura] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const vigente = useRef(0),
    temporal = useRef(-1),
    ocupado = useRef(false);
  const inicial = useRef(""),
    inicialPregunta = useRef("");
  const contenido = useRef<HTMLDivElement>(null);
  const prefijo = useId();
  const siguienteId = () => temporal.current--;

  function aplicar(c: Cuestionario) {
    const borrador = cargarBorrador(c);
    setDatos(borrador);
    setIdActual(c.id);
    setSoloLectura(!c.puede_editar);
    inicial.current = JSON.stringify(borrador);
  }
  useEffect(() => {
    const controlador = new AbortController(),
      version = ++vigente.current;
    setCargando(true);
    setErrorCarga(false);
    setGuardando(false);
    setPregunta(null);
    setPrevia(false);
    ocupado.current = false;
    temporal.current = -1;
    setIdActual(idCuestionario);
    async function cargar() {
      try {
        if (idCuestionario === undefined) {
          const nuevo = crearCuestionario();
          setDatos(nuevo);
          inicial.current = JSON.stringify(nuevo);
          setSoloLectura(false);
          setTab("cuestionario");
        } else {
          const c = await servicio.obtener(idCuestionario, controlador.signal);
          if (controlador.signal.aborted || vigente.current !== version) return;
          aplicar(c);
          setTab("banco");
        }
      } catch (error) {
        if (controlador.signal.aborted || vigente.current !== version) return;
        setErrorCarga(true);
        void alerta.fire({
          icon: "error",
          titleText: "No se pudo cargar el cuestionario",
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
  }, [idCuestionario, servicio, reintento]);

  function editarPregunta(p: PreguntaBorrador) {
    const copia = structuredClone(p);
    inicialPregunta.current = JSON.stringify(copia);
    setPregunta(copia);
  }
  async function agregarPregunta() {
    if (ocupado.current || soloLectura || alerta.isVisible()) return;
    const version = vigente.current;
    ocupado.current = true;
    try {
      const tipo = await elegirTipoPregunta();
      if (tipo && vigente.current === version)
        editarPregunta(crearPregunta(tipo, siguienteId));
    } finally {
      if (vigente.current === version) ocupado.current = false;
    }
  }
  async function descartar(cambio: boolean) {
    if (!cambio) return true;
    const resultado = await alerta.fire({
      icon: "question",
      titleText: "¿Descartar los cambios?",
      showCancelButton: true,
      confirmButtonText: "Descartar",
      cancelButtonText: "Seguir editando",
      focusCancel: true,
    });
    return resultado.isConfirmed;
  }
  async function volver() {
    if (ocupado.current || guardando || alerta.isVisible()) return;
    const version = vigente.current;
    ocupado.current = true;
    try {
      const cambio =
        !soloLectura &&
        (pregunta
          ? JSON.stringify(pregunta) !== inicialPregunta.current
          : JSON.stringify(datos) !== inicial.current);
      if (!(await descartar(cambio)) || vigente.current !== version) return;
      if (pregunta) {
        setPregunta(null);
        setTab("banco");
      } else onCancelar?.();
    } finally {
      if (vigente.current === version) ocupado.current = false;
    }
  }
  async function eliminarPregunta(p: PreguntaBorrador) {
    if (ocupado.current || soloLectura || alerta.isVisible()) return;
    const version = vigente.current;
    ocupado.current = true;
    try {
      const r = await alerta.fire({
        icon: "warning",
        titleText: "¿Eliminar la pregunta?",
        text: p.nombre,
        showCancelButton: true,
        confirmButtonText: "Eliminar",
        cancelButtonText: "Cancelar",
        focusCancel: true,
      });
      if (r.isConfirmed && vigente.current === version)
        setDatos((d) => ({
          ...d,
          preguntas: d.preguntas.filter((q) => q.id !== p.id),
        }));
    } finally {
      if (vigente.current === version) ocupado.current = false;
    }
  }
  async function revisar(version: number) {
    const error = validarCuestionario(datos);
    if (!error) return true;
    if (error.preguntaId !== undefined) {
      const p = datos.preguntas.find((p) => p.id === error.preguntaId);
      if (p) editarPregunta(p);
    } else setTab(error.campo === "banco" ? "banco" : "cuestionario");
    await alerta.fire({
      icon: "warning",
      titleText: "Revisa los datos",
      text: error.mensaje,
      returnFocus: false,
    });
    if (vigente.current === version)
      requestAnimationFrame(() => {
        const campo = contenido.current?.querySelector<HTMLElement>(
          `[name="${error.campo}"], [id="${error.campo}"]`,
        );
        (
          campo ??
          contenido.current?.querySelector<HTMLElement>(
            'input[aria-invalid="true"], .button-add',
          )
        )?.focus();
      });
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
            ? "Agregando cuestionario…"
            : "Guardando cambios…",
      );
      const payload = datosGuardar(datos, puedeCambiarVisibilidad);
      const c =
        idActual === undefined
          ? await servicio.crear(payload)
          : await servicio.actualizar(idActual, payload);
      if (vigente.current !== version) return;
      aplicar(c);
      await alerta.fire({
        icon: "success",
        titleText: enModelo
          ? "Instrumento aplicado al modelo"
          : nueva
            ? "Cuestionario agregado"
            : "Cambios guardados",
        timer: 1200,
        showConfirmButton: false,
      });
      if (vigente.current === version) onGuardado?.(c);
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
      <VistaPreviaCuestionario
        datos={datos}
        onVolver={() => {
          setPrevia(false);
          requestAnimationFrame(() =>
            contenido.current
              ?.querySelector<HTMLButtonElement>("[data-previa]")
              ?.focus(),
          );
        }}
      />
    );
  const existente = pregunta
    ? datos.preguntas.some((p) => p.id === pregunta.id)
    : false;
  const titulo = pregunta
    ? `${soloLectura ? "Consultar" : existente ? "Editar" : "Agregar"} pregunta: ${TIPOS[pregunta.tipo].nombre}`
    : "Configuración: Cuestionario";
  return (
    <PanelContenido
      titulo={titulo}
      onVolver={pregunta || onCancelar ? () => void volver() : undefined}
      volverDeshabilitado={guardando}
    >
      <div className="cuestionario" ref={contenido}>
        {cargando ? (
          <p className="empty" role="status">
            <LoaderCircle className="inline animate-spin" size={17} /> Cargando…
          </p>
        ) : errorCarga ? (
          <div className="empty">
            <button
              type="button"
              className="button button-add"
              onClick={() => setReintento((v) => v + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : pregunta ? (
          <EditorPregunta
            pregunta={pregunta}
            existente={existente}
            soloLectura={soloLectura}
            siguienteId={siguienteId}
            totalOtras={sumarPreguntas(
              datos.preguntas.filter((p) => p.id !== pregunta.id),
            )}
            onCambiar={setPregunta}
            onCancelar={() => void volver()}
            onGuardar={() => {
              setDatos((d) => ({
                ...d,
                preguntas: existente
                  ? d.preguntas.map((p) =>
                      p.id === pregunta.id ? pregunta : p,
                    )
                  : [...d.preguntas, pregunta],
              }));
              setPregunta(null);
              setTab("banco");
            }}
          />
        ) : (
          <form
            noValidate
            aria-busy={guardando}
            onSubmit={(e) => {
              e.preventDefault();
              void guardar();
            }}
          >
            <div
              className="tabs"
              role="tablist"
              aria-label="Configuración del cuestionario"
              onKeyDown={(e) => {
                if (
                  !["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key) ||
                  guardando
                )
                  return;
                e.preventDefault();
                const siguiente =
                  e.key === "Home"
                    ? "cuestionario"
                    : e.key === "End"
                      ? "banco"
                      : tab === "banco"
                        ? "cuestionario"
                        : "banco";
                setTab(siguiente);
                document.getElementById(`${prefijo}-${siguiente}`)?.focus();
              }}
            >
              {(["cuestionario", "banco"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className="tab"
                  id={`${prefijo}-${t}`}
                  role="tab"
                  aria-selected={tab === t}
                  aria-controls={`${prefijo}-contenido`}
                  tabIndex={tab === t ? 0 : -1}
                  disabled={guardando}
                  onClick={() => setTab(t)}
                >
                  {t === "cuestionario" ? "Cuestionario" : "Banco de preguntas"}
                </button>
              ))}
            </div>
            <div
              className="tab-content"
              id={`${prefijo}-contenido`}
              role="tabpanel"
              aria-labelledby={`${prefijo}-${tab}`}
            >
              {tab === "cuestionario" ? (
                <fieldset disabled={guardando}>
                  <div className="fields">
                    <div className="field">
                      <label htmlFor={`${prefijo}-nombre`}>
                        Nombre del cuestionario
                      </label>
                      <input
                        id={`${prefijo}-nombre`}
                        name="nombre"
                        type="text"
                        maxLength={150}
                        readOnly={soloLectura}
                        value={datos.nombre}
                        onChange={(e) =>
                          setDatos({ ...datos, nombre: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`${prefijo}-instrucciones`}>
                        Instrucciones
                      </label>
                      <CampoTexto
                        id={`${prefijo}-instrucciones`}
                        name="instrucciones"
                        rows={4}
                        maxAltura={220}
                        value={datos.instrucciones}
                        readOnly={soloLectura}
                        onChange={(e) =>
                          setDatos({ ...datos, instrucciones: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  {puedeCambiarVisibilidad && !soloLectura && (
                    <label className="visibility">
                      <input
                        type="checkbox"
                        checked={datos.es_visible}
                        onChange={(e) =>
                          setDatos({ ...datos, es_visible: e.target.checked })
                        }
                      />
                      Visible para todos
                    </label>
                  )}
                </fieldset>
              ) : (
                <BancoPreguntas
                  preguntas={datos.preguntas}
                  bloqueado={guardando}
                  soloLectura={soloLectura}
                  onCambiar={(preguntas) => setDatos({ ...datos, preguntas })}
                  onAgregar={() => void agregarPregunta()}
                  onEditar={editarPregunta}
                  onEliminar={(p) => void eliminarPregunta(p)}
                />
              )}
            </div>
            <footer className="form-footer">
              <button
                type="button"
                className="button button-quiet"
                data-previa
                disabled={guardando}
                onClick={() => void abrirPrevia()}
              >
                <Eye aria-hidden="true" />
                Vista previa
              </button>
              {!soloLectura && (
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={guardando}
                >
                  {guardando ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {enModelo
                    ? "Aplicar al modelo"
                    : idActual === undefined
                      ? "Agregar cuestionario"
                      : "Guardar cambios"}
                </button>
              )}
            </footer>
          </form>
        )}
      </div>
    </PanelContenido>
  );
}
