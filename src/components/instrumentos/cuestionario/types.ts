import type { ResumenPlantilla } from "../compartidos/types";

export type TipoPregunta =
  "VERDADERO_FALSO" | "SELECCION_UNICA" | "SELECCION_MULTIPLE";
export interface OpcionCuestionario {
  id: number;
  texto: string;
  orden: number;
  es_correcta: boolean;
  puntaje: number;
}
export interface PreguntaCuestionario {
  id: number;
  tipo: TipoPregunta;
  nombre: string;
  enunciado: string;
  orden: number;
  puntaje_maximo: number;
  opciones: OpcionCuestionario[];
}
export interface Cuestionario extends ResumenPlantilla {
  instrucciones: string;
  preguntas: PreguntaCuestionario[];
}
// Los ID negativos y los números vacíos solo existen durante la edición.
export interface OpcionBorrador {
  id: number;
  texto: string;
  es_correcta: boolean;
  puntaje: string;
}
export interface PreguntaBorrador {
  id: number;
  tipo: TipoPregunta;
  nombre: string;
  enunciado: string;
  puntaje_maximo: string;
  opciones: OpcionBorrador[];
}
export interface CuestionarioBorrador {
  nombre: string;
  instrucciones: string;
  es_visible: boolean;
  preguntas: PreguntaBorrador[];
}
export interface DatosGuardarCuestionario {
  nombre: string;
  instrucciones: string;
  es_visible?: boolean;
  preguntas: {
    id?: number;
    tipo: TipoPregunta;
    nombre: string;
    enunciado: string;
    puntaje_maximo: string;
    opciones: {
      id?: number;
      texto: string;
      es_correcta: boolean;
      puntaje: string;
    }[];
  }[];
}
export interface ServicioCuestionario {
  obtener: (id: number, signal?: AbortSignal) => Promise<Cuestionario>;
  crear: (datos: DatosGuardarCuestionario) => Promise<Cuestionario>;
  actualizar: (
    id: number,
    datos: DatosGuardarCuestionario,
  ) => Promise<Cuestionario>;
}
export interface ErrorFormulario {
  mensaje: string;
  campo: string;
  preguntaId?: number;
}
