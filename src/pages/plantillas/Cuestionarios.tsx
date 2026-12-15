import ListaPlantillas from "../../components/instrumentos/compartidos/ListaPlantillas";
import {
  listarCuestionarios,
  eliminarCuestionario,
} from "../../services/cuestionarios";
import type { Usuario } from "../../auth/sesion";

export default function Cuestionarios({ usuario }: { usuario: Usuario }) {
  return (
    <ListaPlantillas
      usuario={usuario}
      titulo="Plantillas: Cuestionario"
      ruta="/plantillas/cuestionarios"
      listar={listarCuestionarios}
      eliminar={eliminarCuestionario}
    />
  );
}
