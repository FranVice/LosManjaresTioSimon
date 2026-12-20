import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/local";

// El panel no se nombra aquí: lleva su propio «noindex» y listarlo solo lo anunciaría.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITIO}/sitemap.xml` };
}
