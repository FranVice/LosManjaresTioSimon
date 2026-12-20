import type { Metadata } from "next";
import { leer } from "@/lib/almacen";
import { panelConfigurado, sesion } from "@/lib/sesion";
import { Editor } from "./Editor";
import { Entrar } from "./Entrar";
import "./panel.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

export default async function Panel() {
  if (!panelConfigurado())
    return (
      <main className="entrar">
        <h1>Panel</h1>
        <p>Falta crear la contraseña. En la carpeta de la web, ejecuta «pnpm clave» y reinicia.</p>
      </main>
    );
  return (await sesion()) ? <Editor inicial={await leer()} /> : <Entrar />;
}
