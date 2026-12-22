import { useRef } from "react";
import { alerta, mostrarEspera } from "../../components/ui/alertas";
import { eliminarModelo } from "../../services/modelos";
import { registrar } from "../../components/modelos/temporal";
import type { ResumenModelo } from "../../components/modelos/types";

export function useOperacion() {
  const ocupado = useRef(false);
  return async function ejecutar<T>(titulo: string, operacion: () => Promise<T>): Promise<T | null> {
    if (ocupado.current) return null;
    ocupado.current = true;
    mostrarEspera(titulo);
    try {
      const resultado = await operacion();
      alerta.close();
      return resultado;
    } catch (e) {
      await alerta.fire({
        titleText: "No se pudo completar la operación",
        icon: "error",
        text: e instanceof Error ? e.message : "Inténtalo nuevamente.",
      });
      return null;
    } finally {
      ocupado.current = false;
    }
  };
}
export function useEliminar(usuario: number, alEliminar: (id: number) => void) {
  const ejecutar = useOperacion();
  return async (m: ResumenModelo) => {
    if (!m.puede_eliminar) return;
    const r = await alerta.fire({
      titleText: "¿Eliminar el modelo?",
      text: "Se eliminarán «" + m.nombre + "» y su borrador.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Eliminar",
      cancelButtonText: "Cancelar",
      focusCancel: true,
      confirmButtonColor: "#cc3549",
    });
    if (!r.isConfirmed) return;
    const ok = await ejecutar("Eliminando modelo…", async () => {
      await eliminarModelo(m);
      return true;
    });
    if (!ok) return;
    registrar(usuario, m, null);
    await alerta.fire({
      titleText: "Modelo eliminado",
      icon: "success",
      showConfirmButton: false,
      timer: 1150,
    });
    alEliminar(m.id);
  };
}
