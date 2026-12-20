"use client";
import { useState } from "react";
import { cierreEn, diaDe, hhmm, hora, hoyEnMurcia, internacional, losDias, tramosEn, type Datos } from "@/lib/local";
import { CintaBoton } from "./Cinta";

/** Horas cada media hora, hasta una hora antes de cerrar. */
const horasDe = (d: Datos, fecha: string) =>
  tramosEn(d, fecha).flatMap(([a, b]) => {
    const primera = Math.ceil(a / 30) * 30;
    return Array.from({ length: Math.max(0, Math.floor((b - 60 - primera) / 30) + 1) }, (_, i) => primera + i * 30);
  });

/** Prepara el mensaje y abre WhatsApp. No guarda nada ni da por hecha la reserva. */
export function Reserva({ d: datos }: { d: Datos }) {
  const [fecha, setFecha] = useState("");
  const [enviado, setEnviado] = useState("");
  const horas = fecha ? horasDe(datos, fecha) : [];
  const cerrado = Boolean(fecha) && !horas.length;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const cuando = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d.fecha}T12:00:00Z`));
    const texto = [`Hola, soy ${d.nombre.trim()}. Me gustaría reservar mesa para ${d.personas} el ${cuando} a las ${d.hora}${d.zona ? `, ${d.zona}` : ""}.`, d.notas.trim()].filter(Boolean).join("\n");
    const url = `https://wa.me/${internacional(datos.whatsapp || datos.telefono)}?text=${encodeURIComponent(texto)}`;
    setEnviado(url);
    window.open(url, "_blank", "noopener");
  }

  return (
    <form className="reserva" onSubmit={enviar}>
      <label className="campo ancho">
        <span>Tu nombre</span>
        <input name="nombre" autoComplete="name" required maxLength={60} />
      </label>
      <label className="campo">
        <span>Día</span>
        <input name="fecha" type="date" required value={fecha} onFocus={(e) => (e.currentTarget.min = hoyEnMurcia())} onChange={(e) => setFecha(e.target.value)} aria-describedby="aviso-dia" />
      </label>
      <label className="campo">
        <span>Hora</span>
        <select name="hora" required disabled={!horas.length} key={fecha} defaultValue="">
          <option value="" disabled>
            {fecha ? "Elige" : "Elige antes el día"}
          </option>
          {horas.map((h) => (
            <option key={h} value={hhmm(h)}>
              {hora(h)}
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        <span>Personas</span>
        <select name="personas" defaultValue="2 personas">
          {["1 persona", ...Array.from({ length: 9 }, (_, i) => `${i + 2} personas`), "más de 10 personas"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label className="campo">
        <span>Zona</span>
        <select name="zona">
          <option value="">Me da igual</option>
          <option value="en el interior">Interior</option>
          <option value="en la terraza">Terraza</option>
        </select>
      </label>
      <label className="campo ancho">
        <span>Alergias u otros detalles (opcional)</span>
        <textarea name="notas" rows={2} maxLength={300} />
      </label>
      <p id="aviso-dia" className="aviso" role="status">
        {cerrado && (cierreEn(datos, fecha) ? "Ese día cerramos. Elige otro." : `Los ${losDias(diaDe(fecha))} cerramos. Elige otro día.`)}
      </p>
      <CintaBoton type="submit" disabled={cerrado}>
        Enviar por WhatsApp
      </CintaBoton>
      <p className="nota" role="status">
        {enviado ? (
          <>
            Envía el mensaje desde WhatsApp y espera la respuesta: la mesa queda reservada cuando te contesten. Si no se ha abierto,{" "}
            <a href={enviado} target="_blank" rel="noopener">
              ábrelo aquí
            </a>
            .
          </>
        ) : (
          "Se abre WhatsApp con el mensaje escrito. La mesa queda reservada cuando te contesten."
        )}
      </p>
    </form>
  );
}
