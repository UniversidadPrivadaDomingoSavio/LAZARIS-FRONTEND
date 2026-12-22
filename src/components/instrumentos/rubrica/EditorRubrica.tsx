import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { LoaderCircle, Save } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import { alerta, mostrarEspera } from "../../ui/alertas";
import VistaPreviaInstrumento from "../compartidos/VistaPreviaInstrumento";
import { servicioPlantillasRubrica } from "../../../services/rubricas";
import MatrizRubrica from "./MatrizRubrica";
import {
  cargarBorrador,
  celdaVacia,
  crearFila,
  crearNivel,
  datosGuardar,
  validarFormulario,
  vistaRubrica,
} from "./rubricaUtils";
import type {
  CeldaBorrador,
  FilaBorrador,
  NivelRubrica,
  Rubrica,
  ServicioRubrica,
} from "./types";

interface Props {
  idRubrica?: number; // rubrica_plantilla.id; el editor no depende de la URL.
  servicio?: ServicioRubrica;
  puedeCambiarVisibilidad?: boolean;
  enModelo?: boolean;
  onGuardado?: (rubrica: Rubrica) => void;
  onCancelar?: () => void;
}
export default function EditorRubrica({
  idRubrica,
  servicio = servicioPlantillasRubrica,
  puedeCambiarVisibilidad = false,
  enModelo = false,
  onGuardado,
  onCancelar,
}: Props) {
  const [idActual, setIdActual] = useState(idRubrica);
  const [nombre, setNombre] = useState("");
  const [visible, setVisible] = useState(false);
  const [niveles, setNiveles] = useState<NivelRubrica[]>([]);
  const [filas, setFilas] = useState<FilaBorrador[]>([]);
  const [soloLectura, setSoloLectura] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);
  const temporal = useRef(-6);
  const vigente = useRef(0);
  const envioEnCurso = useRef(false);
  const prefijo = useId();

  function aplicar(rubrica: Rubrica) {
    const borrador = cargarBorrador(rubrica);
    setIdActual(rubrica.id);
    setNombre(rubrica.nombre);
    setVisible(rubrica.es_visible);
    setNiveles(borrador.niveles);
    setFilas(borrador.filas);
    setSoloLectura(!rubrica.puede_editar);
  }
  useEffect(() => {
    const controlador = new AbortController();
    const version = ++vigente.current;
    setCargando(true);
    setErrorCarga(false);
    setGuardando(false);
    setVistaPrevia(false);
    envioEnCurso.current = false;
    temporal.current = -6;
    setIdActual(idRubrica);
    async function cargar() {
      try {
        if (idRubrica === undefined) {
          const nuevos = [-1, -2, -3].map(crearNivel);
          setNombre("");
          setVisible(false);
          setSoloLectura(false);
          setNiveles(nuevos);
          setFilas([crearFila(-4, nuevos), crearFila(-5, nuevos)]);
        } else {
          const rubrica = await servicio.obtener(idRubrica, controlador.signal);
          if (controlador.signal.aborted || vigente.current !== version) return;
          aplicar(rubrica);
        }
      } catch (fallo) {
        if (controlador.signal.aborted || vigente.current !== version) return;
        setErrorCarga(true);
        void alerta.fire({
          icon: "error",
          titleText: "No se pudo cargar la rúbrica",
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
  }, [idRubrica, servicio, reintento]);

  function insertarNivel(indice: number) {
    const nuevo = crearNivel(temporal.current--);
    setNiveles((actual) => [
      ...actual.slice(0, indice + 1),
      nuevo,
      ...actual.slice(indice + 1),
    ]);
    setFilas((actual) =>
      actual.map((f) => ({
        ...f,
        celdas: { ...f.celdas, [nuevo.id]: celdaVacia() },
      })),
    );
  }
  function eliminarNivel(id: number) {
    if (niveles.length <= 2) return;
    setNiveles((actual) => actual.filter((n) => n.id !== id));
    setFilas((actual) =>
      actual.map((f) => {
        const celdas = { ...f.celdas };
        delete celdas[id];
        return { ...f, celdas };
      }),
    );
  }
  function insertarFila(indice: number) {
    const nueva = crearFila(temporal.current--, niveles);
    setFilas((actual) => [
      ...actual.slice(0, indice + 1),
      nueva,
      ...actual.slice(indice + 1),
    ]);
  }
  function cambiarFila(id: number, cambios: Partial<FilaBorrador>) {
    setFilas((actual) =>
      actual.map((f) => (f.id === id ? { ...f, ...cambios } : f)),
    );
  }
  function cambiarCelda(
    fila: number,
    nivel: number,
    cambios: Partial<CeldaBorrador>,
  ) {
    setFilas((actual) =>
      actual.map((f) =>
        f.id === fila
          ? {
              ...f,
              celdas: {
                ...f.celdas,
                [nivel]: { ...f.celdas[nivel], ...cambios },
              },
            }
          : f,
      ),
    );
  }
  function mover({ active, over }: DragEndEvent) {
    if (
      !over ||
      active.id === over.id ||
      guardando ||
      soloLectura ||
      active.data.current?.tipo !== over.data.current?.tipo
    )
      return;
    if (active.data.current?.tipo === "nivel") {
      setNiveles((actual) => {
        const a = actual.findIndex((n) => `nivel-${n.id}` === active.id),
          b = actual.findIndex((n) => `nivel-${n.id}` === over.id);
        return a < 0 || b < 0 ? actual : arrayMove(actual, a, b);
      });
    } else {
      setFilas((actual) => {
        const a = actual.findIndex((f) => `fila-${f.id}` === active.id),
          b = actual.findIndex((f) => `fila-${f.id}` === over.id);
        return a < 0 || b < 0 ? actual : arrayMove(actual, a, b);
      });
    }
  }
  async function revisar(version: number) {
    const error = validarFormulario(nombre, niveles, filas);
    if (!error) return true;
    await alerta.fire({
      icon: "warning",
      titleText: "Revisa los datos",
      text: error.mensaje,
      returnFocus: false,
    });
    if (vigente.current === version) {
      const campo = formulario.current?.elements.namedItem(error.campo);
      if (campo instanceof HTMLElement) campo.focus();
    }
    return false;
  }
  async function abrirVistaPrevia() {
    if (envioEnCurso.current || alerta.isVisible()) return;
    envioEnCurso.current = true;
    const version = vigente.current;
    try {
      if ((await revisar(version)) && vigente.current === version)
        setVistaPrevia(true);
    } finally {
      if (vigente.current === version) envioEnCurso.current = false;
    }
  }
  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    if (envioEnCurso.current || soloLectura || alerta.isVisible()) return;
    envioEnCurso.current = true;
    const version = vigente.current,
      esNueva = idActual === undefined;
    try {
      if (!(await revisar(version)) || vigente.current !== version) return;
      setGuardando(true);
      mostrarEspera(
        enModelo
          ? "Aplicando cambios…"
          : esNueva
            ? "Agregando rúbrica…"
            : "Guardando cambios…",
      );
      const datos = datosGuardar(
        nombre,
        niveles,
        filas,
        puedeCambiarVisibilidad ? visible : undefined,
      );
      const guardada =
        idActual === undefined
          ? await servicio.crear(datos)
          : await servicio.actualizar(idActual, datos);
      if (vigente.current !== version) return;
      aplicar(guardada);
      await alerta.fire({
        icon: "success",
        titleText: enModelo
          ? "Instrumento aplicado al modelo"
          : esNueva
            ? "Rúbrica agregada"
            : "Cambios guardados",
        timer: 1200,
        showConfirmButton: false,
      });
      if (vigente.current === version) onGuardado?.(guardada);
    } catch (fallo) {
      if (vigente.current === version)
        await alerta.fire({
          icon: "error",
          titleText: "No se pudo guardar",
          text:
            fallo instanceof Error ? fallo.message : "Inténtalo nuevamente.",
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
        tipo="Rúbrica"
        datos={vistaRubrica(nombre, niveles, filas)}
        onVolver={() => {
          setVistaPrevia(false);
          requestAnimationFrame(() =>
            formulario.current
              ?.querySelector<HTMLButtonElement>("[data-vista-previa]")
              ?.focus(),
          );
        }}
      />
    );
  const titulo = enModelo
    ? "Configurar Rúbrica"
    : soloLectura
      ? "Consultar Rúbrica"
      : idActual === undefined
        ? "Agregar Rúbrica"
        : "Editar Rúbrica";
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
          <LoaderCircle className="animate-spin" size={17} />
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
          onSubmit={guardar}
          noValidate
          aria-busy={guardando}
          className="min-w-0 space-y-5"
        >
          <fieldset disabled={guardando} className="min-w-0 space-y-3">
            <div>
              <label
                htmlFor={`${prefijo}-nombre`}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nombre de la rúbrica
              </label>
              <input
                id={`${prefijo}-nombre`}
                name="nombre"
                required
                maxLength={150}
                readOnly={soloLectura}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
          <MatrizRubrica
            niveles={niveles}
            filas={filas}
            bloqueada={guardando || soloLectura}
            soloLectura={soloLectura}
            onMover={mover}
            onCambiarNivel={(id, texto) =>
              setNiveles((actual) =>
                actual.map((n) =>
                  n.id === id ? { ...n, encabezado: texto } : n,
                ),
              )
            }
            onCambiarFila={cambiarFila}
            onCambiarCelda={cambiarCelda}
            onInsertarNivel={insertarNivel}
            onEliminarNivel={eliminarNivel}
            onInsertarFila={insertarFila}
            onEliminarFila={(id) =>
              setFilas((actual) =>
                actual.length <= 1 ? actual : actual.filter((f) => f.id !== id),
              )
            }
            onVistaPrevia={() => void abrirVistaPrevia()}
          />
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
                  <Save size={16} />
                )}{" "}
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
