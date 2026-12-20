"use client";
import Image from "next/image";
import { useActionState } from "react";
import { CintaBoton } from "@/components/Cinta";
import { entrar } from "./acciones";

export function Entrar() {
  const [error, accion, esperando] = useActionState(entrar, "");
  return (
    <main className="entrar">
      <Image src="/marca.webp" alt="" width={324} height={251} sizes="160px" loading="eager" />
      <h1>Panel</h1>
      <form action={accion}>
        <label className="campo">
          <span>Contraseña</span>
          <input name="clave" type="password" autoComplete="current-password" required aria-describedby="error-clave" />
        </label>
        <p id="error-clave" role="alert">
          {error}
        </p>
        <CintaBoton type="submit" disabled={esperando}>
          {esperando ? "Entrando…" : "Entrar"}
        </CintaBoton>
      </form>
    </main>
  );
}
