"use client";
import { useRef, useState } from "react";
import { Foto } from "@/components/Foto";
import { FOTOS } from "@/lib/fotos";
import { subirFoto } from "./acciones";

/** Reduce la foto en el propio móvil antes de enviarla: las de cámara pesan demasiado. */
async function reducir(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("sin imagen"))), "image/jpeg", 0.88));
}

export function ElegirFoto({ valor, para, fija, cambiar }: { valor?: string; para: string; /** No se puede dejar vacía. */ fija?: boolean; cambiar: (id?: string) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [msg, setMsg] = useState("");
  const poner = (id?: string) => {
    cambiar(id);
    dlg.current?.close();
  };
  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setMsg("Subiendo la foto…");
    try {
      const d = new FormData();
      d.set("foto", await reducir(f), "foto.jpg");
      const r = await subirFoto(d);
      if ("error" in r) return setMsg(r.error);
      setMsg("");
      poner(r.ok);
    } catch {
      setMsg("Ese archivo no se puede abrir como foto. Prueba con JPG o PNG.");
    }
  }
  return (
    <div className="foto-campo">
      {valor ? <Foto id={valor} alt="" sizes="96px" /> : <span className="sin-foto">Sin foto</span>}
      <button
        type="button"
        className="enlace"
        onClick={() => {
          setAbierto(true);
          setMsg("");
          dlg.current?.showModal();
        }}
      >
        {valor ? "Cambiar foto" : "Poner foto"}
      </button>
      {valor && !fija && (
        <button type="button" className="enlace" onClick={() => poner(undefined)}>
          Quitar foto
        </button>
      )}
      <dialog ref={dlg} onClose={() => setAbierto(false)} aria-label={`Elegir foto para ${para}`}>
        {abierto && (
          <>
            <div className="dialogo-cab">
              <h2>Elige una foto</h2>
              <button type="button" className="enlace" onClick={() => dlg.current?.close()}>
                Cerrar
              </button>
            </div>
            <label className="subir cinta cinta-oro">
              <span>Subir una foto nueva</span>
              <input type="file" accept="image/*" onChange={subir} />
            </label>
            <p role="status">{msg}</p>
            <ul className="fotos">
              {Object.entries(FOTOS).map(([id, f]) => (
                <li key={id}>
                  <button type="button" onClick={() => poner(id)} aria-pressed={id === valor}>
                    <Foto id={id} alt={f.alt} sizes="160px" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </dialog>
    </div>
  );
}
