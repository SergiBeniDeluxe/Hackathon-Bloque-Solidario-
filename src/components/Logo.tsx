// Marca simplificada de Reciclando Sonrisas (corazón-nube sonriente con flechas de reciclaje).
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 54C10 40 4 28 10 18c6-10 18-8 22 2 4-10 16-12 22-2 6 10 0 22-22 36z" fill="none" stroke="#4cc08a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M22 30q3 3 6 0M36 30q3 3 6 0" stroke="#4cc08a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M24 38q8 6 16 0" stroke="#4cc08a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      <span className="logo-text">
        <strong>Reciclando</strong>
        <small>SONRISAS</small>
      </span>
    </span>
  );
}
