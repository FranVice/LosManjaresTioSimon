"use client";
import { useEffect, useState } from "react";
import { ahoraEnMurcia, diasCierre, estado, type Datos } from "@/lib/local";

/** Abierto o cerrado ahora mismo. Hasta que carga, enseña los días de apertura. */
export function Estado({ d }: { d: Datos }) {
  const [e, set] = useState<ReturnType<typeof estado> | null>(null);
  useEffect(() => {
    const mirar = () => set(estado(d, ahoraEnMurcia()));
    const primero = setTimeout(mirar);
    const reloj = setInterval(mirar, 60_000);
    return () => {
      clearTimeout(primero);
      clearInterval(reloj);
    };
  }, [d]);
  return (
    <span className={`estado ${e ? (e.abierto ? "abierto" : "cerrado") : ""}`}>
      <i aria-hidden />
      {e?.texto ?? diasCierre(d)}
    </span>
  );
}
