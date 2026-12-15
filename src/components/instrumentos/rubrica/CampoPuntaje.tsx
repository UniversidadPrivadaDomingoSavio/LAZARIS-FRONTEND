import { useId, useRef } from "react";
import { alerta } from "../../ui/alertas";

interface Props {
  nombre: string;
  etiqueta: string;
  titulo: string;
  valor: string;
  soloLectura: boolean;
  bloqueado: boolean;
  onCambiar: (valor: string) => void;
  validar: (valor: string) => string | null;
}
export default function CampoPuntaje({
  nombre,
  etiqueta,
  titulo,
  valor,
  soloLectura,
  bloqueado,
  onCambiar,
  validar,
}: Props) {
  const id = useId();
  const anterior = useRef(valor);
  const avisando = useRef(false);
  return (
    <div className="instrumento-pie">
      <label htmlFor={id}>{titulo}</label>
      <div className="instrumento-numero">
        <input
          id={id}
          name={nombre}
          aria-label={etiqueta}
          type="number"
          inputMode="decimal"
          min="0"
          max="100"
          step="0.01"
          required
          readOnly={soloLectura}
          disabled={bloqueado && !soloLectura}
          value={valor}
          onFocus={() => {
            anterior.current = valor;
          }}
          onChange={(e) => onCambiar(e.target.value)}
          onBlur={async (e) => {
            if (soloLectura || bloqueado || !valor || avisando.current) return;
            const error = validar(valor);
            if (!error) return;
            const campo = e.currentTarget;
            avisando.current = true;
            onCambiar(
              anterior.current && !validar(anterior.current)
                ? anterior.current
                : "",
            );
            await alerta.fire({
              icon: "warning",
              titleText: "Revisa el puntaje",
              text: error,
              returnFocus: false,
            });
            avisando.current = false;
            if (campo.isConnected) campo.focus();
          }}
        />
        <span>pts</span>
      </div>
    </div>
  );
}
