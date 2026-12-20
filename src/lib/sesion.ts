import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "manjares_panel";
const DURA = 60 * 60 * 24 * 14;

/** Cada uno con su contraseña: cambiar una no echa al otro, y en «Versiones» se ve quién guardó. */
const VARIABLES = { restaurante: "PANEL_CLAVE", nosotros: "PANEL_CLAVE_NOSOTROS" } as const;
export type Quien = keyof typeof VARIABLES;
export const NOMBRES: Record<Quien, string> = { restaurante: "el restaurante", nosotros: "soporte web" };
const QUIENES = Object.keys(VARIABLES) as Quien[];

const huella = (q: Quien) => {
  const h = process.env[VARIABLES[q]] ?? "";
  return /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(h) ? h : null;
};
const secreto = () => process.env.PANEL_SECRETO ?? "";
export const panelConfigurado = () => QUIENES.some(huella) && secreto().length >= 32;

const iguales = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
// Al cambiar una contraseña cambia su firma: se cierran las sesiones abiertas con ella.
const firma = (q: Quien, caduca: string) => createHmac("sha256", secreto()).update(`${q}.${caduca}.${huella(q)}`).digest();

/** De quién es la contraseña, o null si no es de nadie. */
export function deQuien(clave: string): Quien | null {
  if (!panelConfigurado() || clave.length > 200) return null;
  const aciertos = QUIENES.filter((q) => {
    const [sal, hash] = huella(q)?.split(":") ?? [];
    return sal && iguales(scryptSync(clave.normalize("NFC"), Buffer.from(sal, "hex"), 64), Buffer.from(hash, "hex"));
  });
  return aciertos[0] ?? null;
}

export async function abrirSesion(q: Quien) {
  const caduca = String(Math.floor(Date.now() / 1000) + DURA);
  const seguro = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, `${q}.${caduca}.${firma(q, caduca).toString("hex")}`, { httpOnly: true, sameSite: "strict", secure: seguro, path: "/panel", maxAge: DURA });
}
export const cerrarSesion = async () => void (await cookies()).set(COOKIE, "", { path: "/panel", maxAge: 0 });

/** Quién ha entrado, o null si no hay sesión válida. */
export async function sesion(): Promise<Quien | null> {
  if (!panelConfigurado()) return null;
  const [q, caduca, f] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  const dueno = QUIENES.find((x) => x === q);
  if (!dueno || !huella(dueno) || !/^\d+$/.test(caduca ?? "") || !f || Number(caduca) * 1000 < Date.now()) return null;
  return iguales(Buffer.from(f, "hex"), firma(dueno, caduca)) ? dueno : null;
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
