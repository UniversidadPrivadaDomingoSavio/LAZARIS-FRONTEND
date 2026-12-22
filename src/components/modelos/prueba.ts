import type { Nodo, Contenido, Revision } from "./types";
import { useMemo, useState } from "react";
import { calificarCuestionario, cargarBorrador } from "../instrumentos/cuestionario/cuestionarioUtils";
import { hijos, nivel, cents } from "./modelo";
import { confirmar } from "./comunes";

export type Evidencia = {
  nombre_archivo: string;
  archivo_binario: File;
  tipo_mime: string;
  tamano_bytes: number;
  fecha_subida: string;
};
export type Respuesta = {
  marca?: string;
  respuestas: Record<number, number | number[]>;
  retro: string;
  evidencias: Evidencia[];
  abiertos: { evidencia: boolean; retro: boolean };
};
type Base = {
  id: string;
  dim: Nodo;
  cri: Nodo;
  ind: Nodo;
  ins: Nodo;
  tipo: number;
  rol: string;
  c: Contenido;
  filas: { id: number }[];
  max: number;
  marca: string;
  cuestionario: ReturnType<typeof cargarBorrador> | null;
};
type Comparacion = { total: number; items: Map<string, { marca: string; max: number; aporte: number }> };
export type Paso = ReturnType<typeof calificar>;
export type Prueba = ReturnType<typeof usePrueba>;
export type Modificar = (fn: (r: Respuesta) => Partial<Respuesta>) => void;

const roles = ["Evaluador", "Evaluado"];
const vacio: Respuesta = {
  respuestas: {},
  retro: "",
  evidencias: [],
  abiertos: { evidencia: true, retro: true },
};
export const redondear = (x: number) => Math.round((x + 1e-10) * 100) / 100;

// El indicador enlaza al instrumento y aporta sus metas, sin introducir otro peso.
function estructura(nodes: Nodo[]) {
  const dimensiones = nivel(nodes, 0);
  const criterios = dimensiones.flatMap((d) => hijos(nodes, d.id));
  const bases: Base[] = [];
  for (const dim of dimensiones) {
    for (const cri of criterios.filter((c) => c.data.padre === dim.id)) {
      for (const ind of hijos(nodes, cri.id)) {
        const ins = hijos(nodes, ind.id)[0];
        if (
          !ins?.data.contenido ||
          ins.data.tipo == null ||
          !ins.data.rol ||
          !roles.includes(ins.data.rol)
        )
          continue;
        const { tipo, contenido: c, rol } = ins.data;
        const max =
          (cents(dim.data.peso ?? 0) * cents(cri.data.peso ?? 0) * cents(ins.data.peso ?? 0)) / 1e10;
        const marca = JSON.stringify([
          ind.id,
          ind.data.descripcion,
          tipo,
          rol,
          c,
          ins.data.evidencia,
          ins.data.retro,
        ]);
        const filas =
          "preguntas" in c ? c.preguntas : "filas" in c ? c.filas : "items" in c ? c.items : [{ id: 1 }];
        bases.push({
          id: ins.id,
          dim,
          cri,
          ind,
          ins,
          tipo,
          rol,
          c,
          filas,
          max,
          marca,
          cuestionario: "preguntas" in c ? cargarBorrador(c) : null,
        });
      }
    }
  }
  return { dimensiones, criterios, bases };
}

function calificar(base: Base, datos?: Respuesta) {
  const { filas, c, tipo, cuestionario, max } = base;
  const actual = datos?.marca === base.marca ? datos : vacio;
  const r = actual.respuestas;
  const faltan = filas.filter((f) =>
    tipo === 4 ? !(r[f.id] as number[] | undefined)?.length : r[f.id] == null,
  );
  let puntos;
  if (cuestionario) puntos = calificarCuestionario(cuestionario, r as Record<number, number[]>).total;
  else {
    const suma = filas.reduce((s, f) => {
      const opciones =
        "filas" in c ? c.filas.find((x) => x.id === f.id)!.celdas : "opciones" in c ? c.opciones : [];
      return s + cents(opciones.find((o) => r[f.id] === o.id)?.puntaje ?? 0);
    }, 0);
    puntos = tipo === 1 ? Math.round(suma / filas.length) : suma;
  }
  return {
    ...base,
    datos: actual,
    nota: puntos / 100,
    aporte: (max * puntos) / 10000,
    pendiente: faltan[0],
    listo: !faltan.length,
    iniciado: faltan.length < filas.length,
  };
}

// Solo estado local de React. Las respuestas nunca se escriben en el diagrama ni en el borrador.
export function usePrueba(nodes: Nodo[] | null, control: Revision) {
  const [foco, elegir] = useState<{ d?: string; c?: string; t?: string }>({});
  const [referencia, fijar] = useState<Comparacion | null>(null);
  const { dimensiones, criterios: todos, bases } = useMemo(() => estructura(nodes ?? []), [nodes]);
  const [datos, setDatos] = useState<Record<string, Respuesta>>({});
  const pasos = bases.map((b) => calificar(b, datos[b.id]));
  const dim = dimensiones.find((d) => d.id === foco.d) ?? dimensiones[0];
  const criterios = todos.filter((c) => c.data.padre === dim?.id);
  const cri = criterios.find((c) => c.id === foco.c) ?? criterios[0];
  const tarjetas = pasos.filter((t) => t.cri === cri);
  const actual = tarjetas.find((t) => t.id === foco.t) ?? tarjetas[0];
  function seleccionar(t: Paso) {
    if (t.id !== actual?.id) elegir({ d: t.dim.id, c: t.cri.id, t: t.id });
  }
  const terminados = pasos.filter((p) => p.listo).length;
  const valido = pasos.length > 0 && !control.issues.length;
  const completo = valido && terminados === pasos.length;
  const total = redondear(pasos.reduce((s, p) => s + p.aporte, 0));
  // La referencia solo tiene sentido mientras se conserve el mismo reparto y contenido.
  const comparacion =
    valido &&
    referencia?.items.size === pasos.length &&
    pasos.every((p) => {
      const otra = referencia.items.get(p.id);
      return otra?.marca === p.marca && otra.max === p.max;
    })
      ? referencia
      : null;
  function comparar() {
    fijar({
      total,
      items: new Map(pasos.map(({ id, marca, max, aporte }) => [id, { marca, max, aporte }])),
    });
  }
  const cambios = pasos.some((p) => p.iniciado || p.datos.evidencias.length || p.datos.retro);
  function modificar(t: Paso, cambio: Parameters<Modificar>[0]) {
    const { id, marca, rol } = t;
    seleccionar(t);
    setDatos((prev) => {
      const original = prev[id]?.marca === marca ? prev[id] : vacio;
      const nuevo = { ...original, marca, ...cambio(original) };
      if (rol !== "Evaluador" || !t.ins.data.evidencia) nuevo.evidencias = [];
      if (rol !== "Evaluador" || !t.ins.data.retro) nuevo.retro = "";
      return { ...prev, [id]: nuevo };
    });
  }
  function responder(t: Paso, fila: number, opcion: number, multiple = false) {
    modificar(t, ({ respuestas: r }) => {
      const prev = Array.isArray(r[fila]) ? (r[fila] as number[]) : [];
      const valor = multiple
        ? prev.includes(opcion)
          ? prev.filter((v) => v !== opcion)
          : [...prev, opcion]
        : [opcion];
      return { respuestas: { ...r, [fila]: t.tipo === 4 ? valor : opcion } };
    });
  }
  async function reiniciar() {
    if (
      cambios &&
      !(await confirmar(
        "¿Reiniciar la prueba?",
        "Se borrarán las respuestas, las imágenes y los comentarios de esta prueba.",
        "Reiniciar",
      ))
    )
      return;
    limpiar();
  }
  function limpiar() {
    setDatos({});
    elegir({});
    fijar(null);
  }
  return {
    pasos,
    dimensiones,
    dim,
    criterios,
    cri,
    tarjetas,
    actual,
    elegir,
    seleccionar,
    responder,
    modificar,
    total,
    terminados,
    valido,
    completo,
    cambios,
    limpiar,
    reiniciar,
    comparacion,
    comparar,
    dejarDeComparar: () => fijar(null),
  };
}
