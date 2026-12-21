import type { Metadata } from "next";
import { Foto } from "@/components/Foto";
import { BarraMovil, Cabecera, Pie } from "@/components/Marco";
import { Pizarra } from "@/components/Pizarra";
import { leer } from "@/lib/almacen";
import { euros } from "@/lib/contenido";
import { hoyEnMurcia, LOCAL } from "@/lib/local";
import { jsonLd, menu } from "@/lib/schema";

export const revalidate = 600;
const titulo = "Carta y precios: tapas, montaditos y raciones en Murcia";
const descripcion = "Carta completa con precios y alérgenos: marineras, zarangollo, croquetas, huevos rotos, montaditos, ensaladas y carnes. C/ Simón García, 49, Murcia.";
export const metadata: Metadata = {
  title: { absolute: `${titulo} | Los Manjares` },
  description: descripcion,
  alternates: { canonical: "/carta" },
  openGraph: { title: titulo, description: descripcion, url: "/carta", images: ["/opengraph-image"], type: "website", locale: "es_ES", siteName: LOCAL.nombre },
};

export default async function Carta() {
  const c = await leer();
  const categorias = c.categorias.filter((k) => k.platos.length);
  return (
    <div className="pagina">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(menu(c))} />
      <Cabecera d={c.datos} />
      <main id="contenido" className="carta">
        <div className="carta-cab">
          <h1>La carta</h1>
          <p>Para picar, para compartir o para sentarse a comer.</p>
        </div>
        <nav className="indice" aria-label="Apartados de la carta">
          {categorias.map((k) => (
            <a key={k.id} href={`#${k.id}`}>
              {k.nombre}
            </a>
          ))}
        </nav>
        {categorias.map((k) => (
          <section key={k.id} id={k.id} className="apartado" aria-labelledby={`t-${k.id}`}>
            <h2 id={`t-${k.id}`}>{k.nombre}</h2>
            <ul>
              {k.platos.map((p) => (
                <li key={p.id} className={`${p.foto ? "con-foto" : ""} ${p.agotado ? "agotado" : ""}`}>
                  <Foto id={p.foto} alt={p.nombre} sizes="112px" />
                  <div>
                    <div className="linea">
                      <h3>{p.nombre}</h3>
                      <i aria-hidden />
                      <b>
                        {p.agotado ? "Hoy no queda" : euros(p.precio)}
                        {p.porUnidad && !p.agotado && <small> /ud.</small>}
                      </b>
                    </div>
                    {p.descripcion && <p>{p.descripcion}</p>}
                    {p.medio && !p.agotado && <p>Media ración, {euros(p.medio)}</p>}
                    <p className="alergenos">{p.alergenos.length ? `Contiene ${p.alergenos.join(", ").toLowerCase()}` : "Alérgenos: pregúntanos"}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="carta-nota">Si tienes alergia o intolerancia, dínoslo antes de pedir y te decimos qué puedes tomar.</p>
        <Pizarra c={c} hoy={hoyEnMurcia()} />
      </main>
      <Pie d={c.datos} />
      <BarraMovil d={c.datos} />
    </div>
  );
}
