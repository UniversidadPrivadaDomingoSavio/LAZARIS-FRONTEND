import ListaPlantillas from "../../components/instrumentos/compartidos/ListaPlantillas";
import { listarEscalas, eliminarEscala } from "../../services/escalasSimples";
import type { Usuario } from "../../auth/sesion";

export default function EscalasSimples({ usuario }: { usuario: Usuario }) {
  return (
    <ListaPlantillas
      usuario={usuario}
      titulo="Plantillas: Escala Simple"
      ruta="/plantillas/escalas-simples"
      listar={listarEscalas}
      eliminar={eliminarEscala}
    />
  );
}
