import ListaPlantillas from "../../components/instrumentos/compartidos/ListaPlantillas";
import {
  listarEscalas,
  eliminarEscala,
} from "../../services/escalasCompuestas";
import type { Usuario } from "../../auth/sesion";

export default function EscalasCompuestas({ usuario }: { usuario: Usuario }) {
  return (
    <ListaPlantillas
      usuario={usuario}
      titulo="Plantillas: Escala Compuesta"
      ruta="/plantillas/escalas-compuestas"
      listar={listarEscalas}
      eliminar={eliminarEscala}
    />
  );
}
