import type { Contenido } from "./contenido";
import { foto } from "./fotos";
import { hhmm, internacional, LOCAL, MAPA, SITIO, type Datos } from "./local";

const DIA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d) => `https://schema.org/${d}`);

/** Sin `aggregateRating`: Google no admite que un negocio marque su propia nota. */
export const restaurante = (d: Datos) => ({
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "@id": `${SITIO}/#restaurante`,
  name: LOCAL.nombre,
  url: SITIO,
  image: ["mesa-servida", "burrata", "entrecot"].map((f) => `${SITIO}${foto(f)!.src}`),
  logo: `${SITIO}/icon.png`,
  telephone: `+${internacional(d.telefono)}`,
  email: LOCAL.email,
  priceRange: "10-20 €",
  servesCuisine: ["Murciana", "Española", "Tapas"],
  acceptsReservations: true,
  address: { "@type": "PostalAddress", streetAddress: "Calle Simón García, 49", addressLocality: LOCAL.ciudad, addressRegion: "Región de Murcia", postalCode: LOCAL.cp, addressCountry: "ES" },
  geo: { "@type": "GeoCoordinates", latitude: LOCAL.lat, longitude: LOCAL.lon },
  hasMap: MAPA.ver,
  hasMenu: `${SITIO}/carta#menu`,
  openingHoursSpecification: d.horario.flatMap((ts, dia) => ts.map(([a, b]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DIA[dia], opens: hhmm(a), closes: b === 1440 ? "23:59" : hhmm(b) }))),
  // Abrir y cerrar a las 00:00 es como Google entiende «cerrado todo el día».
  ...(d.cierres.length && { specialOpeningHoursSpecification: d.cierres.map((c) => ({ "@type": "OpeningHoursSpecification", validFrom: c.desde, validThrough: c.hasta, opens: "00:00", closes: "00:00" })) }),
  sameAs: [LOCAL.instagram, LOCAL.facebook],
});

export const menu = (c: Contenido) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Menu",
      "@id": `${SITIO}/carta#menu`,
      name: `Carta de ${LOCAL.nombre}`,
      inLanguage: "es",
      hasMenuSection: c.categorias.map((k) => ({
        "@type": "MenuSection",
        name: k.nombre,
        hasMenuItem: k.platos
          .filter((p) => !p.agotado)
          .map((p) => ({
            "@type": "MenuItem",
            name: p.nombre,
            ...(p.descripcion && { description: p.descripcion }),
            ...(foto(p.foto) && { image: `${SITIO}${foto(p.foto)!.src}` }),
            offers: { "@type": "Offer", price: p.precio.toFixed(2), priceCurrency: "EUR" },
          })),
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO },
        { "@type": "ListItem", position: 2, name: "Carta", item: `${SITIO}/carta` },
      ],
    },
  ],
});

/** Lo que escribe el restaurante no puede cerrar la etiqueta script. */
export const jsonLd = (d: unknown) => ({ __html: JSON.stringify(d).replace(/</g, "\\u003c") });
