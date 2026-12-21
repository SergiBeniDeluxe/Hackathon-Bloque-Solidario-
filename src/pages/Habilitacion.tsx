import { useState } from "react";
import type { Organization } from "../types/contracts";
import { publishSelloRenova } from "../blockchain/sello";

type Wallet = { address: string | null; connected: boolean };

export function Habilitacion({ org, setOrg, wallet, esFundacion = false, onNext }: {
  org: Organization; setOrg: (o: Organization) => void; wallet: Wallet; esFundacion?: boolean; onNext: () => void;
}) {
  const [estado, setEstado] = useState<string>("");
  const [enviando, setEnviando] = useState(false);

  const otorgar = async () => {
    const credentialId = "SR-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const esDemo = !wallet.connected || (wallet.address ?? "").startsWith("GDEMO");

    // Con la wallet real de la fundación se registra en Testnet; en demo queda simulado.
    if (esDemo) {
      setOrg({ ...org, sello: { issued: true, credentialId, txHash: "simulado" } });
      setEstado("Sello otorgado en modo demostración (sin transacción en Testnet).");
      return;
    }

    setEnviando(true);
    setEstado("Firma la transacción en tu wallet…");
    try {
      const { txHash } = await publishSelloRenova({ foundationAddress: wallet.address!, orgId: org.id, credentialId });
      setOrg({ ...org, sello: { issued: true, credentialId, txHash } });
      setEstado("Sello Renova registrado en Stellar Testnet.");
    } catch (e) {
      setEstado("No se pudo registrar el sello: " + (e instanceof Error ? e.message : "error desconocido"));
    } finally {
      setEnviando(false);
    }
  };

  if (!esFundacion) {
    return (
      <section className="hero">
        <h2>2. Habilitación · Sello Renova</h2>
        {!org.sello.issued ? (
          <>
            <span className="badge alerta">Pendiente de revisión</span>
            <p style={{ marginTop: 10 }}>
              La fundación está revisando tus evidencias de fortalecimiento. Cuando te habilite, recibirás aquí la confirmación de tu Sello Renova.
            </p>
          </>
        ) : (
          <>
            <span className="badge">✔ ¡Ya estás habilitado!</span>
            <p style={{ marginTop: 10 }}>
              La fundación aprobó tus módulos y emitió tu <strong>Sello Renova</strong> ({org.sello.credentialId}). Ya puedes crear y publicar tu campaña.
            </p>
            <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} onClick={onNext}>
              Ir a crear mi campaña
            </button>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="hero">
      <h2>2. Habilitación · Sello Renova</h2>
      {!org.sello.issued ? (
        <>
          <p>La fundación revisa los módulos completados y otorga el sello para habilitar pedidos de fondos.</p>
          <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} disabled={enviando} onClick={otorgar}>
            Otorgar Sello Renova (fundación)
          </button>
        </>
      ) : (
        <>
          <span className="badge">✔ Sello Renova verificado</span>
          <p>Identificador anónimo: <strong>{org.sello.credentialId}</strong>.</p>
          {org.sello.txHash && org.sello.txHash !== "simulado" && (
            <p><a style={{ color: "#fff" }} href={`https://stellar.expert/explorer/testnet/tx/${org.sello.txHash}`} target="_blank" rel="noreferrer">Ver transacción en Testnet</a></p>
          )}
          <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} onClick={onNext}>Continuar a la campaña</button>
        </>
      )}
      {estado && <p>{estado}</p>}
    </section>
  );
}
