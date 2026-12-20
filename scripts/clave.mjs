// Crea o cambia la contraseña del panel: pnpm clave "mi contraseña"
// Sin contraseña, inventa una y la enseña una sola vez. En .env.local solo queda su huella.
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const letras = "abcdefghjkmnpqrstuvwxyz23456789";
const inventada = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => letras[randomInt(letras.length)]).join("")).join("-");
const clave = process.argv[2] ?? inventada;
if (clave.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}
const sal = randomBytes(16);
const nuevo = { PANEL_CLAVE: `${sal.toString("hex")}:${scryptSync(clave.normalize("NFC"), sal, 64).toString("hex")}` };
const archivo = ".env.local";
const lineas = existsSync(archivo) ? readFileSync(archivo, "utf8").split(/\r?\n/).filter(Boolean) : [];
if (!lineas.some((l) => l.startsWith("PANEL_SECRETO="))) nuevo.PANEL_SECRETO = randomBytes(32).toString("hex");
writeFileSync(archivo, [...lineas.filter((l) => !Object.keys(nuevo).some((k) => l.startsWith(`${k}=`))), ...Object.entries(nuevo).map(([k, v]) => `${k}=${v}`)].join("\n") + "\n");
console.log(`Contraseña del panel: ${clave}\nApúntala: no se vuelve a enseñar. Reinicia la web para que se aplique.`);
