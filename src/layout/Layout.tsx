import { useEffect, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { Outlet, useLocation } from "react-router";
import { navigation } from "../data/navigation";

import type { Usuario } from "../auth/sesion";

import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

import { initialSliderBarState, sliderBarReducer } from "../hooks/useLayout";

interface LayoutProps {
  usuario: Usuario;
  onSalida: () => void;
  children?: ReactNode;
}

export default function Layout({ usuario, onSalida, children }: LayoutProps) {
  const [state, dispatch] = useReducer(sliderBarReducer, initialSliderBarState);
  const { pathname } = useLocation();
  const enEditor = pathname.startsWith("/modelos/") && pathname !== "/modelos/";
  const enLista = pathname === "/modelos" || pathname === "/modelos/";
  const [busqueda, buscar] = useState("");

  useEffect(() => {
    const item = navigation.find((entrada) =>
      entrada.children?.some(
        (child) =>
          child.path &&
          (pathname === child.path || pathname.startsWith(`${child.path}/`)),
      ),
    );
    const child = item?.children?.find(
      (opcion) =>
        opcion.path &&
        (pathname === opcion.path || pathname.startsWith(`${opcion.path}/`)),
    );
    const escritorio = window.matchMedia("(min-width: 768px)");
    function sincronizar() {
      dispatch({
        type: "Sincronizar-ruta",
        payload: {
          item: item?.id ?? "",
          child: child?.id ?? "",
          abrir: Boolean(item) && escritorio.matches && !enEditor,
        },
      });
    }
    sincronizar();
    escritorio.addEventListener("change", sincronizar);
    return () => escritorio.removeEventListener("change", sincronizar);
  }, [pathname, enEditor]);
  useEffect(() => {
    if (!enLista) buscar("");
  }, [enLista]);

  return (
    <div className="flex min-h-dvh items-start bg-[#f2f4f7] text-gray-800 selection:bg-blue-100">
      <Sidebar state={state} dispatch={dispatch} />

      {enEditor ? (
        <div className="flex h-dvh min-h-[570px] min-w-0 flex-1 flex-col px-[9px] pt-2.5 max-md:min-h-[630px] max-md:pb-[calc(88px+env(safe-area-inset-bottom))] md:px-3 md:pt-3.5 lg:px-[18px]">
          <main className="flex min-h-0 flex-1 flex-col">
            <Outlet />
          </main>
          <div className="hidden md:block [&>footer]:max-w-none [&>footer]:py-3">
            <Footer />
          </div>
        </div>
      ) : (
        <div className="mx-auto flex min-h-dvh min-w-0 flex-1 flex-col px-3.5 max-md:pb-[calc(88px+env(safe-area-inset-bottom))] md:px-4 xl:px-[2.1vw]">
          <Header
            usuario={usuario}
            onSalida={onSalida}
            buscarModelos={enLista ? buscar : undefined}
          />

          <main className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col">
            {children ?? <Outlet context={{ busqueda }} />}
          </main>

          <Footer />
        </div>
      )}
    </div>
  );
}
