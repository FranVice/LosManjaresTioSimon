import type { ComponentProps } from "react";

type Tono = { tono?: "oro" | "tinta" | "crema" };

/** La cinta del logotipo hecha botón. El barrido de color entra por la punta izquierda. */
export const Cinta = ({ tono = "oro", className = "", children, ...p }: ComponentProps<"a"> & Tono) => (
  <a className={`cinta cinta-${tono} ${className}`} {...p}>
    <span>{children}</span>
  </a>
);

export const CintaBoton = ({ tono = "oro", className = "", children, ...p }: ComponentProps<"button"> & Tono) => (
  <button className={`cinta cinta-${tono} ${className}`} {...p}>
    <span>{children}</span>
  </button>
);

/** El anillo del logotipo como sello que gira. */
export const Sello = ({ href, texto, children }: { href: string; texto: string; children: React.ReactNode }) => (
  <a className="sello" href={href} aria-label={texto}>
    <svg viewBox="0 0 200 200" aria-hidden className="sello-giro">
      <defs>
        <path id="sello-arco" d="M23 100a77 77 0 1 1 154 0a77 77 0 1 1-154 0" />
      </defs>
      <text>
        <textPath href="#sello-arco" textLength="476">
          {`${texto} ✦ ${texto} ✦ `}
        </textPath>
      </text>
    </svg>
    <span aria-hidden>{children}</span>
  </a>
);
