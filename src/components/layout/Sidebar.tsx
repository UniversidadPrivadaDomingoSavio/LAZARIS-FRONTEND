import { useEffect, useLayoutEffect, useRef } from "react";
import type { Dispatch } from "react";
import { X } from "lucide-react";
import { Link, useNavigate } from "react-router";
import escudoBlanco from "../../assets/images/logo_solo_blanco.png";
import { navigation } from "../../data/navigation";
import type { SliderbarState, SliderbarActions } from "../../hooks/useLayout";
import "./Sidebar.css";

interface SideBarProps {
  state: SliderbarState;
  dispatch: Dispatch<SliderbarActions>;
}

export default function Sidebar({ state, dispatch }: SideBarProps) {
  const navegar = useNavigate();
  const item = navigation.find((entry) => entry.id === state.activeId);
  const abierto = state.panelOpen;
  const panel = useRef<HTMLElement>(null);
  const opciones = useRef<HTMLElement>(null);
  const principal = useRef<HTMLElement>(null);

  function cerrar() {
    if (panel.current?.contains(document.activeElement)) {
      principal.current
        ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
        ?.focus({ preventScroll: true });
    }
    dispatch({ type: "Close-Second-Slider" });
  }

  useEffect(() => {
    if (!abierto) return;
    function alPulsar(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !document.querySelector('[role="dialog"], #tarjeta-perfil')
      )
        cerrar();
    }
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [abierto, dispatch]);

  // La selección se ajusta también si cambia la fuente o se parte un título en dos líneas.
  useLayoutEffect(() => {
    if (panel.current) panel.current.inert = !abierto;
    const lista = opciones.current;
    const activa = lista?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!abierto || !lista || !activa) return;
    const ajustar = () => {
      lista.style.setProperty("--posicion", activa.offsetTop + "px");
      lista.style.setProperty("--alto", activa.offsetHeight + "px");
    };
    ajustar();
    const observer = new ResizeObserver(ajustar);
    observer.observe(lista);
    return () => observer.disconnect();
  }, [abierto, item, state.activeChildrenId]);

  return (
    <>
      <nav ref={principal} aria-label="Principal" className="menu-principal">
        <Link
          to="/inicio"
          aria-label="Inicio"
          title="Inicio"
          className="menu-boton menu-inicio"
          onClick={cerrar}
        >
          <img src={escudoBlanco} width={44} height={44} alt="" />
          <span className="menu-texto">Inicio</span>
        </Link>
        <div className="mx-1.5 mt-2 mb-[9px] hidden h-px shrink-0 bg-[#3a3c47] md:block" />
        {navigation.map(({ id, label, icon: Icon, badge, children }) => {
          const activo = id === state.activeId;
          return (
            <button
              key={id}
              type="button"
              className="menu-boton"
              aria-label={label}
              aria-pressed={activo}
              aria-controls={children ? "menu-secundario" : undefined}
              aria-expanded={children ? activo && abierto : undefined}
              onClick={() =>
                activo && abierto
                  ? cerrar()
                  : dispatch({ type: "Selected-item", payload: { item: id } })
              }
            >
              <Icon aria-hidden size={21} strokeWidth={1.85} />
              <span className="menu-texto">{label}</span>
              {badge && <span className="menu-contador">{badge}</span>}
            </button>
          );
        })}
      </nav>
      {abierto && (
        <div
          aria-hidden
          className="fixed inset-0 z-30 bg-[#111b33]/25 md:hidden"
          onClick={cerrar}
        />
      )}
      <aside
        id="menu-secundario"
        ref={panel}
        aria-label={item?.label}
        className="menu-secundario"
        data-abierto={abierto}
      >
        <div className="menu-panel">
          <div className="flex min-h-[46px] items-center justify-between gap-2 pr-1 pb-2.5 pl-2.5 md:min-h-[54px] md:pb-[19px]">
            <h2 className="text-lg leading-tight font-bold tracking-[-0.045em] text-[#151e30]">
              {item?.label}
            </h2>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar panel"
              className="grid size-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <X aria-hidden size={16} />
            </button>
          </div>
          <nav ref={opciones} aria-label="Secciones" className="menu-opciones">
            {item?.children?.map(({ id, label, icon: Icon, path }) => (
              <button
                key={id}
                type="button"
                className="menu-opcion"
                aria-current={
                  state.activeChildrenId === id ? "page" : undefined
                }
                onClick={() => {
                  dispatch({
                    type: "Selected-itemChild",
                    payload: { item: id },
                  });
                  if (path) navegar(path);
                  if (window.matchMedia("(max-width: 767px)").matches) cerrar();
                }}
              >
                <Icon aria-hidden size={18} strokeWidth={1.85} />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
