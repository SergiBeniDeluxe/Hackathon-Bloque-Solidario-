import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Evidencia, EstadoEvidencia, HitoId, Rol, Solicitud } from "../types/portal";
import { portalApi } from "../services/portalClient";
import type { Sesion } from "../services/portalClient";

const ESTADO_SOL: Record<Solicitud["estado"], string> = {
  abierta: "Abierta",
  con_evidencia: "Con comprobantes por revisar",
  aprobada: "Aprobada",
};
const ESTADO_EVD: Record<Evidencia["estado"], string> = {
  pendiente: "Pendiente de revisión",
  aprobada: "Aprobado",
  rechazada: "Rechazado",
};
const cop = (n: number) => "$" + n.toLocaleString("es-CO") + " COP";

async function sha256Archivo(archivo: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await archivo.arrayBuffer());
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function ListaSolicitudes({ lista, seleccion, onSelect }: {
  lista: Solicitud[]; seleccion: string | null; onSelect: (id: string) => void;
}) {
  if (lista.length === 0) return <p className="muted">Todavía no hay solicitudes.</p>;
  return (
    <ul className="solicitudes">
      {lista.map((s) => (
        <li key={s.id}>
          <button className={"solicitud " + (seleccion === s.id ? "on" : "")} onClick={() => onSelect(s.id)}>
            <strong>{s.titulo}</strong>
            <span className="muted">{s.hito} · {cop(s.montoCOP)} · límite {s.fechaLimite}</span>
            <span className={"badge " + (s.estado === "aprobada" ? "" : "alerta")}>{ESTADO_SOL[s.estado]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function VistaFundacion({ sesion }: { sesion: Sesion }) {
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [comprobantes, setComprobantes] = useState<Evidencia[]>([]);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [nueva, setNueva] = useState({ titulo: "", hito: "M1" as HitoId, montoCOP: "", fechaLimite: "", descripcion: "" });

  const cargarLista = () => portalApi.listarSolicitudes(sesion).then(setLista).catch((e: Error) => setError(e.message));
  useEffect(() => { void cargarLista(); }, []);
  useEffect(() => {
    if (!seleccion) return;
    portalApi.listarEvidencias(sesion, seleccion).then(setComprobantes).catch((e: Error) => setError(e.message));
  }, [seleccion]);

  async function crear(ev: FormEvent) {
    ev.preventDefault();
    setError("");
    try {
      await portalApi.crearSolicitud(sesion, { ...nueva, montoCOP: Number(nueva.montoCOP) });
      setNueva({ titulo: "", hito: "M1", montoCOP: "", fechaLimite: "", descripcion: "" });
      await cargarLista();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function decidir(ev: Evidencia, decision: EstadoEvidencia) {
    setError("");
    try {
      await portalApi.decidir(sesion, ev.id, decision, notas[ev.id] ?? "");
      setComprobantes(await portalApi.listarEvidencias(sesion, ev.solicitudId));
      await cargarLista();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const pendientes = comprobantes.filter((c) => c.estado === "pendiente").length;
  const seleccionada = lista.find((s) => s.id === seleccion) ?? null;

  return (
    <section className="portal-vista">
      <div className="cifras portal-cifras">
        <div className="cifra"><strong>{lista.length}</strong><span>solicitudes</span></div>
        <div className="cifra"><strong>{lista.filter((s) => s.estado === "con_evidencia").length}</strong><span>con comprobantes</span></div>
        <div className="cifra"><strong>{lista.filter((s) => s.estado === "aprobada").length}</strong><span>aprobadas</span></div>
      </div>
      {error && <p className="aviso-error" role="alert">{error}</p>}

      <div className="dos-col">
        <div className="card">
          <h3>Solicitudes</h3>
          <ListaSolicitudes lista={lista} seleccion={seleccion} onSelect={setSeleccion} />
          <form className="form-nueva" onSubmit={crear}>
            <h4>Nueva solicitud</h4>
            <label className="campo">Título<input required value={nueva.titulo} onChange={(e) => setNueva({ ...nueva, titulo: e.target.value })} /></label>
            <div className="grid-2">
              <label className="campo">Hito
                <select value={nueva.hito} onChange={(e) => setNueva({ ...nueva, hito: e.target.value as HitoId })}>
                  <option value="M1">M1</option><option value="M2">M2</option><option value="M3">M3</option>
                </select>
              </label>
              <label className="campo">Monto (COP)<input required type="number" min={1} value={nueva.montoCOP} onChange={(e) => setNueva({ ...nueva, montoCOP: e.target.value })} /></label>
            </div>
            <label className="campo">Fecha límite<input required type="date" value={nueva.fechaLimite} onChange={(e) => setNueva({ ...nueva, fechaLimite: e.target.value })} /></label>
            <label className="campo">Descripción<textarea rows={2} value={nueva.descripcion} onChange={(e) => setNueva({ ...nueva, descripcion: e.target.value })} /></label>
            <button className="cta" type="submit">Publicar solicitud</button>
          </form>
        </div>

        <div className="card">
          {!seleccionada && <p className="muted">Elige una solicitud para revisar sus comprobantes.</p>}
          {seleccionada && (
            <>
              <h3>{seleccionada.titulo}</h3>
              <p className="muted">{seleccionada.hito} · {cop(seleccionada.montoCOP)} · {ESTADO_SOL[seleccionada.estado]} · {pendientes} por revisar</p>
              {comprobantes.length === 0 && <p className="muted">Aún no hay comprobantes para esta solicitud.</p>}
              <ul className="comprobantes">
                {comprobantes.map((c) => (
                  <li key={c.id} className="comprobante">
                    <div className="comprobante-head">
                      <strong>{c.proveedor}</strong>
                      <span className={"badge " + (c.estado === "aprobada" ? "" : c.estado === "rechazada" ? "alerta" : "")}>{ESTADO_EVD[c.estado]}</span>
                    </div>
                    <dl className="datos">
                      <dt>NIT</dt><dd>{c.nit || "—"}</dd>
                      <dt>Fecha</dt><dd>{c.fecha}</dd>
                      <dt>Concepto</dt><dd>{c.concepto}</dd>
                      <dt>Total</dt><dd>{cop(c.totalCOP)}</dd>
                      <dt>Huella del archivo</dt><dd className="hash">{c.hashArchivo ? c.hashArchivo.slice(0, 16) + "…" : "Sin archivo"}</dd>
                    </dl>
                    <p className="muted">{c.descripcion}</p>
                    <div className="resumen-ia">
                      <span className="badge">IA: {c.revisionIA.verdict} · {c.revisionIA.score}/100</span>
                      <ul>{c.revisionIA.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                    </div>
                    {c.notaFundacion && <p className="muted">Nota de la fundación: {c.notaFundacion}</p>}
                    {c.estado === "pendiente" && (
                      <div className="decision">
                        <input placeholder="Nota para el usuario (opcional)" value={notas[c.id] ?? ""} onChange={(e) => setNotas({ ...notas, [c.id]: e.target.value })} />
                        <button className="cta" onClick={() => void decidir(c, "aprobada")}>Aprobar</button>
                        <button className="cta secundario" onClick={() => void decidir(c, "rechazada")}>Rechazar</button>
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
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({ proveedor: "", nit: "", fecha: "", concepto: "", totalCOP: "", descripcion: "" });
  const [archivo, setArchivo] = useState<File | null>(null);

  useEffect(() => {
    portalApi.listarSolicitudes(sesion).then(setLista).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!seleccion) return;
    portalApi.listarEvidencias(sesion, seleccion).then(setMisComprobantes).catch((e: Error) => setError(e.message));
  }, [seleccion]);

  const seleccionada = lista.find((s) => s.id === seleccion) ?? null;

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
      setLista(await portalApi.listarSolicitudes(sesion));
      setAviso("Comprobante enviado. La IA ya hizo una revisión preliminar; la fundación decide la aprobación final.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="portal-vista">
      {error && <p className="aviso-error" role="alert">{error}</p>}
      <div className="dos-col">
        <div className="card">
          <h3>Solicitudes abiertas</h3>
          <p className="muted">Elige una solicitud para ver su estado y enviar tus comprobantes de gasto.</p>
          <ListaSolicitudes lista={lista} seleccion={seleccion} onSelect={(id) => { setSeleccion(id); setAviso(""); }} />
        </div>

        <div className="card">
          {!seleccionada && <p className="muted">Selecciona una solicitud para empezar.</p>}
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
                <label className="campo">Archivo de la factura (opcional)
                  <input type="file" accept="image/*,application/pdf" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
                </label>
                <p className="muted">El archivo no se sube: solo se registra su huella digital (SHA-256) para comprobar que no cambió.</p>
                <button className="cta" type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Enviar comprobante"}</button>
              </form>
              {aviso && <p className="aviso-ok" role="status">{aviso}</p>}

              <h4>Mis comprobantes en esta solicitud</h4>
              {misComprobantes.length === 0 && <p className="muted">Todavía no has enviado comprobantes aquí.</p>}
              <ul className="comprobantes">
                {misComprobantes.map((c) => (
                  <li key={c.id} className="comprobante">
                    <div className="comprobante-head">
                      <strong>{c.proveedor} · {cop(c.totalCOP)}</strong>
                      <span className={"badge " + (c.estado === "aprobada" ? "" : c.estado === "rechazada" ? "alerta" : "")}>{ESTADO_EVD[c.estado]}</span>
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

export function Portal() {
  const [rol, setRol] = useState<Rol | null>(null);
  const [usuario, setUsuario] = useState("Usuario demo");

  return (
    <section className="card portal">
      <h2>Portal de solicitudes</h2>
      <p className="muted">Acceso de demostración: elige cómo entrar. No pide contraseña.</p>
      <div className="portal-roles">
        <button className={"rol-btn " + (rol === "fundacion" ? "on" : "")} onClick={() => setRol("fundacion")}>
          <strong>Fundación</strong>
          <span>Crea solicitudes y revisa cada comprobante</span>
        </button>
        <button className={"rol-btn " + (rol === "usuario" ? "on" : "")} onClick={() => setRol("usuario")}>
          <strong>Usuario</strong>
          <span>Ve las solicitudes y envía sus comprobantes de gasto</span>
        </button>
      </div>
      {rol === "usuario" && (
        <label className="campo">Tu nombre (para identificar tus comprobantes)
          <input value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        </label>
      )}
      {rol === "fundacion" && <VistaFundacion sesion={{ rol: "fundacion", usuario: "fundacion" }} />}
      {rol === "usuario" && <VistaUsuario sesion={{ rol: "usuario", usuario: usuario.trim() || "usuario-demo" }} />}
    </section>
  );
}
