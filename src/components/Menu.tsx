"use client";
import Link from "next/link";
import { useRef } from "react";
import { enlaceTel, MAPA, type Datos } from "@/lib/local";
import { Cinta } from "./Cinta";
import { Estado } from "./Estado";
import { Redes } from "./Redes";

const ENLACES = [
  ["/carta", "La carta"],
  ["/#local", "El local"],
  ["/#reservar", "Reservar"],
  ["/#llegar", "Cómo llegar"],
] as const;

/** Menú a pantalla completa de móvil y tableta. Con `popover`: Escape, foco y capa superior los pone el navegador. */
export function Menu({ d }: { d: Datos }) {
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = () => ref.current?.hidePopover();
  return (
    <>
      <button type="button" className="menu-abre" popoverTarget="menu" aria-label="Abrir el menú">
        <i aria-hidden />
        <i aria-hidden />
      </button>
      <div ref={ref} id="menu" popover="auto" className="menu" role="dialog" aria-label="Menú">
        <button type="button" className="menu-cierra" popoverTarget="menu" popoverTargetAction="hide">
          Cerrar
        </button>
        <nav aria-label="Menú">
          {ENLACES.map(([href, t]) => (
            <Link key={href} href={href} onClick={cerrar}>
              {t}
            </Link>
          ))}
        </nav>
        <div className="menu-pie">
          <Estado d={d} />
          <a className="telefono" href={enlaceTel(d)}>
            {d.telefono}
          </a>
          <Cinta href={MAPA.llegar} target="_blank" rel="noopener" tono="tinta">
            Ir con Google Maps
          </Cinta>
          <Redes />
        </div>
      </div>
    </>
  );
}
