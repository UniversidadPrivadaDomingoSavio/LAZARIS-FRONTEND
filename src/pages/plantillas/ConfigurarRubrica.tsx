import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import EditorRubrica from "../../components/instrumentos/rubrica/EditorRubrica";
import PanelContenido from "../../components/ui/PanelContenido";
import { alerta } from "../../components/ui/alertas";
import type { Usuario } from "../../auth/sesion";

const LISTA = "/plantillas/rubricas";

export default function ConfigurarRubrica({ usuario }: { usuario: Usuario }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const idRubrica = id === undefined ? undefined : Number(id);
  const idValido =
    id === undefined ||
    (/^\d+$/.test(id) &&
      Number.isSafeInteger(idRubrica) &&
      idRubrica! >= 1 &&
      idRubrica! <= 2147483647);

  useEffect(() => {
    if (idValido) return;
    let vigente = true;
    void alerta
      .fire({
        icon: "error",
        titleText: "Rúbrica no válida",
        text: "El identificador de la rúbrica no es válido.",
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
      <PanelContenido titulo="Editar Rúbrica" onVolver={() => navegar(LISTA)}>
        {null}
      </PanelContenido>
    );
  }

  return (
    <EditorRubrica
      key={id ?? "nueva"}
      idRubrica={idRubrica}
      puedeCambiarVisibilidad={usuario.es_administrador}
      onCancelar={() => navegar(LISTA)}
      onGuardado={() => navegar(LISTA, { replace: true })}
    />
  );
}
