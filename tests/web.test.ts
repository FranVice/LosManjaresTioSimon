import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ofertasVigentes, validar, type Contenido } from "../src/lib/contenido";
import { ahoraEnMurcia, estado, hoyEnMurcia } from "../src/lib/local";
import { jsonLd, menu, restaurante } from "../src/lib/schema";

const datos = (): Contenido => JSON.parse(readFileSync("datos/contenido.json", "utf8"));
const oferta = (x = {}) => ({ id: "o1", titulo: "Marinera y caña", texto: "", desde: "", hasta: "", activa: true, ...x });

describe("horario", () => {
  const a = (dia: number, h: number, m = 0) => estado({ dia, min: h * 60 + m });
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
    expect(ahoraEnMurcia(new Date("2026-12-20T23:30:00Z"))).toEqual({ dia: 1, min: 30 });
    expect(hoyEnMurcia(new Date("2026-12-20T23:30:00Z"))).toBe("2026-12-21");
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
    expect(JSON.stringify(restaurante())).not.toContain("aggregateRating");
  });
});
