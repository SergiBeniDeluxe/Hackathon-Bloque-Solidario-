// Prueba en testnet: crea un escrow de 1 USDC y muestra el XDR sin firmar para firmarlo en Varial.
// Uso (en tu computadora, desde la carpeta del proyecto):
//   node --env-file=.env.local scripts/prueba-escrow.mjs GA2MTX...TU_DIRECCION
const BASE = "https://dev.api.trustlesswork.com";
const clave = process.env.TRUSTLESS_WORK_API_KEY;
const usdc = process.env.TRUSTLESS_USDC_ADDRESS;
const firmante = process.argv[2];

if (!clave || !usdc || !firmante) {
  console.error("Faltan TRUSTLESS_WORK_API_KEY, TRUSTLESS_USDC_ADDRESS o tu dirección G... como argumento.");
  process.exit(1);
}

const rolesQueUsan = ["approver", "serviceProvider", "platformAddress", "releaseSigner", "disputeResolver", "receiver"];
const roles = Object.fromEntries(rolesQueUsan.map((r) => [r, firmante]));

const cuerpo = {
  signer: firmante,
  engagementId: "PRUEBA-" + Date.now(),
  title: "Prueba escrow Renova",
  description: "Escrow de prueba en testnet",
  roles,
  amount: 1,
  platformFee: 0,
  milestones: [{ description: "Hito de prueba" }],
  trustline: { symbol: "USDC", address: usdc },
};

const res = await fetch(BASE + "/deployer/single-release", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-api-key": clave },
  body: JSON.stringify(cuerpo),
});
const data = await res.json().catch(() => ({}));
console.log("Estado HTTP:", res.status);
console.log(JSON.stringify(data, null, 2));
if (data.unsignedTransaction) {
  console.log("\nSiguiente paso: firma este XDR en Varial (testnet) y envíalo a /api/escrow/enviar.");
}
