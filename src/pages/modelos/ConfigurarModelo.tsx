import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import type { Usuario } from "../../auth/sesion";
import { listarFacultades, obtenerModelo, guardarDatos, guardarMapa } from "../../services/modelos";
import type { Operacion } from "../../services/modelos";
import type { DatosModelo, Modelo, Facultad, Nodo } from "../../components/modelos/types";
import { recuperar, registrar } from "../../components/modelos/temporal";
import { aviso, exito } from "../../components/modelos/comunes";
import Diagrama from "../../components/modelos/diagrama";
import { useEliminar, useOperacion } from "./acciones";
import "@xyflow/react/dist/style.css";
import "../../components/modelos/modelos.css";
import "../../components/modelos/mosaico.css";
import "../../components/modelos/previa.css";

export default function ConfigurarModelo({ usuario }: { usuario: Usuario }) {
  const id = Number(useParams().id);
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const volver = () => navegar("/modelos");
  const [m, setModelo] = useState<Modelo | null>(null);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const ejecutar = useOperacion();
  const eliminar = useEliminar(usuario.id, volver);
  useEffect(() => {
    const ctrl = new AbortController();
    setModelo(null);
    async function cargar() {
      try {
        if (!Number.isSafeInteger(id) || id < 1)
          throw new Error("El identificador del modelo no es válido.");
        const [modelo, lista] = await Promise.all([
          obtenerModelo(id, ctrl.signal),
          listarFacultades(ctrl.signal),
        ]);
        if (ctrl.signal.aborted) return;
        setFacultades(lista);
        setModelo(modelo);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        await aviso(
          e instanceof Error ? e.message : "Vuelve a intentarlo.",
          "No se pudo abrir el modelo",
        );
        if (!ctrl.signal.aborted) navegar("/modelos", { replace: true });
      }
    }
    void cargar();
    return () => ctrl.abort();
  }, [id, navegar]);
  async function datos(d: DatosModelo) {
    if (!m?.puede_editar) return false;
    const actualizado = await ejecutar("Guardando datos…", () => guardarDatos(d, m));
    if (!actualizado) return false;
    const temporal = recuperar(usuario.id, m);
    if (temporal) registrar(usuario.id, actualizado, temporal);
    setModelo({ ...m, ...actualizado });
    await exito("Datos guardados");
    return true;
  }
  async function guardar(modo: Operacion, nodos?: Nodo[]) {
    if (!m?.puede_editar) return false;
    const actualizado = await ejecutar(
      modo === "configuracion"
        ? "Guardando modelo…"
        : modo === "descartar"
          ? "Descartando borrador…"
          : "Guardando borrador…",
      () => guardarMapa(m, modo, nodos),
    );
    if (!actualizado) return false;
    registrar(usuario.id, m, null);
    setModelo({ ...m, ...actualizado });
    return true;
  }
  if (!m || m.id !== id)
    return (
      <p role="status" className="m-auto text-sm">
        Cargando modelo…
      </p>
    );
  return (
    <div className="mod-eval flex min-h-0 flex-1 flex-col">
      <Diagrama
        key={id}
        m={m}
        usuario={usuario}
        facultades={facultades}
        vistaInicial={params.get("vista") === "previa" ? "previa" : "diagrama"}
        volver={volver}
        datos={datos}
        guardar={guardar}
        eliminarModelo={eliminar}
      />
    </div>
  );
}
