import type { Modelo, DatosModelo, Facultad, Cerrar } from "./types";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Check, ArrowLeft } from "lucide-react";
import { alerta } from "../ui/alertas";
import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode, FormEvent, MouseEventHandler } from "react";

type Acceso = {
  icon: LucideIcon;
  label: string;
  fn: MouseEventHandler<HTMLButtonElement>;
  size?: number;
  extra?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export const aviso = (text: string, titleText = "Revisa los datos") =>
  alerta.fire({ icon: "warning", titleText, text });
export const confirmar = async (titleText: string, text: string, button = "Eliminar") =>
  (
    await alerta.fire({
      titleText,
      text,
      icon: "warning",
      showCancelButton: true,
      cancelButtonText: "Cancelar",
      confirmButtonText: button,
      allowEscapeKey: true,
      focusCancel: true,
      confirmButtonColor: button === "Eliminar" ? "#cc3549" : "#1e1e24",
    })
  ).isConfirmed;
export const exito = (titleText: string) =>
  alerta.fire({
    titleText,
    icon: "success",
    showConfirmButton: false,
    timer: 1250,
    allowEscapeKey: true,
    allowOutsideClick: true,
  });
export function Icono({ icon: I, label, fn, size = 17, extra = "", ...props }: Acceso) {
  return (
    <button
      className={"icon-act " + extra}
      type="button"
      aria-label={label}
      title={label}
      onClick={fn}
      {...props}
    >
      <I size={size} aria-hidden />
    </button>
  );
}
export function Modal({
  title,
  children,
  onClose,
  onBack,
  wide = false,
  custom = "",
}: {
  title: string;
  children: ReactNode;
  onClose: Cerrar;
  onBack?: Cerrar;
  wide?: boolean;
  custom?: string;
}) {
  const ref = useRef<HTMLDivElement>(null),
    fn = useRef(onClose);
  fn.current = onClose;
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = document.getElementById("root")!;
    root.inert = true;
    ref.current!.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || alerta.isVisible()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        fn.current();
      }
      if (e.key === "Tab") {
        const opts = [
          ...ref.current!.querySelectorAll<HTMLElement>(
            'button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
          ),
        ].filter((x) => x.getClientRects().length);
        if (!opts.length) return;
        if (e.shiftKey && [ref.current, opts[0]].includes(document.activeElement as HTMLElement)) {
          e.preventDefault();
          opts[opts.length - 1].focus();
        } else if (!e.shiftKey && opts[opts.length - 1] === document.activeElement) {
          e.preventDefault();
          opts[0].focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
      root.inert = false;
      if (old?.isConnected) old.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="mod-eval">
      <div className="laz-overlay">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title || "Configurar instrumento"}
          tabIndex={-1}
          ref={ref}
          className={"laz-modal " + (wide ? "wide " : "") + custom}
        >
          {title && (
            <div className="modal-head">
              {onBack && <Icono icon={ArrowLeft} label="Volver" size={19} fn={onBack} />}
              <h2>{title}</h2>
              <Icono icon={X} label="Cerrar" fn={onClose} />
            </div>
          )}
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
export function Campo({
  label,
  children,
  full = false,
  help,
}: {
  label: string;
  children: ReactNode;
  full?: boolean;
  help?: ReactNode;
}) {
  return (
    <label className={"laz-field " + (full ? "full" : "")}>
      <span>{label}</span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}
export function Switch({
  text,
  on,
  change,
  disabled = false,
}: {
  text: string;
  on: boolean;
  change: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="laz-switch"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      title={disabled ? "Solo disponible cuando responde el evaluador" : undefined}
      onClick={() => change(!on)}
    >
      <span className="track" />
      {text}
    </button>
  );
}
export function Botones({
  cancel,
  label = "Aceptar",
  children,
}: {
  cancel: Cerrar;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <div className="modal-actions">
      <button type="button" className="quiet" onClick={cancel}>
        Cancelar
      </button>
      {children || (
        <button type="submit" className="solid">
          <Check size={16} />
          {label}
        </button>
      )}
    </div>
  );
}
export function Basics({
  m,
  accept,
  cancel,
  facultades,
  administrador,
}: {
  m?: Modelo;
  accept: (d: DatosModelo) => void;
  cancel: Cerrar;
  facultades: Facultad[];
  administrador: boolean;
}) {
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nombre = String(f.get("nombre")).trim(),
      descripcion = String(f.get("descripcion")).trim();
    if (!nombre) {
      const campo = e.currentTarget.querySelector("input");
      return aviso("Escribe el nombre del modelo.").then(() => campo?.focus());
    }
    accept({
      nombre,
      descripcion,
      id_facultad: Number(f.get("facultad")) || null,
      ...(administrador ? { es_visible: f.has("visible") } : {}),
    });
  };
  return (
    <Modal title={m?.id ? "Datos del modelo" : "Agregar modelo de evaluación"} onClose={cancel}>
      <form onSubmit={submit} noValidate>
        <div className="form-fields">
          <Campo label="Nombre del modelo" full>
            <input name="nombre" defaultValue={m?.nombre} required maxLength={160} />
          </Campo>
          <Campo label="Descripción" full>
            <textarea name="descripcion" defaultValue={m?.descripcion} rows={3} />
          </Campo>
          <Campo label="Facultad" full>
            <select name="facultad" defaultValue={m?.id_facultad || 0}>
              <option value={0}>Todas las facultades</option>
              {facultades.map(({ id, nombre }) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
          </Campo>
          {administrador && (
            <div className="full switchrow">
              <label className="laz-switch">
                <input type="checkbox" name="visible" defaultChecked={m?.es_visible} />
                <span className="track" />
                Visible para otros usuarios
              </label>
            </div>
          )}
        </div>
        <Botones cancel={cancel} label={m?.id ? "Guardar datos" : "Aceptar"} />
      </form>
    </Modal>
  );
}
