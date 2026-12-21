import type { Metadata } from "next";
import { Cinta, Sello } from "@/components/Cinta";
import { Carrusel } from "@/components/Carrusel";
import { Estado } from "@/components/Estado";
import { Foto } from "@/components/Foto";
import { Liquido } from "@/components/Liquido";
import { BarraMovil, Cabecera, Horario, Pie } from "@/components/Marco";
import { Pizarra } from "@/components/Pizarra";
import { Reserva } from "@/components/Reserva";
import { leer } from "@/lib/almacen";
import { euros } from "@/lib/contenido";
import { enlaceTel, hoyEnMurcia, LOCAL, MAPA } from "@/lib/local";
import { jsonLd, restaurante } from "@/lib/schema";

// Las ofertas empiezan y acaban por fecha: la página se rehace sola cada 10 minutos.
export const revalidate = 600;
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/", type: "website", locale: "es_ES", siteName: LOCAL.nombre } };

export default async function Inicio() {
  const c = await leer();
  const d = c.datos;
  const platos = c.categorias.flatMap((k) => k.platos).filter((p) => !p.agotado);
  const croquetas = platos.filter((p) => p.foto && /croqueta/i.test(p.nombre)).slice(0, 3);
  // Con pocas fotos se repiten, para que la tira llene también pantallas anchas.
  const { cocina } = c.fotos;
  const tira = Array.from({ length: cocina.length * Math.ceil(10 / cocina.length) }, (_, i) => cocina[i % cocina.length]);
  return (
    <div className="pagina">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(restaurante(d))} />
      <Cabecera d={d} />
      <main id="contenido">
        <section className="portada">
          <div className="portada-txt">
            <h1>
              Los Manjares del&nbsp;Tío&nbsp;Simón <small>Restaurante y tapería en Murcia</small>
            </h1>
            <Estado d={d} />
            <p>Marineras, zarangollo y croquetas que no se parecen a ninguna otra, en el barrio de Santa Eulalia.</p>
            <div className="acciones">
              <Cinta href="/carta">Ver la carta</Cinta>
              <a className="telefono" href={enlaceTel(d)}>
                {d.telefono}
              </a>
            </div>
          </div>
          <div className="portada-fotos">
            <Foto id={c.fotos.portada[0]} sizes="(max-width: 900px) 58vw, 25vw" prioridad />
            <Foto id={c.fotos.portada[1]} sizes="(max-width: 900px) 40vw, 18vw" prioridad />
            <Sello href="#reservar" texto="Reserva tu mesa">
              ↓
            </Sello>
          </div>
        </section>

        <Pizarra c={c} hoy={hoyEnMurcia()} />

        {croquetas.length > 1 && (
          <section className="croquetas" aria-labelledby="t-croquetas">
            <div className="azulejo" aria-hidden />
            <div className="croquetas-in">
              <h2 id="t-croquetas">Aquí la croqueta se sale de la norma</h2>
              <ul>
                {croquetas.map((p) => (
                  <li key={p.id}>
                    <Foto id={p.foto} sizes="(max-width: 700px) 74vw, 28vw" />
                    <h3>{p.nombre}</h3>
                    {p.descripcion && <p>{p.descripcion}</p>}
                    <b>
                      {euros(p.precio)}
                      {p.porUnidad && <small> la unidad</small>}
                    </b>
                  </li>
                ))}
              </ul>
              <Cinta href="/carta" tono="tinta">
                La carta completa
              </Cinta>
            </div>
          </section>
        )}

        <section className="mesa" aria-labelledby="t-mesa">
          <Carrusel titulo="Lo que sale de la cocina">
            {tira.map((f, i) => (
              <Foto key={i} id={f} sizes="(max-width: 700px) 62vw, 300px" />
            ))}
          </Carrusel>
        </section>

        <section className="local" id="local" aria-labelledby="t-local">
          <div className="local-fotos">
            <Foto id={c.fotos.local[0]} sizes="(max-width: 900px) 70vw, 30vw" />
            <Foto id={c.fotos.local[1]} sizes="(max-width: 900px) 40vw, 17vw" />
          </div>
          <div className="local-txt">
            <h2 id="t-local">Techo de caña, lámparas de esparto y mesa puesta</h2>
            <p>Estamos en el barrio de Santa Eulalia, cerca de la muralla árabe y a un paseo de la Catedral. Puedes venir a tapear, a comer de menú o a cenar sin prisa.</p>
            <ul className="detalles">
              <li>Terraza</li>
              <li>Acceso y aseo adaptados</li>
              <li>Tronas para los pequeños</li>
              <li>Opciones sin gluten en la carta</li>
              <li>Perros bienvenidos fuera</li>
            </ul>
            <p className="nota-google">
              <b>4,1</b>
              <span>
                de 5 en Google, con más de 800 opiniones.{" "}
                <a href={MAPA.ver} target="_blank" rel="noopener">
                  Léelas en Google Maps
                </a>
              </span>
            </p>
          </div>
        </section>

        <section className="reservar" id="reservar" aria-labelledby="t-reservar">
          <Liquido />
          <div className="reservar-in">
            <div>
              <h2 id="t-reservar">Guárdate un sitio en la mesa</h2>
              <p>Lo más rápido es llamar:</p>
              <a className="telefono grande" href={enlaceTel(d)}>
                {d.telefono}
              </a>
            </div>
            <Reserva d={d} />
          </div>
        </section>

        <section className="llegar" id="llegar" aria-labelledby="t-llegar">
          <div>
            <h2 id="t-llegar">Cómo llegar</h2>
            <p>
              {LOCAL.calle}, {LOCAL.cp} Murcia.
              <br />
              Barrio de Santa Eulalia.
            </p>
            <Horario d={d} />
            <Cinta href={MAPA.llegar} target="_blank" rel="noopener">
              Ir con Google Maps
            </Cinta>
          </div>
          <iframe className="mapa" src={MAPA.incrustar} title={`Mapa de Google: ${LOCAL.nombre}, ${LOCAL.calle}, Murcia`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </section>

        <section className="insta" aria-labelledby="t-insta">
          <div className="insta-in">
            <div>
              <h2 id="t-insta">{LOCAL.arroba}</h2>
              <p>En Instagram enseñamos los platos nuevos y lo que se cuece cada semana.</p>
              <Cinta href={LOCAL.instagram} target="_blank" rel="noopener" tono="tinta">
                Síguenos en Instagram
              </Cinta>
            </div>
            <div className="insta-fotos">
              {c.fotos.instagram.map((f, i) => (
                <a key={i} href={LOCAL.instagram} target="_blank" rel="noopener" tabIndex={-1} aria-hidden>
                  <Foto id={f} alt="" sizes="(max-width: 900px) 31vw, 250px" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Pie d={d} />
      <BarraMovil d={d} />
    </div>
  );
}
