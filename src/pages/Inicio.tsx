import type { Usuario } from "../auth/sesion";

interface InicioProps {
  usuario: Usuario;
}

export default function Inicio({ usuario }: InicioProps) {
  return (
    <section aria-labelledby="titulo-inicio" className="w-full">
      <div className="marca-oscura relative isolate overflow-hidden rounded-3xl bg-[#1e1e24] px-6 py-10 text-white sm:px-10 sm:py-14">
        <div aria-hidden="true" className="cuadricula-marca opacity-60" />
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
