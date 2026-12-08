import { useReducer } from "react";
import type { ReactNode } from "react";

import type { Usuario } from "../auth/sesion";

import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

import { initialSliderBarState, sliderBarReducer } from "../hooks/useLayout";

interface LayoutProps {
  usuario: Usuario;
  onSalida: () => void;
  children: ReactNode;
}

export default function Layout({ usuario, onSalida, children }: LayoutProps) {
  const [state, dispatch] = useReducer(sliderBarReducer, initialSliderBarState);

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans text-gray-800 selection:bg-gray-300">
      <Sidebar state={state} dispatch={dispatch} />

      <div className="flex min-w-0 flex-1 flex-col max-md:pb-24">
        <Header usuario={usuario} onSalida={onSalida} />

        <main className="flex-1 px-4 pb-4 pt-2 sm:px-6 lg:px-8">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
