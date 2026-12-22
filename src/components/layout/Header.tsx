import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Bell, ChevronDown, LogOut, Mail, Search, X } from "lucide-react";

import Swal from "sweetalert2";

import logoHorizontal from "../../assets/images/logo_nombre_horizontal.webp";
import { resolverSalida } from "../modelos/temporal";
import { cerrarSesion } from "../../auth/sesion";
import type { Usuario } from "../../auth/sesion";

interface HeaderProps {
  usuario: Usuario;
  onSalida: () => void;
  buscarModelos?: (texto: string) => void;
}

const alertaLogout = Swal.mixin({
  confirmButtonColor: "#1e1e24",
  heightAuto: false,
  customClass: {
    popup: "alerta-login",
  },
});

export default function Header({
  usuario,
  onSalida,
  buscarModelos,
}: HeaderProps) {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  const contenedor = useRef<HTMLDivElement>(null);
  const botonPerfil = useRef<HTMLButtonElement>(null);

  const iniciales = usuario.nombre
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0))
    .join("")
    .toLocaleUpperCase("es");

  function cerrarConFoco() {
    setPerfilAbierto(false);
    botonPerfil.current?.focus();
  }

  async function manejarSalida() {
    if (cerrandoSesion) {
      return;
    }

    setCerrandoSesion(true);

    try {
      if (!(await resolverSalida(usuario.id))) {
        setCerrandoSesion(false);
        return;
      }
      // Mostramos la carga y continuamos con la petición.
      void alertaLogout.fire({
        titleText: "Cerrando sesión…",
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      // Esperamos la confirmación del backend.
      await cerrarSesion();

      // Mostramos el mensaje antes de regresar al login.
      await alertaLogout.fire({
        icon: "success",
        titleText: "Sesión cerrada correctamente",
        timer: 1200,
        showConfirmButton: false,
        allowOutsideClick: false,
        allowEscapeKey: false,
      });

      // AppRoutes limpia el usuario y muestra el login.
      onSalida();
    } catch (error) {
      await alertaLogout.fire({
        icon: "error",
        titleText: "No se pudo cerrar la sesión",
        text:
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado. Vuelve a intentarlo.",
        confirmButtonText: "Entendido",
      });

      setCerrandoSesion(false);
    }
  }

  useEffect(() => {
    if (!perfilAbierto) {
      return;
    }

    function alPulsarFuera(evento: PointerEvent) {
      if (
        evento.target instanceof Node &&
        !contenedor.current?.contains(evento.target)
      ) {
        setPerfilAbierto(false);
      }
    }

    function alPulsarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        cerrarConFoco();
      }
    }

    document.addEventListener("pointerdown", alPulsarFuera);
    document.addEventListener("keydown", alPulsarTecla);

    return () => {
      document.removeEventListener("pointerdown", alPulsarFuera);

      document.removeEventListener("keydown", alPulsarTecla);
    };
  }, [perfilAbierto]);

  return (
    <header className="cabecera-lazaris sticky top-0 z-20 mx-auto flex h-[76px] w-full max-w-[1180px] shrink-0 items-center gap-2 bg-[#f2f4f7]/90 backdrop-blur-md sm:gap-3 md:h-[93px]">
      <Link
        to="/inicio"
        aria-label="Lazaris, ir a Inicio"
        className="cabecera-marca -ml-2 flex-none rounded-xl focus-visible:outline-2 focus-visible:outline-blue-600 md:-ml-2.5"
      >
        <img
          src={logoHorizontal}
          alt="Lazaris"
          width={1344}
          height={756}
          className="h-auto w-[116px] md:w-[142px]"
        />
      </Link>
      <div className="cabecera-buscar relative ml-auto w-full min-w-0 max-w-[310px]">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          key={buscarModelos ? "modelos" : "general"}
          type="search"
          aria-label={buscarModelos ? "Buscar modelos" : "Buscar"}
          placeholder={buscarModelos ? "Buscar modelos…" : "Buscar…"}
          onChange={(e) => buscarModelos?.(e.target.value)}
          className="h-11 w-full rounded-full border border-slate-200/70 bg-white pl-11 pr-3 text-base shadow-xs outline-none transition-shadow focus:ring-2 focus:ring-blue-200 md:text-sm"
        />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Notificaciones"
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm transition-colors hover:text-gray-900"
        >
          <Bell size={20} />

          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-white bg-[#1764e6]" />
        </button>

        <div
          ref={contenedor}
          className="relative"
          onBlur={(evento) => {
            if (!evento.currentTarget.contains(evento.relatedTarget)) {
              setPerfilAbierto(false);
            }
          }}
        >
          <button
            ref={botonPerfil}
            type="button"
            aria-label={`Perfil de ${usuario.nombre}`}
            aria-expanded={perfilAbierto}
            aria-controls={perfilAbierto ? "tarjeta-perfil" : undefined}
            onClick={() => {
              setPerfilAbierto((abierto) => !abierto);
            }}
            className="flex h-11 items-center gap-2 rounded-full bg-white p-1 pr-2 text-gray-700 shadow-sm hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-gray-800"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full bg-[#1e1e24] text-sm font-semibold text-white"
            >
              {iniciales}
            </span>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className={`transition-transform motion-reduce:transition-none ${perfilAbierto ? "rotate-180" : ""}`}
            />
          </button>

          {perfilAbierto && (
            <section
              id="tarjeta-perfil"
              aria-label="Mi cuenta"
              className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-800 shadow-xl"
            >
              <div className="flex items-start justify-between gap-4 bg-[#1e1e24] p-5 text-white">
                <div className="min-w-0">
                  <p className="mb-1 text-xs font-medium text-gray-300">
                    Mi cuenta
                  </p>

                  <h2 className="break-words text-lg font-semibold">
                    {usuario.nombre}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={cerrarConFoco}
                  aria-label="Cerrar perfil"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-gray-200 hover:bg-white/15 focus-visible:outline-2"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-start gap-3 p-5">
                <Mail
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-gray-500"
                />

                <div className="min-w-0">
                  <p className="text-xs text-gray-500">Correo electrónico</p>

                  <p className="mt-1 break-all text-sm">{usuario.correo}</p>
                </div>
              </div>

              <div className="border-t border-gray-100 px-5 py-3">
                <button
                  type="button"
                  onClick={manejarSalida}
                  disabled={cerrandoSesion}
                  aria-busy={cerrandoSesion}
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-gray-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <LogOut size={16} aria-hidden="true" />

                  {cerrandoSesion ? "Cerrando sesión…" : "Cerrar sesión"}
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
