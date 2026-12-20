import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const alt = "Los Manjares del Tío Simón, restaurante y tapería en Murcia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default async function Imagen() {
  const b64 = async (f: string) => `data:image/jpeg;base64,${(await readFile(path.join(process.cwd(), "public/fotos", f))).toString("base64")}`;
  const [a, b] = await Promise.all([b64("croqueta-puerro.jpg"), b64("entrecot.jpg")]);
  const png = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#e8b02c", color: "#1d1916" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 552, paddingLeft: 64 }}>
          <div style={{ display: "flex", fontSize: 74, lineHeight: 1, letterSpacing: -2 }}>Los Manjares del Tío Simón</div>
          <div style={{ display: "flex", fontSize: 30, marginTop: 30 }}>Restaurante y tapería en Murcia</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a} alt="" width={320} height={630} style={{ objectFit: "cover" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b} alt="" width={320} height={630} style={{ objectFit: "cover", marginLeft: 8 }} />
      </div>
    ),
    size,
  );
  // En PNG pasa de 900 KB y WhatsApp puede no enseñarla.
  const jpg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": contentType } });
}
