import type { Usuario } from "../auth/sesion";
import logoApp from "../assets/images/logo-app.svg";

interface InicioProps {
  usuario: Usuario;
}

export default function Inicio({ usuario }: InicioProps) {
  return (
    <section aria-labelledby="titulo-inicio" className="mx-auto w-full max-w-5xl">
      <div className="rounded-3xl bg-[#1e1e24] px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white">
            <img src={logoApp} alt="" className="h-6 w-6" />
          </span>

          <span className="text-sm font-semibold tracking-widest">LAZARIS</span>
        </div>

        <h1
          id="titulo-inicio"
          className="break-words text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          Hola, {usuario.nombre}
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-300">
          Abre tu perfil en la esquina superior derecha para ver los datos de tu
          cuenta.
        </p>
      </div>
    </section>
  );
}
