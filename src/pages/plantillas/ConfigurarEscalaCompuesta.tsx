import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import EditorEscalaCompuesta from "../../components/instrumentos/escala-compuesta/EditorEscalaCompuesta";
import PanelContenido from "../../components/ui/PanelContenido";
import { alerta } from "../../components/ui/alertas";
import type { Usuario } from "../../auth/sesion";

const LISTA = "/plantillas/escalas-compuestas";

export default function ConfigurarEscalaCompuesta({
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
        titulo="Editar Escala Compuesta"
        onVolver={() => navegar(LISTA)}
      >
        {null}
      </PanelContenido>
    );
  }

  return (
    <EditorEscalaCompuesta
      key={id ?? "nueva"}
      idEscala={idEscala}
      puedeCambiarVisibilidad={usuario.es_administrador}
      onCancelar={() => navegar(LISTA)}
      onGuardado={() => navegar(LISTA, { replace: true })}
    />
  );
}
