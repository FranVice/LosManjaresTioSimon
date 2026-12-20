import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/local";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITIO }, { url: `${SITIO}/carta` }];
}
