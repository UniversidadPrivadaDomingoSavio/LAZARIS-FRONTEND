import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import EditorEscala from "../../components/instrumentos/escala-simple/EditorEscala";
import PanelContenido from "../../components/ui/PanelContenido";
import { alerta } from "../../components/ui/alertas";
import type { Usuario } from "../../auth/sesion";

const LISTA = "/plantillas/escalas-simples";

export default function ConfigurarEscalaSimple({
  usuario,
}: {
  usuario: Usuario;
}) {
  const { id } = useParams();
  const navegar = useNavigate();
  const idEscala = id === undefined ? undefined : Number(id);
  const idValido =
    id === undefined ||
    (/^\d+$/.test(id) &&
      Number.isSafeInteger(idEscala) &&
      idEscala! >= 1 &&
      idEscala! <= 2147483647);

  useEffect(() => {
    if (idValido) return;
    let vigente = true;
    void alerta
      .fire({
        icon: "error",
        titleText: "Escala no válida",
        text: "El identificador de la escala no es válido.",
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
        titulo="Editar Escala Simple"
        onVolver={() => navegar(LISTA)}
      >
        {null}
      </PanelContenido>
    );
  }

  return (
    <EditorEscala
      key={id ?? "nueva"}
      idEscala={idEscala}
      puedeCambiarVisibilidad={usuario.es_administrador}
      onCancelar={() => navegar(LISTA)}
      onGuardado={() => navegar(LISTA, { replace: true })}
    />
  );
}
