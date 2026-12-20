import Image from "next/image";
import { foto } from "@/lib/fotos";

export function Foto({ id, alt, sizes, prioridad, className }: { id?: string; alt?: string; sizes: string; prioridad?: boolean; className?: string }) {
  const f = foto(id, alt);
  if (!f) return null;
  return <Image src={f.src} alt={alt ?? f.alt} width={f.w} height={f.h} sizes={sizes} className={className} quality={prioridad ? 60 : 75} {...(prioridad && { loading: "eager", fetchPriority: "high" })} />;
}
