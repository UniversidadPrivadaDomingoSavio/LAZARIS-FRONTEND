import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { consultarSesion } from "../auth/sesion";
import type { Usuario } from "../auth/sesion";
import Layout from "../layout/Layout";
import Inicio from "../pages/Inicio";
import Login from "../pages/Login/Login";

type EstadoSesion =
  | { fase: "cargando" }
  | { fase: "lista"; usuario: Usuario | null }
  | { fase: "error"; mensaje: string };

export default function AppRoutes() {
  const [sesion, setSesion] = useState<EstadoSesion>({
    fase: "cargando",
  });

  useEffect(() => {
    let vigente = true;

    async function recuperarSesion() {
      try {
        const usuario = await consultarSesion();

        //Ignorar validación de recarga de cokponente
        if (!vigente) {
          return;
        }

        setSesion({
          fase: "lista",
          usuario: usuario,
        });
      } catch (error) {
        if (!vigente) {
          return;
        }

        setSesion({
          fase: "error",
          mensaje:
            error instanceof Error
              ? error.message
              : "No se pudo consultar la sesión.",
        });
      }
    }

    void recuperarSesion();

    return () => {
      vigente = false;
    };
  }, []);

  function manejarIngreso(usuario: Usuario) {
    setSesion({
      fase: "lista",
      usuario: usuario,
    });
  }

  function manejarSalida() {
    setSesion({
      fase: "lista",
      usuario: null,
    });
  }

  if (sesion.fase === "cargando") {
    return (
      <main className="grid min-h-svh place-items-center bg-gray-50">
        <p role="status" className="text-sm text-gray-600">
          Comprobando sesión…
        </p>
      </main>
    );
  }

  if (sesion.fase === "error") {
    return (
      <main className="grid min-h-svh place-items-center bg-gray-50 p-6">
        <div className="space-y-4 text-center">
          <p role="alert">{sesion.mensaje}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-[#1e1e24] px-5 py-3 text-sm font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  const usuario = sesion.usuario;

  return (
    <Routes>
      <Route
        path="/login"
        element={
          usuario ? (
            <Navigate to="/inicio" replace />
          ) : (
            <Login onIngreso={manejarIngreso} />
          )
        }
      />

      <Route
        path="/inicio"
        element={
          usuario ? (
            <Layout usuario={usuario} onSalida={manejarSalida}>
              <Inicio usuario={usuario} />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="*"
        element={<Navigate to={usuario ? "/inicio" : "/login"} replace />}
      />
    </Routes>
  );
}
