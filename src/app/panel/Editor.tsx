"use client";
import { useEffect, useState } from "react";
import { CintaBoton } from "@/components/Cinta";
import { ALERGENOS, euros, ofertasVigentes, ZONAS, type Categoria, type Contenido, type FotosWeb, type MenuDia, type Oferta, type Plato } from "@/lib/contenido";
import type { Version } from "@/lib/almacen";
import { DIAS, hhmm, hoyEnMurcia, type Cierre, type Datos } from "@/lib/local";
import { guardarCambios, salir, traerVersion, verVersiones } from "./acciones";
import { ElegirFoto } from "./ElegirFoto";

const nuevoId = (p: string) => `${p}${Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, "0")).join("")}`;
const mover = <T,>(l: T[], i: number, d: number) => {
  const n = [...l];
  [n[i], n[i + d]] = [n[i + d], n[i]];
  return n;
};
const cambiarEn = <T,>(l: T[], i: number, p: Partial<T>) => l.map((x, j) => (j === i ? { ...x, ...p } : x));
const TABS = [
  ["carta", "Carta"],
  ["ofertas", "Ofertas"],
  ["menu", "Menú"],
  ["fotos", "Fotos"],
  ["horario", "Horario"],
] as const;

export function Editor({ inicial }: { inicial: Contenido }) {
  const [c, setC] = useState(inicial);
  const [guardado, setGuardado] = useState(inicial);
  const [tab, setTab] = useState<(typeof TABS)[number][0] | "versiones">("carta");
  const [msg, setMsg] = useState<{ t: string; mal?: boolean }>({ t: "" });
  const [esperando, setEsperando] = useState(false);
  const sucio = c !== guardado;

  useEffect(() => {
    if (!sucio) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", avisar);
    return () => removeEventListener("beforeunload", avisar);
  }, [sucio]);

  const poner = (p: Partial<Contenido>) => {
    setC((v) => ({ ...v, ...p }));
    setMsg({ t: "" });
  };
  async function guardar() {
    setEsperando(true);
    setMsg({ t: "Guardando…" });
    try {
      const r = await guardarCambios(c);
      if ("error" in r) setMsg({ t: r.error, mal: true });
      else {
        setC(r.ok);
        setGuardado(r.ok);
        setMsg({ t: "Guardado. Ya se ve en la web." });
      }
    } catch {
      setMsg({ t: "No hay conexión con la web. Tus cambios siguen aquí: vuelve a intentarlo.", mal: true });
    } finally {
      setEsperando(false);
    }
  }

  return (
    <main className="panel">
      <header className="panel-cab">
        <h1>Panel</h1>
        <a href="/carta" target="_blank">
          Ver la web
        </a>
        <button type="button" className="enlace" aria-current={tab === "versiones" ? "page" : undefined} onClick={() => setTab("versiones")}>
          Versiones
        </button>
        <form action={salir}>
          <button className="enlace">Salir</button>
        </form>
      </header>
      <nav className="pestanas" aria-label="Qué quieres cambiar">
        {TABS.map(([id, t]) => (
          <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
            {t}
          </button>
        ))}
      </nav>
      <fieldset disabled={esperando}>
        {tab === "carta" && <Carta categorias={c.categorias} poner={(categorias) => poner({ categorias })} />}
        {tab === "ofertas" && <Ofertas c={c} poner={(ofertas) => poner({ ofertas })} />}
        {tab === "menu" && <Menu m={c.menu} poner={(p) => poner({ menu: { ...c.menu, ...p } })} />}
        {tab === "fotos" && <Fotos f={c.fotos} poner={(p) => poner({ fotos: { ...c.fotos, ...p } })} />}
        {tab === "horario" && <Local d={c.datos} poner={(p) => poner({ datos: { ...c.datos, ...p } })} />}
        {tab === "versiones" && (
          <Versiones
            sucio={sucio}
            recuperar={(v) => {
              setC({ ...v, version: guardado.version });
              setTab("carta");
              setMsg({ t: "Versión recuperada. Revísala y pulsa Guardar para publicarla." });
            }}
          />
        )}
      </fieldset>
      <div className={`guardar ${sucio || msg.t ? "visible" : ""}`}>
        <p role="status" className={msg.mal ? "mal" : ""}>
          {msg.t || (sucio ? "Tienes cambios sin guardar." : "")}
        </p>
        {sucio && (
          <>
            <button
              className="enlace"
              disabled={esperando}
              onClick={() => {
                setC(guardado);
                setMsg({ t: "Cambios descartados." });
              }}
            >
              Descartar
            </button>
            <CintaBoton className="cinta-corta" disabled={esperando} onClick={() => void guardar()}>
              Guardar
            </CintaBoton>
          </>
        )}
      </div>
    </main>
  );
}

function Texto({ titulo, valor, poner, largo = 80, filas }: { titulo: string; valor: string; poner: (v: string) => void; largo?: number; filas?: number }) {
  const p = { value: valor, maxLength: largo, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => poner(e.target.value) };
  return (
    <label className="campo">
      <span>{titulo}</span>
      {filas ? <textarea rows={filas} {...p} /> : <input {...p} />}
    </label>
  );
}

/** Acepta «2,80» y «2.80». Vacío vale solo cuando el precio es opcional. */
function Precio({ titulo, valor, poner }: { titulo: string; valor?: number; poner: (v?: number) => void }) {
  const [t, setT] = useState(valor == null || Number.isNaN(valor) ? "" : String(valor).replace(".", ","));
  return (
    <label className="campo corto">
      <span>{titulo}</span>
      <input
        inputMode="decimal"
        value={t}
        onChange={(e) => {
          setT(e.target.value);
          const v = e.target.value.replace("€", "").trim().replace(",", ".");
          poner(v === "" ? undefined : /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : NaN);
        }}
        aria-invalid={Number.isNaN(valor)}
      />
    </label>
  );
}

const Orden = ({ i, n, que, mover: m }: { i: number; n: number; que: string; mover: (d: number) => void }) => (
  <>
    <button type="button" className="enlace" disabled={i === 0} onClick={() => m(-1)} aria-label={`Subir ${que}`}>
      Subir
    </button>
    <button type="button" className="enlace" disabled={i === n - 1} onClick={() => m(1)} aria-label={`Bajar ${que}`}>
      Bajar
    </button>
  </>
);

function Carta({ categorias, poner }: { categorias: Categoria[]; poner: (c: Categoria[]) => void }) {
  return (
    <>
      <p className="ayuda">Pulsa un plato para cambiarlo. Marca «No queda» cuando se acabe: en la carta aparece como agotado y no se borra.</p>
      {categorias.map((k, i) => {
        const platos = (p: Plato[]) => poner(cambiarEn(categorias, i, { platos: p }));
        return (
          <section key={k.id} className="bloque">
            <div className="bloque-cab">
              <Texto titulo="Apartado" valor={k.nombre} poner={(nombre) => poner(cambiarEn(categorias, i, { nombre }))} largo={60} />
              <Orden i={i} n={categorias.length} que={k.nombre} mover={(d) => poner(mover(categorias, i, d))} />
              {!k.platos.length && (
                <button type="button" className="enlace rojo" onClick={() => poner(categorias.filter((_, j) => j !== i))}>
                  Quitar apartado
                </button>
              )}
            </div>
            <ul>
              {k.platos.map((p, j) => (
                <FilaPlato key={p.id} p={p} j={j} n={k.platos.length} cambiar={(x) => platos(cambiarEn(k.platos, j, x))} mover={(d) => platos(mover(k.platos, j, d))} quitar={() => platos(k.platos.filter((_, q) => q !== j))} />
              ))}
            </ul>
            <button type="button" className="enlace" onClick={() => platos([...k.platos, { id: nuevoId("p"), nombre: "", descripcion: "", precio: NaN, alergenos: [] }])}>
              Añadir plato a {k.nombre || "este apartado"}
            </button>
          </section>
        );
      })}
      <button type="button" className="enlace" onClick={() => poner([...categorias, { id: nuevoId("c"), nombre: "Apartado nuevo", platos: [] }])}>
        Añadir apartado
      </button>
    </>
  );
}

function FilaPlato({ p, j, n, cambiar, mover: m, quitar }: { p: Plato; j: number; n: number; cambiar: (x: Partial<Plato>) => void; mover: (d: number) => void; quitar: () => void }) {
  const [abierto, setAbierto] = useState(!p.nombre);
  const nombre = p.nombre || "Plato nuevo";
  return (
    <li className="fila">
      <div className="fila-cab">
        <button type="button" className="fila-abre" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          <strong>{nombre}</strong>
          <span>{p.precio > 0 ? euros(p.precio) : "sin precio"}</span>
        </button>
        <label className="marca-caja">
          <input type="checkbox" checked={Boolean(p.agotado)} onChange={(e) => cambiar({ agotado: e.target.checked })} aria-label={`No queda ${nombre}`} />
          No queda
        </label>
      </div>
      {abierto && (
        <div className="fila-cuerpo">
          <Texto titulo="Nombre" valor={p.nombre} poner={(v) => cambiar({ nombre: v })} />
          <Texto titulo="Descripción (opcional)" valor={p.descripcion} poner={(descripcion) => cambiar({ descripcion })} largo={260} filas={2} />
          <div className="juntos">
            <Precio titulo="Precio (€)" valor={p.precio} poner={(v) => cambiar({ precio: v ?? NaN })} />
            <Precio titulo="Media ración (€, opcional)" valor={p.medio} poner={(medio) => cambiar({ medio })} />
            <label className="marca-caja">
              <input type="checkbox" checked={Boolean(p.porUnidad)} onChange={(e) => cambiar({ porUnidad: e.target.checked })} />
              Precio por unidad
            </label>
          </div>
          <fieldset className="alergenos-caja">
            <legend>Contiene</legend>
            {ALERGENOS.map((a) => (
              <label key={a} className="marca-caja">
                <input type="checkbox" checked={p.alergenos.includes(a)} onChange={(e) => cambiar({ alergenos: e.target.checked ? [...p.alergenos, a] : p.alergenos.filter((x) => x !== a) })} />
                {a}
              </label>
            ))}
          </fieldset>
          <ElegirFoto valor={p.foto} para={nombre} cambiar={(foto) => cambiar({ foto })} />
          <div className="juntos">
            <Orden i={j} n={n} que={nombre} mover={m} />
            <button type="button" className="enlace rojo" onClick={quitar}>
              Quitar plato
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function Ofertas({ c, poner }: { c: Contenido; poner: (o: Oferta[]) => void }) {
  const hoy = hoyEnMurcia();
  const vivas = new Set(ofertasVigentes(c, hoy).map((o) => o.id));
  const { ofertas } = c;
  return (
    <>
      <p className="ayuda">Las ofertas salen en la pizarra de la portada y de la carta. Con fechas, aparecen y desaparecen solas.</p>
      {!ofertas.length && <p className="vacio">Todavía no hay ninguna oferta.</p>}
      {ofertas.map((o, i) => {
        const cambiar = (x: Partial<Oferta>) => poner(cambiarEn(ofertas, i, x));
        const estado = !o.activa ? "Apagada" : vivas.has(o.id) ? "Se ve en la web" : o.desde > hoy ? "Programada" : "Terminada";
        return (
          <section key={o.id} className="bloque">
            <div className="bloque-cab">
              <label className="marca-caja">
                <input type="checkbox" checked={o.activa} onChange={(e) => cambiar({ activa: e.target.checked })} />
                Encendida
              </label>
              <span className={`chapa ${vivas.has(o.id) ? "viva" : ""}`}>{estado}</span>
            </div>
            <Texto titulo="Título" valor={o.titulo} poner={(titulo) => cambiar({ titulo })} />
            <Texto titulo="Texto (opcional)" valor={o.texto} poner={(texto) => cambiar({ texto })} largo={260} filas={2} />
            <div className="juntos">
              <Precio titulo="Precio (€, opcional)" valor={o.precio} poner={(precio) => cambiar({ precio })} />
              <label className="campo corto">
                <span>Desde (opcional)</span>
                <input type="date" value={o.desde} onChange={(e) => cambiar({ desde: e.target.value })} />
              </label>
              <label className="campo corto">
                <span>Último día (opcional)</span>
                <input type="date" value={o.hasta} min={o.desde || undefined} onChange={(e) => cambiar({ hasta: e.target.value })} />
              </label>
            </div>
            <ElegirFoto valor={o.foto} para={o.titulo || "la oferta"} cambiar={(foto) => cambiar({ foto })} />
            <div className="juntos">
              <Orden i={i} n={ofertas.length} que={o.titulo} mover={(d) => poner(mover(ofertas, i, d))} />
              <button type="button" className="enlace rojo" onClick={() => poner(ofertas.filter((_, j) => j !== i))}>
                Quitar oferta
              </button>
            </div>
          </section>
        );
      })}
      <button type="button" className="enlace" onClick={() => poner([...ofertas, { id: nuevoId("o"), titulo: "", texto: "", desde: "", hasta: "", activa: true }])}>
        Añadir oferta
      </button>
    </>
  );
}

const TITULOS: Record<keyof FotosWeb, [string, string]> = {
  portada: ["Portada", "Las dos fotos grandes de la entrada."],
  cocina: ["Lo que sale de la cocina", "Las fotos que pasan solas. Entre 3 y 20."],
  local: ["El local", "Las dos fotos del comedor."],
  instagram: ["Instagram", "Las seis fotos que llevan a vuestro Instagram."],
};

function Fotos({ f, poner }: { f: FotosWeb; poner: (p: Partial<FotosWeb>) => void }) {
  return (
    <>
      <p className="ayuda">Son las fotos de la portada. Las de cada plato se cambian en «Carta», dentro del plato.</p>
      {(Object.keys(ZONAS) as (keyof FotosWeb)[]).map((zona) => {
        const l = f[zona];
        const { min, max } = ZONAS[zona];
        const [titulo, ayuda] = TITULOS[zona];
        return (
          <section key={zona} className="bloque">
            <h2>{titulo}</h2>
            <p className="ayuda">{ayuda}</p>
            <ul className="galeria">
              {l.map((id, i) => (
                <li key={`${id}-${i}`}>
                  <ElegirFoto valor={id} para={`${titulo}, foto ${i + 1}`} fija={l.length <= min} cambiar={(n) => poner({ [zona]: n ? l.map((x, j) => (j === i ? n : x)) : l.filter((_, j) => j !== i) })} />
                  <div className="juntos">
                    <Orden i={i} n={l.length} que={`la foto ${i + 1} de ${titulo}`} mover={(d) => poner({ [zona]: mover(l, i, d) })} />
                  </div>
                </li>
              ))}
            </ul>
            {l.length < max && <ElegirFoto key={l.length} para={`${titulo}, foto nueva`} cambiar={(n) => n && poner({ [zona]: [...l, n] })} />}
          </section>
        );
      })}
    </>
  );
}

function Menu({ m, poner }: { m: MenuDia; poner: (p: Partial<MenuDia>) => void }) {
  const hoy = hoyEnMurcia();
  const lista = (k: "entrantes" | "primeros" | "segundos" | "postres", titulo: string) => (
    <label className="campo" key={k}>
      <span>{titulo}</span>
      <textarea rows={3} value={m[k].join("\n")} onChange={(e) => poner({ [k]: e.target.value.split("\n") })} />
    </label>
  );
  return (
    <section className="bloque">
      <p className="ayuda">Escribe un plato por línea. Los platos solo se enseñan el día que pongas; los demás días la pizarra dice el precio y que pregunten.</p>
      <div className="juntos">
        <label className="marca-caja">
          <input type="checkbox" checked={m.activo} onChange={(e) => poner({ activo: e.target.checked })} />
          Enseñar el menú del día
        </label>
        <Precio titulo="Precio (€)" valor={m.precio} poner={(v) => poner({ precio: v ?? NaN })} />
        <label className="campo corto">
          <span>Día</span>
          <input type="date" value={m.fecha} onChange={(e) => poner({ fecha: e.target.value })} />
        </label>
        {m.fecha !== hoy && (
          <button type="button" className="enlace" onClick={() => poner({ fecha: hoy })}>
            Poner hoy
          </button>
        )}
      </div>
      <div className="menu-listas">
        {lista("entrantes", "Entrantes")}
        {lista("primeros", "Primeros")}
        {lista("segundos", "Segundos")}
        {lista("postres", "Postres")}
      </div>
      <Texto titulo="Nota (opcional)" valor={m.nota} poner={(nota) => poner({ nota })} largo={160} />
    </section>
  );
}

const aMinutos = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return v ? h * 60 + m : NaN;
};
/** Si cierra antes de la hora a la que abre, es que cierra de madrugada. */
const turno = (a: number, b: number): [number, number] => [a, b % 1440 <= a ? (b % 1440) + 1440 : b % 1440];
const aHora = (m: number) => (Number.isNaN(m) ? "" : hhmm(m));

function Local({ d, poner }: { d: Datos; poner: (p: Partial<Datos>) => void }) {
  const dia = (n: number, ts: [number, number][]) => poner({ horario: d.horario.map((x, j) => (j === n ? ts : x)) });
  const cierre = (i: number, p: Partial<Cierre>) => poner({ cierres: cambiarEn(d.cierres, i, p) });
  return (
    <>
      <section className="bloque">
        <h2>Teléfono</h2>
        <div className="juntos">
          <Texto titulo="Teléfono" valor={d.telefono} poner={(telefono) => poner({ telefono })} largo={30} />
          <Texto titulo="WhatsApp, si es otro número" valor={d.whatsapp} poner={(whatsapp) => poner({ whatsapp })} largo={30} />
        </div>
      </section>
      <section className="bloque">
        <h2>Horario de cada semana</h2>
        <p className="ayuda">Si cerráis pasada la medianoche, pon la hora tal cual: 00:30. Un día sin turnos sale como cerrado.</p>
        <ul className="semana">
          {[1, 2, 3, 4, 5, 6, 0].map((n) => {
            const ts = d.horario[n];
            return (
              <li key={n}>
                <strong>{DIAS[n]}</strong>
                <div>
                  {!ts.length && <span>Cerrado</span>}
                  {ts.map(([a, b], i) => (
                    <div key={i} className="turno">
                      <input type="time" value={aHora(a)} aria-label={`${DIAS[n]}, turno ${i + 1}, abre`} onChange={(e) => dia(n, ts.map((t, j) => (j === i ? turno(aMinutos(e.target.value), b) : t)))} />
                      <span>a</span>
                      <input type="time" value={aHora(b)} aria-label={`${DIAS[n]}, turno ${i + 1}, cierra`} onChange={(e) => dia(n, ts.map((t, j) => (j === i ? turno(a, aMinutos(e.target.value)) : t)))} />
                      <button type="button" className="enlace rojo" onClick={() => dia(n, ts.filter((_, j) => j !== i))} aria-label={`Quitar el turno ${i + 1} del ${DIAS[n].toLowerCase()}`}>
                        Quitar
                      </button>
                    </div>
                  ))}
                  {ts.length < 2 && (
                    <button type="button" className="enlace" onClick={() => dia(n, [...ts, ts.length ? [1200, 1440] : [720, 1020]])} aria-label={`Añadir turno el ${DIAS[n].toLowerCase()}`}>
                      Añadir turno
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="bloque">
        <h2>Vacaciones y festivos</h2>
        <p className="ayuda">Esos días la web dice que está cerrado y no deja pedir mesa. El aviso sale tres semanas antes.</p>
        {d.cierres.map((x, i) => (
          <div key={i} className="juntos">
            <label className="campo corto">
              <span>Primer día</span>
              <input type="date" value={x.desde} onChange={(e) => cierre(i, { desde: e.target.value })} />
            </label>
            <label className="campo corto">
              <span>Último día</span>
              <input type="date" value={x.hasta} min={x.desde || undefined} onChange={(e) => cierre(i, { hasta: e.target.value })} />
            </label>
            <Texto titulo="Motivo (opcional)" valor={x.motivo} poner={(motivo) => cierre(i, { motivo })} largo={60} />
            <button type="button" className="enlace rojo" onClick={() => poner({ cierres: d.cierres.filter((_, j) => j !== i) })}>
              Quitar cierre
            </button>
          </div>
        ))}
        <button type="button" className="enlace" onClick={() => poner({ cierres: [...d.cierres, { desde: "", hasta: "", motivo: "" }] })}>
          Añadir días de cierre
        </button>
      </section>
    </>
  );
}

const cuando = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(iso));
const SIN_RED = "No hay conexión con la web. Vuelve a intentarlo.";

function Versiones({ sucio, recuperar }: { sucio: boolean; recuperar: (c: Contenido) => void }) {
  const [l, setL] = useState<Version[] | null>(null);
  const [error, setError] = useState("");
  const [trayendo, setTrayendo] = useState(false);
  useEffect(() => {
    let vivo = true;
    verVersiones()
      .then((r) => vivo && ("error" in r ? setError(r.error) : setL(r.ok)))
      .catch(() => vivo && setError(SIN_RED));
    return () => void (vivo = false);
  }, []);
  async function traer(v: number) {
    setTrayendo(true);
    setError("");
    try {
      const r = await traerVersion(v);
      if ("ok" in r) return recuperar(r.ok);
      setError(r.error);
    } catch {
      setError(SIN_RED);
    }
    setTrayendo(false);
  }
  return (
    <section className="bloque">
      <h2>Versiones anteriores</h2>
      <p className="ayuda">Cada vez que se guarda queda una copia de lo que había, hasta 30. Al recuperar una vuelve todo como estaba entonces, y no se publica hasta que pulses Guardar.</p>
      {sucio && <p className="aviso-panel">Tienes cambios sin guardar. Guárdalos o descártalos antes de recuperar una versión.</p>}
      {error && (
        <p role="alert" className="rojo">
          {error}
        </p>
      )}
      {!l && !error && <p role="status">Buscando versiones…</p>}
      {l && !l.length && <p className="vacio">Todavía no hay versiones anteriores.</p>}
      <ul>
        {l?.map((v) => (
          <li key={v.version} className="fila version">
            <div>
              <strong>{v.guardado ? cuando(v.guardado.cuando) : `Versión ${v.version}`}</strong>
              <p>
                {v.guardado && `Guardó ${v.guardado.por}. `}
                {v.cambios.length ? `Después se cambió: ${v.cambios.join(", ")}.` : "Después no cambió nada."}
              </p>
            </div>
            <button type="button" className="enlace" disabled={sucio || trayendo} onClick={() => void traer(v.version)} aria-label={`Recuperar la versión ${v.version}`}>
              Recuperar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
