import { useLayoutEffect, useRef } from "react";
import type { TextareaHTMLAttributes } from "react";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxAltura?: number;
}

export default function CampoTexto({
  maxAltura = 168,
  value,
  ...props
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const campo = ref.current;
    if (!campo) return;
    function ajustar() {
      if (!campo) return;
      campo.style.height = "auto";
      const estilo = getComputedStyle(campo);
      const bordes =
        parseFloat(estilo.borderTopWidth) +
        parseFloat(estilo.borderBottomWidth);
      campo.style.height = `${Math.min(campo.scrollHeight + bordes, maxAltura)}px`;
    }
    ajustar();
    let ancho = campo.clientWidth;
    const observador = new ResizeObserver(() => {
      if (campo.clientWidth !== ancho) {
        ancho = campo.clientWidth;
        ajustar();
      }
    });
    observador.observe(campo);
    return () => observador.disconnect();
  }, [value, maxAltura]);
  return (
    <textarea
      {...props}
      value={value}
      ref={ref}
      style={{ ...props.style, maxHeight: maxAltura }}
    />
  );
}
