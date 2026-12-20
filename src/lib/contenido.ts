import { foto } from "./fotos";
import { DATOS_INICIO, DIAS, type Datos } from "./local";

/** Todo lo que el restaurante cambia desde el panel. Aquí se define y se valida. */
export interface Plato {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  /** Media ración. */
  medio?: number;
  porUnidad?: boolean;
  alergenos: string[];
  foto?: string;
  agotado?: boolean;
}
export interface Categoria {
  id: string;
  nombre: string;
  platos: Plato[];
}
export interface Oferta {
  id: string;
  titulo: string;
  texto: string;
  precio?: number;
  /** AAAA-MM-DD, ambos incluidos. Vacío = sin límite. */
  desde: string;
  hasta: string;
  foto?: string;
  activa: boolean;
}
export interface MenuDia {
  activo: boolean;
  precio: number;
  /** Los platos solo se enseñan ese día. */
  fecha: string;
  entrantes: string[];
  primeros: string[];
  segundos: string[];
  postres: string[];
  nota: string;
}
/** Fotos de la portada, por zonas. */
export interface FotosWeb {
  portada: string[];
  cocina: string[];
  local: string[];
  instagram: string[];
}
/** Cuántas admite cada zona y cuáles salen si no se ha elegido nada. */
export const ZONAS: Record<keyof FotosWeb, { min: number; max: number; inicio: string[] }> = {
  portada: { min: 2, max: 2, inicio: ["croqueta-puerro", "pulpo-a-la-brasa"] },
  cocina: { min: 3, max: 20, inicio: ["montadito-cebolla", "burrata", "gambas-crujientes", "entrecot", "hamburguesa", "queso-frutos-secos", "patatas-carne-queso", "montadito-lombarda", "copa-de-vino", "postre-helado"] },
  local: { min: 2, max: 2, inicio: ["comedor", "lampara-esparto"] },
  instagram: { min: 6, max: 6, inicio: ["mesa-servida", "croquetones", "montadito-queso", "cocina", "patatas-salsa", "bocadillo"] },
};
export interface Contenido {
  version: number;
  fotos: FotosWeb;
  categorias: Categoria[];
  ofertas: Oferta[];
  menu: MenuDia;
  datos: Datos;
  /** Quién y cuándo guardó esta versión. Lo pone el servidor. */
  guardado?: { por: string; cuando: string };
}

/** Los 14 de declaración obligatoria (Reglamento UE 1169/2011). */
export const ALERGENOS = ["Gluten", "Crustáceos", "Huevo", "Pescado", "Cacahuetes", "Soja", "Leche", "Frutos de cáscara", "Apio", "Mostaza", "Sésamo", "Sulfitos", "Altramuces", "Moluscos"];

export class ErrorContenido extends Error {}
const mal = (m: string): never => {
  throw new ErrorContenido(m);
};
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : mal("Datos con un formato inesperado."));
const lista = (v: unknown, max: number, que: string) => (Array.isArray(v) ? (v.length <= max ? v : mal(`Demasiados elementos en ${que} (máximo ${max}).`)) : mal(`Falta la lista de ${que}.`));
const texto = (v: unknown, max: number, que: string, obligatorio = false) => {
  const t = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim() : "";
  if (obligatorio && !t) mal(`Falta ${que}.`);
  if (t.length > max) mal(`«${t.slice(0, 30)}…» es demasiado largo (máximo ${max} letras).`);
  return t;
};
const dinero = (v: unknown, que: string) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0 || v > 999) mal(`Revisa el precio de ${que}.`);
  return Math.round((v as number) * 100) / 100;
};
const fecha = (v: unknown, que: string) => {
  const t = texto(v, 10, que);
  if (t && (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(t)))) mal(`Revisa la fecha de ${que}.`);
  return t;
};
const ident = (v: unknown, vistos: Set<string>) => {
  const t = texto(v, 60, "el identificador", true);
  if (!/^[a-z0-9-]+$/.test(t) || vistos.has(t)) mal("Hay un identificador repetido o no válido. Recarga la página.");
  vistos.add(t);
  return t;
};
const imagen = (v: unknown) => (typeof v === "string" && foto(v) ? v : undefined);

/** Lo guardado antes de que existiera este apartado, o una zona incompleta, usa las fotos de inicio. */
const fotosWeb = (v: unknown): FotosWeb => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(ZONAS).map(([zona, { min, max, inicio }]) => {
      const l = Array.isArray(o[zona]) ? (o[zona] as unknown[]).map(imagen).filter((x) => x !== undefined) : [];
      return [zona, l.length >= min ? l.slice(0, max) : inicio];
    }),
  ) as unknown as FotosWeb;
};

const telefono = (v: unknown, que: string) => {
  const t = texto(v, 30, que).replace(/[\s.-]/g, "").replace(/^(\+|00)34/, "");
  if (!/^[6-9]\d{8}$/.test(t)) mal(`Revisa ${que}: tienen que ser 9 cifras.`);
  return t.replace(/(\d{3})(\d\d)(\d\d)(\d\d)/, "$1 $2 $3 $4");
};
const minuto = (v: unknown, max: number, dia: string) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : mal(`Revisa las horas del ${dia}: falta alguna o cierra más tarde de las 8:00 del día siguiente.`));
/** Lo guardado antes de que existiera este apartado usa los datos de inicio. */
const datosLocal = (v: unknown): Datos => {
  if (v == null) return DATOS_INICIO;
  const o = obj(v);
  const semana = lista(o.horario, 7, "días");
  if (semana.length !== 7) mal("El horario tiene que llevar los siete días.");
  return {
    telefono: telefono(o.telefono, "el teléfono"),
    whatsapp: texto(o.whatsapp, 30, "el WhatsApp") && telefono(o.whatsapp, "el WhatsApp"),
    horario: semana.map((ts, d) => {
      const dia = DIAS[d].toLowerCase();
      const l = lista(ts, 2, `turnos el ${dia}`).map((t): [number, number] => {
        const [a, b] = lista(t, 2, "horas");
        return [minuto(a, 1439, dia), minuto(b, 1920, dia)];
      });
      l.sort((x, y) => x[0] - y[0]);
      if (l.some(([a, b], i) => b <= a || (i > 0 && a < l[i - 1][1]))) mal(`Revisa las horas del ${dia}: los turnos se cruzan.`);
      return l;
    }),
    cierres: lista(o.cierres, 30, "cierres").map((x) => {
      const c = obj(x);
      const desde = fecha(c.desde, "un cierre");
      const hasta = fecha(c.hasta, "un cierre") || desde;
      if (!desde) mal("Falta el primer día de un cierre.");
      if (desde > hasta) mal("En un cierre, el último día es anterior al primero.");
      return { desde, hasta, motivo: texto(c.motivo, 60, "el motivo del cierre") };
    }),
  };
};
const quienGuardo = (v: unknown) => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return typeof o.por === "string" && typeof o.cuando === "string" && !Number.isNaN(Date.parse(o.cuando)) ? { guardado: { por: o.por.slice(0, 40), cuando: o.cuando } } : {};
};

const APARTADOS = [["categorias", "Carta"], ["ofertas", "Ofertas"], ["menu", "Menú"], ["fotos", "Fotos"], ["datos", "Horario y teléfono"]] as const;
/** Apartados que cambian de una versión a otra. */
export const diferencias = (a: Contenido, b: Contenido) => APARTADOS.filter(([k]) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(([, n]) => n);

/** Devuelve una copia limpia con solo los campos conocidos, o lanza un error legible. */
export function validar(entrada: unknown): Contenido {
  const e = obj(entrada);
  const ids = new Set<string>();
  const categorias = lista(e.categorias, 30, "apartados").map((c) => {
    const o = obj(c);
    const nombre = texto(o.nombre, 60, "el nombre de un apartado", true);
    return {
      id: ident(o.id, ids),
      nombre,
      platos: lista(o.platos, 100, "platos").map((p) => {
        const q = obj(p);
        const n = texto(q.nombre, 80, `el nombre de un plato en ${nombre}`, true);
        const al = lista(q.alergenos, 14, "alérgenos").filter((a): a is string => ALERGENOS.includes(a as string));
        return {
          id: ident(q.id, ids),
          nombre: n,
          descripcion: texto(q.descripcion, 260, "la descripción"),
          precio: dinero(q.precio, n),
          ...(q.medio != null && { medio: dinero(q.medio, `${n} (media)`) }),
          ...(q.porUnidad === true && { porUnidad: true }),
          alergenos: ALERGENOS.filter((a) => al.includes(a)),
          ...(imagen(q.foto) && { foto: imagen(q.foto) }),
          ...(q.agotado === true && { agotado: true }),
        };
      }),
    };
  });
  const ofertas = lista(e.ofertas, 30, "ofertas").map((x) => {
    const o = obj(x);
    const titulo = texto(o.titulo, 80, "el título de una oferta", true);
    const desde = fecha(o.desde, titulo);
    const hasta = fecha(o.hasta, titulo);
    if (desde && hasta && desde > hasta) mal(`En «${titulo}», la fecha de fin es anterior a la de inicio.`);
    return { id: ident(o.id, ids), titulo, texto: texto(o.texto, 260, "el texto de la oferta"), ...(o.precio != null && { precio: dinero(o.precio, titulo) }), desde, hasta, ...(imagen(o.foto) && { foto: imagen(o.foto) }), activa: o.activa === true };
  });
  const m = obj(e.menu);
  // Las líneas en blanco no cuentan para el máximo.
  const platos = (k: string) => lista(lista(m[k], 100, k).map((v) => texto(v, 120, k)).filter(Boolean), 8, k) as string[];
  return {
    version: Number.isInteger(e.version) ? (e.version as number) : 0,
    fotos: fotosWeb(e.fotos),
    categorias,
    ofertas,
    menu: { activo: m.activo === true, precio: dinero(m.precio, "el menú del día"), fecha: fecha(m.fecha, "el menú del día"), entrantes: platos("entrantes"), primeros: platos("primeros"), segundos: platos("segundos"), postres: platos("postres"), nota: texto(m.nota, 160, "la nota del menú") },
    datos: datosLocal(e.datos),
    ...quienGuardo(e.guardado),
  };
}

export const ofertasVigentes = (c: Contenido, hoy: string) => c.ofertas.filter((o) => o.activa && (!o.desde || o.desde <= hoy) && (!o.hasta || o.hasta >= hoy));

export const euros = (n: number) => `${n.toLocaleString("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;
export const fechaLarga = (f: string) => new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${f}T00:00:00Z`));
