import { euros, fechaLarga, ofertasVigentes, type Contenido } from "@/lib/contenido";
import { Foto } from "./Foto";

const PASES = [
  ["Entrantes", "entrantes"],
  ["Primeros", "primeros"],
  ["Segundos", "segundos"],
  ["Postres", "postres"],
] as const;

/** Menú del día y ofertas: lo que cambia. Se edita en /panel. */
export function Pizarra({ c, hoy }: { c: Contenido; hoy: string }) {
  const { menu } = c;
  const ofertas = ofertasVigentes(c, hoy);
  if (!menu.activo && !ofertas.length) return null;
  const deHoy = menu.fecha === hoy && PASES.some(([, k]) => menu[k].length);
  return (
    <section className="pizarra" id="pizarra" aria-labelledby="t-pizarra">
      <div className="pizarra-in">
        <h2 id="t-pizarra">La pizarra</h2>
        <div className={`pizarra-cols ${menu.activo && ofertas.length ? "dos" : ""}`}>
          {menu.activo && (
            <div className="menu-dia">
              <h3>
                Menú del día <b>{euros(menu.precio)}</b>
              </h3>
              {deHoy ? (
                <>
                  <p className="dia">{fechaLarga(menu.fecha)}</p>
                  <div className="pases">
                    {PASES.filter(([, k]) => menu[k].length).map(([t, k]) => (
                      <div key={k}>
                        <h4>{t}</h4>
                        <ul>
                          {menu[k].map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {menu.nota && <p>{menu.nota}</p>}
                </>
              ) : (
                <p className="dia">De martes a viernes. Los platos cambian cada día: pregúntanos por los de hoy.</p>
              )}
            </div>
          )}
          {ofertas.length > 0 && (
            <ul className="ofertas">
              {ofertas.map((o) => (
                <li key={o.id}>
                  <Foto id={o.foto} alt={o.titulo} sizes="(max-width: 700px) 34vw, 180px" />
                  <div>
                    <h3>
                      {o.titulo} {o.precio && <b>{euros(o.precio)}</b>}
                    </h3>
                    {o.texto && <p>{o.texto}</p>}
                    {o.hasta && <p className="dia">Hasta el {fechaLarga(o.hasta)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
