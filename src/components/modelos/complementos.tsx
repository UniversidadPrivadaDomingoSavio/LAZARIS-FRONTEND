import type { Paso, Modificar, Evidencia } from "./prueba";
import type { FileRejection } from "react-dropzone";
import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ImagePlus, X } from "lucide-react";
import { Icono, Modal, aviso } from "./comunes";
import { uid, num } from "./modelo";

type Props = { actual: Paso; modificar: Modificar };

const imagenes = { "image/*": [] };

// Cada archivo pertenece a la respuesta simulada de un único instrumento.
// El propio File conserva los bytes, el tipo y el tamaño en memoria.
function evidencia(archivo: File) {
  const extension = archivo.name.match(/\.[a-z0-9]{1,10}$/i)?.[0].toLowerCase() ?? "";
  return {
    nombre_archivo: uid() + extension,
    archivo_binario: archivo,
    tipo_mime: archivo.type,
    tamano_bytes: archivo.size,
    fecha_subida: new Date().toISOString(),
  };
}

function Miniatura({ dato, quitar }: { dato: Evidencia; quitar: () => void }) {
  const [url, poner] = useState("");
  const [ampliada, ampliar] = useState(false);
  const archivo = dato.archivo_binario;
  useEffect(() => {
    const ruta = URL.createObjectURL(archivo);
    poner(ruta);
    return () => URL.revokeObjectURL(ruta);
  }, [archivo]);
  function error() {
    quitar();
    aviso("Selecciona otra imagen que el navegador pueda abrir.", "Imagen no disponible");
  }
  const tamano =
    dato.tamano_bytes < 1048576
      ? num(Math.max(1, Math.round(dato.tamano_bytes / 1024))) + " KB"
      : num(dato.tamano_bytes / 1048576) + " MB";
  return (
    <li className="ev-thumb">
      <button
        type="button"
        className="ev-open"
        aria-label={"Ampliar " + archivo.name}
        title={archivo.name + " · " + tamano}
        onClick={() => ampliar(true)}
      >
        {url && <img src={url} alt="" draggable={false} onError={error} />}
      </button>
      <Icono icon={X} size={13} label={"Quitar " + archivo.name} fn={quitar} />
      {ampliada && (
        <Modal title="Evidencia" custom="ev-viewer" onClose={() => ampliar(false)}>
          <figure>
            <img src={url} alt={archivo.name} />
            <figcaption>
              <span>{archivo.name}</span>
              <span>{tamano}</span>
            </figcaption>
          </figure>
        </Modal>
      )}
    </li>
  );
}

function Evidencias({ actual: t, modificar }: Props) {
  const lista = t.datos.evidencias;
  function recibir(archivos: File[], rechazados: FileRejection[]) {
    if (inputRef.current) inputRef.current.value = "";
    const nuevos = archivos.map(evidencia);
    if (nuevos.length) modificar((estado) => ({ evidencias: [...estado.evidencias, ...nuevos] }));
    if (rechazados.length) aviso("Solo puedes adjuntar imágenes como evidencia.", "Revisa los archivos");
  }
  function quitar(dato: Evidencia) {
    modificar((estado) => ({ evidencias: estado.evidencias.filter((item) => item !== dato) }));
  }
  const { getRootProps, getInputProps, inputRef, isDragActive, isDragReject } = useDropzone({
    accept: imagenes,
    multiple: true,
    onDrop: recibir,
    useFsAccessApi: false,
  });
  const estado = isDragReject ? " rejected" : isDragActive ? " dragging" : "";
  return (
    <section className="pr-extra" id={"evidencia-" + t.id} hidden={!t.datos.abiertos.evidencia}>
      <div className="ev-label">
        Evidencias{lista.length > 0 && <span aria-live="polite">{lista.length}</span>}
      </div>
      <div
        {...getRootProps({
          role: "button",
          "aria-label": "Adjuntar imágenes de evidencia",
          className: "pr-drop" + estado,
        })}
      >
        <input {...getInputProps({ "aria-label": "Seleccionar imágenes de evidencia" })} />
        <ImagePlus size={21} strokeWidth={1.8} aria-hidden />
        {isDragReject ? (
          <span>Solo imágenes</span>
        ) : isDragActive ? (
          <span>Suelta las imágenes aquí</span>
        ) : (
          <span>
            <span className="ev-hint">Arrastra imágenes o </span>
            <b>selecciona archivos</b>
          </span>
        )}
      </div>
      {lista.length > 0 && (
        <ul className="ev-gallery" aria-label="Imágenes adjuntas">
          {lista.map((dato) => (
            <Miniatura key={dato.nombre_archivo} dato={dato} quitar={() => quitar(dato)} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Complementos({ actual: t, modificar }: Props) {
  const { evidencia, retro } = t.ins.data;
  if (t.rol !== "Evaluador" || !(evidencia || retro)) return null;
  const visibles = (evidencia && t.datos.abiertos.evidencia) || (retro && t.datos.abiertos.retro);
  return (
    <div className="pr-extras" hidden={!visibles}>
      {evidencia && (
        <Evidencias key={String(t.datos.evidencias.length > 0)} actual={t} modificar={modificar} />
      )}
      {retro && (
        <label className="pr-extra" id={"retro-" + t.id} hidden={!t.datos.abiertos.retro}>
          <span className="ev-label">Retroalimentación</span>
          <textarea
            rows={2}
            value={t.datos.retro}
            onChange={(e) => {
              const texto = e.target.value;
              modificar(() => ({ retro: texto }));
            }}
          />
        </label>
      )}
    </div>
  );
}
