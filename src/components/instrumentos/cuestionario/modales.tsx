import { renderToStaticMarkup } from "react-dom/server";
import { alerta } from "../../ui/alertas";
import TipoPreguntaIcono from "./TipoPreguntaIcono";
import { TIPOS } from "./cuestionarioUtils";
import type { TipoPregunta } from "./types";

export async function elegirTipoPregunta(): Promise<TipoPregunta | undefined> {
  const tipos = Object.keys(TIPOS) as TipoPregunta[];
  const resultado = await alerta.fire({
    titleText: "Tipo de pregunta",
    html: renderToStaticMarkup(
      <div className="cuestionario">
        <div className="type-grid">
          {tipos.map((tipo) => (
            <button
              key={tipo}
              type="button"
              className="type-choice"
              data-tipo={tipo}
              aria-label={TIPOS[tipo].nombre}
            >
              <TipoPreguntaIcono tipo={tipo} size={22} />
              <span>
                <strong>{TIPOS[tipo].nombre}</strong>
                <small>{TIPOS[tipo].detalle}</small>
              </span>
            </button>
          ))}
        </div>
      </div>,
    ),
    showConfirmButton: false,
    showCancelButton: true,
    cancelButtonText: "Cancelar",
    allowEscapeKey: true,
    didOpen: (popup) => {
      popup
        .querySelectorAll<HTMLButtonElement>("[data-tipo]")
        .forEach((b) =>
          b.addEventListener("click", () =>
            alerta.close({ isConfirmed: true, value: b.dataset.tipo }),
          ),
        );
      popup.querySelector<HTMLButtonElement>("[data-tipo]")?.focus();
    },
  });
  return resultado.isConfirmed && tipos.includes(resultado.value)
    ? resultado.value
    : undefined;
}
