import { useState } from "react";
import type { Campaign, DonationReceipt, EscrowState, Milestone, Organization } from "./types/contracts";
import { demoOrg } from "./mocks/demoData";
import { createEscrow } from "./blockchain/escrow";
import { useWallet } from "./hooks/useWallet";
import { Layout } from "./components/Layout";
import type { Vista } from "./components/Layout";
import type { Sesion } from "./services/portalClient";
import { AsistenteIA } from "./pages/AsistenteIA";
import { Inicio } from "./pages/Inicio";
import { LoginPage, Portal } from "./pages/Portal";
import { Fortalecimiento } from "./pages/Fortalecimiento";
import { Habilitacion } from "./pages/Habilitacion";
import { Campana } from "./pages/Campana";
import { Donacion } from "./pages/Donacion";
import { Transparencia } from "./pages/Transparencia";

function Bloqueado({ onIr }: { onIr: () => void }) {
  return (
    <section className="card bloqueado">
      <h2>Sección protegida</h2>
      <p className="muted">Inicia sesión para ver donaciones, campañas, el asistente de IA y tus comprobantes.</p>
      <button className="cta" onClick={onIr}>Ir a Ingreso</button>
    </section>
  );
}

export default function App() {
  const [paso, setPaso] = useState(0);
  const [vista, setVista] = useState<Vista>("inicio");
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [org, setOrg] = useState<Organization>(demoOrg);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [published, setPublished] = useState(false);
  const [escrow, setEscrow] = useState<EscrowState>(createEscrow());
  const [receipts, setReceipts] = useState<DonationReceipt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const wallet = useWallet();

  const modulosOk = Object.values(org.modulesDone).every(Boolean);
  const irAIngreso = () => setVista("login");

  return (
    <Layout paso={paso} onPaso={setPaso} vista={vista} onVista={setVista} sesion={sesion}
      onLogout={() => { setSesion(null); setVista("inicio"); }} onIngresar={() => setVista("login")}>
      {vista === "login" && <LoginPage onLogin={(s) => { setSesion(s); setVista("portal"); }} onCancel={() => setVista("inicio")} />}
      {vista === "portal" && (sesion ? <Portal sesion={sesion} /> : <Bloqueado onIr={irAIngreso} />)}
      {vista === "inicio" && <Inicio onVista={setVista} onPaso={setPaso} />}
      {vista === "asistente" && (sesion ? <AsistenteIA /> : <Bloqueado onIr={irAIngreso} />)}
      {vista === "recorrido" && (!sesion ? <Bloqueado onIr={irAIngreso} /> : <>
        {paso === 0 && <Fortalecimiento org={org} setOrg={setOrg} onDone={() => setPaso(1)} />}
        {paso === 1 && (modulosOk
          ? <Habilitacion org={org} setOrg={setOrg} wallet={wallet} onNext={() => setPaso(2)} />
          : <section className="card"><p>Completa los módulos en el paso 1.</p></section>)}
        {paso === 2 && (org.sello.issued
          ? <Campana org={org} campaign={campaign} setCampaign={setCampaign} published={published} setPublished={setPublished} onNext={() => setPaso(3)} />
          : <section className="card"><p>Necesitas el Sello Renova para publicar campañas (paso 2).</p></section>)}
        {paso === 3 && (campaign && published
          ? <Donacion campaign={campaign} milestones={milestones} setMilestones={setMilestones} escrow={escrow} setEscrow={setEscrow}
              receipts={receipts} setReceipts={setReceipts} wallet={wallet} onNext={() => setPaso(4)} />
          : <section className="card"><p>Publica la campaña en el paso 3 para recibir donaciones.</p></section>)}
        {paso === 4 && (campaign
          ? <Transparencia campaign={campaign} escrow={escrow} milestones={milestones} receipts={receipts} org={org} publicada={published} />
          : <section className="card"><p>Aún no hay campaña para mostrar.</p></section>)}
      </>)}
    </Layout>
  );
}
