"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Tira que avanza sola y no termina: las fotos van dos veces y al pasar la mitad vuelve al principio.
 * Se para al poner el ratón, tocarla, enfocarla o pulsar «Parar», y si el sistema pide menos movimiento.
 */
export function Carrusel({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [parado, setParado] = useState(false);

  useEffect(() => {
    const t = ref.current!;
    if (parado || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let previo = 0;
    let x = t.scrollLeft;
    let quieto = 0;
    const esperar = () => (quieto = performance.now() + 2500);
    const bucle = (ms: number) => {
      id = requestAnimationFrame(bucle);
      const dt = Math.min(50, ms - previo);
      previo = ms;
      const mitad = (t.lastElementChild as HTMLElement).offsetLeft - (t.firstElementChild as HTMLElement).offsetLeft;
      if (ms < quieto || t.matches(":hover, :focus-visible")) {
        x = t.scrollLeft;
        return;
      }
      x += dt * 0.035;
      if (x >= mitad) x -= mitad;
      t.scrollLeft = x;
    };
    const visible = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      if (e.isIntersecting) id = requestAnimationFrame(bucle);
    });
    visible.observe(t);
    const eventos = ["touchstart", "touchmove", "touchend", "wheel"] as const;
    for (const e of eventos) t.addEventListener(e, esperar, { passive: true });
    return () => {
      visible.disconnect();
      cancelAnimationFrame(id);
      for (const e of eventos) t.removeEventListener(e, esperar);
    };
  }, [parado]);

  return (
    <>
      <div className="mesa-cab">
        <h2 id="t-mesa">{titulo}</h2>
        <button type="button" className="pausa" onClick={() => setParado(!parado)}>
          {parado ? "Mover las fotos" : "Parar las fotos"}
        </button>
      </div>
      <div ref={ref} className="tira" role="region" aria-labelledby="t-mesa" tabIndex={0}>
        {children}
        <Copia>{children}</Copia>
      </div>
    </>
  );
}

/** Segunda vuelta de fotos, invisible para lectores de pantalla. */
const Copia = ({ children }: { children: React.ReactNode }) => (
  <div className="copia" aria-hidden>
    {children}
  </div>
);
