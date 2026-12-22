import type { Nodo, Revision, Incidencia, Grupo, Filtro, Resolver, Cerrar } from "./types";
import { useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  ChevronRight,
  Link2,
  Settings2,
  Scale,
  ChevronDown,
  MapPin,
  Plus,
  Pencil,
} from "lucide-react";
import { Modal, Icono } from "./comunes";
import { buscar, categorias, nombre, niveles, pct } from "./modelo";
import { Ponderaciones } from "./ponderaciones";

type ControlProps = { control: Revision; report: (f: Filtro) => void };
type InformeProps = { nodes: Nodo[]; control: Revision; filtro: Filtro; resolver: Resolver };

const iconos: Record<string, typeof Scale> = { datos: Settings2, vinculos: Link2, pesos: Scale };

function Estados({ control, report }: ControlProps) {
  return (
    <div className="check-rows">
      {niveles.map(({ plural, clase, icon: Icon }, k) => {
        const bien = control.estados[k];
        const Marca = bien ? CheckCircle2 : CircleAlert;
        const contenido = (
          <>
            <Icon size={16} aria-hidden />
            <span>{plural}</span>
            <b className={bien ? "is-ok" : "is-error"}>
              <Marca size={15} aria-hidden />
              {bien ? "OK" : "Error"}
            </b>
          </>
        );
        const claseFila = "checkrow " + clase;
        return bien ? (
          <div key={k} className={claseFila}>
            {contenido}
          </div>
        ) : (
          <button
            key={k}
            className={claseFila}
            type="button"
            title={"Revisar " + plural.toLowerCase()}
            onClick={() => report({ nivel: k })}
          >
            {contenido}
          </button>
        );
      })}
    </div>
  );
}
function MasInformacion({ abrir }: { abrir: Cerrar }) {
  return (
    <button className="check-more" type="button" onClick={abrir}>
      Más información
      <ChevronRight aria-hidden size={14} />
    </button>
  );
}
export function Control({ control, report }: ControlProps) {
  return (
    <section className="checklist" aria-label="Control del modelo">
      <div className="check-heading">
        <h2>Control</h2>
        <MasInformacion abrir={() => report({ vista: "pesos" })} />
      </div>
      <Estados control={control} report={report} />
    </section>
  );
}

function Grupo({ g, resolver, detalle }: { g: Grupo; resolver: Resolver; detalle: string }) {
  const estado = g.ok ? "ok" : g.total > 100 ? "exceso" : "warn";
  return (
    <section className="group-review">
      <div className="group-label">
        <h4>{g.titulo}</h4>
        <b className={estado}>
          {pct(g.total)} <span>de 100 %</span>
        </b>
      </div>
      {detalle && <p className={estado}>{detalle}</p>}
      {!detalle && !g.completo && <p className={estado}>Hay pesos sin asignar o fuera de rango.</p>}
      {g.lista.map((n) => (
        <button
          key={n.id}
          className="weight-detail"
          type="button"
          onClick={() => resolver({ id: n.id, accion: "editar" })}
          title={"Editar " + nombre(n)}
        >
          <span>{nombre(n)}</span>
          <b>{pct(n.data.peso)}</b>
          <Pencil size={14} aria-hidden />
        </button>
      ))}
    </section>
  );
}

function Pendiente({ item, resolver }: { item: Incidencia; resolver: Resolver }) {
  const [menu, desplegar] = useState(false);
  if (item.grupo) return <Grupo g={item.grupo} resolver={resolver} detalle={item.detalle} />;
  const vincular = item.accion === "vincular",
    agregar = item.accion === "agregar";
  const Icon = vincular ? ChevronDown : agregar ? Plus : item.accion === "ubicar" ? MapPin : Pencil;
  return (
    <div className="issue">
      <div className="issue-main">
        <button
          type="button"
          className="task-detail"
          onClick={() => (vincular ? desplegar(!menu) : resolver(item))}
          aria-expanded={vincular ? menu : undefined}
        >
          <span>
            <strong>{item.titulo}</strong>
            <small>{item.detalle}</small>
          </span>
          <span className="task-action">
            <Icon size={15} />
            {vincular ? "Vincular" : agregar ? "Añadir" : item.accion === "ubicar" ? "Ubicar" : "Editar"}
          </span>
        </button>
        {item.id && item.accion !== "ubicar" && (
          <Icono
            icon={MapPin}
            size={16}
            label={"Ubicar " + item.titulo}
            fn={() => resolver({ id: item.id, accion: "ubicar" })}
          />
        )}
      </div>
      {vincular && menu && (
        <div className="free-links">
          {item.sueltos!.map((n) => (
            <button type="button" key={n.id} onClick={() => resolver({ ...item, destino: n.id })}>
              <Link2 size={14} />
              {nombre(n)}
            </button>
          ))}
          <button type="button" onClick={() => resolver({ ...item, accion: "agregar" })}>
            <Plus size={15} />
            Añadir {niveles[item.nivel!].titulo.toLowerCase()}
          </button>
        </div>
      )}
    </div>
  );
}

function Pendientes({
  nodes,
  control,
  filtro,
  resolver,
  todos,
  pesos,
}: InformeProps & { todos: Cerrar; pesos: Cerrar }) {
  const actual = buscar(nodes, filtro.id);
  const k = filtro.nivel,
    porNivel = k != null;
  const lista = control.issues.filter(
    (i) => (!actual || i.ids.includes(actual.id)) && (!porNivel || i.nivel === k),
  );
  return (
    <div className="report-grid">
      <div className="issue-filter">
        <span>{actual ? nombre(actual) : porNivel ? niveles[k].plural : "Pendientes"}</span>
        {(actual || porNivel) && lista.length < control.issues.length && (
          <button type="button" onClick={todos}>
            Ver todos
          </button>
        )}
      </div>
      {categorias.map(({ id, label }) => {
        const items = lista.filter((i) => i.categoria === id),
          Icon = iconos[id];
        return (
          items.length > 0 && (
            <section key={id} className="review-section">
              <h3>
                <Icon size={16} />
                {label}
              </h3>
              {items.map((item) => (
                <Pendiente
                  key={(item.id ?? "modelo") + "-" + item.accion}
                  item={item}
                  resolver={resolver}
                />
              ))}
            </section>
          )
        );
      })}
      {porNivel && !lista.length && (
        <button
          type="button"
          className="add-missing"
          onClick={() => resolver({ nivel: k, accion: "agregar" })}
        >
          <Plus size={16} />
          Añadir {niveles[k].titulo.toLowerCase()}
        </button>
      )}
      <button type="button" className="see-weights" onClick={pesos}>
        <Scale size={16} />
        Ver ponderaciones
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

export function Informe({ nodes, control, filtro, close, resolver }: InformeProps & { close: Cerrar }) {
  const [vista, cambiar] = useState(filtro.vista || "pendientes");
  const [limite, limitar] = useState(filtro);
  const esResumen = vista === "resumen",
    esArbol = vista === "pesos";
  const conResumen = filtro.vista === "resumen";
  const abrirPesos = () => cambiar("pesos");
  const atras =
    esArbol && filtro.vista !== "pesos"
      ? () => cambiar(limite.vista === "resumen" ? "resumen" : "pendientes")
      : conResumen && !esResumen
        ? () => {
            limitar(filtro);
            cambiar("resumen");
          }
        : undefined;
  return (
    <Modal
      key={vista}
      title={esArbol ? "Ponderaciones" : "Control del modelo"}
      onBack={atras}
      onClose={close}
      custom={esArbol ? "weight-modal" : esResumen ? "summary-modal" : "report-modal"}
    >
      {esArbol ? (
        <Ponderaciones nodes={nodes} control={control} resolver={resolver} />
      ) : esResumen ? (
        <div className="small-summary">
          <Estados
            control={control}
            report={(f) => {
              limitar(f);
              cambiar("pendientes");
            }}
          />
          <MasInformacion abrir={abrirPesos} />
        </div>
      ) : (
        <Pendientes
          nodes={nodes}
          control={control}
          filtro={limite}
          resolver={resolver}
          todos={() => limitar({})}
          pesos={abrirPesos}
        />
      )}
    </Modal>
  );
}
