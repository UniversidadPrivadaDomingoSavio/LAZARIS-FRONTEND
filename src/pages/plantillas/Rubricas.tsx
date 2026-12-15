import ListaPlantillas from "../../components/instrumentos/compartidos/ListaPlantillas";
import { listarRubricas, eliminarRubrica } from "../../services/rubricas";
import type { Usuario } from "../../auth/sesion";

export default function Rubricas({ usuario }: { usuario: Usuario }) {
  return (
    <ListaPlantillas
      usuario={usuario}
      titulo="Plantillas: Rúbrica"
      ruta="/plantillas/rubricas"
      listar={listarRubricas}
      eliminar={eliminarRubrica}
    />
  );
}
