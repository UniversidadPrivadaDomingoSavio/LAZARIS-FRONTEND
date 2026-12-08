import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import { iniciarSesion } from "../../auth/sesion";
import logoApp from "../../assets/images/logo-app.svg";
import "./Login.css";
import type { Usuario } from "../../auth/sesion";

//Plantilla Base
//Swal.mixin permite reutilizar una configuración: color del botón, comportamiento de altura y clase CSS del cuadro.
//Del cuadro de alerta
const alerta = Swal.mixin({
  confirmButtonColor: "#1e1e24",
  heightAuto: false,
  customClass: {
    popup: "alerta-login",
  },
});

interface LoginProps {
  onIngreso: (usuario: Usuario) => void;
}

export default function Login({ onIngreso }: LoginProps) {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  //Controlador del modal de login
  const [enviando, setEnviando] = useState(false);

  const envioEnCurso = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    //Se evita enviar dos inicios de sesión al mismo tiempo evitar que se envie dos veces el boton enviar
    //Si ya hay un intento en curso, terminamos esta nueva ejecución.
    if (envioEnCurso.current) {
      return;
    }

    envioEnCurso.current = true;
    setEnviando(true);

    try {
      //Abrimos la alerta que impide que se pueda seleccionar algo en el exterior
      void alerta.fire({
        titleText: "Iniciando sesión…",
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => Swal.showLoading(),
      });

      const usuario = await iniciarSesion(correo, password);

      setPassword("");

      await alerta.fire({
        icon: "success",
        titleText: "Inicio de sesión correcto",
        text: `Bienvenido, ${usuario.nombre}.`,
        timer: 1200,
        showConfirmButton: false,
        allowOutsideClick: false,
        allowEscapeKey: false,
      });
      onIngreso(usuario);
    } catch (error) {
      await alerta.fire({
        icon: "error",
        titleText: "No se pudo iniciar sesión",
        text:
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado. Vuelve a intentarlo.",
        confirmButtonText: "Volver al formulario",
      });
    } finally {
      envioEnCurso.current = false;
      setEnviando(false);
    }
  }

  return (
    <main className="grid min-h-svh bg-white font-sans text-gray-800 lg:grid-cols-2">
      <section className="flex min-h-svh flex-col px-6 sm:px-12 lg:px-14 xl:px-24">
        <div className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              Iniciar sesión
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Ingresa tu correo y contraseña para acceder al sistema.
            </p>

            <form onSubmit={handleSubmit} aria-busy={enviando} className="mt-9">
              <fieldset disabled={enviando} className="space-y-6">
                <div>
                  <label
                    htmlFor="correo"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Correo electrónico <span aria-hidden="true">*</span>
                  </label>

                  <input
                    id="correo"
                    name="correo"
                    type="email"
                    autoComplete="username"
                    required
                    value={correo}
                    onChange={(event) => setCorreo(event.target.value)}
                    placeholder="nombre@ejemplo.com"
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm text-gray-900 shadow-sm outline-none transition-colors placeholder:text-gray-400 focus:border-gray-600 focus:ring-2 focus:ring-gray-200"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Contraseña <span aria-hidden="true">*</span>
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={mostrarPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Ingresa tu contraseña"
                      className="w-full rounded-xl border border-gray-300 bg-white py-3.5 pl-4 pr-14 text-sm text-gray-900 shadow-sm outline-none transition-colors placeholder:text-gray-400 focus:border-gray-600 focus:ring-2 focus:ring-gray-200"
                    />

                    <button
                      type="button"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      aria-label={
                        mostrarPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      aria-controls="password"
                      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-600"
                    >
                      {mostrarPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full rounded-xl bg-[#1e1e24] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviando ? "Ingresando…" : "Ingresar"}
                </button>
              </fieldset>
            </form>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              ¿Necesitas una cuenta?{" "}
              <span className="font-medium text-gray-700">
                Comunícate con el administrador.
              </span>
            </p>
          </div>
        </div>
      </section>

      <aside className="relative hidden min-h-svh items-center justify-center overflow-hidden bg-[#1e1e24] px-10 lg:flex">
        <div aria-hidden="true" className="login-grid login-grid-top" />
        <div aria-hidden="true" className="login-grid login-grid-bottom" />

        <div className="relative z-10 w-full max-w-md text-center">
          <div className="flex items-center justify-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white">
              <img
                src={logoApp}
                alt="Logo de la aplicación"
                className="h-11 w-11 object-contain"
              />
            </div>

            <h2 className="text-4xl font-semibold tracking-tight text-white">
              LAZARIS
            </h2>
          </div>

          <p className="mt-7 text-lg font-medium text-gray-200">
            Evaluación académica
          </p>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-gray-400">
            Diseña modelos, organiza evaluaciones y consulta resultados en un
            solo lugar.
          </p>
        </div>
      </aside>
    </main>
  );
}
