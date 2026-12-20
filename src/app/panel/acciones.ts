"use server";
import { revalidatePath } from "next/cache";
import { guardar, guardarFoto, leerCopia, versiones, type Version } from "@/lib/almacen";
import { ErrorContenido, type Contenido } from "@/lib/contenido";
import { abrirSesion, anotarFallo, bloqueado, cerrarSesion, deQuien, NOMBRES, olvidarFallos, quien, sesion } from "@/lib/sesion";

const SIN_SESION = "La sesión ha caducado. Abre el panel en otra pestaña, entra y vuelve a guardar aquí: no pierdes los cambios.";

export async function entrar(_previo: string, datos: FormData): Promise<string> {
  const ip = await quien();
  if (bloqueado(ip)) return "Demasiados intentos. Espera 15 minutos y prueba otra vez.";
  const q = deQuien(String(datos.get("clave") ?? ""));
  if (!q) {
    anotarFallo(ip);
    return "Esa no es la contraseña.";
  }
  olvidarFallos(ip);
  await abrirSesion(q);
  revalidatePath("/panel");
  return "";
}

export async function salir() {
  await cerrarSesion();
  revalidatePath("/panel");
}

const explicar = (e: unknown, que: string) => {
  if (e instanceof ErrorContenido) return e.message;
  console.error(`[panel] ${que}`, e);
  return `No se ha podido ${que}. Vuelve a intentarlo.`;
};

export async function guardarCambios(c: Contenido): Promise<{ ok: Contenido } | { error: string }> {
  const q = await sesion();
  if (!q) return { error: SIN_SESION };
  try {
    const ok = await guardar(c, NOMBRES[q]);
    // Todas las páginas: el teléfono y el horario salen en la cabecera y el pie.
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    return { error: explicar(e, "guardar") };
  }
}

export async function subirFoto(datos: FormData): Promise<{ ok: string } | { error: string }> {
  if (!(await sesion())) return { error: SIN_SESION };
  const f = datos.get("foto");
  if (!(f instanceof File) || !f.size || f.size > 5_000_000) return { error: "La foto pesa demasiado o está vacía." };
  try {
    return { ok: await guardarFoto(Buffer.from(await f.arrayBuffer())) };
  } catch (e) {
    return { error: explicar(e, "subir la foto") };
  }
}

export async function verVersiones(): Promise<{ ok: Version[] } | { error: string }> {
  if (!(await sesion())) return { error: SIN_SESION };
  try {
    return { ok: await versiones() };
  } catch (e) {
    return { error: explicar(e, "leer las versiones") };
  }
}

/** Solo la devuelve: no cambia nada en la web hasta que se guarde. */
export async function traerVersion(version: number): Promise<{ ok: Contenido } | { error: string }> {
  if (!(await sesion())) return { error: SIN_SESION };
  try {
    return { ok: await leerCopia(version) };
  } catch (e) {
    return { error: explicar(e, "recuperar esa versión") };
  }
}
