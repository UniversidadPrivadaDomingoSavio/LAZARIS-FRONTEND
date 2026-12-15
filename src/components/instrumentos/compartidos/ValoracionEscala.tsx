import { ArrowDown, ArrowUp } from "lucide-react";
import type { SentidoValoracion } from "./types";

interface Props {
  sentido: SentidoValoracion;
  bloqueada: boolean;
  onCambiar: (sentido: SentidoValoracion) => void;
}

export default function ValoracionEscala({
  sentido,
  bloqueada,
  onCambiar,
}: Props) {
  return (
    <fieldset disabled={bloqueada} className="min-w-0">
      <legend className="mb-3 text-sm font-medium text-slate-700">
        Valoración
      </legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-[#edf1f7] p-1">
        {(["ascendente", "descendente"] as const).map((valor) => (
          <button
            key={valor}
            type="button"
            aria-pressed={sentido === valor}
            onClick={() => onCambiar(valor)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors ${sentido === valor ? "bg-white text-[#165bc3] shadow-sm" : "text-slate-500 hover:bg-white/60"}`}
          >
            {valor === "ascendente" ? (
              <ArrowUp size={16} aria-hidden="true" />
            ) : (
              <ArrowDown size={16} aria-hidden="true" />
            )}
            {valor === "ascendente" ? "Ascendente" : "Descendente"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
