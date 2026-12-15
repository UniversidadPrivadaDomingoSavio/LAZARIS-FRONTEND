export type SentidoValoracion = "ascendente" | "descendente";

export interface OpcionEscala {
  id: number; // Negativo: opción nueva en el formulario. Positivo: ID de la BD.
  etiqueta: string;
  orden: number;
  puntaje: number;
}

export interface ResumenPlantilla {
  id: number;
  nombre: string;
  es_visible: boolean;
  puede_editar: boolean;
  puede_eliminar: boolean;
  es_propia: boolean;
}

export interface CeldaVistaPrevia {
  id: string;
  etiqueta: string;
  descripcion: string;
  puntaje: number;
}
export interface FilaVistaPrevia {
  id: string;
  encabezado: string;
  maximo: number;
  celdas: CeldaVistaPrevia[];
}
export interface DatosVistaPrevia {
  presentacion: "escala" | "rubrica";
  nombre: string;
  filas: FilaVistaPrevia[];
  niveles?: { id: string; etiqueta: string; color?: string }[];
  calculo: "suma" | "promedio";
}
