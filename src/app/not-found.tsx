import type { Metadata } from "next";
import { Cinta } from "@/components/Cinta";
import { Cabecera, Pie } from "@/components/Marco";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <>
      <Cabecera />
      <main id="contenido" className="perdida">
        <h1>Este plato no está en la carta</h1>
        <p>La página que buscas no existe o ha cambiado de sitio.</p>
        <Cinta href="/carta">Ver la carta</Cinta>
      </main>
      <Pie />
    </>
  );
}
