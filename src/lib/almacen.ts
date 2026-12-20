import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, del, get, head, list, put } from "@vercel/blob";
import { SUBIDA } from "./fotos";
import { ErrorContenido, validar, type Contenido } from "./contenido";

/**
 * Dónde vive lo que edita el restaurante. En un ordenador o servidor propio, en la carpeta `datos`.
 * En Vercel no hay disco: se usa su almacén privado (Blob) y `datos/contenido.json` solo sirve de punto de partida.
 */
const MAX_COPIAS = 30;
const EN_NUBE = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
/** En Vercel sin almacén conectado la web se ve, pero no hay dónde guardar. */
const SOLO_LECTURA = Boolean(process.env.VERCEL) && !EN_NUBE;
const comprobar = () => {
  if (SOLO_LECTURA) throw new ErrorContenido("Todavía no se puede guardar: falta conectar el almacén Blob al proyecto en Vercel.");
};
const RAIZ = path.resolve(/* turbopackIgnore: true */ process.env.MANJARES_DATOS ?? path.join(process.cwd(), "datos"));
const ARCHIVO = "contenido.json";
const CHOQUE = "Alguien ha guardado cambios desde otro sitio. Recarga la página para verlos antes de seguir.";

interface Almacen {
  leer(nombre: string): Promise<Buffer | null>;
  /** Identifica lo que hay guardado ahora mismo. El disco no la necesita: allí los guardados van en cola. */
  marca?(nombre: string): Promise<string | undefined>;
  /** Con `marca`, solo escribe si nadie ha cambiado el archivo desde entonces. */
  escribir(nombre: string, datos: string | Buffer, marca?: string): Promise<void>;
  copias(): Promise<string[]>;
  borrar(nombres: string[]): Promise<void>;
}

const disco: Almacen = {
  leer: async (n) => {
    try {
      return await readFile(path.join(RAIZ, n));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  },
  // Escribe en un temporal y lo renombra: nunca queda a medias.
  escribir: async (n, datos) => {
    const destino = path.join(RAIZ, n);
    await mkdir(path.dirname(destino), { recursive: true });
    const tmp = `${destino}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, datos);
    await rename(tmp, destino);
  },
  copias: async () => (await readdir(path.join(RAIZ, "copias"))).map((f) => `copias/${f}`),
  borrar: async (ns) => void (await Promise.all(ns.map((n) => unlink(path.join(RAIZ, n))))),
};

const nube: Almacen = {
  leer: async (n) => {
    const r = await get(n, { access: "private", useCache: false });
    return r?.statusCode === 200 ? Buffer.from(await new Response(r.stream).arrayBuffer()) : null;
  },
  // La que da `get` es la de la copia comprimida que sirve la red y no vale para escribir.
  marca: async (n) => {
    try {
      return (await head(n)).etag;
    } catch (e) {
      if (e instanceof BlobNotFoundError) return undefined;
      throw e;
    }
  },
  escribir: async (n, datos, marca) => {
    try {
      await put(n, datos, { access: "private", contentType: n.endsWith(".webp") ? "image/webp" : "application/json", ...(marca ? { ifMatch: marca, allowOverwrite: true } : { allowOverwrite: n.startsWith("copias/") }) });
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw new ErrorContenido(CHOQUE);
      throw e;
    }
  },
  copias: async () => (await list({ prefix: "copias/" })).blobs.map((b) => b.pathname),
  borrar: async (ns) => void (ns.length && (await del(ns))),
};

const almacen = EN_NUBE ? nube : disco;

/** Si nadie ha guardado todavía en la nube, vale la carta que viene con la web. */
async function actual() {
  const a = (await almacen.leer(ARCHIVO)) ?? (EN_NUBE ? await disco.leer(ARCHIVO) : null);
  if (!a) throw new Error("No encuentro contenido.json");
  const txt = a.toString("utf8");
  return { txt, contenido: validar(JSON.parse(txt)) };
}

export const leer = async (): Promise<Contenido> => (await actual()).contenido;

let cola: Promise<unknown> = Promise.resolve();
/** Guarda si nadie ha guardado antes, y deja copia de lo que había. */
export function guardar(entrada: unknown): Promise<Contenido> {
  const tarea = cola.then(async () => {
    comprobar();
    const nuevo = validar(entrada);
    // Antes de leer: si alguien escribe entre medias, la marca ya no valdrá y no se pisa nada.
    const marca = await almacen.marca?.(ARCHIVO);
    const { txt, contenido } = await actual();
    if (nuevo.version !== contenido.version) throw new ErrorContenido(CHOQUE);
    nuevo.version++;
    await almacen.escribir(`copias/contenido-${String(contenido.version).padStart(6, "0")}.json`, txt);
    await almacen.escribir(ARCHIVO, `${JSON.stringify(nuevo, null, 2)}\n`, marca);
    // Ya está guardado: si falla la limpieza de copias antiguas, no es un error para quien guarda.
    try {
      await almacen.borrar((await almacen.copias()).sort().slice(0, -MAX_COPIAS));
    } catch (e) {
      console.error("[panel] limpiar copias", e);
    }
    return nuevo;
  });
  cola = tarea.catch(() => {});
  return tarea;
}

/** Vuelve a codificar la foto: fuera metadatos (ubicación incluida) y cualquier cosa que no sea imagen. */
export async function guardarFoto(datos: Buffer): Promise<string> {
  comprobar();
  const { default: sharp } = await import("sharp");
  let r;
  try {
    r = await sharp(datos, { limitInputPixels: 60_000_000 }).rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  } catch {
    throw new ErrorContenido("Ese archivo no es una foto que se pueda usar. Prueba con JPG o PNG.");
  }
  const nombre = `${randomBytes(8).toString("hex")}-${r.info.width}x${r.info.height}.webp`;
  await almacen.escribir(`subidas/${nombre}`, r.data);
  return nombre;
}

export const leerFoto = async (nombre: string): Promise<Buffer | null> => (SUBIDA.test(nombre) ? almacen.leer(`subidas/${nombre}`) : null);
