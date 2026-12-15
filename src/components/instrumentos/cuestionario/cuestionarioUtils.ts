import type {
  Cuestionario,
  CuestionarioBorrador,
  DatosGuardarCuestionario,
  ErrorFormulario,
  OpcionBorrador,
  PreguntaBorrador,
  TipoPregunta,
} from "./types";

export const TIPOS: Record<TipoPregunta, { nombre: string; detalle: string }> =
  {
    VERDADERO_FALSO: {
      nombre: "Verdadero o falso",
      detalle: "Dos opciones, una correcta.",
    },
    SELECCION_UNICA: {
      nombre: "Selección única",
      detalle: "Una respuesta correcta.",
    },
    SELECCION_MULTIPLE: {
      nombre: "Selección múltiple",
      detalle: "Varias respuestas correctas.",
    },
  };
export const formato = (n: number) =>
  n.toLocaleString("es", { maximumFractionDigits: 2 });
export function centesimas(texto: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(texto.trim())) return null;
  const n = Math.round(Number(texto) * 100);
  return Number.isSafeInteger(n) ? n : null;
}
export const sumarPreguntas = (preguntas: PreguntaBorrador[]) =>
  preguntas.reduce((s, p) => s + (centesimas(p.puntaje_maximo) ?? 0), 0);
export const sumarOpciones = (p: PreguntaBorrador) =>
  p.opciones.reduce(
    (s, o) => s + (o.es_correcta ? (centesimas(o.puntaje) ?? 0) : 0),
    0,
  );
export const estadoRecuento = (total: number) =>
  total === 10000
    ? "completo"
    : total >= 5000 && total < 10000
      ? "avance"
      : "pendiente";
export const crearCuestionario = (): CuestionarioBorrador => ({
  nombre: "",
  instrucciones: "",
  es_visible: false,
  preguntas: [],
});
export const crearOpcion = (id: number): OpcionBorrador => ({
  id,
  texto: "",
  es_correcta: false,
  puntaje: "0",
});
export function crearPregunta(
  tipo: TipoPregunta,
  siguienteId: () => number,
): PreguntaBorrador {
  return {
    id: siguienteId(),
    tipo,
    nombre: "",
    enunciado: "",
    puntaje_maximo: "",
    opciones:
      tipo === "VERDADERO_FALSO"
        ? ["Verdadero", "Falso"].map((texto) => ({
            ...crearOpcion(siguienteId()),
            texto,
          }))
        : Array.from({ length: 4 }, () => crearOpcion(siguienteId())),
  };
}
export function cargarBorrador(c: Cuestionario): CuestionarioBorrador {
  if (c.preguntas.some((p) => !TIPOS[p.tipo]))
    throw new Error(
      "Este cuestionario contiene un tipo de pregunta que todavía no admite el editor.",
    );
  return {
    nombre: c.nombre,
    instrucciones: c.instrucciones,
    es_visible: c.es_visible,
    preguntas: c.preguntas.map((p) => ({
      ...p,
      puntaje_maximo: String(p.puntaje_maximo),
      opciones: p.opciones.map((o) => ({ ...o, puntaje: String(o.puntaje) })),
    })),
  };
}
export function validarPregunta(p: PreguntaBorrador): ErrorFormulario | null {
  const error = (mensaje: string, campo: string) => ({
    mensaje,
    campo,
    preguntaId: p.id,
  });
  if (!p.nombre.trim() || p.nombre.trim().length > 150)
    return error(
      "Escribe el nombre de la pregunta (hasta 150 caracteres).",
      "nombre-pregunta",
    );
  if (!p.enunciado.trim())
    return error("Escribe el enunciado de la pregunta.", "enunciado");
  const maximo = centesimas(p.puntaje_maximo);
  if (maximo === null || maximo <= 0 || maximo > 10000)
    return error(
      "El valor de la pregunta debe ser mayor que 0 y hasta 100, con hasta dos decimales.",
      "valor-pregunta",
    );
  if (p.opciones.length < 2)
    return error("Agrega al menos dos opciones.", "enunciado");
  for (const o of p.opciones) {
    if (!o.texto.trim())
      return error("Completa el texto de todas las opciones.", `texto-${o.id}`);
  }
  const correctas = p.opciones.filter((o) => o.es_correcta);
  if (
    !correctas.length ||
    (p.tipo !== "SELECCION_MULTIPLE" && correctas.length !== 1)
  )
    return error(
      p.tipo === "SELECCION_MULTIPLE"
        ? "Selecciona al menos una respuesta correcta."
        : "Selecciona una respuesta correcta.",
      `correcta-${p.opciones[0].id}`,
    );
  for (const o of correctas) {
    const valor = centesimas(o.puntaje);
    if (valor === null || valor <= 0 || valor > 10000)
      return error(
        "Cada opción correcta debe tener un porcentaje mayor que 0 y hasta 100, con hasta dos decimales.",
        `peso-${o.id}`,
      );
  }
  if (sumarOpciones(p) !== 10000)
    return error(
      "Los porcentajes de las respuestas correctas deben sumar 100 %.",
      `peso-${correctas[0].id}`,
    );
  return null;
}
export function validarCuestionario(
  c: CuestionarioBorrador,
): ErrorFormulario | null {
  if (!c.nombre.trim() || c.nombre.trim().length > 150)
    return {
      mensaje: "Escribe el nombre del cuestionario (hasta 150 caracteres).",
      campo: "nombre",
    };
  if (!c.instrucciones.trim())
    return {
      mensaje: "Escribe las instrucciones del cuestionario.",
      campo: "instrucciones",
    };
  if (!c.preguntas.length)
    return { mensaje: "Agrega al menos una pregunta.", campo: "banco" };
  if (sumarPreguntas(c.preguntas) !== 10000)
    return {
      mensaje:
        "Los valores de las preguntas deben sumar exactamente 100 puntos.",
      campo: "banco",
    };
  for (const p of c.preguntas) {
    const error = validarPregunta(p);
    if (error) return error;
  }
  return null;
}
export function datosGuardar(
  c: CuestionarioBorrador,
  visibilidad: boolean,
): DatosGuardarCuestionario {
  return {
    nombre: c.nombre.trim(),
    instrucciones: c.instrucciones.trim(),
    ...(visibilidad ? { es_visible: c.es_visible } : {}),
    preguntas: c.preguntas.map((p) => ({
      id: p.id > 0 ? p.id : undefined,
      tipo: p.tipo,
      nombre: p.nombre.trim(),
      enunciado: p.enunciado.trim(),
      puntaje_maximo: p.puntaje_maximo,
      opciones: p.opciones.map((o) => ({
        id: o.id > 0 ? o.id : undefined,
        texto: o.texto.trim(),
        es_correcta: o.es_correcta,
        puntaje: o.es_correcta ? o.puntaje : "0",
      })),
    })),
  };
}
export function calificarCuestionario(
  c: CuestionarioBorrador,
  respuestas: Record<number, number[]>,
) {
  const notas = c.preguntas.map((p) => {
    const seleccionadas = new Set(respuestas[p.id] ?? []);
    // Las incorrectas no suman ni descuentan, según la regla acordada.
    const porcentaje = p.opciones.reduce(
      (s, o) =>
        s +
        (seleccionadas.has(o.id) && o.es_correcta
          ? (centesimas(o.puntaje) ?? 0)
          : 0),
      0,
    );
    return Math.round(
      ((centesimas(p.puntaje_maximo) ?? 0) * porcentaje) / 10000,
    );
  });
  return { notas, total: notas.reduce((s, n) => s + n, 0) };
}
