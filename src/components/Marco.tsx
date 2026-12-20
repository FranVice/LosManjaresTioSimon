import Image from "next/image";
import Link from "next/link";
import { avisosCierre, DIAS, enlaceTel, hoyEnMurcia, LOCAL, MAPA, tramos, type Datos } from "@/lib/local";
import { Cinta } from "./Cinta";
import { Estado } from "./Estado";
import { Menu } from "./Menu";
import { Instagram, Redes } from "./Redes";

export function Cabecera({ d }: { d: Datos }) {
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
      <Estado d={d} />
      <nav aria-label="Principal">
        <Link href="/carta">Carta</Link>
        <Link href="/#local">El local</Link>
        <Link href="/#llegar">Cómo llegar</Link>
      </nav>
      <Redes />
      <Cinta href="/#reservar" className="cinta-corta">
        Reservar
      </Cinta>
      <Menu d={d} />
    </header>
  );
}

/** En el móvil, lo que se viene a hacer queda siempre a un dedo. */
export const BarraMovil = ({ d }: { d: Datos }) => (
  <nav className="barra-movil" aria-label="Accesos rápidos">
    <Link href="/carta">Carta</Link>
    <Link href="/#reservar" className="centro">
      Reservar
    </Link>
    <a href={enlaceTel(d)}>Llamar</a>
    <a href={LOCAL.instagram} target="_blank" rel="noopener" aria-label="Instagram">
      <Instagram />
    </a>
  </nav>
);

/** Semana de lunes a domingo, con los días iguales agrupados. */
export function Horario({ d }: { d: Datos }) {
  const filas: { dias: number[]; txt: string }[] = [];
  for (const dia of [1, 2, 3, 4, 5, 6, 0]) {
    const u = filas.at(-1);
    const txt = tramos(d.horario[dia]);
    if (u?.txt === txt) u.dias.push(dia);
    else filas.push({ dias: [dia], txt });
  }
  return (
    <>
      {avisosCierre(d, hoyEnMurcia()).map((t) => (
        <p key={t} className="cierre">
          {t}
        </p>
      ))}
      <dl className="horario">
        {filas.map(({ dias, txt }) => (
          <div key={dias[0]}>
            <dt>{dias.length > 1 ? `${DIAS[dias[0]]} a ${DIAS[dias.at(-1)!].toLowerCase()}` : DIAS[dias[0]]}</dt>
            <dd>{txt}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Firma de Webik. Sin enlace hasta que webik.es esté abierta: cámbiala a <a href="https://webik.es">. */
const Firma = () => (
  <p className="firma">
    <span>Web diseñada por</span>
    <svg viewBox="40 22 1292 590" aria-hidden="true">
      <path d="M104 47H270Q305 47 322 82L454 340 572 172Q597 138 635 138H785Q820 138 840 172L905 298Q893 281 868 281H752Q725 281 712 302L680 355 545 555Q522 590 485 590H360Q322 590 305 555L65 115Q46 60 104 47Z" />
      <path d="M680 355L712 302Q725 281 752 281H868Q893 281 905 298L925 337 1062 75Q1080 42 1118 42H1270Q1325 46 1307 100L1055 550Q1030 592 990 592H850Q815 592 797 555Z" />
    </svg>
    <b>webik</b>
  </p>
);

export function Pie({ d }: { d: Datos }) {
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
          <a href={enlaceTel(d)}>{d.telefono}</a>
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
      <Firma />
    </footer>
  );
}
