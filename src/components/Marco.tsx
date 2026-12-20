import Image from "next/image";
import Link from "next/link";
import { DIAS, LOCAL, MAPA, tramos } from "@/lib/local";
import { Cinta } from "./Cinta";
import { Estado } from "./Estado";
import { Menu } from "./Menu";
import { Instagram, Redes } from "./Redes";

export function Cabecera() {
  return (
    <header className="cabecera">
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <Link href="/" className="marca" aria-label={`${LOCAL.nombre}, inicio`}>
        <Image src="/marca-tinta.webp" alt="" width={198} height={153} sizes="96px" loading="eager" />
        <span>
          Los Manjares <b>del Tío Simón</b>
        </span>
      </Link>
      <Estado />
      <nav aria-label="Principal">
        <Link href="/carta">Carta</Link>
        <Link href="/#local">El local</Link>
        <Link href="/#llegar">Cómo llegar</Link>
      </nav>
      <Redes />
      <Cinta href="/#reservar" className="cinta-corta">
        Reservar
      </Cinta>
      <Menu />
    </header>
  );
}

/** En el móvil, lo que se viene a hacer queda siempre a un dedo. */
export const BarraMovil = () => (
  <nav className="barra-movil" aria-label="Accesos rápidos">
    <Link href="/carta">Carta</Link>
    <Link href="/#reservar" className="centro">
      Reservar
    </Link>
    <a href={`tel:${LOCAL.tel}`}>Llamar</a>
    <a href={LOCAL.instagram} target="_blank" rel="noopener" aria-label="Instagram">
      <Instagram />
    </a>
  </nav>
);

/** Semana de lunes a domingo, con los días iguales agrupados. */
export function Horario() {
  const filas: { dias: number[]; txt: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const u = filas.at(-1);
    if (u?.txt === tramos(d)) u.dias.push(d);
    else filas.push({ dias: [d], txt: tramos(d) });
  }
  return (
    <dl className="horario">
      {filas.map(({ dias, txt }) => (
        <div key={dias[0]}>
          <dt>{dias.length > 1 ? `${DIAS[dias[0]]} a ${DIAS[dias.at(-1)!].toLowerCase()}` : DIAS[dias[0]]}</dt>
          <dd>{txt}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Pie() {
  return (
    <footer className="pie">
      <div className="azulejo" aria-hidden />
      <div className="pie-in">
        <Image src="/marca.webp" alt="" width={324} height={251} sizes="160px" />
        <address>
          <strong>{LOCAL.nombre}</strong>
          <br />
          {LOCAL.calle}, {LOCAL.cp} {LOCAL.ciudad}
          <br />
          <a href={`tel:${LOCAL.tel}`}>{LOCAL.telefono}</a>
          <br />
          <a href={`mailto:${LOCAL.email}`}>{LOCAL.email}</a>
        </address>
        <ul>
          <li>
            <Link href="/carta">Carta y precios</Link>
          </li>
          <li>
            <a href={MAPA.llegar} target="_blank" rel="noopener">
              Cómo llegar
            </a>
          </li>
          <li>
            <Redes />
          </li>
        </ul>
      </div>
    </footer>
  );
}
