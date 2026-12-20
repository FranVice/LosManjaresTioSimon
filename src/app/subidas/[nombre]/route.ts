import { leerFoto } from "@/lib/almacen";

/** Fotos subidas desde el panel. El nombre es único, así que nunca caducan. */
export async function GET(_r: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const datos = await leerFoto((await params).nombre);
  if (!datos) return new Response("No encontrada", { status: 404 });
  return new Response(new Uint8Array(datos), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
