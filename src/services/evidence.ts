// Evidencia off-chain: el texto vive fuera de la cadena; solo su hash SHA-256 se registra en Stellar.
// Almacén local de demo (localStorage). En producción sería un servicio de archivos o base de datos.

const PREFIX = "renova:evidence:";

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Detecta datos personales obvios antes de guardar o publicar (correos, teléfonos, cédulas).
export function detectPII(text: string): string[] {
  const issues: string[] = [];
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) issues.push("Parece un correo electrónico.");
  if (/(\+?57[\s-]?)?3\d{2}[\s-]?\d{3}[\s-]?\d{4}/.test(text)) issues.push("Parece un número de teléfono.");
  if (/\b(cc|c\.c\.|cédula|cedula|documento|nit)\b[\s.:#-]*\d{6,11}/i.test(text) || /\b\d{8,10}\b/.test(text)) issues.push("Parece un número de documento o cédula.");
  return issues;
}

export type StoredEvidence = { campaignId: string; milestoneId: string; text: string; hash: string; savedAt: string };

export async function saveEvidence(campaignId: string, milestoneId: string, text: string): Promise<StoredEvidence> {
  const issues = detectPII(text);
  if (issues.length) throw new Error("La evidencia contiene datos personales: " + issues.join(" "));
  const record: StoredEvidence = {
    campaignId,
    milestoneId,
    text,
    hash: await sha256Hex(text),
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(PREFIX + campaignId + ":" + milestoneId, JSON.stringify(record));
  } catch {
    // Sin almacenamiento disponible, la evidencia queda solo en memoria.
  }
  return record;
}

export function loadEvidence(campaignId: string, milestoneId: string): StoredEvidence | null {
  try {
    const raw = localStorage.getItem(PREFIX + campaignId + ":" + milestoneId);
    return raw ? (JSON.parse(raw) as StoredEvidence) : null;
  } catch {
    return null;
  }
}
