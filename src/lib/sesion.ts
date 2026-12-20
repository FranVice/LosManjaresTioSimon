import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "manjares_panel";
const DURA = 60 * 60 * 24 * 14;

const claveGuardada = () => process.env.PANEL_CLAVE ?? "";
const secreto = () => process.env.PANEL_SECRETO ?? "";
export const panelConfigurado = () => /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(claveGuardada()) && secreto().length >= 32;

const iguales = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
// Al cambiar la contraseña cambia la firma: se cierran todas las sesiones.
const firma = (caduca: string) => createHmac("sha256", secreto()).update(`${caduca}.${claveGuardada()}`).digest();

export function claveCorrecta(clave: string) {
  if (!panelConfigurado() || clave.length > 200) return false;
  const [sal, hash] = claveGuardada().split(":");
  return iguales(scryptSync(clave.normalize("NFC"), Buffer.from(sal, "hex"), 64), Buffer.from(hash, "hex"));
}

export async function abrirSesion() {
  const caduca = String(Math.floor(Date.now() / 1000) + DURA);
  const seguro = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, `${caduca}.${firma(caduca).toString("hex")}`, { httpOnly: true, sameSite: "strict", secure: seguro, path: "/panel", maxAge: DURA });
}
export const cerrarSesion = async () => void (await cookies()).set(COOKIE, "", { path: "/panel", maxAge: 0 });

export async function haySesion() {
  if (!panelConfigurado()) return false;
  const [caduca, f] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!/^\d+$/.test(caduca ?? "") || !f || Number(caduca) * 1000 < Date.now()) return false;
  return iguales(Buffer.from(f, "hex"), firma(caduca));
}

/** Freno a quien prueba contraseñas: 6 fallos por visitante cada 15 minutos. */
const fallos = new Map<string, { n: number; hasta: number }>();
const TOPE = 6;
export const quien = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
export function bloqueado(ip: string) {
  const f = fallos.get(ip);
  return Boolean(f && f.hasta > Date.now() && f.n >= TOPE);
}
export function anotarFallo(ip: string) {
  const ahora = Date.now();
  if (fallos.size > 5000) fallos.clear();
  const f = fallos.get(ip);
  fallos.set(ip, f && f.hasta > ahora ? { n: f.n + 1, hasta: f.hasta } : { n: 1, hasta: ahora + 15 * 60_000 });
}
export const olvidarFallos = (ip: string) => void fallos.delete(ip);
