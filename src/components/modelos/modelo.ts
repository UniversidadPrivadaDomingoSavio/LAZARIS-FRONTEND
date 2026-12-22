import type { Nodo, DatosNodo, Id, Revision, Incidencia } from "./types";
import { tipos } from "./instrumentos";
import { Layers3, GitFork, Target, ClipboardList } from "lucide-react";

export const niveles = [
  { titulo: "Dimensión", plural: "Dimensiones", icon: Layers3, clase: "dim" },
  { titulo: "Criterio", plural: "Criterios", icon: GitFork, clase: "cri" },
  { titulo: "Indicador", plural: "Indicadores", icon: Target, clase: "ind" },
  { titulo: "Instrumento", plural: "Instrumentos", icon: ClipboardList, clase: "ins" },
];
export const uid = () =>
  crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
export const W = 218,
  H = 134,
  DX = 282,
  DY = 207;
export const num = (x: unknown) => Number(x).toLocaleString("es", { maximumFractionDigits: 2 });
export const pct = (x: unknown) => (x == null || x === "" ? "—" : num(x) + " %");
export const puntos = (x: unknown) => (x == null ? "—" : num(x) + " pts");
export const cents = (n: unknown) => Math.round(Number(n) * 100);
export const nivel = (nodes: Nodo[], k: number) => nodes.filter((n) => n.data.nivel === k);
export const buscar = (nodes: Nodo[], id?: Id) => nodes.find((n) => n.id === id);
export const hijos = (nodes: Nodo[], id: Id) => nodes.filter((n) => n.data.padre === id);
export const suma = (nodes: Nodo[]) =>
  nodes.reduce((total, n) => total + cents(n.data.peso ?? 0), 0) / 100;
export const instrumentos = (nodes: Nodo[], id: string) =>
  hijos(nodes, id).flatMap((ind) => hijos(nodes, ind.id));
export const textoNodo = (d: DatosNodo) => (d.nivel === 2 ? d.descripcion : d.nombre);
export const nombre = (n: Pick<Nodo, "data">) =>
  textoNodo(n.data) || niveles[n.data.nivel].titulo + (n.data.numero ? " " + n.data.numero : "");
export function crearVacio(nodes: Nodo[], k: number, padre: Id, position: Nodo["position"]): Nodo {
  const grupo = nivel(nodes, k);
  const numero = Math.max(grupo.length, ...grupo.map((n) => n.data.numero || 0)) + 1;
  return { id: uid(), type: "bloque", position, data: { nivel: k, padre, numero } };
}
export function ordenar(nodes: Nodo[]): Nodo[] {
  const vistos = new Set<string>(),
    coords = new Map<string, Nodo["position"]>();
  let y = 0;
  function visita(n: Nodo): number | undefined {
    if (vistos.has(n.id)) return;
    vistos.add(n.id);
    const items = hijos(nodes, n.id);
    const pos = items.length ? items.map(visita).filter((v): v is number => v != null) : [];
    const h = pos.length ? (pos[0] + pos[pos.length - 1]) / 2 : y;
    if (!pos.length) y += DY;
    coords.set(n.id, { x: n.data.nivel * DX, y: h });
    return h;
  }
  for (const n of [...nodes].sort((a, b) => a.data.nivel - b.data.nivel))
    if (!vistos.has(n.id)) {
      visita(n);
      y += 28;
    }
  return nodes.map((n) => ({ ...n, position: coords.get(n.id)! }));
}
export function libre(nodes: Nodo[], level: number, parent: Id) {
  const p = buscar(nodes, parent);
  let x = p ? p.position.x + DX : level * DX,
    y = p ? p.position.y : 0;
  while (nodes.some((n) => Math.abs(n.position.x - x) < W + 18 && Math.abs(n.position.y - y) < H + 18))
    y += DY;
  return { x, y };
}
// Al cambiar a Evaluado se desactivan las opciones exclusivas del evaluador.
export function segunRespondiente<T extends Pick<DatosNodo, "nivel" | "rol">>(data: T): T {
  return data.nivel === 3 && data.rol === "Evaluado"
    ? { ...data, evidencia: false, retro: false }
    : data;
}
export const limpio = (nodes: Nodo[]): Nodo[] =>
  nodes.map(({ id, data, position }) => ({
    id,
    type: "bloque",
    data: segunRespondiente(data),
    position,
  }));
export const reemplazar = (nodes: Nodo[], n: Nodo) =>
  buscar(nodes, n.id) ? nodes.map((o) => (o.id === n.id ? n : o)) : [...nodes, n];
export function errorEnlace(nodes: Nodo[], origen: Id, destino: Id) {
  const a = buscar(nodes, origen),
    b = buscar(nodes, destino);
  if (!a || !b) return "Elige dos elementos del diagrama.";
  if (a.data.nivel + 1 !== b.data.nivel)
    return "Conecta los niveles en orden. Dimensión → Criterio → Indicador → Instrumento.";
  if (b.data.padre === origen) return "Estos elementos ya están conectados.";
  if (b.data.padre)
    return "Este elemento ya tiene un vínculo de entrada. Puedes cambiarlo desde Editar.";
  if (a.data.nivel === 2 && hijos(nodes, a.id).length)
    return "Un indicador solo puede tener un instrumento.";
  return "";
}

export const categorias = [
  { id: "datos", label: "Configuración incompleta" },
  { id: "vinculos", label: "Vínculos pendientes" },
  { id: "pesos", label: "Ponderaciones por ajustar" },
];
export const pesoValido = (p: unknown) =>
  typeof p === "number" && Number.isFinite(p) && p > 0 && p <= 100;
const metaValida = (p: unknown) => typeof p === "number" && Number.isFinite(p) && p >= 0 && p <= 100;
function faltantes(d: DatosNodo) {
  const campos: string[] = [];
  if (d.nivel < 2 && !d.nombre?.trim()) campos.push("el nombre");
  if (d.nivel === 2) {
    if (!d.descripcion?.trim()) campos.push("la descripción");
    if (!metaValida(d.individual)) campos.push("la meta individual");
    if (!metaValida(d.global)) campos.push("la meta global");
  } else {
    if (d.nivel === 3) {
      if (
        !d.contenido?.nombre?.trim() ||
        d.tipo == null ||
        !Number.isInteger(d.tipo) ||
        d.tipo < 0 ||
        d.tipo >= tipos.length
      )
        campos.push("el contenido");
      if (d.contenido && !["Evaluado", "Evaluador"].includes(d.rol ?? "")) campos.push("quién responde");
    }
    if (!pesoValido(d.peso)) campos.push("la ponderación");
  }
  return campos;
}
const enumeracion = (lista: string[]) =>
  lista.length <= 1 ? lista[0] : lista.slice(0, -1).join(", ") + " y " + lista[lista.length - 1];

// Una sola revisión alimenta las alertas del mapa, el control y el guardado final.
export function revisar(nodes: Nodo[]): Revision {
  const dimensiones = nivel(nodes, 0),
    criterios = nivel(nodes, 1);
  const issues: Incidencia[] = [],
    grupos: Revision["grupos"] = new Map(),
    porNodo: Revision["porNodo"] = new Map();
  function aviso(
    categoria: string,
    n: Nodo | null,
    detalle: string,
    accion = "editar",
    extra: Partial<Incidencia> = {},
  ) {
    const ids = extra.grupo ? extra.grupo.lista.map((x) => x.id) : n ? [n.id] : [];
    // Si falta un hijo, el pendiente corresponde a ese nivel y se resuelve desde su padre.
    const item = {
      categoria,
      nivel: n?.data.nivel,
      id: n?.id,
      ids,
      titulo: n ? nombre(n) : "Modelo de evaluación",
      detalle,
      accion,
      ...extra,
    };
    issues.push(item);
    for (const id of ids) {
      if (!porNodo.has(id)) porNodo.set(id, []);
      porNodo.get(id)!.push(item);
    }
  }
  if (!dimensiones.length)
    aviso("vinculos", null, "Añade una dimensión para iniciar la estructura.", "agregar", { nivel: 0 });
  for (const n of nodes) {
    const { nivel: k, padre } = n.data,
      campos = faltantes(n.data);
    if (campos.length) {
      const detalle =
        campos.length === 1 && campos[0] === "la ponderación"
          ? "Asigna un peso mayor que 0 y de hasta 100 %."
          : "Completa " + enumeracion(campos) + ".";
      aviso("datos", n, detalle);
    }
    if (k > 0 && buscar(nodes, padre)?.data.nivel !== k - 1) {
      aviso(
        "vinculos",
        n,
        "Selecciona " + ["", "una dimensión", "un criterio", "un indicador"][k] + ".",
      );
    }
    const lista = hijos(nodes, n.id);
    if (k < 3 && !lista.length) {
      const sueltos = nivel(nodes, k + 1).filter((x) => !x.data.padre);
      const tipo = niveles[k + 1].titulo.toLowerCase();
      aviso("vinculos", n, "Vincula un " + tipo + ".", sueltos.length ? "vincular" : "agregar", {
        nivel: k + 1,
        sueltos,
      });
    }
    if (k === 2 && lista.length > 1)
      aviso("vinculos", n, "Conserva un solo instrumento en este indicador.", "ubicar", { nivel: 3 });
  }
  function grupo(padre: Id, titulo: string, lista: Nodo[]) {
    const total = suma(lista);
    const completo = lista.length > 0 && lista.every((n) => pesoValido(n.data.peso));
    const g = { titulo, lista, total, completo, ok: total === 100 && completo };
    grupos.set(padre, g);
    // Los pesos vacíos ya se señalan en la tarjeta que requiere esos datos.
    if (total > 100 || (completo && total !== 100)) {
      const diferencia = Math.abs(10000 - cents(total)) / 100;
      const detalle =
        (total > 100 ? "Exceso de " : diferencia === 1 ? "Falta " : "Faltan ") +
        num(diferencia) +
        (diferencia === 1 ? " punto porcentual." : " puntos porcentuales.");
      aviso("pesos", lista[0], detalle, "reparto", { grupo: g, titulo });
    }
  }
  grupo(null, "Dimensiones del modelo", dimensiones);
  for (const d of dimensiones) grupo(d.id, "Criterios de «" + nombre(d) + "»", hijos(nodes, d.id));
  for (const c of criterios)
    grupo(c.id, "Instrumentos de «" + nombre(c) + "»", instrumentos(nodes, c.id));
  const estados = niveles.map(
    (_, k) => nodes.some((n) => n.data.nivel === k) && !issues.some((i) => i.nivel === k),
  );
  return { issues, porNodo, grupos, estados };
}
