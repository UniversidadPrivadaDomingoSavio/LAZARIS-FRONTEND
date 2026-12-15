import Swal from "sweetalert2";

// Mismo aspecto y bloqueo de pantalla que los avisos del login.
export const alerta = Swal.mixin({
  confirmButtonColor: "#1e1e24",
  confirmButtonText: "Entendido",
  heightAuto: false,
  allowOutsideClick: false,
  allowEscapeKey: false,
  customClass: { popup: "alerta-login" },
});

export function mostrarEspera(titulo: string) {
  void alerta.fire({
    titleText: titulo,
    showConfirmButton: false,
    didOpen: () => Swal.showLoading(),
  });
}
