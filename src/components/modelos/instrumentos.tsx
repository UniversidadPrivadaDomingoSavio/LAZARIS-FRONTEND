import { useMemo } from "react";
import EditorSimple from "../instrumentos/escala-simple/EditorEscala";
import EditorCompuesta from "../instrumentos/escala-compuesta/EditorEscalaCompuesta";
import EditorRubrica from "../instrumentos/rubrica/EditorRubrica";
import EditorLista from "../instrumentos/lista-cotejo/EditorListaCotejo";
import EditorCuestionario from "../instrumentos/cuestionario/EditorCuestionario";
import { normalizar, deducirSentido } from "../instrumentos/compartidos/escalaUtils";
import type { DatosGuardarEscala, EscalaSimple } from "../instrumentos/escala-simple/types";
import type {
  DatosGuardarEscalaCompuesta,
  EscalaCompuesta,
} from "../instrumentos/escala-compuesta/types";
import type { DatosGuardarListaCotejo, ListaCotejo } from "../instrumentos/lista-cotejo/types";
import type { DatosGuardarRubrica, Rubrica } from "../instrumentos/rubrica/types";
import type { DatosGuardarCuestionario, Cuestionario } from "../instrumentos/cuestionario/types";
import { SlidersHorizontal, Table2, Grid3X3, ListChecks, ClipboardList } from "lucide-react";
import type { Contenido, DatosNodo, Cerrar } from "./types";

export const tipos = [
  { nombre: "Escala simple", icon: SlidersHorizontal },
  { nombre: "Escala compuesta", icon: Table2 },
  { nombre: "Rúbrica", icon: Grid3X3 },
  { nombre: "Lista de cotejo", icon: ListChecks },
  { nombre: "Cuestionario", icon: ClipboardList },
];
export const copia = <T,>(x: T): T => structuredClone(x);
type Entrada =
  | DatosGuardarEscala
  | DatosGuardarEscalaCompuesta
  | DatosGuardarRubrica
  | DatosGuardarListaCotejo
  | DatosGuardarCuestionario;

// Los editores identifican con números positivos las filas ya aplicadas. Reservamos
// números superiores al máximo INTEGER de PostgreSQL para las filas aún sin guardar.
let siguiente = Date.now() * 1000;
function preparar(
  tipo: number,
  d: Entrada | Contenido,
  anterior?: Contenido | null,
  desdePlantilla = false,
): Contenido {
  const id = (valor?: number) => (!desdePlantilla && valor ? valor : ++siguiente);
  const base = {
    id: id(anterior?.id),
    nombre: d.nombre,
    puede_editar: true,
    puede_eliminar: false,
    es_propia: false,
    es_visible: false,
  };
  if ("niveles" in d) {
    const niveles = d.niveles.map((n, i) => ({ encabezado: n.encabezado, id: id(n.id), orden: i + 1 }));
    const filas = d.filas.map((f, i) => ({
      id: id(f.id),
      orden: i + 1,
      encabezado: f.encabezado,
      puntaje_max: Number(f.puntaje_max),
      celdas: f.celdas.map((c, j) => ({
        id: id(c.id),
        id_nivel: niveles[j].id,
        descripcion: c.descripcion,
        puntaje: Number(c.puntaje),
      })),
    }));
    return { ...base, niveles, filas };
  }
  if ("preguntas" in d)
    return {
      ...base,
      instrucciones: d.instrucciones,
      preguntas: d.preguntas.map((p, i) => ({
        ...p,
        id: id(p.id),
        orden: i + 1,
        puntaje_maximo: Number(p.puntaje_maximo),
        opciones: p.opciones.map((o, j) => ({
          ...o,
          id: id(o.id),
          orden: j + 1,
          puntaje: Number(o.puntaje),
        })),
      })),
    };
  const opciones = d.opciones.map((o, i) => ({
    etiqueta: o.etiqueta,
    id: id(o.id),
    orden: i + 1,
    puntaje: "puntaje" in o ? Number(o.puntaje) : 0,
  }));
  if (tipo === 3 && "indicador" in d) return { ...base, indicador: d.indicador, opciones };
  const sentido = "sentido" in d ? d.sentido : deducirSentido(opciones);
  const escala = { ...base, sentido, opciones: normalizar(opciones, sentido) };
  if ("items" in d)
    return {
      ...escala,
      items: d.items.map((x, i) => ({ id: id(x.id), orden: i + 1, indicador: x.indicador })),
    };
  return { ...escala, indicador: d.indicador };
}

export function copiarPlantilla(tipo: number, plantilla: Contenido) {
  // Los tipos de entrada usan texto para editar puntajes y las respuestas usan números.
  // preparar normaliza ambos formatos y no copia los identificadores del catálogo.
  return preparar(tipo, plantilla, null, true);
}
export function resumen(c?: Contenido | null) {
  if (!c) return "";
  if ("preguntas" in c)
    return c.preguntas.length === 1 ? "1 pregunta" : c.preguntas.length + " preguntas";
  if ("filas" in c) return c.filas.length + " aspectos · " + c.niveles.length + " niveles";
  if ("items" in c) return c.items.length + " ítems · " + c.opciones.length + " opciones";
  return c.opciones.map((o) => o.etiqueta).join(" · ");
}

export function CopiaInstrumento({
  info,
  onCancel,
  onComplete,
}: {
  info: DatosNodo;
  onCancel: Cerrar;
  onComplete: (c: Contenido) => void;
}) {
  const { tipo = 0, contenido } = info;
  const servicio = useMemo(() => {
    function local<T extends Contenido>() {
      const aplicar = async (datos: Entrada) => preparar(tipo, datos, contenido) as T;
      return {
        obtener: async () => copia(contenido as T),
        crear: aplicar,
        actualizar: async (_: number, datos: Entrada) => aplicar(datos),
      };
    }
    // Cada editor recibe exclusivamente el adaptador local del modelo.
    return [
      local<EscalaSimple>(),
      local<EscalaCompuesta>(),
      local<Rubrica>(),
      local<ListaCotejo>(),
      local<Cuestionario>(),
    ] as const;
  }, [tipo, contenido]);
  const props = {
    enModelo: true,
    onCancelar: onCancel,
    onGuardado: onComplete,
    puedeCambiarVisibilidad: false,
  };
  const id = contenido?.id;
  return (
    <div className="instrument-body">
      {tipo === 0 && <EditorSimple {...props} servicio={servicio[0]} idEscala={id} />}
      {tipo === 1 && <EditorCompuesta {...props} servicio={servicio[1]} idEscala={id} />}
      {tipo === 2 && <EditorRubrica {...props} servicio={servicio[2]} idRubrica={id} />}
      {tipo === 3 && <EditorLista {...props} servicio={servicio[3]} idListaCotejo={id} />}
      {tipo === 4 && <EditorCuestionario {...props} servicio={servicio[4]} idCuestionario={id} />}
    </div>
  );
}
