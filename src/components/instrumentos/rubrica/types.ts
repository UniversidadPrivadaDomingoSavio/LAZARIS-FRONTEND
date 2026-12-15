import type { ResumenPlantilla } from "../compartidos/types";

export interface NivelRubrica {
  id: number;
  encabezado: string;
  orden: number;
}
export interface CeldaRubrica {
  id: number;
  id_nivel: number;
  descripcion: string;
  puntaje: number;
}
export interface FilaRubrica {
  id: number;
  encabezado: string;
  orden: number;
  puntaje_max: number;
  celdas: CeldaRubrica[];
}
export interface Rubrica extends ResumenPlantilla {
  niveles: NivelRubrica[];
  filas: FilaRubrica[];
}

// Los IDs negativos pertenecen solo al formulario. Los puntajes vacíos se conservan como texto.
export interface CeldaBorrador {
  id?: number;
  descripcion: string;
  puntaje: string;
}
export interface FilaBorrador {
  id: number;
  encabezado: string;
  puntaje_max: string;
  celdas: Record<number, CeldaBorrador>;
}
export interface DatosGuardarRubrica {
  nombre: string;
  es_visible?: boolean;
  niveles: { id?: number; encabezado: string }[];
  filas: {
    id?: number;
    encabezado: string;
    puntaje_max: string;
    celdas: { id?: number; descripcion: string; puntaje: string }[];
  }[];
}
export interface ServicioRubrica {
  obtener: (id: number, signal?: AbortSignal) => Promise<Rubrica>;
  crear: (datos: DatosGuardarRubrica) => Promise<Rubrica>;
  actualizar: (id: number, datos: DatosGuardarRubrica) => Promise<Rubrica>;
}
