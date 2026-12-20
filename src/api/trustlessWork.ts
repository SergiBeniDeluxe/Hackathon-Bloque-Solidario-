// Cliente del servidor para la API de Trustless Work (Testnet).
// La clave viaja solo desde el servidor: TRUSTLESS_WORK_API_KEY (Vercel o .env.local).
const BASE = "https://dev.api.trustlesswork.com";

function clave(): string {
  const k = (globalThis as any).process?.env?.TRUSTLESS_WORK_API_KEY;
  if (!k) throw new Error("Falta TRUSTLESS_WORK_API_KEY en el entorno");
  return k;
}

async function post(ruta: string, cuerpo: unknown): Promise<any> {
  const res = await fetch(BASE + ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": clave() },
    body: JSON.stringify(cuerpo),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Trustless Work ${res.status}: ${data.message ?? "sin detalle"}`);
  return data;
}

// Crea el escrow y devuelve un XDR sin firmar (se firma en Varial).
export const crearEscrow = (cuerpo: unknown) => post("/deployer/single-release", cuerpo);

// Deposita fondos en un escrow existente; también devuelve XDR sin firmar.
export const fondearEscrow = (cuerpo: unknown) => post("/escrow/single-release/fund-escrow", cuerpo);

// Envía a Stellar el XDR ya firmado por el usuario.
export const enviarFirmada = (signedXdr: string) => post("/helper/send-transaction", { signedXdr });
