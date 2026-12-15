import { lazy, Suspense, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import PanelContenido from "../../components/ui/PanelContenido";
import { alerta } from "../../components/ui/alertas";
import type { Usuario } from "../../auth/sesion";

const LISTA = "/plantillas/listas-cotejo";
const EditorListaCotejo = lazy(
  () => import("../../components/instrumentos/lista-cotejo/EditorListaCotejo"),
);

export default function ConfigurarListaCotejo({
  usuario,
}: {
  usuario: Usuario;
}) {
  const { id } = useParams();
  const navegar = useNavigate();
  const idListaCotejo = id === undefined ? undefined : Number(id);
  const idValido =
    id === undefined ||
    (/^\d+$/.test(id) &&
      Number.isSafeInteger(idListaCotejo) &&
      idListaCotejo! >= 1 &&
      idListaCotejo! <= 2147483647);

  useEffect(() => {
    if (idValido) return;
    let vigente = true;
    void alerta
      .fire({
        icon: "error",
        titleText: "Lista de cotejo no válida",
        text: "El identificador de la lista de cotejo no es válido.",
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
        titulo="Editar Lista de Cotejo"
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
      <EditorListaCotejo
        key={id ?? "nueva"}
        idListaCotejo={idListaCotejo}
        puedeCambiarVisibilidad={usuario.es_administrador}
        onCancelar={() => navegar(LISTA)}
        onGuardado={() => navegar(LISTA, { replace: true })}
      />
    </Suspense>
  );
}
