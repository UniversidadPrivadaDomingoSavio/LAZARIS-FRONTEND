import type { OpcionEscala, SentidoValoracion } from "../compartidos/types";
export type { OpcionEscala, SentidoValoracion } from "../compartidos/types";

export interface EscalaSimple {
  id: number;
  nombre: string;
  indicador: string;
  es_visible: boolean;
  opciones: OpcionEscala[];
  puede_editar: boolean;
  puede_eliminar: boolean;
  es_propia: boolean;
}

export type ResumenEscala = Omit<EscalaSimple, "opciones">;

export interface DatosGuardarEscala {
  nombre: string;
  indicador: string;
  es_visible?: boolean;
  sentido: SentidoValoracion;
  opciones: { id?: number; etiqueta: string }[];
}

// Un futuro servicio de modelos puede cumplir este mismo contrato.
// El editor no necesita conocer tablas SQL ni rutas de navegación.
export interface ServicioEscala {
  obtener: (id: number, signal?: AbortSignal) => Promise<EscalaSimple>;
  crear: (datos: DatosGuardarEscala) => Promise<EscalaSimple>;
  actualizar: (id: number, datos: DatosGuardarEscala) => Promise<EscalaSimple>;
}
