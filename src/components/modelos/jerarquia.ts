import type { Nodo, Id, Origen, Destino } from "./types";
import { buscar, hijos, niveles, ordenar } from "./modelo";

export const hermanos = (nodes: Nodo[], k: number, padre: Id) =>
  nodes.filter((n) => n.data.nivel === k && n.data.padre === padre);

// La fila de un padre recibe hijos. Entre hermanos se inserta por encima o debajo.
export function destinoFila(
  nodes: Nodo[],
  origen: Origen,
  destino?: Nodo,
): Partial<Destino> & { error?: string; ignorar?: boolean } {
  const { k, id } = origen;
  if (!destino) return { padre: null };
  if (destino.id === id) return { ignorar: true };
  const { nivel, padre } = destino.data;
  if (nivel === k - 1) {
    if (k === 3 && hijos(nodes, destino.id).some((h) => h.id !== id))
      return { error: "Este indicador ya tiene un instrumento." };
    return { padre: destino.id };
  }
  if (nivel === k) {
    if (k === 3 && padre) return { error: "Este indicador ya tiene un instrumento." };
    const previo = buscar(nodes, id);
    const antes =
      !!previo && previo.data.padre === padre && nodes.indexOf(previo) > nodes.indexOf(destino);
    return { padre, referencia: destino.id, antes };
  }
  return {
    error:
      k === 0
        ? "Las dimensiones van en el nivel principal."
        : "Vincula el elemento con su nivel superior (" + niveles[k - 1].titulo.toLowerCase() + ").",
  };
}

export function insertar(nodes: Nodo[], n: Nodo, { padre, referencia, antes }: Destino) {
  const otros = nodes.filter((x) => x.id !== n.id);
  const fila = { ...n, data: { ...n.data, padre } };
  const indice = otros.findIndex((x) => x.id === referencia);
  otros.splice(indice < 0 ? otros.length : indice + (antes ? 0 : 1), 0, fila);
  return otros;
}

// Un cambio de orden vertical en el diagrama también cambia la lista de hermanos.
export function ordenVisual(nodes: Nodo[], id: string) {
  const n = buscar(nodes, id)!;
  const grupo = hermanos(nodes, n.data.nivel, n.data.padre);
  const orden = [...grupo].sort((a, b) => a.position.y - b.position.y);
  if (grupo.indexOf(n) === orden.indexOf(n)) return nodes;
  let i = 0;
  return nodes.map((x) => (grupo.includes(x) ? orden[i++] : x));
}

// En un diagrama organizado se recalcula el árbol solo cuando cambia la estructura.
// Si el usuario lo distribuyó a mano, se respetan sus coordenadas. Al reordenar,
// las ramas que intercambian posición se trasladan junto con sus descendientes.
export function actualizarMapa(prev: Nodo[], nueva: Nodo[]) {
  if (
    prev.length === nueva.length &&
    nueva.every((n, i) => n.id === prev[i].id && n.data.padre === prev[i].data.padre)
  )
    return nueva;
  const base = ordenar(prev);
  if (base.every((n, i) => n.position.x === prev[i].position.x && n.position.y === prev[i].position.y))
    return ordenar(nueva);
  const delta = new Map<string, number>();
  function trasladar(n: Nodo, dy: number) {
    delta.set(n.id, dy);
    for (const h of hijos(nueva, n.id)) trasladar(h, dy);
  }
  const vistos = new Set();
  for (const n of nueva) {
    const { nivel, padre } = n.data,
      key = nivel + "-" + padre;
    if (vistos.has(key)) continue;
    vistos.add(key);
    const lista = hermanos(nueva, nivel, padre);
    const vieja = hermanos(prev, nivel, padre);
    if (lista.length < 2 || lista.length !== vieja.length || lista.every((x, i) => x.id === vieja[i].id))
      continue;
    if (!lista.every((x) => vieja.some((y) => y.id === x.id))) continue;
    const ys = lista.map((x) => x.position.y).sort((a, b) => a - b);
    lista.forEach((x, i) => trasladar(x, ys[i] - x.position.y));
  }
  return nueva.map((n) =>
    delta.has(n.id) ? { ...n, position: { ...n.position, y: n.position.y + delta.get(n.id)! } } : n,
  );
}
