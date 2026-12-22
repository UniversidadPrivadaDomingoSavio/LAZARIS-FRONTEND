import { listarEscalas as simples, servicioPlantillasEscala } from "./escalasSimples";
import { listarEscalas as compuestas, servicioPlantillasEscalaCompuesta } from "./escalasCompuestas";
import { listarRubricas, servicioPlantillasRubrica } from "./rubricas";
import { listarListasCotejo, servicioPlantillasListaCotejo } from "./listasCotejo";
import { listarCuestionarios, servicioPlantillasCuestionario } from "./cuestionarios";

// Los listados existentes filtran por usuario. Se solicita el contenido solo al elegir.
export const catalogo = [
  { listar: simples, obtener: servicioPlantillasEscala.obtener },
  { listar: compuestas, obtener: servicioPlantillasEscalaCompuesta.obtener },
  { listar: listarRubricas, obtener: servicioPlantillasRubrica.obtener },
  { listar: listarListasCotejo, obtener: servicioPlantillasListaCotejo.obtener },
  { listar: listarCuestionarios, obtener: servicioPlantillasCuestionario.obtener },
];
