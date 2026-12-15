import { useEffect, useReducer } from "react";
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
          abrir: Boolean(item) && escritorio.matches,
        },
      });
    }
    sincronizar();
    escritorio.addEventListener("change", sincronizar);
    return () => escritorio.removeEventListener("change", sincronizar);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh items-start bg-[#f2f4f7] text-gray-800 selection:bg-blue-100">
      <Sidebar state={state} dispatch={dispatch} />

      <div className="mx-auto flex min-h-dvh min-w-0 flex-1 flex-col px-3.5 max-md:pb-[calc(88px+env(safe-area-inset-bottom))] md:px-4 xl:px-[2.1vw]">
        <Header usuario={usuario} onSalida={onSalida} />

        <main className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col">
          {children ?? <Outlet />}
        </main>

        <Footer />
      </div>
    </div>
  );
}
