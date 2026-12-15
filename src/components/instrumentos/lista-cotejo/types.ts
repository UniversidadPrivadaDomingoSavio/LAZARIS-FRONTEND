import type { OpcionEscala, ResumenPlantilla } from "../compartidos/types";
export type { OpcionEscala as OpcionCotejo } from "../compartidos/types";

export interface ListaCotejo extends ResumenPlantilla {
  indicador: string;
  opciones: OpcionEscala[];
}
export interface DatosGuardarListaCotejo {
  nombre: string;
  indicador: string;
  es_visible?: boolean;
  opciones: { id?: number; etiqueta: string; puntaje: number }[];
}
export interface ServicioListaCotejo {
  obtener: (id: number, signal?: AbortSignal) => Promise<ListaCotejo>;
  crear: (datos: DatosGuardarListaCotejo) => Promise<ListaCotejo>;
  actualizar: (
    id: number,
    datos: DatosGuardarListaCotejo,
  ) => Promise<ListaCotejo>;
}
