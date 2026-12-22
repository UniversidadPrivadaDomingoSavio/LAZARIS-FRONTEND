import type { Nodo, Cerrar } from "./types";
import type { Paso, Prueba } from "./prueba";
import type { LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileQuestion,
  Maximize,
  Minimize,
  RotateCcw,
  Target,
  UserRound,
  UserRoundCheck,
  ChartNoAxesColumn,
  GitCompareArrows,
  X,
  Images,
  MessageSquareText,
  ChartColumn,
} from "lucide-react";
import { Icono, Modal } from "./comunes";
import { num, nombre } from "./modelo";
import { tipos } from "./instrumentos";
import { redondear } from "./prueba";
import { Responder } from "./responder";
import { Complementos } from "./complementos";

type Props = { prueba: Prueba; revisar: Cerrar };
type Extra = "evidencia" | "retro";

const puntos = (n: number) => num(redondear(n));
const puntosGrupo = (grupo: Paso[], key: "aporte" | "max") =>
  puntos(grupo.reduce((s, n) => s + n[key], 0));
function agrupar(pasos: Paso[], key: "dim" | "cri") {
  const grupos = new Map<Nodo, Paso[]>();
  for (const p of pasos) {
    const n = p[key];
    if (!grupos.has(n)) grupos.set(n, []);
    grupos.get(n)!.push(p);
  }
  return [...grupos];
}

function Cambio({ valor }: { valor: number }) {
  const n = redondear(valor);
  return (
    <span className={"pr-diff " + (n > 0 ? "sube" : n < 0 ? "baja" : "")}>
      {n > 0 ? "+" : ""}
      {num(n)} pts
    </span>
  );
}

function Comparacion({ p }: { p: Prueba }) {
  if (!p.comparacion) return null;
  return (
    <div className="pr-compare">
      <GitCompareArrows size={16} />
      <span>
        Antes <b>{num(p.comparacion.total)}</b>
      </span>
      <ArrowRight size={14} />
      <span>
        Ahora <b>{num(p.total)}</b>
      </span>
      <Cambio valor={p.total - p.comparacion.total} />
      <Icono icon={X} label="Terminar comparación" fn={p.dejarDeComparar} size={15} />
    </div>
  );
}

function Detalle({ p, ir, cerrar }: { p: Prueba; ir: (id: string) => void; cerrar: Cerrar }) {
  return (
    <Modal
      title={p.completo ? "Resultado de prueba" : "Desglose del puntaje"}
      onClose={cerrar}
      custom="pr-detail"
    >
      <div className="pr-detail-body">
        <div className="pr-total">
          <div>
            <b>{p.completo ? "Puntaje final" : "Puntaje acumulado"}</b>
            <strong>
              {num(p.total)} <small>/ 100 pts</small>
            </strong>
          </div>
          <div className="pr-total-count">
            {p.terminados} de {p.pasos.length} {p.pasos.length === 1 ? "instrumento" : "instrumentos"}
          </div>
        </div>
        <Comparacion p={p} />
        {agrupar(p.pasos, "dim").map(([d, items]) => (
          <section className="pr-out-group" key={d.id}>
            <h3>
              <span>{nombre(d)}</span>
              <span>
                {puntosGrupo(items, "aporte")} / {puntosGrupo(items, "max")} pts
              </span>
            </h3>
            {agrupar(items, "cri").map(([c, grupo]) => (
              <div key={c.id} className="pr-out-criterion">
                <h4>{nombre(c)}</h4>
                {grupo.map((t) => {
                  const meta = t.ind.data.individual,
                    logro = meta != null && t.nota >= meta;
                  const diferencia = p.comparacion
                    ? redondear(t.aporte) - redondear(p.comparacion.items.get(t.id)!.aporte)
                    : 0;
                  return (
                    <button
                      type="button"
                      className="pr-out-row"
                      key={t.id}
                      onClick={() => ir(t.id)}
                      title={"Revisar " + nombre(t.ins)}
                    >
                      <span>
                        <b>{nombre(t.ins)}</b>
                        <span className="pr-out-note">
                          <span>{t.rol}</span>
                          <span>
                            {t.listo
                              ? "Nota " + num(t.nota) + "/100"
                              : t.iniciado
                                ? "En curso"
                                : "Pendiente"}
                          </span>
                          <span className={t.listo ? (logro ? "met" : "below") : ""}>
                            <Target size={13} />
                            Meta {num(meta)}
                            {t.listo && (logro ? " · alcanzada" : " · sin alcanzar")}
                          </span>
                        </span>
                      </span>
                      <span className="pr-out-score">
                        <b>
                          {t.iniciado ? puntos(t.aporte) : "—"} <small>/ {puntos(t.max)} pts</small>
                        </b>
                        <span>
                          <i style={{ width: t.nota + "%" }} />
                        </span>
                        {diferencia !== 0 && <Cambio valor={diferencia} />}
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  );
                })}
              </div>
            ))}
          </section>
        ))}
        <p className="pr-footnote">
          La meta es individual. La meta global requiere los resultados de todo el grupo.
        </p>
        <div className="pr-close-detail">
          {p.completo && !p.comparacion && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                p.comparar();
                cerrar();
              }}
            >
              <GitCompareArrows size={16} />
              Comparar cambios
            </button>
          )}
          {p.completo ? (
            <button type="button" className="solid" onClick={cerrar}>
              Volver a la prueba
            </button>
          ) : (
            <button
              type="button"
              className="solid"
              onClick={() => ir(p.pasos.find((t) => !t.listo)!.id)}
            >
              Continuar prueba
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function CabeceraPrueba({
  prueba: p,
  revisar,
  amplio,
  ampliar,
}: Props & { amplio: boolean; ampliar: (v: boolean) => void }) {
  const [detalle, ver] = useState(false);
  function ir(id: string) {
    ver(false);
    p.seleccionar(p.pasos.find((t) => t.id === id)!);
    requestAnimationFrame(() => {
      const tarjeta = document.getElementById("pr-tarjeta-" + id);
      tarjeta?.scrollIntoView({ block: "start", inline: "nearest" });
      tarjeta?.focus({ preventScroll: true });
    });
  }
  return (
    <div className="title-buttons pr-tools">
      <Icono
        icon={RotateCcw}
        label="Reiniciar prueba"
        disabled={!p.cambios}
        fn={p.reiniciar}
        size={17}
      />
      <Icono
        icon={amplio ? Minimize : Maximize}
        label={amplio ? "Salir de pantalla completa" : "Ampliar espacio de trabajo"}
        fn={() => ampliar(!amplio)}
        size={18}
      />
      {p.pasos.length > 0 &&
        (p.valido ? (
          <button
            type="button"
            className="save-model"
            title="Ver resultado"
            aria-label="Ver resultado"
            onClick={() => ver(true)}
          >
            <ChartColumn size={17} />
            <span>Ver resultado</span>
          </button>
        ) : (
          <button
            type="button"
            className="save-model"
            title="Revisar modelo"
            aria-label="Revisar modelo"
            onClick={revisar}
          >
            <CircleAlert size={17} />
            <span>Revisar modelo</span>
          </button>
        ))}
      {detalle && <Detalle p={p} ir={ir} cerrar={() => ver(false)} />}
    </div>
  );
}

// Los dos niveles comparten la navegación con teclado y el desplazamiento horizontal.
function PestanasGrupo({
  nivel,
  lista,
  activo,
  cambiar,
}: {
  nivel: "dim" | "cri";
  lista: Nodo[];
  activo: Nodo;
  cambiar: (n: Nodo) => void;
}) {
  const dimensiones = nivel === "dim";
  const titulo = dimensiones ? "Dimensión" : "Criterio";
  const nav = useRef<HTMLDivElement>(null),
    manual = useRef(false);
  const [bordes, poner] = useState({ izq: false, der: false });
  function limites() {
    const el = nav.current!;
    const izq = el.scrollLeft > 1,
      der = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    poner((prev) => (prev.izq === izq && prev.der === der ? prev : { izq, der }));
  }
  useLayoutEffect(() => {
    const el = nav.current!;
    manual.current = false;
    const resaltar = () => {
      if (manual.current) {
        limites();
        return;
      }
      const tab = el.querySelector<HTMLElement>("[aria-selected=true]");
      if (tab) {
        const x = tab.offsetLeft - el.scrollLeft;
        if (x < 0) el.scrollLeft += x;
        else if (x + tab.offsetWidth > el.clientWidth)
          el.scrollLeft += x + tab.offsetWidth - el.clientWidth;
      }
      limites();
    };
    resaltar();
    const obs = new ResizeObserver(resaltar);
    obs.observe(el);
    return () => obs.disconnect();
  }, [activo.id, lista.length]);
  function tecla(e: React.KeyboardEvent) {
    if (!["Home", "End", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const n = lista.length;
    const i =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? n - 1
          : (lista.indexOf(activo) + (e.key === "ArrowLeft" ? -1 : 1) + n) % n;
    cambiar(lista[i]);
    (nav.current!.children[i] as HTMLElement).focus({ preventScroll: true });
  }
  function desplazar(signo: number) {
    manual.current = true;
    const el = nav.current!;
    const tabs = el.querySelectorAll("button");
    const paso = tabs.length > 1 ? tabs[1].offsetLeft - tabs[0].offsetLeft : el.clientWidth;
    el.scrollBy({
      left: signo * paso,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return (
    <div className={"pv-strip pv-" + nivel + (bordes.izq || bordes.der ? " scrollable" : "")}>
      {bordes.izq && (
        <Icono
          icon={ChevronLeft}
          size={16}
          label={"Desplazar " + (dimensiones ? "dimensiones" : "criterios") + " a la izquierda"}
          fn={() => desplazar(-1)}
          extra="pv-left"
        />
      )}
      <div
        className="pv-tabs"
        role="tablist"
        aria-label={dimensiones ? "Dimensiones" : "Criterios"}
        ref={nav}
        onScroll={limites}
        onKeyDown={tecla}
      >
        {lista.map((n, i) => (
          <button
            type="button"
            role="tab"
            aria-selected={n === activo}
            tabIndex={n === activo ? 0 : -1}
            key={n.id}
            id={"pv-" + nivel + "-" + n.id}
            aria-controls={"pv-panel-" + nivel}
            title={nombre(n)}
            aria-label={titulo + " " + (i + 1) + ", " + nombre(n)}
            onClick={() => cambiar(n)}
          >
            <span className="pv-tab-index">
              {titulo} {i + 1}
            </span>
            <span className="pv-tab-name">{nombre(n)}</span>
          </button>
        ))}
      </div>
      {bordes.der && (
        <Icono
          icon={ChevronRight}
          size={16}
          label={"Desplazar " + (dimensiones ? "dimensiones" : "criterios") + " a la derecha"}
          fn={() => desplazar(1)}
          extra="pv-right"
        />
      )}
    </div>
  );
}

function Resumen({ t }: { t: Paso }) {
  const meta = t.ind.data.individual;
  return (
    <div className="pv-scores" aria-live="polite" aria-atomic="true">
      <div className="pv-score">
        <span className="pv-caption">Puntaje</span>
        <ChartNoAxesColumn size={18} aria-hidden />
        <strong>{t.iniciado ? num(t.nota) : "—"}</strong>
        <span>pts</span>
        <span className="sr-only">{nombre(t.ins)}</span>
      </div>
      <div className="pv-score">
        <span className="pv-caption">Meta del indicador</span>
        <Target size={18} aria-hidden />
        <strong>{meta == null ? "—" : num(meta)}</strong>
        <span>pts</span>
      </div>
    </div>
  );
}

function Tarjeta({ t, p }: { t: Paso; p: Prueba }) {
  const { abiertos, evidencias, retro } = t.datos;
  const activar = () => p.seleccionar(t);
  const tipo = tipos[t.tipo];
  const evaluador = t.rol === "Evaluador";
  const Rol = evaluador ? UserRoundCheck : UserRound;
  const descripcion = t.ind.data.descripcion?.trim();
  const repite = [
    "indicador" in t.c ? t.c.indicador : null,
    "instrucciones" in t.c ? t.c.instrucciones : null,
    t.c.nombre,
  ].some((s) => s?.trim() === descripcion);
  const herramientas: [Extra, LucideIcon, string, number | string][] = [
    ["evidencia", Images, "Evidencia", evidencias.length],
    ["retro", MessageSquareText, "Retroalimentación", retro.trim()],
  ];
  function alternar(id: Extra) {
    p.modificar(t, (estado) => ({ abiertos: { ...estado.abiertos, [id]: !estado.abiertos[id] } }));
    if (!abiertos[id])
      requestAnimationFrame(() => {
        const campo = document.getElementById(id + "-" + t.id);
        campo?.scrollIntoView({ block: "nearest" });
        campo?.querySelector("textarea")?.focus({ preventScroll: true });
      });
  }
  return (
    <article
      className={"pv-card" + (p.actual === t ? " current" : "")}
      id={"pr-tarjeta-" + t.id}
      tabIndex={0}
      aria-labelledby={"pr-instrumento-" + t.id}
      onFocusCapture={activar}
      onClick={activar}
    >
      <header>
        <h2 id={"pr-instrumento-" + t.id}>
          <span title={tipo.nombre}>
            <tipo.icon size={18} />
          </span>
          {nombre(t.ins)}
        </h2>
        {evaluador &&
          herramientas.map(
            ([id, icon, label, valor]) =>
              t.ins.data[id] && (
                <Icono
                  key={id}
                  icon={icon}
                  label={label}
                  size={17}
                  aria-controls={id + "-" + t.id}
                  aria-expanded={abiertos[id]}
                  title={(abiertos[id] ? "Ocultar " : "Mostrar ") + label.toLowerCase()}
                  extra={valor ? "with-data" : ""}
                  fn={() => alternar(id)}
                />
              ),
          )}
      </header>
      {descripcion && !repite && <p className="pr-indicator">{descripcion}</p>}
      <Responder paso={t} cambiar={(...args) => p.responder(t, ...args)} />
      {evaluador && <Complementos actual={t} modificar={(cambio) => p.modificar(t, cambio)} />}
      <span className={"pv-role" + (evaluador ? "" : " self")}>
        <Rol size={16} aria-hidden />
        {t.rol}
      </span>
      <span className="pv-status" role="status">
        {t.listo ? (
          <span className="pv-done" title="Respondido">
            <Check size={19} strokeWidth={3.3} aria-hidden />
            <span className="sr-only">Respondido</span>
          </span>
        ) : (
          <span className="sr-only">{t.iniciado ? "En curso" : "Sin responder"}</span>
        )}
      </span>
    </article>
  );
}

function Vacio({ revisar }: { revisar: Cerrar }) {
  return (
    <div className="pr-empty">
      <span>
        <FileQuestion size={28} />
      </span>
      <h2>Aún no hay instrumentos para probar</h2>
      <button type="button" className="solid" onClick={revisar}>
        Revisar modelo
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function VistaModelo({ prueba: p, revisar }: Props) {
  const { dim, cri, actual: t } = p;
  if (!dim) return <Vacio revisar={revisar} />;
  return (
    <div className="pv-layout">
      <PestanasGrupo
        nivel="dim"
        lista={p.dimensiones}
        activo={dim}
        cambiar={(d) => {
          if (d !== dim) p.elegir({ d: d.id });
        }}
      />
      <div role="tabpanel" id="pv-panel-dim" aria-labelledby={"pv-dim-" + dim.id}>
        {cri ? (
          <>
            <PestanasGrupo
              key={dim.id}
              nivel="cri"
              lista={p.criterios}
              activo={cri}
              cambiar={(c) => {
                if (c !== cri) p.elegir({ d: dim.id, c: c.id });
              }}
            />
            <div
              role="tabpanel"
              id="pv-panel-cri"
              aria-labelledby={"pv-cri-" + cri.id}
              className="pv-area"
            >
              {t ? (
                <>
                  <Resumen t={t} />
                  <div className="pv-cards" key={cri.id}>
                    {p.tarjetas.map((paso) => (
                      <Tarjeta key={paso.id} t={paso} p={p} />
                    ))}
                  </div>
                  <Comparacion p={p} />
                </>
              ) : (
                <Vacio revisar={revisar} />
              )}
            </div>
          </>
        ) : (
          <Vacio revisar={revisar} />
        )}
      </div>
    </div>
  );
}
