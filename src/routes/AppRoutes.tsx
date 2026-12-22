import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { consultarSesion } from "../auth/sesion";
import type { Usuario } from "../auth/sesion";
import Layout from "../layout/Layout";
import Inicio from "../pages/Inicio";
import Login from "../pages/Login/Login";
import EscalasSimples from "../pages/plantillas/EscalasSimples";
import ConfigurarEscalaSimple from "../pages/plantillas/ConfigurarEscalaSimple";
import EscalasCompuestas from "../pages/plantillas/EscalasCompuestas";
import ConfigurarEscalaCompuesta from "../pages/plantillas/ConfigurarEscalaCompuesta";

import Rubricas from "../pages/plantillas/Rubricas";
import ConfigurarRubrica from "../pages/plantillas/ConfigurarRubrica";

import Cuestionarios from "../pages/plantillas/Cuestionarios";
import ConfigurarCuestionario from "../pages/plantillas/ConfigurarCuestionario";

import ListasCotejo from "../pages/plantillas/ListasCotejo";
import ConfigurarListaCotejo from "../pages/plantillas/ConfigurarListaCotejo";

const Modelos = lazy(() => import("../pages/modelos/Modelos"));
const ConfigurarModelo = lazy(
  () => import("../pages/modelos/ConfigurarModelo"),
);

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
        element={
          usuario ? (
            <Layout usuario={usuario} onSalida={manejarSalida} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route
          path="/modelos"
          element={
            usuario && (
              <Suspense fallback={<p role="status">Cargando modelos…</p>}>
                <Modelos usuario={usuario} />
              </Suspense>
            )
          }
        />
        <Route
          path="/modelos/:id"
          element={
            usuario && (
              <Suspense fallback={<p role="status">Cargando modelo…</p>}>
                <ConfigurarModelo usuario={usuario} />
              </Suspense>
            )
          }
        />
        <Route
          path="/inicio"
          element={usuario && <Inicio usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-simples"
          element={usuario && <EscalasSimples usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-simples/nueva"
          element={usuario && <ConfigurarEscalaSimple usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-simples/:id"
          element={usuario && <ConfigurarEscalaSimple usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-compuestas"
          element={usuario && <EscalasCompuestas usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-compuestas/nueva"
          element={usuario && <ConfigurarEscalaCompuesta usuario={usuario} />}
        />
        <Route
          path="/plantillas/escalas-compuestas/:id"
          element={usuario && <ConfigurarEscalaCompuesta usuario={usuario} />}
        />
        <Route
          path="/plantillas/rubricas"
          element={usuario && <Rubricas usuario={usuario} />}
        />
        <Route
          path="/plantillas/rubricas/nueva"
          element={usuario && <ConfigurarRubrica usuario={usuario} />}
        />
        <Route
          path="/plantillas/rubricas/:id"
          element={usuario && <ConfigurarRubrica usuario={usuario} />}
        />
        <Route
          path="/plantillas/cuestionarios"
          element={usuario && <Cuestionarios usuario={usuario} />}
        />
        <Route
          path="/plantillas/cuestionarios/nueva"
          element={usuario && <ConfigurarCuestionario usuario={usuario} />}
        />
        <Route
          path="/plantillas/cuestionarios/:id"
          element={usuario && <ConfigurarCuestionario usuario={usuario} />}
        />
        <Route
          path="/plantillas/listas-cotejo"
          element={usuario && <ListasCotejo usuario={usuario} />}
        />
        <Route
          path="/plantillas/listas-cotejo/nueva"
          element={usuario && <ConfigurarListaCotejo usuario={usuario} />}
        />
        <Route
          path="/plantillas/listas-cotejo/:id"
          element={usuario && <ConfigurarListaCotejo usuario={usuario} />}
        />
      </Route>

      <Route
        path="*"
        element={<Navigate to={usuario ? "/inicio" : "/login"} replace />}
      />
    </Routes>
  );
}
