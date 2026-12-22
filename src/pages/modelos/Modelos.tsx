import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { Plus, LockKeyhole, Eye, EyeOff, Pencil, Trash2, CirclePlay } from "lucide-react";
import type { Usuario } from "../../auth/sesion";
import type { Facultad, ResumenModelo, DatosModelo } from "../../components/modelos/types";
import PanelContenido from "../../components/ui/PanelContenido";
import { guardarDatos, listarModelos, listarFacultades } from "../../services/modelos";
import { Basics, aviso } from "../../components/modelos/comunes";
import { recuperar } from "../../components/modelos/temporal";
import { useEliminar, useOperacion } from "./acciones";
import "../../components/modelos/modelos.css";

const motivoBloqueo = "Este modelo tiene una instancia de evaluación vinculada.";
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function Modelos({ usuario }: { usuario: Usuario }) {
  const [rows, setRows] = useState<ResumenModelo[]>([]);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [modal, mostrar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [intento, reintentar] = useState(0);
  const { busqueda: q } = useOutletContext<{ busqueda: string }>();
  const navegar = useNavigate();
  const ejecutar = useOperacion();
  const remove = useEliminar(usuario.id, (id) => setRows((prev) => prev.filter((m) => m.id !== id)));
  const items = rows.filter((m) =>
    norm(m.nombre + " " + (m.facultad ?? "Todas las facultades")).includes(norm(q.trim())),
  );
  useEffect(() => {
    const ctrl = new AbortController();
    setCargando(true);
    setError(false);
    Promise.all([listarModelos(ctrl.signal), listarFacultades(ctrl.signal)])
      .then(([lista, unidades]) => {
        if (ctrl.signal.aborted) return;
        setRows(lista);
        setFacultades(unidades);
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return;
        setError(true);
        void aviso(e.message, "No se pudieron cargar los modelos");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setCargando(false);
      });
    return () => ctrl.abort();
  }, [intento]);
  function open(id: number, vista?: string) {
    navegar("/modelos/" + id + (vista === "previa" ? "?vista=previa" : ""));
  }
  async function crear(d: DatosModelo) {
    const nuevo = await ejecutar("Creando modelo…", () => guardarDatos(d));
    if (nuevo) {
      mostrar(false);
      open(nuevo.id);
    }
  }
  return (
    <PanelContenido titulo="Modelos de evaluación">
      <div className="mod-eval">
        <div className="model-table-wrap">
          <table className="model-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th className="faculty">Facultad</th>
                <th className="state-col">Estado</th>
                <th className="sight">Visibilidad</th>
                <th className="publication" title="Vinculado a una instancia de evaluación">
                  Publicado
                </th>
                <th className="acts">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => {
                const pending = m.puede_editar && (m.tiene_borrador || !!recuperar(usuario.id, m)),
                  state = pending ? "Borrador" : m.configurado ? "Configurado" : "Sin configurar";
                const EyeIcon = m.es_visible ? Eye : EyeOff;
                const probar = () => open(m.id, "previa");
                const visibilidad = (
                  <span
                    title={m.es_visible ? "Visible" : "Privado"}
                    className={m.es_visible ? "blue" : ""}
                  >
                    <EyeIcon aria-label={m.es_visible ? "Visible" : "Privado"} size={18} />
                  </span>
                );
                return (
                  <tr key={m.id}>
                    <td>
                      <button
                        className="model-name"
                        onClick={!m.puede_editar ? probar : () => open(m.id)}
                        title={!m.puede_editar ? "Abrir vista previa" : undefined}
                      >
                        {m.nombre}
                      </button>
                      <small className="mobile-detail">
                        <span className="mobile-visibility">{visibilidad}</span>
                        {m.facultad ?? "Todas las facultades"} · {state}
                      </small>
                    </td>
                    <td className="faculty">{m.facultad ?? "Todas las facultades"}</td>
                    <td className="state-col">
                      <span
                        className={
                          "state-mark " + (pending ? "in-progress" : m.configurado ? "done" : "")
                        }
                      >
                        <i />
                        {state}
                      </span>
                    </td>
                    <td className="sight">{visibilidad}</td>
                    <td className="publication">
                      {m.publicado ? (
                        <span className="published" title={motivoBloqueo}>
                          <LockKeyhole size={13} aria-hidden />
                          Sí
                        </span>
                      ) : (
                        <span className="unpublished">No</span>
                      )}
                    </td>
                    <td className="acts">
                      <div>
                        <button
                          className="open-simulation"
                          title="Vista previa"
                          onClick={probar}
                          aria-label={"Vista previa de " + m.nombre}
                        >
                          <CirclePlay size={17} />
                          <span>Probar</span>
                        </button>
                        <button
                          disabled={!m.puede_editar}
                          title={
                            m.publicado ? motivoBloqueo : !m.puede_editar ? "Solo consulta" : "Editar"
                          }
                          onClick={() => open(m.id)}
                          aria-label={"Editar " + m.nombre}
                        >
                          <Pencil size={16} />
                          <span>Editar</span>
                        </button>
                        <button
                          disabled={!m.puede_eliminar}
                          title={
                            m.publicado
                              ? motivoBloqueo
                              : !m.puede_eliminar
                                ? "Solo consulta"
                                : "Eliminar"
                          }
                          className="danger"
                          onClick={() => remove(m)}
                          aria-label={"Eliminar " + m.nombre}
                        >
                          <Trash2 size={16} />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!items.length && (
                <tr>
                  <td colSpan={6} className="blank-table">
                    {cargando ? (
                      "Cargando modelos…"
                    ) : error ? (
                      <button
                        type="button"
                        className="outline-btn"
                        onClick={() => reintentar((v) => v + 1)}
                      >
                        Reintentar
                      </button>
                    ) : q ? (
                      "Sin coincidencias"
                    ) : (
                      "Sin modelos"
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="end">
          <button className="solid" disabled={cargando || error} onClick={() => mostrar(true)}>
            <Plus size={18} />
            Agregar modelo
          </button>
        </div>
      </div>

      {modal && (
        <Basics
          cancel={() => mostrar(false)}
          accept={crear}
          facultades={facultades}
          administrador={usuario.es_administrador}
        />
      )}
    </PanelContenido>
  );
}
