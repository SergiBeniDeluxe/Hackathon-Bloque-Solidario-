import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Evidencia, EstadoEvidencia, EstadoSolicitud, HitoId, RevisionIA, Rol, Solicitud } from "../types/portal";
import { portalApi } from "../services/portalClient";
import type { Sesion } from "../services/portalClient";
import type { Vista } from "../components/Layout";
import type { Organization } from "../types/contracts";
import manglarImg from "../assets/fotos/manglar.jpg";

const CATEGORIAS = ["Reciclaje", "Educación ambiental", "Manglares y biodiversidad", "Huertas y compostaje", "Agua y energía", "Otro proyecto verde"];
const ESTADO_SOL: Record<EstadoSolicitud, string> = {
  pendiente: "Pendiente de aprobación",
  abierta: "Abierta a comprobantes",
  con_evidencia: "Con comprobantes por revisar",
  rechazada: "No aprobada",
};
const ESTADO_EVD: Record<EstadoEvidencia, string> = { pendiente: "Pendiente de revisión", aprobada: "Aprobado", rechazada: "Rechazado" };
const cop = (n: number) => "$" + n.toLocaleString("es-CO") + " COP";
const abierta = (s: Solicitud) => s.estado === "abierta" || s.estado === "con_evidencia";

async function sha256Archivo(archivo: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await archivo.arrayBuffer());
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function RevisionIAView({ r }: { r: RevisionIA }) {
  return (
    <div className="resumen-ia">
      <span className="badge">IA: {r.verdict} · {r.score}/100</span>
      <ul>{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

function ListaSolicitudes({ lista, seleccion, onSelect }: {
  lista: Solicitud[]; seleccion: string | null; onSelect: (id: string) => void;
}) {
  if (lista.length === 0) return <p className="muted">No hay solicitudes en esta lista.</p>;
  return (
    <ul className="solicitudes">
      {lista.map((s) => (
        <li key={s.id}>
          <button className={"solicitud " + (seleccion === s.id ? "on" : "")} onClick={() => onSelect(s.id)}>
            <strong>{s.titulo}</strong>
            <span className="muted">{s.categoria} · {s.hito} · {cop(s.montoCOP)} · límite {s.fechaLimite}</span>
            <span className={"badge " + (abierta(s) ? "" : "alerta")}>{ESTADO_SOL[s.estado]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function FormSolicitud({ sesion, esPropuesta, onCreada }: { sesion: Sesion; esPropuesta: boolean; onCreada: () => void }) {
  const vacio = { titulo: "", categoria: CATEGORIAS[0], hito: "M1" as HitoId, montoCOP: "", fechaLimite: "", descripcion: "" };
  const [f, setF] = useState(vacio);
  const [filtro, setFiltro] = useState<"todas" | "con_evidencia">("todas");
  const [error, setError] = useState("");

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setError("");
    try {
      await portalApi.crearSolicitud(sesion, {
        titulo: f.titulo, categoria: f.categoria, hito: f.hito,
        montoCOP: Number(f.montoCOP), fechaLimite: f.fechaLimite, descripcion: f.descripcion,
      });
      setF(vacio);
      onCreada();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <form className="form-nueva" onSubmit={enviar}>
      {error && <p className="aviso-error" role="alert">{error}</p>}
      <label className="campo">Título<input required value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></label>
      <div className="grid-2">
        <label className="campo">Categoría
          <select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>
            {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="campo">Hito
          <select value={f.hito} onChange={(e) => setF({ ...f, hito: e.target.value as HitoId })}>
            <option value="M1">M1</option><option value="M2">M2</option><option value="M3">M3</option>
          </select>
        </label>
        <label className="campo">Monto (COP)<input required type="number" min={1} value={f.montoCOP} onChange={(e) => setF({ ...f, montoCOP: e.target.value })} /></label>
        <label className="campo">Fecha límite<input required type="date" value={f.fechaLimite} onChange={(e) => setF({ ...f, fechaLimite: e.target.value })} /></label>
      </div>
      <label className="campo">
        {esPropuesta ? "Describe el proyecto: problema, actividad y beneficiarios (mínimo 40 caracteres)" : "Descripción"}
        <textarea required={esPropuesta} rows={3} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} />
      </label>
      <button className="cta" type="submit">{esPropuesta ? "Enviar propuesta" : "Publicar solicitud"}</button>
    </form>
  );
}

function VistaFundacion({ sesion }: { sesion: Sesion }) {
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [comprobantes, setComprobantes] = useState<Evidencia[]>([]);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [filtro, setFiltro] = useState<"todas" | "con_evidencia">("todas");
  const [error, setError] = useState("");

  const cargar = () => portalApi.listarSolicitudes(sesion).then(setLista).catch((e: Error) => setError(e.message));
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

  const propuestas = lista.filter((s) => s.estado === "pendiente");
  const activas = lista.filter(abierta);
  const conEvidencia = lista.filter((s) => s.estado === "con_evidencia");
  const visibles = filtro === "con_evidencia" ? conEvidencia : activas;
  const seleccionada = lista.find((s) => s.id === seleccion) ?? null;
  const porRevisar = comprobantes.filter((c) => c.estado === "pendiente").length;

  const irASeccion = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="portal-vista">
      <div className="portal-cifras">
        <button type="button" className="cifra cifra-btn" onClick={() => irASeccion("sec-propuestas")}>
          <strong>{propuestas.length}</strong>
          <span>propuestas por aprobar</span>
        </button>
        <button type="button" className={"cifra cifra-btn " + (filtro === "todas" ? "activa" : "")} onClick={() => { setFiltro("todas"); irASeccion("sec-proyectos"); }}>
          <strong>{activas.length}</strong>
          <span>solicitudes activas</span>
        </button>
        <button type="button" className={"cifra cifra-btn " + (filtro === "con_evidencia" ? "activa" : "")} onClick={() => { setFiltro("con_evidencia"); if (conEvidencia[0]) setSeleccion(conEvidencia[0].id); irASeccion("sec-proyectos"); }}>
          <strong>{conEvidencia.length}</strong>
          <span>con comprobantes</span>
        </button>
      </div>
      {error && <p className="aviso-error" role="alert">{error}</p>}

      <div id="sec-propuestas" className="card">
        <h3>Propuestas de usuarios por aprobar</h3>
        {propuestas.length === 0 && <p className="muted">No hay propuestas pendientes.</p>}
        <ul className="comprobantes">
          {propuestas.map((p) => (
            <li key={p.id} className="comprobante">
              <div className="comprobante-head">
                <strong>{p.titulo}</strong>
                <span className="badge alerta">{ESTADO_SOL.pendiente}</span>
              </div>
              <p className="muted">{p.categoria} · {p.hito} · {cop(p.montoCOP)} · límite {p.fechaLimite} · propuesta por {p.creadaPor}</p>
              <p>{p.descripcion}</p>
              {p.revisionIA && <RevisionIAView r={p.revisionIA} />}
              <div className="decision">
                <input placeholder="Nota para el usuario (si rechazas)" value={notas[p.id] ?? ""} onChange={(e) => setNotas({ ...notas, [p.id]: e.target.value })} />
                <button className="cta" onClick={() => void accion(() => portalApi.aprobarSolicitud(sesion, p.id))}>Aprobar proyecto</button>
                <button className="cta secundario" onClick={() => void accion(() => portalApi.rechazarSolicitud(sesion, p.id, notas[p.id] ?? ""))}>Rechazar</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div id="sec-proyectos" className="dos-col">
        <div className="card">
          <div className="portal-cabecera">
            <h3>{filtro === "con_evidencia" ? "Proyectos con comprobantes" : "Proyectos aprobados (revisar facturas)"}</h3>
            {filtro === "con_evidencia" && (
              <button type="button" className="secundario" onClick={() => setFiltro("todas")}>Ver todos</button>
            )}
          </div>
          <ListaSolicitudes lista={visibles} seleccion={seleccion} onSelect={setSeleccion} />
        </div>

        <div className="card">
          {!seleccionada && <p className="muted">Elige una solicitud para revisar sus comprobantes.</p>}
          {seleccionada && (
            <>
              <h3>{seleccionada.titulo}</h3>
              <p className="muted">{seleccionada.categoria} · {seleccionada.hito} · {cop(seleccionada.montoCOP)} · {porRevisar} comprobantes por revisar</p>
              {comprobantes.length === 0 && <p className="muted">Aún no hay comprobantes para esta solicitud.</p>}
              <ul className="comprobantes">
                {comprobantes.map((c) => (
                  <li key={c.id} className="comprobante">
                    <div className="comprobante-head">
                      <strong>{c.proveedor}</strong>
                      <span className={"badge " + (c.estado === "pendiente" ? "" : c.estado === "rechazada" ? "alerta" : "")}>{ESTADO_EVD[c.estado]}</span>
                    </div>
                    <dl className="datos">
                      <dt>NIT</dt><dd>{c.nit || "—"}</dd>
                      <dt>Fecha</dt><dd>{c.fecha}</dd>
                      <dt>Concepto</dt><dd>{c.concepto}</dd>
                      <dt>Total</dt><dd>{cop(c.totalCOP)}</dd>
                      <dt>Huella del archivo</dt><dd className="hash">{c.hashArchivo ? c.hashArchivo.slice(0, 16) + "…" : "Sin archivo"}</dd>
                    </dl>
                    <p className="muted">{c.descripcion}</p>
                    <RevisionIAView r={c.revisionIA} />
                    {c.notaFundacion && <p className="muted">Nota de la fundación: {c.notaFundacion}</p>}
                    {c.estado === "pendiente" && (
                      <div className="decision">
                        <input placeholder="Nota para el usuario (opcional)" value={notas[c.id] ?? ""} onChange={(e) => setNotas({ ...notas, [c.id]: e.target.value })} />
                        <button className="cta" onClick={() => void decidirComprobante(c, "aprobada")}>Aprobar desembolso</button>
                        <button className="cta secundario" onClick={() => void decidirComprobante(c, "rechazada")}>Rechazar</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function VistaUsuario({ sesion, org, setOrg }: { sesion: Sesion; org: Organization; setOrg: (o: Organization) => void }) {
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [misComprobantes, setMisComprobantes] = useState<Evidencia[]>([]);
  const [proponiendo, setProponiendo] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [avisoModulos, setAvisoModulos] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({ proveedor: "", nit: "", fecha: "", concepto: "", totalCOP: "", descripcion: "" });
  const [archivo, setArchivo] = useState<File | null>(null);
  const [ev, setEv] = useState({
    portafolio: org.moduleEvidence?.portafolio ?? "",
    formulacion: org.moduleEvidence?.formulacion ?? "",
    tableroFinanciero: org.moduleEvidence?.tableroFinanciero ?? "",
  });

  const guardarModulos = (e: FormEvent) => {
    e.preventDefault();
    setOrg({ ...org, moduleEvidence: ev });
    setAvisoModulos("Entregables guardados para revisión de la fundación en 1. Fortalecimiento.");
  };

  const cargar = () => portalApi.listarSolicitudes(sesion).then(setLista).catch((e: Error) => setError(e.message));
  useEffect(() => { void cargar(); }, []);
  useEffect(() => {
    if (!seleccion) return;
    portalApi.listarEvidencias(sesion, seleccion).then(setMisComprobantes).catch((e: Error) => setError(e.message));
  }, [seleccion]);

  const abiertas = lista.filter(abierta);
  const mias = lista.filter((s) => s.origen === "usuario" && s.creadaPor === sesion.usuario);
  const seleccionada = abiertas.find((s) => s.id === seleccion) ?? null;

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    if (!seleccion) return;
    setError("");
    setAviso("");
    setEnviando(true);
    try {
      const hashArchivo = archivo ? await sha256Archivo(archivo) : null;
      const subido = archivo ? await portalApi.subirArchivo(sesion, archivo) : null;
      await portalApi.enviarEvidencia(sesion, seleccion, {
        ...form,
        totalCOP: Number(form.totalCOP),
        hashArchivo,
        archivoUrl: subido?.url ?? null,
      });
      setForm({ proveedor: "", nit: "", fecha: "", concepto: "", totalCOP: "", descripcion: "" });
      setArchivo(null);
      setMisComprobantes(await portalApi.listarEvidencias(sesion, seleccion));
      setAviso("Comprobante y archivo guardados. La IA hizo una revisión preliminar; la fundación decide el desembolso.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="portal-vista">
      {error && <p className="aviso-error" role="alert">{error}</p>}

      <div className="card">
        <h3>Proyectos abiertos para donación</h3>
        <p className="muted">Proyectos verdes aprobados por la fundación. Elige uno para enviar tus comprobantes de gasto.</p>
        <ListaSolicitudes lista={abiertas} seleccion={seleccion} onSelect={(id) => { setSeleccion(id); setAviso(""); }} />
      </div>

      <div className="dos-col">
        <div className="card">
          <h3>Mis propuestas</h3>
          {mias.length === 0 && <p className="muted">Aún no has propuesto un proyecto.</p>}
          <ul className="comprobantes">
            {mias.map((p) => (
              <li key={p.id} className="comprobante">
                <div className="comprobante-head">
                  <strong>{p.titulo}</strong>
                  <span className={"badge " + (p.estado === "rechazada" ? "alerta" : "")}>{ESTADO_SOL[p.estado]}</span>
                </div>
                {p.notaFundacion && <p>Nota de la fundación: {p.notaFundacion}</p>}
                {p.revisionIA && <RevisionIAView r={p.revisionIA} />}
              </li>
            ))}
          </ul>
          <button className="cta secundario" onClick={() => setProponiendo(!proponiendo)}>
            {proponiendo ? "Cerrar formulario" : "Proponer un proyecto verde"}
          </button>
          {proponiendo && <FormSolicitud sesion={sesion} esPropuesta onCreada={() => { setProponiendo(false); void cargar(); }} />}

          <form className="form-nueva" onSubmit={guardarModulos}>
            <h4>Entregables de fortalecimiento (Sello Renova)</h4>
            <p className="muted">Envía tus 3 evidencias para que la fundación las valide.</p>
            <label className="campo">
              Portafolio y marketing digital ({org.modulesDone.portafolio ? "✔ Validado" : "Pendiente"})
              <input value={ev.portafolio} onChange={(e) => setEv({ ...ev, portafolio: e.target.value })} placeholder="Enlace o resumen de tu portafolio" />
            </label>
            <label className="campo">
              Formulación de proyectos ({org.modulesDone.formulacion ? "✔ Validado" : "Pendiente"})
              <input value={ev.formulacion} onChange={(e) => setEv({ ...ev, formulacion: e.target.value })} placeholder="Resumen de tu formulación" />
            </label>
            <label className="campo">
              Tablero financiero ({org.modulesDone.tableroFinanciero ? "✔ Validado" : "Pendiente"})
              <input value={ev.tableroFinanciero} onChange={(e) => setEv({ ...ev, tableroFinanciero: e.target.value })} placeholder="Presupuesto por hitos o enlace" />
            </label>
            <button className="secundario" type="submit">Enviar entregables a revisión</button>
            {avisoModulos && <p className="aviso-ok" role="status">{avisoModulos}</p>}
          </form>
        </div>

        <div className="card">
          {!seleccionada && <p className="muted">Selecciona un proyecto abierto para enviar comprobantes.</p>}
          {seleccionada && (
            <>
              <h3>Enviar comprobante</h3>
              <p className="muted">{seleccionada.titulo} · {cop(seleccionada.montoCOP)}</p>
              <form className="form-nueva" onSubmit={enviar}>
                <div className="grid-2">
                  <label className="campo">Proveedor<input required value={form.proveedor} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} /></label>
                  <label className="campo">NIT del proveedor<input value={form.nit} onChange={(e) => setForm({ ...form, nit: e.target.value })} /></label>
                  <label className="campo">Fecha de la factura<input required type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} /></label>
                  <label className="campo">Total (COP)<input required type="number" min={1} value={form.totalCOP} onChange={(e) => setForm({ ...form, totalCOP: e.target.value })} /></label>
                </div>
                <label className="campo">Concepto del gasto<input required value={form.concepto} onChange={(e) => setForm({ ...form, concepto: e.target.value })} /></label>
                <label className="campo">Describe qué se compró y para qué (sin datos personales)
                  <textarea required rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
                </label>
                <label className="campo">Foto de factura o archivo PDF (opcional, máx. 4 MB)
                  <input type="file" accept="image/*,application/pdf,.xml" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
                </label>
                <p className="muted">El archivo se guarda en la base de datos/almacenamiento y además se registra su huella digital (SHA-256).</p>
                <button className="cta" type="submit" disabled={enviando}>{enviando ? "Guardando…" : "Enviar comprobante"}</button>
              </form>
              {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
              <h4>Mis comprobantes en este proyecto</h4>
              {misComprobantes.length === 0 && <p className="muted">Todavía no has enviado comprobantes aquí.</p>}
              <ul className="comprobantes">
                {misComprobantes.map((c) => (
                  <li key={c.id} className="comprobante">
                    <div className="comprobante-head">
                      <strong>{c.proveedor} · {cop(c.totalCOP)}</strong>
                      <span className={"badge " + (c.estado === "rechazada" ? "alerta" : "")}>{ESTADO_EVD[c.estado]}</span>
                    </div>
                    <p className="muted">{c.concepto} · {c.fecha}</p>
                    {c.archivoUrl && (
                      <p style={{ margin: "6px 0" }}>
                        <a href={c.archivoUrl} target="_blank" rel="noreferrer">📎 Ver foto / archivo adjunto</a>
                      </p>
                    )}
                    {c.notaFundacion && <p>Nota de la fundación: {c.notaFundacion}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// Ingreso y registro con persistencia en base de datos por correo.
export function LoginPage({ onLogin, onCancel }: { onLogin: (s: Sesion) => void; onCancel: () => void }) {
  const [modo, setModo] = useState<"login" | "register">("login");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function entrar(ev: FormEvent) {
    ev.preventDefault();
    setError("");
    if (!correo.includes("@")) return setError("Escribe un correo válido.");
    if (clave.length < 4) return setError("La contraseña debe tener al menos 4 caracteres.");
    setCargando(true);
    try {
      const cuenta = modo === "register"
        ? await portalApi.registrar(correo, nombre, clave)
        : await portalApi.ingresar(correo, clave);
      onLogin({ rol: cuenta.rol, usuario: cuenta.nombre, email: cuenta.email });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="login-escena" aria-label="Inicio de sesión">
      <div className="login-cenefa" aria-hidden="true" />
      <div className="login-grid">
        <div className="login-visual">
          <div className="login-foto-marco">
            <img src={manglarImg} alt="Voluntarios de Reciclando Sonrisas en el manglar" />
            <span className="login-foto-sello">Programa RENOVA · Atlántico</span>
          </div>
        </div>

        <div className="login-columna">
          <aside className="login-info-card">
            <strong>RENOVA · RECICLANDO SONRISAS</strong>
            <p>
              Conecta donantes, organizaciones ambientales y la fundación con hitos verificables en Stellar Testnet
              y revisión de comprobantes asistida por IA.
            </p>
            <small>Tu cuenta y tu avance quedan guardados en la base de datos.</small>
          </aside>

          <div className="login-marco">
            <div className="login-corona" aria-hidden="true" />
            <h2>{modo === "login" ? "INGRESA" : "CREAR CUENTA"}</h2>
            <div className="login-divisor" aria-hidden="true"><span /></div>

            <form onSubmit={(e) => void entrar(e)}>
              {error && <p className="aviso-error" role="alert">{error}</p>}
              {modo === "register" && (
                <label className="login-campo">
                  <span>NOMBRE O ORGANIZACIÓN</span>
                  <input
                    type="text"
                    placeholder="Ej.: Isabela o Grupo Manglar"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </label>
              )}
              <label className="login-campo">
                <span>CORREO</span>
                <input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
              </label>
              <label className="login-campo">
                <span>CONTRASEÑA</span>
                <input
                  type="password"
                  placeholder="Mínimo 4 caracteres"
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                />
              </label>
              <button className="login-btn" type="submit" disabled={cargando}>
                {cargando ? "GUARDANDO…" : modo === "login" ? "INICIAR SESIÓN" : "REGISTRARME"}
              </button>
            </form>
          </div>

          <button
            className="login-volver"
            type="button"
            onClick={() => { setError(""); setModo(modo === "login" ? "register" : "login"); }}
          >
            {modo === "login" ? "¿No tienes cuenta? Crear cuenta" : "¿Ya tienes cuenta? Iniciar sesión"}
          </button>
          <button className="login-volver" type="button" onClick={onCancel}>
            Volver al inicio sin iniciar sesión
          </button>
        </div>
      </div>
    </section>
  );
}

export function Portal({ sesion, org, setOrg, onVista, onPaso }: {
  sesion: Sesion; org: Organization; setOrg: (o: Organization) => void; onVista: (v: Vista) => void; onPaso: (i: number) => void;
}) {
  const esFundacion = sesion.rol === "fundacion";
  return (
    <section className="card portal">
      <div className="portal-resumen">
        <div>
          <span className="badge">{esFundacion ? "Rol: Fundación (Admin)" : "Rol: Usuario"}</span>
          <h2>{esFundacion ? "Panel de la fundación" : "Espacio de usuarios"}</h2>
          <p className="muted">
            {esFundacion
              ? "Aprueba propuestas de campañas, revisa comprobantes con IA y gestiona la liberación de hitos."
              : "Dona a iniciativas protegidas en escrow, propón un proyecto verde o envía comprobantes de gasto."}
          </p>
        </div>
        <div className="portal-accesos">
          {esFundacion ? (
            <>
              <button className="secundario" type="button" onClick={() => onVista("asistente")}>Asistente de IA</button>
              <button className="primary" type="button" onClick={() => { onPaso(0); onVista("recorrido"); }}>Recorrido completo</button>
            </>
          ) : (
            <button className="primary" type="button" onClick={() => { onPaso(3); onVista("recorrido"); }}>Donar y ver transparencia</button>
          )}
        </div>
      </div>
      {esFundacion ? <VistaFundacion sesion={sesion} /> : <VistaUsuario sesion={sesion} org={org} setOrg={setOrg} />}
    </section>
  );
}
