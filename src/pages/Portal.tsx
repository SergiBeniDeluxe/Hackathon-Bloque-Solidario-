import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Evidencia, EstadoEvidencia, EstadoSolicitud, HitoId, RevisionIA, Rol, Solicitud } from "../types/portal";
import { portalApi } from "../services/portalClient";
import type { Sesion } from "../services/portalClient";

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
  const seleccionada = lista.find((s) => s.id === seleccion) ?? null;
  const porRevisar = comprobantes.filter((c) => c.estado === "pendiente").length;

  return (
    <section className="portal-vista">
      <div className="cifras portal-cifras">
        <div className="cifra"><strong>{propuestas.length}</strong><span>propuestas por aprobar</span></div>
        <div className="cifra"><strong>{activas.length}</strong><span>solicitudes activas</span></div>
        <div className="cifra"><strong>{lista.filter((s) => s.estado === "con_evidencia").length}</strong><span>con comprobantes</span></div>
      </div>
      {error && <p className="aviso-error" role="alert">{error}</p>}

      <div className="card">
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

      <div className="dos-col">
        <div className="card">
          <h3>Solicitudes activas</h3>
          <ListaSolicitudes lista={activas} seleccion={seleccion} onSelect={setSeleccion} />
          <h4>Nueva solicitud de la fundación</h4>
          <FormSolicitud sesion={sesion} esPropuesta={false} onCreada={() => void cargar()} />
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

function VistaUsuario({ sesion }: { sesion: Sesion }) {
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [misComprobantes, setMisComprobantes] = useState<Evidencia[]>([]);
  const [proponiendo, setProponiendo] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({ proveedor: "", nit: "", fecha: "", concepto: "", totalCOP: "", descripcion: "" });
  const [archivo, setArchivo] = useState<File | null>(null);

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
      await portalApi.enviarEvidencia(sesion, seleccion, { ...form, totalCOP: Number(form.totalCOP), hashArchivo });
      setForm({ proveedor: "", nit: "", fecha: "", concepto: "", totalCOP: "", descripcion: "" });
      setArchivo(null);
      setMisComprobantes(await portalApi.listarEvidencias(sesion, seleccion));
      setAviso("Comprobante enviado. La IA hizo una revisión preliminar; la fundación decide el desembolso.");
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
                <label className="campo">Factura electrónica o archivo (opcional)
                  <input type="file" accept="image/*,application/pdf,.xml" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
                </label>
                <p className="muted">El archivo no se sube: solo se registra su huella digital (SHA-256) para comprobar que no cambió.</p>
                <button className="cta" type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Enviar comprobante"}</button>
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

function Login({ onLogin }: { onLogin: (s: Sesion) => void }) {
  const [rol, setRol] = useState<Rol>("usuario");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");

  function entrar(ev: FormEvent) {
    ev.preventDefault();
    if (rol === "usuario" && !nombre.trim()) {
      setError("Escribe tu nombre para entrar.");
      return;
    }
    onLogin(rol === "fundacion" ? { rol, usuario: "fundacion" } : { rol, usuario: nombre.trim() });
  }

  return (
    <section className="login">
      <div className="login-texto">
        <span className="kicker">Reciclando Sonrisas · Donaciones protegidas</span>
        <h2>Entra para ver proyectos, comprobantes y desembolsos</h2>
        <p>Cada donación queda en un escrow hasta que hay evidencia. La IA revisa cada factura y propuesta, y la fundación aprueba cada desembolso.</p>
        <ul className="login-beneficios">
          <li><strong>Usuarios:</strong> encuentran proyectos verdes, proponen los suyos y envían comprobantes de gasto.</li>
          <li><strong>Fundación:</strong> revisa propuestas, comprobantes y facturas electrónicas con apoyo de IA.</li>
        </ul>
      </div>
      <form className="card login-form" onSubmit={entrar}>
        <h3>Iniciar sesión</h3>
        <p className="muted">Acceso de demostración: elige tu tipo de cuenta. No pide contraseña.</p>
        <div className="portal-roles">
          <button type="button" className={"rol-btn " + (rol === "usuario" ? "on" : "")} onClick={() => setRol("usuario")}>
            <strong>Usuario</strong>
            <span>Explora proyectos y envía comprobantes</span>
          </button>
          <button type="button" className={"rol-btn " + (rol === "fundacion" ? "on" : "")} onClick={() => setRol("fundacion")}>
            <strong>Fundación</strong>
            <span>Revisa y aprueba propuestas y desembolsos</span>
          </button>
        </div>
        {rol === "usuario" && (
          <label className="campo">Tu nombre
            <input value={nombre} placeholder="Ej: Ana" onChange={(e) => setNombre(e.target.value)} />
          </label>
        )}
        {error && <p className="aviso-error" role="alert">{error}</p>}
        <button className="cta" type="submit">Entrar</button>
      </form>
    </section>
  );
}

export function Portal({ sesion, onLogin }: { sesion: Sesion | null; onLogin: (s: Sesion) => void }) {
  if (!sesion) return <Login onLogin={onLogin} />;
  return (
    <section className="card portal">
      <h2>{sesion.rol === "fundacion" ? "Panel de la fundación" : "Espacio de usuarios"}</h2>
      {sesion.rol === "fundacion" ? <VistaFundacion sesion={sesion} /> : <VistaUsuario sesion={sesion} />}
    </section>
  );
}
