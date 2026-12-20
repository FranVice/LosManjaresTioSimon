/** Datos fijos del restaurante. Única fuente para textos, horario, SEO y pie. */
const EN_VERCEL = process.env.VERCEL_PROJECT_PRODUCTION_URL;
/** Dirección pública: la que se indique, la de Vercel o la de este ordenador. */
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || (EN_VERCEL ? `https://${EN_VERCEL}` : "http://localhost:3200")).replace(/\/$/, "");

export const LOCAL = {
  nombre: "Los Manjares del Tío Simón",
  calle: "C/ Simón García, 49",
  cp: "30003",
  ciudad: "Murcia",
  barrio: "Santa Eulalia",
  telefono: "673 48 35 75",
  tel: "+34673483575",
  // Mismo número que el teléfono. Confirmar con el restaurante que usa WhatsApp.
  whatsapp: "34673483575",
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

/** Tramos en minutos desde las 00:00. Más de 1440 = cierra pasada la medianoche. Índice 0 = domingo. */
export const HORARIO: [number, number][][] = [
  [[720, 1020]],
  [],
  [[540, 1020], [1110, 1440]],
  [[540, 1020], [1110, 1440]],
  [[540, 1020], [1110, 1440]],
  [[540, 1470]],
  [[690, 1470]],
];
export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
/** Como se lee en España: 9:00, 0:30. */
export const hora = (min: number) => hhmm(min).replace(/^0/, "");
export const tramos = (dia: number) => HORARIO[dia].map(([a, b]) => `${hora(a)} – ${hora(b)}`).join(" y ") || "Cerrado";

/** Día de la semana y minuto en Murcia, esté donde esté quien mira. */
export function ahoraEnMurcia(d = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

export function estado({ dia, min }: { dia: number; min: number }): { abierto: boolean; texto: string } {
  const ayer = (dia + 6) % 7;
  for (const [, cierra] of HORARIO[ayer]) if (cierra > 1440 && min < cierra - 1440) return { abierto: true, texto: `Abierto hasta las ${hora(cierra)}` };
  for (const [abre, cierra] of HORARIO[dia]) {
    if (min >= abre && min < cierra) return { abierto: true, texto: `Abierto hasta las ${hora(cierra)}` };
    if (min < abre) return { abierto: false, texto: `Abrimos hoy a las ${hora(abre)}` };
  }
  for (let i = 1; i < 7; i++) {
    const d = (dia + i) % 7;
    if (HORARIO[d].length) return { abierto: false, texto: `Abrimos ${i === 1 ? "mañana" : `el ${DIAS[d].toLowerCase()}`} a las ${hora(HORARIO[d][0][0])}` };
  }
  return { abierto: false, texto: "Cerrado" };
}

/** Fecha de hoy en Murcia, AAAA-MM-DD. */
export const hoyEnMurcia = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);
