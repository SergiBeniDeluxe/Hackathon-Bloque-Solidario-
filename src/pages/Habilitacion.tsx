import type { Organization } from "../types/contracts";

export function Habilitacion({ org, setOrg, onNext }: {
  org: Organization; setOrg: (o: Organization) => void; onNext: () => void;
}) {
  const otorgar = () =>
    setOrg({
      ...org,
      sello: {
        issued: true,
        credentialId: "SR-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
        txHash: "pendiente-simulado",
      },
    });

  return (
    <section className="hero">
      <h2>2. Habilitación · Sello Renova</h2>
      {!org.sello.issued ? (
        <>
          <p>La fundación revisa los módulos completados y otorga el sello para habilitar pedidos de fondos.</p>
          <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} onClick={otorgar}>
            Otorgar Sello Renova (fundación)
          </button>
        </>
      ) : (
        <>
          <span className="badge">✔ Sello Renova verificado</span>
          <p>Identificador anónimo: <strong>{org.sello.credentialId}</strong>. Cualquiera puede verificarlo en la cadena sin ver datos personales.</p>
          <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} onClick={onNext}>Continuar a la campaña</button>
        </>
      )}
    </section>
  );
}
