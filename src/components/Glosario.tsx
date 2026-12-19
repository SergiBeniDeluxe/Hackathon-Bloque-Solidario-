// Explicación en lenguaje simple de qué es blockchain en RENOVA.
export function Glosario() {
  return (
    <details className="glosario">
      <summary>¿Cómo se protege mi donación?</summary>
      <ul>
        <li><strong>Escrow:</strong> el dinero queda guardado en un contrato, como una caja con dos llaves. No lo recibe la organización todavía.</li>
        <li><strong>Hitos:</strong> cada parte se libera solo cuando la organización sube evidencia y la fundación la aprueba.</li>
        <li><strong>Stellar:</strong> es un registro público donde cada acción deja una huella verificable. Cualquiera puede comprobarla.</li>
        <li><strong>Privacidad:</strong> en el registro solo hay IDs anónimos, montos y huellas. Nunca nombres, cédulas ni fotos.</li>
      </ul>
      <p className="muted">Esta demostración usa Stellar Testnet (red de pruebas) y datos simulados.</p>
    </details>
  );
}
