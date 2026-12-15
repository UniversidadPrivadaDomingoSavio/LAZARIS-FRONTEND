import type { CSSProperties, ReactNode } from "react";
import type {
  CeldaVistaPrevia,
  DatosVistaPrevia,
  FilaVistaPrevia,
} from "./types";

interface Props {
  datos: DatosVistaPrevia;
  radio: (fila: FilaVistaPrevia, opcion: CeldaVistaPrevia) => ReactNode;
}

// Solo presenta las opciones; selección, calificación y avisos siguen en el contenedor común.
export default function VistaPreviaEscala({ datos, radio }: Props) {
  if (!datos.niveles) {
    const fila = datos.filas[0];
    return (
      <fieldset className="vista-escala-simple">
        <legend>{fila.encabezado}</legend>
        {fila.celdas.map((opcion) => (
          <label className="vista-escala-opcion" key={opcion.id}>
            {radio(fila, opcion)}
            <span>{opcion.etiqueta}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  return (
    <div className="vista-escala-scroll">
      <table
        className="vista-escala-matriz"
        style={
          {
            "--vista-escala-ancho": `${260 + datos.niveles.length * 100}px`,
          } as CSSProperties
        }
      >
        <caption className="sr-only">
          Selecciona una opción por indicador
        </caption>
        <thead>
          <tr>
            <th scope="col">Indicador</th>
            {datos.niveles.map((nivel) => (
              <th scope="col" key={nivel.id}>
                {nivel.etiqueta}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {datos.filas.map((fila, indice) => (
            <tr key={fila.id}>
              <th scope="row">
                {indice + 1}. {fila.encabezado}
              </th>
              {fila.celdas.map((opcion) => (
                <td key={opcion.id}>
                  <label className="vista-escala-seleccion">
                    {radio(fila, opcion)}
                    <span className="vista-escala-etiqueta-movil">
                      {opcion.etiqueta}
                    </span>
                  </label>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
