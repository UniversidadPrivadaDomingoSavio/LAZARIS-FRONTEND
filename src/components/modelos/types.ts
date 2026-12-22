import type { Node, XYPosition } from "@xyflow/react";
import type { EscalaSimple } from "../instrumentos/escala-simple/types";
import type { EscalaCompuesta } from "../instrumentos/escala-compuesta/types";
import type { ListaCotejo } from "../instrumentos/lista-cotejo/types";
import type { Rubrica } from "../instrumentos/rubrica/types";
import type { Cuestionario } from "../instrumentos/cuestionario/types";

export type Contenido = EscalaSimple | EscalaCompuesta | ListaCotejo | Rubrica | Cuestionario;
export type Rol = "Evaluado" | "Evaluador";
export type Id = string | null;
export type DatosNodo = {
  nivel: number;
  padre: Id;
  numero?: number;
  nombre?: string;
  descripcion?: string;
  peso?: number | null;
  individual?: number | null;
  global?: number | null;
  tipo?: number;
  contenido?: Contenido | null;
  origen?: string | null;
  rol?: Rol;
  evidencia?: boolean;
  retro?: boolean;
};
export type Nodo = Node<DatosNodo, "bloque">;
export interface DatosModelo {
  nombre: string;
  descripcion: string;
  id_facultad: number | null;
  es_visible?: boolean;
}
export interface Facultad {
  id: number;
  nombre: string;
}
export interface ResumenModelo extends DatosModelo {
  id: number;
  facultad: string | null;
  publicado: boolean;
  es_visible: boolean;
  puede_editar: boolean;
  puede_eliminar: boolean;
  configurado: boolean;
  tiene_borrador: boolean;
  revision: string;
}
export interface Modelo extends ResumenModelo {
  config: Nodo[] | null;
  borrador: Nodo[] | null;
}
export type Grupo = { titulo: string; lista: Nodo[]; total: number; completo: boolean; ok: boolean };
export type Filtro = { id?: string; nivel?: number; vista?: string };
export type Accion = Filtro & { accion: string; destino?: string };
export type Incidencia = Accion & {
  categoria: string;
  ids: string[];
  titulo: string;
  detalle: string;
  grupo?: Grupo;
  sueltos?: Nodo[];
};
export type Revision = {
  estados: boolean[];
  issues: Incidencia[];
  porNodo: Map<string, Incidencia[]>;
  grupos: Map<Id, Grupo>;
};
export type AccionesMapa = {
  add: (k: number, padre?: Id, position?: XYPosition) => void;
  mover: (id: string) => void;
  edit: (id: string) => void;
  activar: (id: string) => void;
  eliminar: (id: string) => void;
  alertas: Revision["porNodo"];
  verControl: (filtro: Filtro) => void;
};
export interface Origen {
  k: number;
  id?: string;
}
export interface Destino {
  padre: Id;
  referencia?: string;
  antes?: boolean;
}
export type Colocar = (origen: Origen, destino: Destino) => void;
export type Cerrar = () => void;
export type Resolver = (item: Accion) => void;
