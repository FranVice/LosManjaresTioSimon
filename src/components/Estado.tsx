"use client";
import { useEffect, useState } from "react";
import { ahoraEnMurcia, estado } from "@/lib/local";

/** Abierto o cerrado ahora mismo. Hasta que carga, enseña los días de apertura. */
export function Estado() {
  const [e, set] = useState<ReturnType<typeof estado> | null>(null);
  useEffect(() => {
    const mirar = () => set(estado(ahoraEnMurcia()));
    const primero = setTimeout(mirar);
    const reloj = setInterval(mirar, 60_000);
    return () => {
      clearTimeout(primero);
      clearInterval(reloj);
    };
  }, []);
  return (
    <span className={`estado ${e ? (e.abierto ? "abierto" : "cerrado") : ""}`}>
      <i aria-hidden />
      {e?.texto ?? "De martes a domingo"}
    </span>
  );
}
