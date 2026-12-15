import type {
  OpcionEscala,
  ResumenPlantilla,
  SentidoValoracion,
} from "../compartidos/types";
export type { OpcionEscala, SentidoValoracion } from "../compartidos/types";

export interface ItemEscala {
  id: number; // Negativo en el formulario hasta que el backend lo guarda.
  indicador: string;
  orden: number;
}

export interface EscalaCompuesta extends ResumenPlantilla {
  items: ItemEscala[];
  opciones: OpcionEscala[];
}

export type ResumenEscalaCompuesta = ResumenPlantilla;

export interface DatosGuardarEscalaCompuesta {
  nombre: string;
  es_visible?: boolean;
  sentido: SentidoValoracion;
  items: { id?: number; indicador: string }[];
  opciones: { id?: number; etiqueta: string }[];
}

// El editor puede recibir un servicio de modelos que cumpla este contrato.
export interface ServicioEscalaCompuesta {
  obtener: (id: number, signal?: AbortSignal) => Promise<EscalaCompuesta>;
  crear: (datos: DatosGuardarEscalaCompuesta) => Promise<EscalaCompuesta>;
  actualizar: (
    id: number,
    datos: DatosGuardarEscalaCompuesta,
  ) => Promise<EscalaCompuesta>;
}
