import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diferencias, ofertasVigentes, validar, type Contenido } from "../src/lib/contenido";
import { ahoraEnMurcia, avisosCierre, DATOS_INICIO, estado, hoyEnMurcia, tramosEn, type Datos } from "../src/lib/local";
import { jsonLd, menu, restaurante } from "../src/lib/schema";

const datos = (): Contenido => JSON.parse(readFileSync("datos/contenido.json", "utf8"));
const oferta = (x = {}) => ({ id: "o1", titulo: "Marinera y caña", texto: "", desde: "", hasta: "", activa: true, ...x });

describe("horario", () => {
  // El 20-12-2026 es domingo: 0 = domingo, 6 = sábado.
  const a = (dia: number, h: number, m = 0, d: Datos = DATOS_INICIO) => estado(d, { fecha: `2026-12-${20 + dia}`, min: h * 60 + m });
  it("sigue abierto pasada la medianoche del viernes y del sábado", () => {
    expect(a(6, 0, 15).abierto).toBe(true);
    expect(a(0, 0, 15).abierto).toBe(true);
    expect(a(0, 0, 30).abierto).toBe(false);
  });
  it("cierra el lunes y entre turnos", () => {
    expect(a(1, 13)).toEqual({ abierto: false, texto: "Abrimos mañana a las 9:00" });
    expect(a(3, 17, 30).texto).toBe("Abrimos hoy a las 18:30");
    expect(a(0, 20).texto).toBe("Abrimos el martes a las 9:00");
  });
  it("usa la hora de Murcia, no la del visitante", () => {
    expect(ahoraEnMurcia(new Date("2026-12-20T23:30:00Z"))).toEqual({ fecha: "2026-12-21", min: 30 });
    expect(hoyEnMurcia(new Date("2026-12-20T23:30:00Z"))).toBe("2026-12-21");
  });
  it("en vacaciones dice cuándo se vuelve, aunque falte más de una semana", () => {
    const d = { ...DATOS_INICIO, cierres: [{ desde: "2026-12-24", hasta: "2027-01-04", motivo: "vacaciones" }] };
    expect(a(4, 13, 0, d)).toEqual({ abierto: false, texto: "Abrimos el 5 de enero" });
    expect(a(3, 18, 45, d).abierto).toBe(true);
    expect(tramosEn(d, "2026-12-26")).toEqual([]);
    expect(avisosCierre(d, "2026-12-20")).toEqual(["Cerramos del 24 de diciembre al 4 de enero (vacaciones)."]);
    expect(avisosCierre(d, "2026-11-01")).toEqual([]);
    expect(avisosCierre(d, "2027-01-05")).toEqual([]);
  });
});

describe("contenido", () => {
  it("el archivo actual es válido", () => expect(() => validar(datos())).not.toThrow());
  it.each([0, -1, NaN, "5", 1e9])("rechaza el precio %s", (precio) => {
    const c = datos();
    c.categorias[0].platos[0].precio = precio as number;
    expect(() => validar(c)).toThrow(/precio/);
  });
  it("descarta campos, alérgenos y fotos desconocidos", () => {
    const c = datos();
    Object.assign(c.categorias[0].platos[0], { alergenos: ["Huevo", "Inventado"], foto: "../../.env", truco: 1 });
    const p = validar(c).categorias[0].platos[0];
    expect(p.alergenos).toEqual(["Huevo"]);
    expect(p).not.toHaveProperty("foto");
    expect(p).not.toHaveProperty("truco");
  });
  it("rechaza fechas al revés e identificadores repetidos", () => {
    expect(() => validar({ ...datos(), ofertas: [oferta({ desde: "2026-12-24", hasta: "2026-12-20" })] })).toThrow(/anterior/);
    expect(() => validar({ ...datos(), ofertas: [oferta(), oferta()] })).toThrow(/repetido/);
  });
  it("lo guardado antes de poder elegir fotos sigue valiendo, y una zona incompleta no deja huecos", () => {
    const c = datos() as Partial<Contenido>;
    delete c.fotos;
    expect(validar(c).fotos.portada).toHaveLength(2);
    expect(validar({ ...c, fotos: { portada: ["burrata"], cocina: ["burrata", "../x", "entrecot", "marinera"] } }).fotos).toMatchObject({ portada: ["croqueta-puerro", "pulpo-a-la-brasa"], cocina: ["burrata", "entrecot", "marinera"] });
  });
  it("teléfono y horario: ordena, da formato y rechaza lo que no cuadra", () => {
    const con = (x: Partial<Record<keyof Datos, unknown>>) => validar({ ...datos(), datos: { ...DATOS_INICIO, ...x } }).datos;
    const lunes = (ts: unknown) => con({ horario: DATOS_INICIO.horario.map((x, i) => (i === 1 ? ts : x)) });
    expect(validar({ ...datos(), datos: undefined }).datos).toEqual(DATOS_INICIO);
    expect(con({ telefono: "+34 968.123.456" }).telefono).toBe("968 12 34 56");
    expect(() => con({ telefono: "12345" })).toThrow(/9 cifras/);
    expect(lunes([[1200, 1470], [720, 960]]).horario[1]).toEqual([[720, 960], [1200, 1470]]);
    expect(() => lunes([[720, 1300], [1200, 1440]])).toThrow(/lunes/);
    expect(() => lunes([[NaN, 1440]])).toThrow(/lunes/);
    expect(con({ cierres: [{ desde: "2026-12-25", hasta: "", motivo: "" }] }).cierres[0].hasta).toBe("2026-12-25");
    expect(() => con({ cierres: [{ desde: "", hasta: "", motivo: "" }] })).toThrow(/primer día/);
  });
  it("dice qué apartados cambian entre versiones", () => {
    const x = validar(datos());
    expect(diferencias(x, x)).toEqual([]);
    expect(diferencias(x, { ...x, menu: { ...x.menu, precio: 13 }, datos: { ...x.datos, telefono: "968 12 34 56" } })).toEqual(["Menú", "Horario y teléfono"]);
  });
  it("las líneas en blanco del menú no cuentan", () => {
    const c = datos();
    c.menu.primeros = ["Arroz", ...Array(12).fill("")];
    expect(validar(c).menu.primeros).toEqual(["Arroz"]);
  });
  it("una oferta se ve el primer y el último día, y no fuera de ellos", () => {
    const c = { ...datos(), ofertas: [oferta({ desde: "2026-12-20", hasta: "2026-12-22" })] };
    expect(["2026-12-19", "2026-12-20", "2026-12-22", "2026-12-23"].map((d) => ofertasVigentes(c, d).length)).toEqual([0, 1, 1, 0]);
  });
});

describe("datos para Google", () => {
  it("no puede cerrar la etiqueta script", () => expect(jsonLd({ a: "</script>" }).__html).not.toContain("<"));
  it("lleva todos los platos y ninguna nota inventada", () => {
    const c = datos();
    const m = menu(c)["@graph"][0] as { hasMenuSection: { hasMenuItem: unknown[] }[] };
    expect(m.hasMenuSection.flatMap((s) => s.hasMenuItem)).toHaveLength(c.categorias.flatMap((k) => k.platos).length);
    expect(JSON.stringify(restaurante(DATOS_INICIO))).not.toContain("aggregateRating");
  });
});
