import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, LogIn, Mail, LoaderCircle } from "lucide-react";
import { iniciarSesion } from "../../auth/sesion";
import logoApp from "../../assets/images/logo-app.svg";
import type { Usuario } from "../../auth/sesion";
import { alerta, mostrarEspera } from "../../components/ui/alertas";

import "./Login.css";

const campo =
  "w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-4 pr-12 text-base text-slate-900 shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 focus:border-[#146bff] focus:ring-4 focus:ring-blue-100 sm:text-sm";

interface LoginProps {
  onIngreso: (usuario: Usuario) => void;
}

export default function Login({ onIngreso }: LoginProps) {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const envioEnCurso = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Evita duplicar el envío con Enter y clic.
    if (envioEnCurso.current) {
      return;
    }

    envioEnCurso.current = true;
    setEnviando(true);

    try {
      mostrarEspera("Iniciando sesión…");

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
    <main className="grid min-h-dvh bg-[#f2f4f7] text-slate-800 lg:grid-cols-2">
      <aside className="login-marca relative hidden items-center justify-center overflow-hidden bg-[#1e1e24] px-10 lg:flex">
        <div aria-hidden="true" className="login-grid" />
        <div aria-hidden="true" className="login-grid login-grid-inferior" />
        <div className="relative w-full max-w-md text-center">
          <div className="flex items-center justify-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-white">
              <img src={logoApp} alt="" className="size-10" />
            </span>
            <h2 className="text-[40px] font-bold tracking-tight text-white">
              LAZARIS
            </h2>
          </div>
          <p className="mt-7 text-xl font-semibold text-white">
            Evaluación académica
          </p>
          <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-300">
            Diseña modelos, organiza evaluaciones y consulta resultados en un
            solo lugar.
          </p>
        </div>
      </aside>

      <section
        aria-labelledby="titulo-login"
        className="login-acceso relative isolate flex flex-col items-center justify-center overflow-hidden px-4 py-9 sm:px-8"
      >
        <div aria-hidden="true" className="login-grid" />
        <div aria-hidden="true" className="login-grid login-grid-inferior" />
        <div className="relative mb-6 flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#1e1e24] lg:hidden">
          <img src={logoApp} alt="" className="size-7" /> LAZARIS
        </div>
        <div className="relative w-full max-w-md rounded-3xl border border-white bg-white px-5 py-8 shadow-[0_18px_55px_-15px_rgba(18,42,83,0.18),0_2px_6px_rgba(18,42,83,0.04)] sm:p-10">
          <div className="mb-8 text-center">
            <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-blue-50 text-[#145fcc]">
              <LogIn aria-hidden size={28} strokeWidth={2} />
            </span>
            <h1
              id="titulo-login"
              className="text-[26px] leading-tight font-bold tracking-tight text-slate-900"
            >
              Iniciar sesión
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Ingresa tu correo y contraseña para continuar.
            </p>
          </div>
          <form onSubmit={handleSubmit} aria-busy={enviando}>
            <fieldset disabled={enviando} className="min-w-0 space-y-6">
              <div>
                <label
                  htmlFor="correo"
                  className="mb-2 block text-sm font-semibold"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <input
                    id="correo"
                    name="correo"
                    type="email"
                    autoComplete="username"
                    required
                    value={correo}
                    onChange={(event) => setCorreo(event.target.value)}
                    placeholder="nombre@ejemplo.com"
                    className={campo}
                  />
                  <Mail
                    aria-hidden
                    size={19}
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold"
                >
                  Contraseña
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
                    placeholder="••••••••"
                    className={campo}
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
                    className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition-colors hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    {mostrarPassword ? (
                      <EyeOff aria-hidden size={19} />
                    ) : (
                      <Eye aria-hidden size={19} />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1e1e24] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
              >
                {enviando && (
                  <LoaderCircle
                    size={17}
                    aria-hidden
                    className="motion-safe:animate-spin"
                  />
                )}
                {enviando ? "Ingresando…" : "Ingresar"}
              </button>
            </fieldset>
          </form>
          <p className="mt-6 text-center text-[13px] leading-5 text-slate-500">
            ¿Necesitas una cuenta?{" "}
            <span className="font-semibold text-slate-700">
              Comunícate con el administrador.
            </span>
          </p>
        </div>
      </section>
    </main>
  );
}
