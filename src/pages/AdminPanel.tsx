import { useEffect, useState } from "react";
import type { Campaign, DonationReceipt, EscrowState, Milestone, Organization } from "../types/contracts";
import type { EstadoEvidencia, Evidencia, Solicitud } from "../types/portal";
import { portalApi } from "../services/portalClient";
import type { Sesion } from "../services/portalClient";
import { publishSelloRenova } from "../blockchain/sello";
import { Donacion } from "./Donacion";
import { Transparencia } from "./Transparencia";

type SeccionAdmin = "resumen" | "organizaciones" | "propuestas" | "facturas" | "donaciones";
type Wallet = { address: string | null; error: string | null; connect: () => void; connectDemo: () => void; connected: boolean };

const MODULOS = [
  { key: "portafolio", label: "Portafolio y marketing digital" },
  { key: "formulacion", label: "Formulación de proyectos" },
  { key: "tableroFinanciero", label: "Tablero financiero" },
] as const;

const cop = (n: number) => "$" + n.toLocaleString("es-CO") + " COP";
const abierta = (s: Solicitud) => s.estado === "abierta" || s.estado === "con_evidencia";
const ESTADO_EVD: Record<EstadoEvidencia, string> = { pendiente: "Pendiente", aprobada: "Aprobado", rechazada: "Rechazado" };

const OTRAS_ORGS = [
  { id: "ORG-0002", alias: "Colectivo Manglar Vivo", zona: "Puerto Colombia · Restauración", porcentaje: 66, estado: "Medio aprobada (2/3 módulos)", detalle: "Falta validar tablero financiero." },
  { id: "ORG-0003", alias: "Mujeres Huerta Caribe", zona: "Soledad · Compostaje y huertas", porcentaje: 100, estado: "Aprobada al 100% · Sello Renova", detalle: "Campaña publicada: Huerta comunitaria ($800.000 COP)." },
  { id: "ORG-0004", alias: "EcoJóvenes Atlántico", zona: "Barranquilla · Educación ambiental", porcentaje: 100, estado: "Aprobada al 100% · En ejecución", detalle: "Recaudado $1.100.000 de $1.500.000 COP · Hito 1 aprobado." },
];

function estadoProgreso(completos: number, selloEmitido: boolean) {
  if (selloEmitido) return { pct: 100, texto: "Aprobada al 100% · Sello Renova" };
  if (completos === 3) return { pct: 85, texto: "3/3 módulos · Lista para Sello Renova" };
  if (completos >= 1) return { pct: Math.round((completos / 3) * 75), texto: `Medio aprobada (${completos}/3 módulos)` };
  return { pct: 10, texto: "En revisión inicial (0/3 módulos)" };
}

export function AdminPanel({
  sesion, org, setOrg, campaign, published, escrow, setEscrow, milestones, setMilestones, receipts, setReceipts, wallet,
}: {
  sesion: Sesion; org: Organization; setOrg: (o: Organization) => void;
  campaign: Campaign | null; published: boolean;
  escrow: EscrowState; setEscrow: (e: EscrowState) => void;
  milestones: Milestone[]; setMilestones: (m: Milestone[]) => void;
  receipts: DonationReceipt[]; setReceipts: (r: DonationReceipt[]) => void;
  wallet: Wallet;
}) {
  const [sec, setSec] = useState<SeccionAdmin>("resumen");
  const [subDonacion, setSubDonacion] = useState<"donar" | "transparencia">("donar");
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [comprobantes, setComprobantes] = useState<Evidencia[]>([]);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [estadoSello, setEstadoSello] = useState("");
  const [enviandoSello, setEnviandoSello] = useState(false);

  const cargar = () => portalApi.listarSolicitudes(sesion).then((rows) => {
    setLista(rows);
    if (!seleccion) {
      const primera = rows.find(abierta);
      if (primera) setSeleccion(primera.id);
    }
  }).catch((e: Error) => setError(e.message));

  useEffect(() => { void cargar(); }, []);
  useEffect(() => {
    if (!seleccion) return;
    portalApi.listarEvidencias(sesion, seleccion).then(setComprobantes).catch((e: Error) => setError(e.message));
  }, [seleccion]);

  async function accion(fn: () => Promise<unknown>) {
    setError("");
    try { await fn(); await cargar(); } catch (e) { setError((e as Error).message); }
  }

  async function decidirComprobante(c: Evidencia, decision: EstadoEvidencia) {
    setError("");
    try {
      await portalApi.decidir(sesion, c.id, decision, notas[c.id] ?? "");
      setComprobantes(await portalApi.listarEvidencias(sesion, c.solicitudId));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const otorgarSello = async () => {
    const credentialId = "SR-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const esDemo = !wallet.connected || (wallet.address ?? "").startsWith("GDEMO");
    if (esDemo) {
      setOrg({ ...org, sello: { issued: true, credentialId, txHash: "simulado" } });
      setEstadoSello("Sello Renova otorgado en modo demostración.");
      return;
    }
    setEnviandoSello(true);
    setEstadoSello("Firma la transacción en tu wallet…");
    try {
      const { txHash } = await publishSelloRenova({ foundationAddress: wallet.address!, orgId: org.id, credentialId });
      setOrg({ ...org, sello: { issued: true, credentialId, txHash } });
      setEstadoSello("Sello Renova registrado en Stellar Testnet.");
    } catch (e) {
      setEstadoSello("Error al registrar sello: " + (e instanceof Error ? e.message : "desconocido"));
    } finally {
      setEnviandoSello(false);
    }
  };

  const completos = Object.values(org.modulesDone).filter(Boolean).length;
  const progreso = estadoProgreso(completos, org.sello.issued);
  const propuestas = lista.filter((s) => s.estado === "pendiente");
  const activas = lista.filter(abierta);
  const conEvidencia = lista.filter((s) => s.estado === "con_evidencia");
  const seleccionada = lista.find((s) => s.id === seleccion) ?? null;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Navegación de la fundación">
        <div className="admin-brand">
          <strong>Panel Fundación</strong>
          <small>Reciclando Sonrisas · RENOVA</small>
        </div>
        <nav className="admin-nav">
          {([
            ["resumen", "Resumen"],
            ["organizaciones", "Organizaciones"],
            ["propuestas", `Propuestas (${propuestas.length})`],
            ["facturas", `Facturas e IA (${conEvidencia.length})`],
            ["donaciones", "Donar y Transparencia"],
          ] as [SeccionAdmin, string][]).map(([id, label]) => (
            <button key={id} type="button" className={"admin-nav-btn " + (sec === id ? "on" : "")} onClick={() => setSec(id)}>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="admin-main">
        {error && <p className="aviso-error" role="alert">{error}</p>}

        {sec === "resumen" && (
          <>
            <header className="admin-head">
              <h2>Resumen de la fundación</h2>
              <p>Vista general de organizaciones, propuestas, facturas y fondos en escrow.</p>
            </header>

            <div className="admin-kpis">
              <button type="button" className="admin-kpi" onClick={() => setSec("organizaciones")}>
                <div className="admin-kpi-top"><span className="admin-kpi-ico">🏛️</span><span className="admin-kpi-tag">Activas</span></div>
                <strong>{1 + OTRAS_ORGS.length}</strong>
                <span>Organizaciones</span>
              </button>
              <button type="button" className="admin-kpi" onClick={() => setSec("propuestas")}>
                <div className="admin-kpi-top"><span className="admin-kpi-ico">📝</span><span className="admin-kpi-tag">Revisión</span></div>
                <strong>{propuestas.length}</strong>
                <span>Propuestas pendientes</span>
              </button>
              <button type="button" className="admin-kpi" onClick={() => setSec("facturas")}>
                <div className="admin-kpi-top"><span className="admin-kpi-ico">🧾</span><span className="admin-kpi-tag">IA</span></div>
                <strong>{conEvidencia.length}</strong>
                <span>Facturas por revisar</span>
              </button>
              <button type="button" className="admin-kpi" onClick={() => setSec("donaciones")}>
                <div className="admin-kpi-top"><span className="admin-kpi-ico">🔒</span><span className="admin-kpi-tag">Testnet</span></div>
                <strong>${escrow.fundedCOP.toLocaleString("es-CO")}</strong>
                <span>En escrow (COP)</span>
              </button>
            </div>

            <div className="dos-col">
              <section className="admin-card">
                <h3>Actividad reciente</h3>
                <ul className="admin-act-lista">
                  <li className="admin-act-item">
                    <div>
                      <strong>{org.alias}</strong>
                      <small>{progreso.texto}</small>
                    </div>
                    <span className="badge">{progreso.pct}%</span>
                  </li>
                  {activas.slice(0, 3).map((a) => (
                    <li key={a.id} className="admin-act-item">
                      <div>
                        <strong>{a.titulo}</strong>
                        <small>{a.categoria} · {cop(a.montoCOP)}</small>
                      </div>
                      <span className="badge">{a.hito}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="admin-card">
                <h3>Pendientes de hoy</h3>
                <ul className="admin-act-lista">
                  <li className="admin-act-item">
                    <div>
                      <strong>Validar módulos de {org.alias}</strong>
                      <small>{completos}/3 completados</small>
                    </div>
                    <button type="button" className="secundario" style={{ marginTop: 0 }} onClick={() => setSec("organizaciones")}>Revisar</button>
                  </li>
                  <li className="admin-act-item">
                    <div>
                      <strong>Propuestas por aprobar</strong>
                      <small>{propuestas.length} esperando decisión</small>
                    </div>
                    <button type="button" className="secundario" style={{ marginTop: 0 }} onClick={() => setSec("propuestas")}>Abrir</button>
                  </li>
                  <li className="admin-act-item">
                    <div>
                      <strong>Comprobantes de proyectos</strong>
                      <small>{activas.length} proyectos abiertos</small>
                    </div>
                    <button type="button" className="secundario" style={{ marginTop: 0 }} onClick={() => setSec("facturas")}>Auditar</button>
                  </li>
                </ul>
              </section>
            </div>
          </>
        )}

        {sec === "organizaciones" && (
          <>
            <header className="admin-head">
              <h2>Organizaciones</h2>
              <p>Estado de aprobación, progreso de módulos y habilitación del Sello Renova.</p>
            </header>

            <article className="admin-card">
              <div className="feed-head">
                <div>
                  <strong style={{ fontSize: 18, color: "var(--verde-oscuro)" }}>{org.alias}</strong>
                  <div className="muted">ID {org.id} · Organización activa</div>
                </div>
                <span className="badge">{progreso.texto}</span>
              </div>

              <div className="org-progreso-wrap">
                <div className="org-progreso-head">
                  <span>Progreso de habilitación</span>
                  <span>{progreso.pct}%</span>
                </div>
                <div className="org-progreso-bar" role="progressbar" aria-valuenow={progreso.pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="org-progreso-fill" style={{ width: `${progreso.pct}%` }} />
                </div>
              </div>

              <div className="feed-modulos" style={{ marginTop: 14 }}>
                {MODULOS.map((m) => (
                  <div key={m.key} className="feed-modulo">
                    <label className="check" style={{ padding: 0 }}>
                      <input
                        type="checkbox"
                        checked={org.modulesDone[m.key]}
                        onChange={(e) => setOrg({ ...org, modulesDone: { ...org.modulesDone, [m.key]: e.target.checked } })}
                      />
                      <span>{m.label}</span>
                    </label>
                    <small className="muted">{org.moduleEvidence?.[m.key] || "Sin entregable registrado."}</small>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                {!org.sello.issued ? (
                  <button type="button" className="primary" style={{ marginTop: 0 }} disabled={completos < 3 || enviandoSello} onClick={() => void otorgarSello()}>
                    Habilitar organización (Sello Renova)
                  </button>
                ) : (
                  <span className="aviso-ok">✔ Sello Renova emitido ({org.sello.credentialId})</span>
                )}
                {campaign && published && (
                  <button type="button" className="secundario" style={{ marginTop: 0 }} onClick={() => setSec("donaciones")}>
                    Ver campaña y donar por hito
                  </button>
                )}
              </div>
              {estadoSello && <p className="muted">{estadoSello}</p>}

              {campaign && (
                <div className="feed-bloque" style={{ marginTop: 12 }}>
                  <strong>Campaña publicada (solo lectura): {campaign.title}</strong>
                  <p className="muted" style={{ margin: "4px 0 0" }}>{campaign.description} · Meta {cop(campaign.goalCOP)}</p>
                </div>
              )}
            </article>

            {OTRAS_ORGS.map((o) => (
              <article key={o.id} className="admin-card">
                <div className="feed-head">
                  <div>
                    <strong style={{ fontSize: 17, color: "var(--verde-oscuro)" }}>{o.alias}</strong>
                    <div className="muted">{o.zona}</div>
                  </div>
                  <span className="badge">{o.estado}</span>
                </div>
                <div className="org-progreso-wrap">
                  <div className="org-progreso-head">
                    <span>Progreso</span>
                    <span>{o.porcentaje}%</span>
                  </div>
                  <div className="org-progreso-bar">
                    <div className="org-progreso-fill" style={{ width: `${o.porcentaje}%` }} />
                  </div>
                </div>
                <p className="muted" style={{ margin: "10px 0 0" }}>{o.detalle}</p>
              </article>
            ))}
          </>
        )}

        {sec === "propuestas" && (
          <>
            <header className="admin-head">
              <h2>Propuestas de campañas</h2>
              <p>Revisa, aprueba o rechaza las solicitudes enviadas por usuarios y organizaciones.</p>
            </header>
            <section className="admin-card">
              {propuestas.length === 0 && <p className="muted">No hay propuestas pendientes por aprobar.</p>}
              <ul className="comprobantes">
                {propuestas.map((p) => (
                  <li key={p.id} className="comprobante">
                    <div className="comprobante-head">
                      <strong>{p.titulo}</strong>
                      <span className="badge alerta">Pendiente de aprobación</span>
                    </div>
                    <p className="muted">{p.categoria} · {p.hito} · {cop(p.montoCOP)} · límite {p.fechaLimite} · por {p.creadaPor}</p>
                    <p>{p.descripcion}</p>
                    {p.revisionIA && (
                      <div className="resumen-ia">
                        <span className="badge">IA: {p.revisionIA.verdict} · {p.revisionIA.score}/100</span>
                        <ul>{p.revisionIA.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
                      </div>
                    )}
                    <div className="decision">
                      <input placeholder="Nota para el usuario (si rechazas)" value={notas[p.id] ?? ""} onChange={(e) => setNotas({ ...notas, [p.id]: e.target.value })} />
                      <button className="cta" onClick={() => void accion(() => portalApi.aprobarSolicitud(sesion, p.id))}>Aprobar proyecto</button>
                      <button className="cta secundario" onClick={() => void accion(() => portalApi.rechazarSolicitud(sesion, p.id, notas[p.id] ?? ""))}>Rechazar</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {sec === "facturas" && (
          <>
            <header className="admin-head">
              <h2>Facturas y comprobantes (Revisión con IA)</h2>
              <p>Selecciona un proyecto aprobado para auditar las facturas enviadas y autorizar desembolsos.</p>
            </header>
            <div className="dos-col">
              <section className="admin-card">
                <h3>Proyectos aprobados</h3>
                <ul className="solicitudes">
                  {activas.map((s) => (
                    <li key={s.id}>
                      <button className={"solicitud " + (seleccion === s.id ? "on" : "")} onClick={() => setSeleccion(s.id)}>
                        <strong>{s.titulo}</strong>
                        <span className="muted">{s.categoria} · {s.hito} · {cop(s.montoCOP)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="admin-card">
                {!seleccionada ? <p className="muted">Elige un proyecto para revisar sus facturas.</p> : (
                  <>
                    <h3>{seleccionada.titulo}</h3>
                    {comprobantes.length === 0 && <p className="muted">Aún no hay comprobantes cargados en este proyecto.</p>}
                    <ul className="comprobantes">
                      {comprobantes.map((c) => (
                        <li key={c.id} className="comprobante">
                          <div className="comprobante-head">
                            <strong>{c.proveedor}</strong>
                            <span className={"badge " + (c.estado === "rechazada" ? "alerta" : "")}>{ESTADO_EVD[c.estado]}</span>
                          </div>
                          <dl className="datos">
                            <dt>NIT</dt><dd>{c.nit || "—"}</dd>
                            <dt>Fecha</dt><dd>{c.fecha}</dd>
                            <dt>Concepto</dt><dd>{c.concepto}</dd>
                            <dt>Total</dt><dd>{cop(c.totalCOP)}</dd>
                            <dt>Huella</dt><dd className="hash">{c.hashArchivo ? c.hashArchivo.slice(0, 16) + "…" : "Sin archivo"}</dd>
                            {c.archivoUrl && (
                              <>
                                <dt>Archivo</dt>
                                <dd><a href={c.archivoUrl} target="_blank" rel="noreferrer">📎 Ver foto / factura adjunta</a></dd>
                              </>
                            )}
                          </dl>
                          <div className="resumen-ia">
                            <span className="badge">IA: {c.revisionIA.verdict} · {c.revisionIA.score}/100</span>
                            <ul>{c.revisionIA.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
                          </div>
                          {c.estado === "pendiente" && (
                            <div className="decision">
                              <input placeholder="Nota (opcional)" value={notas[c.id] ?? ""} onChange={(e) => setNotas({ ...notas, [c.id]: e.target.value })} />
                              <button className="cta" onClick={() => void decidirComprobante(c, "aprobada")}>Aprobar desembolso</button>
                              <button className="cta secundario" onClick={() => void decidirComprobante(c, "rechazada")}>Rechazar</button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            </div>
          </>
        )}

        {sec === "donaciones" && (
          <>
            <header className="admin-head">
              <h2>Donaciones por hito y Transparencia</h2>
              <p>Cofinancia campañas activas, libera hitos aprobados y consulta el registro público.</p>
            </header>
            <div className="feed-filtros">
              <button type="button" className={"tab " + (subDonacion === "donar" ? "on" : "")} onClick={() => setSubDonacion("donar")}>
                Donar / Gestionar hitos
              </button>
              <button type="button" className={"tab " + (subDonacion === "transparencia" ? "on" : "")} onClick={() => setSubDonacion("transparencia")}>
                Transparencia
              </button>
            </div>
            {subDonacion === "donar" && campaign && (
              <Donacion
                campaign={campaign}
                milestones={milestones}
                setMilestones={setMilestones}
                escrow={escrow}
                setEscrow={setEscrow}
                receipts={receipts}
                setReceipts={setReceipts}
                wallet={wallet}
                esFundacion
                onNext={() => setSubDonacion("transparencia")}
              />
            )}
            {subDonacion === "transparencia" && campaign && (
              <Transparencia campaign={campaign} escrow={escrow} milestones={milestones} receipts={receipts} org={org} publicada={published} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
