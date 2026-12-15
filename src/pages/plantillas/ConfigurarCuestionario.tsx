import { lazy, Suspense, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import PanelContenido from "../../components/ui/PanelContenido";
import { alerta } from "../../components/ui/alertas";
import type { Usuario } from "../../auth/sesion";

const EditorCuestionario = lazy(
  () => import("../../components/instrumentos/cuestionario/EditorCuestionario"),
);
const LISTA = "/plantillas/cuestionarios";

export default function ConfigurarCuestionario({
  usuario,
}: {
  usuario: Usuario;
}) {
  const { id } = useParams();
  const navegar = useNavigate();
  const idCuestionario = id === undefined ? undefined : Number(id);
  const idValido =
    id === undefined ||
    (/^\d+$/.test(id) &&
      Number.isSafeInteger(idCuestionario) &&
      idCuestionario! >= 1 &&
      idCuestionario! <= 2147483647);

  useEffect(() => {
    if (idValido) return;
    let vigente = true;
    void alerta
      .fire({
        icon: "error",
        titleText: "Cuestionario no válido",
        text: "El identificador del cuestionario no es válido.",
      })
      .then(() => {
        if (vigente) navegar(LISTA, { replace: true });
      });
    return () => {
      vigente = false;
    };
  }, [idValido, navegar]);

  if (!idValido) {
    return (
      <PanelContenido
        titulo="Editar Cuestionario"
        onVolver={() => navegar(LISTA)}
      >
        {null}
      </PanelContenido>
    );
  }

  return (
    <Suspense
      fallback={
        <p role="status" className="py-12 text-center text-sm text-slate-500">
          Cargando…
        </p>
      }
    >
      <EditorCuestionario
        key={id ?? "nueva"}
        idCuestionario={idCuestionario}
        puedeCambiarVisibilidad={usuario.es_administrador}
        onCancelar={() => navegar(LISTA)}
        onGuardado={() => navegar(LISTA, { replace: true })}
      />
    </Suspense>
  );
}
