import { useEffect, useRef, useState } from "react";
import type { Campaign, DonationReceipt, EscrowState, Milestone, Organization } from "./types/contracts";
import { demoCampaign, demoOrg } from "./mocks/demoData";
import { createEscrow } from "./blockchain/escrow";
import { useWallet } from "./hooks/useWallet";
import { Layout } from "./components/Layout";
import type { Vista } from "./components/Layout";
import { portalApi } from "./services/portalClient";
import type { Sesion } from "./services/portalClient";
import { AsistenteIA } from "./pages/AsistenteIA";
import { Inicio } from "./pages/Inicio";
import { LoginPage, Portal } from "./pages/Portal";
import { Fortalecimiento } from "./pages/Fortalecimiento";
import { Habilitacion } from "./pages/Habilitacion";
import { Campana } from "./pages/Campana";
import { Donacion } from "./pages/Donacion";
import { Transparencia } from "./pages/Transparencia";
import { AdminPanel } from "./pages/AdminPanel";

function Bloqueado({ onIr }: { onIr: () => void }) {
  return (
    <section className="card bloqueado">
      <h2>Sección protegida</h2>
      <p className="muted">Inicia sesión para ver donaciones, campañas, el asistente de IA y tus comprobantes.</p>
      <button className="cta" onClick={onIr}>Ir a Ingreso</button>
    </section>
  );
}

const SESION_KEY = "renova_sesion";

function leerSesionGuardada(): Sesion | null {
  try {
    const raw = localStorage.getItem(SESION_KEY);
    return raw ? (JSON.parse(raw) as Sesion) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [paso, setPaso] = useState(0);
  const [vista, setVista] = useState<Vista>("inicio");
  const [sesion, setSesion] = useState<Sesion | null>(() => leerSesionGuardada());
  const [org, setOrg] = useState<Organization>(demoOrg);
  const [campaign, setCampaign] = useState<Campaign | null>(demoCampaign);
  const [published, setPublished] = useState(true);
  const [escrow, setEscrow] = useState<EscrowState>(createEscrow());
  const [receipts, setReceipts] = useState<DonationReceipt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const cargadoPara = useRef<string | null>(null);
  const wallet = useWallet();

  // Persiste sesión en navegador y carga el avance guardado del usuario desde la base de datos.
  useEffect(() => {
    try {
      if (sesion) localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
      else localStorage.removeItem(SESION_KEY);
    } catch {
      // ignora errores de almacenamiento
    }
    if (!sesion?.email) {
      cargadoPara.current = null;
      return;
    }
    const email = sesion.email;
    portalApi.obtenerProgreso(sesion).then((p) => {
      if (p) {
        if (p.org) setOrg(p.org as Organization);
        if (p.campaign !== undefined) setCampaign(p.campaign as Campaign | null);
        setPublished(Boolean(p.published));
        if (p.escrow) setEscrow(p.escrow as EscrowState);
        if (Array.isArray(p.milestones)) setMilestones(p.milestones as Milestone[]);
        if (Array.isArray(p.receipts)) setReceipts(p.receipts as DonationReceipt[]);
      }
      cargadoPara.current = email;
    }).catch(() => {
      cargadoPara.current = email;
    });
  }, [sesion?.email]);

  // Guarda automáticamente el avance en la base de datos al modificar el estado.
  useEffect(() => {
    if (!sesion?.email || cargadoPara.current !== sesion.email) return;
    const t = setTimeout(() => {
      void portalApi.guardarProgreso(sesion, { org, campaign, published, escrow, milestones, receipts }).catch(() => undefined);
    }, 350);
    return () => clearTimeout(t);
  }, [sesion, org, campaign, published, escrow, milestones, receipts]);

  const esFundacion = sesion?.rol === "fundacion";
  const irAIngreso = () => setVista("login");

  return (
    <Layout paso={paso} onPaso={setPaso} vista={vista} onVista={setVista} sesion={sesion}
      onLogout={() => { setSesion(null); setVista("inicio"); }} onIngresar={() => setVista("login")}>
      {vista === "login" && <LoginPage onLogin={(s) => { setSesion(s); setPaso(0); setVista("portal"); }} onCancel={() => setVista("inicio")} />}
      {vista === "portal" && (sesion
        ? (esFundacion
            ? <AdminPanel sesion={sesion} org={org} setOrg={setOrg} campaign={campaign} published={published}
                escrow={escrow} setEscrow={setEscrow} milestones={milestones} setMilestones={setMilestones}
                receipts={receipts} setReceipts={setReceipts} wallet={wallet} />
            : <Portal sesion={sesion} org={org} setOrg={setOrg} onVista={setVista} onPaso={setPaso} />)
        : <Bloqueado onIr={irAIngreso} />)}
      {vista === "inicio" && <Inicio onVista={(v) => setVista(sesion || v === "inicio" ? v : "login")} onPaso={(i) => { setPaso(i); if (!sesion) setVista("login"); }} />}
      {vista === "asistente" && (sesion
        ? (esFundacion ? <AsistenteIA /> : <section className="card bloqueado"><h2>Acceso exclusivo de la fundación</h2><p className="muted">El Asistente de IA está habilitado para cuentas administradoras (@reciclandosonrisas.org).</p><button className="cta" onClick={() => setVista("portal")}>Ir a Mi espacio</button></section>)
        : <Bloqueado onIr={irAIngreso} />)}
      {vista === "recorrido" && (!sesion ? <Bloqueado onIr={irAIngreso} /> : esFundacion ? (
        <AdminPanel sesion={sesion} org={org} setOrg={setOrg} campaign={campaign} published={published}
          escrow={escrow} setEscrow={setEscrow} milestones={milestones} setMilestones={setMilestones}
          receipts={receipts} setReceipts={setReceipts} wallet={wallet} />
      ) : (
        <>
          {paso === 0 && <Fortalecimiento org={org} setOrg={setOrg} onDone={() => setPaso(1)} />}
          {paso === 1 && <Habilitacion org={org} setOrg={setOrg} wallet={wallet} onNext={() => setPaso(2)} />}
          {paso === 2 && (org.sello.issued
            ? <Campana org={org} campaign={campaign} setCampaign={setCampaign} published={published} setPublished={setPublished} onNext={() => setPaso(3)} />
            : <section className="card"><p>Necesitas que la fundación valide tus módulos y te otorgue el Sello Renova (paso 2) para publicar tu campaña.</p></section>)}
          {paso === 3 && (campaign && published
            ? <Donacion campaign={campaign} milestones={milestones} setMilestones={setMilestones} escrow={escrow} setEscrow={setEscrow}
                receipts={receipts} setReceipts={setReceipts} wallet={wallet} onNext={() => setPaso(4)} />
            : <section className="card"><p>Publica tu campaña en el paso 3 para recibir donaciones.</p></section>)}
          {paso === 4 && (campaign
            ? <Transparencia campaign={campaign} escrow={escrow} milestones={milestones} receipts={receipts} org={org} publicada={published} />
            : <section className="card"><p>Aún no hay campaña para mostrar.</p></section>)}
        </>
      ))}
    </Layout>
  );
}
