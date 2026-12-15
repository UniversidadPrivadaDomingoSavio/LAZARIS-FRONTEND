import ListaPlantillas from "../../components/instrumentos/compartidos/ListaPlantillas";
import {
  listarListasCotejo,
  eliminarListaCotejo,
} from "../../services/listasCotejo";
import type { Usuario } from "../../auth/sesion";
export default function ListasCotejo({ usuario }: { usuario: Usuario }) {
  return (
    <ListaPlantillas
      usuario={usuario}
      titulo="Plantillas: Lista de Cotejo"
      ruta="/plantillas/listas-cotejo"
      listar={listarListasCotejo}
      eliminar={eliminarListaCotejo}
    />
  );
}
