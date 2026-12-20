/** Datos fijos del restaurante, y cálculos con los que cambian desde el panel (teléfono, horario y cierres). */
const EN_VERCEL = process.env.VERCEL_PROJECT_PRODUCTION_URL;
/** Dirección pública: la que se indique, la de Vercel o la de este ordenador. */
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || (EN_VERCEL ? `https://${EN_VERCEL}` : "http://localhost:3200")).replace(/\/$/, "");

export const LOCAL = {
  nombre: "Los Manjares del Tío Simón",
  calle: "C/ Simón García, 49",
  cp: "30003",
  ciudad: "Murcia",
  barrio: "Santa Eulalia",
  email: "losmanjaresdeltiosimon@gmail.com",
  instagram: "https://www.instagram.com/losmanjaresdeltio/",
  arroba: "@losmanjaresdeltio",
  facebook: "https://www.facebook.com/losmanjaresdeltiosimon",
  lat: 37.98463,
  lon: -1.12429,
} as const;

const DESTINO = encodeURIComponent("Los Manjares del Tío Simón, Calle Simón García 49, 30003 Murcia");
export const MAPA = {
  // Su ficha exacta en Google.
  ver: "https://www.google.com/maps?cid=7568814351233099096",
  llegar: `https://www.google.com/maps/dir/?api=1&destination=${DESTINO}`,
  incrustar: `https://www.google.com/maps?q=${DESTINO}&z=17&output=embed`,
};

export interface Cierre {
  /** AAAA-MM-DD, ambos incluidos. */
  desde: string;
  hasta: string;
  motivo: string;
}
export interface Datos {
  telefono: string;
  /** Vacío = el mismo número que el teléfono. */
  whatsapp: string;
  /** Tramos en minutos desde las 00:00. Más de 1440 = cierra pasada la medianoche. Índice 0 = domingo. */
  horario: [number, number][][];
  cierres: Cierre[];
}
/** Lo que vale mientras nadie lo cambie en el panel. Por confirmar con el restaurante. */
export const DATOS_INICIO: Datos = {
  telefono: "673 48 35 75",
  whatsapp: "",
  horario: [
    [[720, 1020]],
    [],
    [[540, 1020], [1110, 1440]],
    [[540, 1020], [1110, 1440]],
    [[540, 1020], [1110, 1440]],
    [[540, 1470]],
    [[690, 1470]],
  ],
  cierres: [],
};
export const internacional = (t: string) => `34${t.replace(/\D/g, "")}`;
export const enlaceTel = (d: Datos) => `tel:+${internacional(d.telefono)}`;

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
/** Como se lee en España: 9:00, 0:30. */
export const hora = (min: number) => hhmm(min).replace(/^0/, "");
export const tramos = (ts: [number, number][]) => ts.map(([a, b]) => `${hora(a)} – ${hora(b)}`).join(" y ") || "Cerrado";

export const diaDe = (f: string) => new Date(`${f}T12:00:00Z`).getUTCDay();
const sumar = (f: string, n: number) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const diaMes = (f: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));

export const cierreEn = (d: Datos, f: string) => d.cierres.find((c) => c.desde <= f && f <= c.hasta);
export const tramosEn = (d: Datos, f: string) => (cierreEn(d, f) ? [] : d.horario[diaDe(f)]);

/** Cierres en marcha o que empiezan en las próximas tres semanas. */
export const avisosCierre = (d: Datos, hoy: string) =>
  d.cierres
    .filter((c) => c.hasta >= hoy && c.desde <= sumar(hoy, 21))
    .sort((a, b) => a.desde.localeCompare(b.desde))
    .map((c) => `Cerramos ${c.desde === c.hasta ? `el ${diaMes(c.desde)}` : `del ${diaMes(c.desde)} al ${diaMes(c.hasta)}`}${c.motivo ? ` (${c.motivo})` : ""}.`);

export const losDias = (dia: number) => DIAS[dia].toLowerCase().replace(/o$/, "os");
/** Lo que se lee antes de saber la hora de quien mira. */
export function diasCierre(d: Datos) {
  const l = [1, 2, 3, 4, 5, 6, 0].filter((x) => !d.horario[x].length).map(losDias);
  return l.length ? `Cerramos los ${l.join(", ").replace(/, ([^,]*)$/, " y $1")}` : "Abierto todos los días";
}

/** Fecha y minuto en Murcia, esté donde esté quien mira. */
export function ahoraEnMurcia(d = new Date()) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":");
  return { fecha: hoyEnMurcia(d), min: Number(h) * 60 + Number(m) };
}

export function estado(d: Datos, { fecha, min }: { fecha: string; min: number }): { abierto: boolean; texto: string } {
  for (const [, cierra] of tramosEn(d, sumar(fecha, -1))) if (cierra > 1440 && min < cierra - 1440) return { abierto: true, texto: `Abierto hasta las ${hora(cierra)}` };
  for (const [abre, cierra] of tramosEn(d, fecha)) {
    if (min >= abre && min < cierra) return { abierto: true, texto: `Abierto hasta las ${hora(cierra)}` };
    if (min < abre) return { abierto: false, texto: `Abrimos hoy a las ${hora(abre)}` };
  }
  for (let i = 1; i < 100; i++) {
    const f = sumar(fecha, i);
    const [primero] = tramosEn(d, f);
    if (primero) return { abierto: false, texto: i > 6 ? `Abrimos el ${diaMes(f)}` : `Abrimos ${i === 1 ? "mañana" : `el ${DIAS[diaDe(f)].toLowerCase()}`} a las ${hora(primero[0])}` };
  }
  return { abierto: false, texto: "Cerrado" };
}

/** Fecha de hoy en Murcia, AAAA-MM-DD. */
export const hoyEnMurcia = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);
