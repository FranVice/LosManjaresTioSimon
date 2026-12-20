"use client";
import { useEffect, useRef, useState } from "react";

const VELOCIDAD = 52; // px por segundo

/**
 * Tira de fotos sin fin. Avanza sola y se puede arrastrar con el dedo o el ratón, con inercia;
 * también con las flechas, el teclado o el gesto horizontal del panel táctil.
 * Mueve la pista con `transform`, que admite decimales y lo pinta la gráfica: con `scrollLeft` iba a saltos.
 */
export function Carrusel({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const marco = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const empujar = useRef<(n: number) => void>(() => {});
  const parado = useRef(false);
  const [quieto, setQuieto] = useState(false);

  const parar = (v: boolean) => {
    parado.current = v;
    setQuieto(v);
  };

  useEffect(() => {
    const m = marco.current!;
    const p = pista.current!;
    const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mitad = 0;
    let paso = 0;
    let x = 0;
    let v = 0;
    let pendiente = 0;
    let previo = 0;
    let id = 0;
    let dedo: { id: number; x: number; y: number; t: number; arrastra: boolean } | null = null;

    const medir = () => {
      const [a, b] = p.children as unknown as HTMLElement[];
      mitad = (p.lastElementChild as HTMLElement).offsetLeft - a.offsetLeft;
      paso = b.offsetLeft - a.offsetLeft;
    };
    const pintar = () => {
      if (mitad) x = ((x % mitad) + mitad) % mitad;
      p.style.transform = `translate3d(${-x}px,0,0)`;
    };
    const bucle = (ms: number) => {
      id = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, (ms - previo) / 1000);
      previo = ms;
      if (dedo?.arrastra) return;
      // Tras soltar, la inercia se funde con la marcha normal.
      const crucero = parado.current || calma ? 0 : VELOCIDAD;
      v += (crucero - v) * (1 - Math.exp(-dt * 2.6));
      const salto = pendiente * (1 - Math.exp(-dt * 7));
      pendiente -= salto;
      if (Math.abs(v) < 0.5 && Math.abs(salto) < 0.01) return;
      x += v * dt + salto;
      pintar();
    };

    empujar.current = (n) => (pendiente += n * paso);

    const baja = (e: PointerEvent) => {
      if (e.button) return;
      dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, arrastra: false };
    };
    const mueve = (e: PointerEvent) => {
      if (!dedo || e.pointerId !== dedo.id) return;
      const dx = e.clientX - dedo.x;
      if (!dedo.arrastra) {
        if (Math.abs(dx) < 5) return;
        dedo.arrastra = true;
        m.setPointerCapture(e.pointerId);
        m.dataset.arrastra = "";
        pendiente = 0;
        v = 0;
      }
      const dt = Math.max(1, e.timeStamp - dedo.t) / 1000;
      v = v * 0.6 + Math.max(-2600, Math.min(2600, -dx / dt)) * 0.4;
      x -= dx;
      dedo.x = e.clientX;
      dedo.t = e.timeStamp;
      pintar();
    };
    const suelta = (e: PointerEvent) => {
      if (!dedo || e.pointerId !== dedo.id) return;
      // Si se quedó quieto antes de soltar, no sale disparado.
      if (e.timeStamp - dedo.t > 90) v = 0;
      dedo = null;
      delete m.dataset.arrastra;
    };
    const rueda = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      x += e.deltaX;
      pintar();
    };

    const tamano = new ResizeObserver(medir);
    tamano.observe(p);
    const visible = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(id);
        if (!e.isIntersecting) return;
        // Al acercarse se piden todas: ninguna aparece en blanco al entrar.
        for (const i of p.querySelectorAll("img")) i.loading = "eager";
        previo = performance.now();
        id = requestAnimationFrame(bucle);
      },
      { rootMargin: "300px" },
    );
    visible.observe(m);
    m.addEventListener("pointerdown", baja);
    m.addEventListener("pointermove", mueve);
    m.addEventListener("pointerup", suelta);
    m.addEventListener("pointercancel", suelta);
    m.addEventListener("wheel", rueda, { passive: false });
    return () => {
      tamano.disconnect();
      visible.disconnect();
      cancelAnimationFrame(id);
      m.removeEventListener("pointerdown", baja);
      m.removeEventListener("pointermove", mueve);
      m.removeEventListener("pointerup", suelta);
      m.removeEventListener("pointercancel", suelta);
      m.removeEventListener("wheel", rueda);
    };
  }, []);

  return (
    <>
      <div className="mesa-cab">
        <h2 id="t-mesa">{titulo}</h2>
        <div className="mandos">
          <button type="button" onClick={() => parar(!quieto)} aria-label={quieto ? "Mover las fotos" : "Parar las fotos"}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d={quieto ? "M8 5v14l11-7z" : "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"} fill="currentColor" stroke="none" />
            </svg>
          </button>
          <button type="button" onClick={() => empujar.current(-1)} aria-label="Fotos anteriores">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M19 12H5m6-6-6 6 6 6" />
            </svg>
          </button>
          <button type="button" onClick={() => empujar.current(1)} aria-label="Fotos siguientes">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
      <div
        ref={marco}
        className="tira"
        role="region"
        aria-labelledby="t-mesa"
        tabIndex={0}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!n) return;
          e.preventDefault();
          empujar.current(n);
        }}
      >
        <div ref={pista} className="pista">
          {children}
          <div className="copia" aria-hidden>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
