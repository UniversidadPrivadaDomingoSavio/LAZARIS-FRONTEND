import { useId } from "react";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

interface Props {
  titulo: string;
  children: ReactNode;
  onVolver?: () => void;
  volverDeshabilitado?: boolean;
  compacto?: boolean;
}

// Base visual compartida por los módulos del sistema.
export default function PanelContenido({
  titulo,
  children,
  onVolver,
  volverDeshabilitado = false,
  compacto = false,
}: Props) {
  const tituloId = useId();

  return (
    <section
      aria-labelledby={tituloId}
      className={`mx-auto flex w-full min-w-0 max-w-[1180px] flex-col overflow-hidden rounded-[20px] border border-white/80 bg-[#f8f9fb] shadow-[0_8px_28px_rgba(15,23,42,0.09)] ${compacto ? "" : "grow"}`}
    >
      <header className="flex min-h-[65px] items-center gap-3 [background:var(--azul-panel)] px-4 py-4 text-white sm:px-7 md:min-h-[78px]">
        {onVolver && (
          <button
            type="button"
            onClick={onVolver}
            disabled={volverDeshabilitado}
            aria-label="Volver"
            title="Volver"
            className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40"
          >
            <ArrowLeft size={21} aria-hidden="true" />
          </button>
        )}
        <h1
          id={tituloId}
          className="min-w-0 text-[19px] leading-7 font-bold tracking-[-0.035em] sm:text-xl xl:text-[22px]"
        >
          {titulo}
        </h1>
      </header>

      <div className="min-w-0 flex-1 p-3 sm:p-4 xl:p-7">{children}</div>
    </section>
  );
}
