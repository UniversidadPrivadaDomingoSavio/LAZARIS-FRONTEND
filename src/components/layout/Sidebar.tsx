import { LayoutGrid, X } from "lucide-react";
import { navigation, NavItem } from "../../data/navigation";

import { Dispatch, Reducer, useEffect } from "react";
import { SliderbarState, SliderbarActions } from "../../hooks/useLayout";

interface SideBarProps {
  state: SliderbarState;

  //una función para enviar acciones del tipo SliderbarActions
  dispatch: Dispatch<SliderbarActions>;
}

// Solo presentación: no hay hooks, eventos, selección ni apertura/cierre.
// El panel permanece visible para estudiar su HTML y sus clases.
export default function Sidebar({ state, dispatch }: SideBarProps) {
  // Busca el objeto completo correspondiente al ID seleccionado.
  const item = navigation.find((navItem) => navItem.id === state.activeId);
  return (
    <>
      {state.panelOpen && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 bg-black/30 md:hidden" />
      )}

      {/* ======= Barra horizontal en móvil y vertical desde md. ====== */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-3 bottom-3 z-40 flex h-16 items-center gap-2 rounded-full bg-[#1e1e24] px-3 shadow-2xl md:sticky md:inset-x-auto md:bottom-auto md:top-3 md:z-30 md:my-3 md:ml-3 md:h-[calc(100vh-1.5rem)] md:w-[72px] md:shrink-0 md:flex-col md:self-start md:rounded-[2rem] md:px-0 md:py-4"
      >
        {/* Icono en la parte superior */}
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#1e1e24] shadow-md md:flex">
          <LayoutGrid size={22} strokeWidth={2.5} />
        </div>

        {/* Linea divisoria */}
        <div className="mx-1 hidden h-px w-8 bg-gray-700 md:my-2 md:block" />

        {/* ====== Grupo de botones ====== */}
        <div className="flex flex-1 items-center justify-around md:flex-none md:flex-col md:gap-2">
          {/* map dibuja los datos; no añade interacción. */}
          {navigation.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              title={label}
              onClick={() =>
                dispatch({ type: "Selected-item", payload: { item: id } })
              }
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200 ${
                id === state.activeId
                  ? "bg-gray-700 text-white shadow-inner"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              }`}
            >
              {/* en la destructuración icon: Icon lo asinamos directamente al componente*/}
              <Icon size={20} />
              {badge ? (
                <span className="absolute -right-1 -top-1 rounded-full bg-white px-1.5 text-[10px] font-bold leading-4 text-[#1e1e24]">
                  {badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      {/* ======= Ancho constante: no se anima ni se colapsa en esta versión. =====*/}

      {state.panelOpen && item ? (
        // Aquí va el bloque completo del segundo panel.
        <div className="md:w-[268px] md:shrink-0">
          <aside
            aria-label={item.label}
            className="rounded-[2rem] border border-gray-100 bg-white p-4 shadow-xl max-md:fixed max-md:z-40 max-md:inset-x-3 max-md:bottom-24 max-md:z-40 max-md:max-h-[60vh] max-md:overflow-y-auto md:sticky md:top-3 md:my-3 md:ml-3 md:h-[calc(100vh-1.5rem)] md:w-64 md:shadow-sm"
          >
            <div className="mb-4 flex items-center justify-between px-2 pt-2">
              <h2 className="text-lg font-bold text-gray-900">{item.label}</h2>
              {/* Conservamos el aspecto del botón. Aún no tiene evento asignado. */}
              <button
                type="button"
                aria-label="Cerrar panel"
                onClick={() => dispatch({ type: "Close-Second-Slider" })}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                <X size={16} />
              </button>
            </div>

            <ul className="space-y-1">
              {item.children?.map((child) => (
                <li key={child.id}>
                  <button
                    type="button"
                    aria-current={
                      state.activeChildrenId === child.id ? "true" : undefined
                    }
                    onClick={() =>
                      dispatch({
                        type: "Selected-itemChild",
                        payload: { item: child.id },
                      })
                    }
                    className={`w-full rounded-full px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                      state.activeChildrenId === child.id
                        ? "bg-gray-900 text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    {child.label}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      ) : null}
    </>
  );
}
