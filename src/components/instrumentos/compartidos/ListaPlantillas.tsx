import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Eye, EyeOff, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import PanelContenido from "../../ui/PanelContenido";
import { alerta, mostrarEspera } from "../../ui/alertas";
import type { ResumenPlantilla } from "./types";
import type { Usuario } from "../../../auth/sesion";

interface Props {
  usuario: Usuario;
  titulo: string;
  ruta: string;
  listar: (signal?: AbortSignal) => Promise<ResumenPlantilla[]>;
  eliminar: (id: number) => Promise<void>;
}

export default function ListaPlantillas({
  usuario,
  titulo,
  ruta,
  listar,
  eliminar: eliminarPlantilla,
}: Props) {
  const [escalas, setEscalas] = useState<ResumenPlantilla[]>([]);
  const [cargando, setCargando] = useState(true);
  const [falloCarga, setFalloCarga] = useState(false);
  const [version, setVersion] = useState(0);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const operacion = useRef(false);
  const montado = useRef(false);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      if (operacion.current) alerta.close();
    };
  }, []);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setFalloCarga(false);
    listar(controlador.signal)
      .then((datos) => {
        if (!controlador.signal.aborted) setEscalas(datos);
      })
      .catch((fallo) => {
        if (controlador.signal.aborted) return;
        setFalloCarga(true);
        void alerta.fire({
          icon: "error",
          titleText: "No se pudo cargar la lista",
          text:
            fallo instanceof Error ? fallo.message : "Inténtalo nuevamente.",
        });
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargando(false);
      });
    return () => controlador.abort();
  }, [version, listar]);

  async function eliminar(escala: ResumenPlantilla) {
    if (operacion.current) return;
    operacion.current = true;
    try {
      const confirmacion = await alerta.fire({
        titleText: "¿Eliminar plantilla?",
        text: escala.nombre,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Eliminar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#b91c1c",
        focusCancel: true,
      });
      if (!confirmacion.isConfirmed || !montado.current) return;
      setEliminando(escala.id);
      mostrarEspera("Eliminando plantilla…");
      await eliminarPlantilla(escala.id);
      if (!montado.current) return;
      setEscalas((actuales) =>
        actuales.filter((item) => item.id !== escala.id),
      );
      await alerta.fire({
        icon: "success",
        titleText: "Plantilla eliminada",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (fallo) {
      if (!montado.current) return;
      await alerta.fire({
        icon: "error",
        titleText: "No se pudo eliminar",
        text: fallo instanceof Error ? fallo.message : "Inténtalo nuevamente.",
      });
    } finally {
      if (montado.current) setEliminando(null);
      operacion.current = false;
    }
  }

  return (
    <PanelContenido titulo={titulo}>
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-slate-200/80 bg-[#f0f3f8] text-xs text-slate-500">
            <tr>
              <th scope="col" className="px-3 py-4 font-medium sm:px-5">
                Nombre
              </th>
              <th
                scope="col"
                className="w-[76px] px-1 py-4 text-center text-[11px] font-medium lg:w-28 lg:text-xs"
              >
                Visibilidad
              </th>
              <th
                scope="col"
                className="w-[92px] px-2 py-4 text-center font-medium lg:w-52"
              >
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cargando ? (
              <tr>
                <td colSpan={3} className="px-5 py-12">
                  <p
                    role="status"
                    className="flex items-center justify-center gap-2 text-sm text-slate-400"
                  >
                    <LoaderCircle className="animate-spin" size={17} />{" "}
                    Cargando…
                  </p>
                </td>
              </tr>
            ) : falloCarga ? (
              <tr>
                <td colSpan={3} className="px-5 py-12 text-center">
                  <button
                    type="button"
                    onClick={() => setVersion((n) => n + 1)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Reintentar
                  </button>
                </td>
              </tr>
            ) : escalas.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-5 py-12 text-center text-sm text-slate-400"
                >
                  Sin plantillas
                </td>
              </tr>
            ) : (
              escalas.map((escala) => (
                <tr
                  key={escala.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="break-words px-3 py-5 font-medium text-slate-700 sm:px-5">
                    {escala.nombre}
                  </td>
                  <td className="px-1 py-4 text-center">
                    <span
                      role="img"
                      aria-label={escala.es_visible ? "Visible" : "No visible"}
                      title={escala.es_visible ? "Visible" : "No visible"}
                      className={`inline-flex h-9 w-9 items-center justify-center ${escala.es_visible ? "text-[#165bc3]" : "text-slate-400"}`}
                    >
                      {escala.es_visible ? (
                        <Eye size={19} aria-hidden="true" />
                      ) : (
                        <EyeOff size={19} aria-hidden="true" />
                      )}
                    </span>
                  </td>
                  <td className="px-1 py-3 lg:px-3">
                    <div className="flex items-center justify-center gap-0.5 lg:gap-2">
                      <Link
                        to={`${ruta}/${escala.id}`}
                        title={escala.puede_editar ? "Editar" : "Ver"}
                        aria-label={`${escala.puede_editar ? "Editar" : "Ver"} ${escala.nombre}`}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 text-xs text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
                      >
                        {escala.puede_editar ? (
                          <Pencil size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                        <span className="hidden lg:inline">
                          {escala.puede_editar ? "Editar" : "Ver"}
                        </span>
                      </Link>
                      {escala.puede_eliminar && (
                        <button
                          type="button"
                          onClick={() => void eliminar(escala)}
                          disabled={eliminando !== null}
                          aria-label={`Eliminar ${escala.nombre}`}
                          title="Eliminar"
                          className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 text-xs text-red-600 transition-colors hover:bg-red-50 disabled:opacity-40"
                        >
                          {eliminando === escala.id ? (
                            <LoaderCircle className="animate-spin" size={16} />
                          ) : (
                            <Trash2 size={16} aria-hidden="true" />
                          )}
                          <span className="hidden lg:inline">Eliminar</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-end">
        {usuario.id_persona ? (
          <Link
            to={`${ruta}/nueva`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1e1e24] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-700"
          >
            <Plus size={17} aria-hidden="true" /> Agregar plantilla
          </Link>
        ) : (
          <button
            type="button"
            onClick={() =>
              void alerta.fire({
                icon: "warning",
                titleText: "Completa tus datos",
                text: "Un administrador debe vincular tu cuenta con una persona antes de crear plantillas.",
              })
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1e1e24] px-5 text-sm font-medium text-white shadow-sm hover:bg-slate-700"
          >
            <Plus size={17} aria-hidden="true" /> Agregar plantilla
          </button>
        )}
      </div>
    </PanelContenido>
  );
}
