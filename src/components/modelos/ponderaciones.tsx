import type { Nodo, Grupo, Revision, Resolver } from "./types";
import { useState } from "react";
import { CheckCircle2, CircleAlert, ChevronDown, Link2Off } from "lucide-react";
import { buscar, nivel, niveles, nombre, pct, pesoValido } from "./modelo";

type Contexto = { grupos: Revision["grupos"]; editar: (n: Nodo) => void; nodes: Nodo[] };

// El porcentaje de cada fila es relativo a su propio grupo. Los indicadores solo vinculan.
function Peso({ n, editar, indicador }: { n: Nodo; editar: Contexto["editar"]; indicador?: Nodo }) {
  const { peso, nivel: k } = n.data;
  const { titulo, icon: Icon } = niveles[k];
  const texto = nombre(n);
  return (
    <button
      type="button"
      className="tree-weight"
      onClick={() => editar(n)}
      aria-label={
        titulo + " · " + texto + " · " + (peso == null ? "Sin ponderación" : pct(peso)) + ". Editar"
      }
      title={indicador ? "Indicador · " + nombre(indicador) : "Editar " + titulo.toLowerCase()}
    >
      <Icon size={k === 0 ? 18 : 16} aria-hidden />
      <span>{texto}</span>
      <b className={pesoValido(peso) ? "" : "invalid-weight"}>{pct(peso)}</b>
    </button>
  );
}

function AlertaSuma({ grupo, tipo }: { grupo: Grupo; tipo: string }) {
  if (grupo.ok) return null;
  const label = grupo.lista.length ? tipo : "Sin " + tipo.toLowerCase();
  return (
    <div className="sum-alert">
      <CircleAlert size={14} aria-hidden />
      <span>{label}</span>
      {grupo.total === 100 ? (
        <b>Peso pendiente</b>
      ) : (
        <b>
          {pct(grupo.total)} <small>/ 100 %</small>
        </b>
      )}
    </div>
  );
}

function Criterio({ n, ctx }: { n: Nodo; ctx: Contexto }) {
  const { grupos, editar, nodes } = ctx;
  const grupo = grupos.get(n.id)!;
  return (
    <li className="weight-branch cri">
      <Peso n={n} editar={editar} />
      <AlertaSuma grupo={grupo} tipo="Instrumentos" />
      {grupo.lista.length > 0 && (
        <ul className="tree-lines" aria-label={"Instrumentos de " + nombre(n)}>
          {grupo.lista.map((i) => (
            <li className="weight-branch ins" key={i.id}>
              <Peso n={i} editar={editar} indicador={buscar(nodes, i.data.padre)} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Dimension({ n, ctx }: { n: Nodo; ctx: Contexto }) {
  const [abierto, abrir] = useState(true);
  const grupo = ctx.grupos.get(n.id)!;
  const error = !grupo.ok || grupo.lista.some((c) => !ctx.grupos.get(c.id)!.ok);
  return (
    <section className="weight-card dim" aria-label={"Dimensión · " + nombre(n)}>
      <div className="weight-heading">
        <button
          type="button"
          className="toggle-branch"
          aria-expanded={abierto}
          onClick={() => abrir(!abierto)}
          aria-label={(abierto ? "Contraer " : "Expandir ") + nombre(n)}
        >
          <ChevronDown size={16} />
        </button>
        <Peso n={n} editar={ctx.editar} />
        {!abierto && error && (
          <CircleAlert className="hidden-error" size={16} aria-label="Revisar ponderaciones" />
        )}
      </div>
      {abierto && (
        <div className="weight-children">
          <AlertaSuma grupo={grupo} tipo="Criterios" />
          {grupo.lista.length > 0 && (
            <ul className="tree-lines" aria-label={"Criterios de " + nombre(n)}>
              {grupo.lista.map((c) => (
                <Criterio key={c.id} n={c} ctx={ctx} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export function Ponderaciones({
  nodes,
  control,
  resolver,
}: {
  nodes: Nodo[];
  control: Revision;
  resolver: Resolver;
}) {
  const { grupos } = control;
  const dims = grupos.get(null)!;
  const editar = (n: Nodo) => resolver({ accion: "editar", id: n.id });
  const ctx = { nodes, grupos, editar };
  // Mantener los subárboles sueltos fuera de la suma del modelo.
  const sinDimension = nivel(nodes, 1).filter((c) => !buscar(nodes, c.data.padre));
  const sinCriterio = nivel(nodes, 3).filter(
    (i) => !buscar(nodes, buscar(nodes, i.data.padre)?.data.padre),
  );
  const Total = dims.ok ? CheckCircle2 : CircleAlert;
  return (
    <div className="weight-map">
      <div className="dimension-sum">
        <span>Total de dimensiones</span>
        <b className={dims.ok ? "is-ok" : "is-error"}>
          <Total size={16} aria-hidden />
          {pct(dims.total)}
          {dims.total !== 100 && <small>/ 100 %</small>}
        </b>
      </div>
      {!dims.completo && dims.total === 100 && (
        <p className="incomplete-sum">Hay dimensiones sin un peso válido.</p>
      )}
      {dims.lista.map((d) => (
        <Dimension n={d} key={d.id} ctx={ctx} />
      ))}
      {!dims.lista.length && <p className="no-weights">Aún no hay dimensiones.</p>}
      {(sinDimension.length > 0 || sinCriterio.length > 0) && (
        <section className="weight-card free-weights">
          <h3>
            <Link2Off size={16} />
            Sin vincular
          </h3>
          <ul className="tree-lines">
            {sinDimension.map((c) => (
              <Criterio key={c.id} n={c} ctx={ctx} />
            ))}
            {sinCriterio.map((i) => (
              <li className="weight-branch ins" key={i.id}>
                <Peso n={i} editar={editar} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
