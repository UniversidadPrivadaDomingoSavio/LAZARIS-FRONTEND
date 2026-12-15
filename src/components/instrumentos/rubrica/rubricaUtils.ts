import type { DatosVistaPrevia } from "../compartidos/types";
import type {
  CeldaBorrador,
  DatosGuardarRubrica,
  FilaBorrador,
  NivelRubrica,
  Rubrica,
} from "./types";

export const celdaVacia = (): CeldaBorrador => ({
  descripcion: "",
  puntaje: "",
});
export const crearNivel = (id: number): NivelRubrica => ({
  id,
  encabezado: "",
  orden: 0,
});
export const crearFila = (
  id: number,
  niveles: NivelRubrica[],
): FilaBorrador => ({
  id,
  encabezado: "",
  puntaje_max: "",
  celdas: Object.fromEntries(niveles.map((n) => [n.id, celdaVacia()])),
});
export const formato = (n: number) =>
  n.toLocaleString("es", { maximumFractionDigits: 2 });
export function centesimas(valor: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(valor.trim())) return null;
  const n = Math.round(Number(valor) * 100);
  return Number.isSafeInteger(n) && n <= 10000 ? n : null;
}
export const sumarMaximos = (filas: FilaBorrador[]) =>
  filas.reduce((total, f) => total + (centesimas(f.puntaje_max) ?? 0), 0);
export function colorNivel(indice: number) {
  const colores = [
    "#fda4b4",
    "#f5d76e",
    "#6ee7b7",
    "#7dd3fc",
    "#c4b5fd",
    "#fdba74",
    "#f0abfc",
    "#94a3b8",
  ];
  return (
    colores[indice] ?? `hsl(${((indice * 137.508) % 360).toFixed(3)} 68% 73%)`
  );
}
export function cargarBorrador(rubrica: Rubrica) {
  const niveles = [...rubrica.niveles].sort((a, b) => a.orden - b.orden);
  const filas: FilaBorrador[] = [...rubrica.filas]
    .sort((a, b) => a.orden - b.orden)
    .map((f) => ({
      id: f.id,
      encabezado: f.encabezado,
      puntaje_max: String(f.puntaje_max),
      celdas: Object.fromEntries(
        niveles.map((n) => {
          const c = f.celdas.find((celda) => celda.id_nivel === n.id);
          return [
            n.id,
            c
              ? {
                  id: c.id,
                  descripcion: c.descripcion,
                  puntaje: String(c.puntaje),
                }
              : celdaVacia(),
          ];
        }),
      ),
    }));
  return { niveles, filas };
}
export function errorPuntaje(valor: string, fila: FilaBorrador) {
  const n = centesimas(valor);
  if (n === null)
    return "Escribe un puntaje entre 0 y 100, con hasta dos decimales.";
  const maximo = centesimas(fila.puntaje_max);
  return maximo !== null && n > maximo
    ? `La celda no puede superar el máximo de su fila: ${formato(maximo / 100)} puntos.`
    : null;
}
export function errorMaximo(
  valor: string,
  fila: FilaBorrador,
  filas: FilaBorrador[],
) {
  const n = centesimas(valor);
  if (n === null || n === 0)
    return "El máximo debe ser mayor que cero y no superar 100 puntos, con hasta dos decimales.";
  if (Object.values(fila.celdas).some((c) => (centesimas(c.puntaje) ?? 0) > n))
    return "Ajusta los puntajes de las celdas antes de reducir el máximo de la fila.";
  if (
    filas.reduce(
      (total, f) =>
        total + (f.id === fila.id ? n : (centesimas(f.puntaje_max) ?? 0)),
      0,
    ) > 10000
  )
    return "La suma de los máximos de las filas no puede superar 100 puntos.";
  return null;
}
export function validarFormulario(
  nombre: string,
  niveles: NivelRubrica[],
  filas: FilaBorrador[],
) {
  if (!nombre.trim() || nombre.trim().length > 150)
    return {
      mensaje:
        "Escribe el nombre de la rúbrica, con un máximo de 150 caracteres.",
      campo: "nombre",
    };
  if (niveles.length < 2)
    return { mensaje: "Agrega al menos dos niveles de desempeño.", campo: "" };
  if (!filas.length) return { mensaje: "Agrega al menos una fila.", campo: "" };
  for (let ni = 0; ni < niveles.length; ni++) {
    const n = niveles[ni];
    if (!n.encabezado.trim() || n.encabezado.trim().length > 200)
      return {
        mensaje: `Escribe el nombre del nivel ${ni + 1}, con hasta 200 caracteres.`,
        campo: `nivel-${n.id}`,
      };
  }
  for (let fi = 0; fi < filas.length; fi++) {
    const f = filas[fi];
    if (!f.encabezado.trim() || f.encabezado.trim().length > 200)
      return {
        mensaje: `Escribe el aspecto a evaluar de la fila ${fi + 1}, con hasta 200 caracteres.`,
        campo: `fila-${f.id}`,
      };
    const maximo = centesimas(f.puntaje_max);
    if (!maximo)
      return {
        mensaje: `Escribe un máximo mayor que cero para la fila ${fi + 1}.`,
        campo: `max-${f.id}`,
      };
    let anterior = -1;
    for (let ni = 0; ni < niveles.length; ni++) {
      const n = niveles[ni],
        c = f.celdas[n.id];
      if (!c?.descripcion.trim())
        return {
          mensaje: `Escribe la descripción de la fila ${fi + 1}, nivel ${ni + 1}.`,
          campo: `desc-${f.id}-${n.id}`,
        };
      const valor = centesimas(c.puntaje);
      if (valor === null)
        return {
          mensaje: `Escribe el puntaje de la fila ${fi + 1}, nivel ${ni + 1}, con hasta dos decimales.`,
          campo: `score-${f.id}-${n.id}`,
        };
      if (valor > maximo)
        return {
          mensaje: `La celda no puede superar el máximo de su fila: ${formato(maximo / 100)} puntos.`,
          campo: `score-${f.id}-${n.id}`,
        };
      if (valor < anterior)
        return {
          mensaje: `En la fila ${fi + 1}, los puntajes deben ir de menor a mayor de izquierda a derecha.`,
          campo: `score-${f.id}-${n.id}`,
        };
      anterior = valor;
    }
  }
  const total = sumarMaximos(filas);
  if (total !== 10000)
    return {
      mensaje: `Los máximos de las filas deben sumar 100 puntos. Actualmente suman ${formato(total / 100)}.`,
      campo: `max-${filas[0].id}`,
    };
  return null;
}
export function datosGuardar(
  nombre: string,
  niveles: NivelRubrica[],
  filas: FilaBorrador[],
  visible?: boolean,
): DatosGuardarRubrica {
  return {
    nombre: nombre.trim(),
    ...(visible === undefined ? {} : { es_visible: visible }),
    niveles: niveles.map((n) => ({
      ...(n.id > 0 ? { id: n.id } : {}),
      encabezado: n.encabezado.trim(),
    })),
    filas: filas.map((f) => ({
      ...(f.id > 0 ? { id: f.id } : {}),
      encabezado: f.encabezado.trim(),
      puntaje_max: f.puntaje_max,
      celdas: niveles.map((n) => ({
        ...f.celdas[n.id],
        descripcion: f.celdas[n.id].descripcion.trim(),
      })),
    })),
  };
}
export function vistaRubrica(
  nombre: string,
  niveles: NivelRubrica[],
  filas: FilaBorrador[],
): DatosVistaPrevia {
  return {
    presentacion: "rubrica",
    nombre,
    calculo: "suma",
    niveles: niveles.map((n, i) => ({
      id: String(n.id),
      etiqueta: n.encabezado,
      color: colorNivel(i),
    })),
    filas: filas.map((f) => ({
      id: String(f.id),
      encabezado: f.encabezado,
      maximo: Number(f.puntaje_max),
      celdas: niveles.map((n) => ({
        id: String(n.id),
        etiqueta: n.encabezado,
        descripcion: f.celdas[n.id].descripcion,
        puntaje: Number(f.celdas[n.id].puntaje),
      })),
    })),
  };
}
