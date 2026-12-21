// Pago real de USDC en Stellar Testnet. El donante firma en Varial/Freighter y la transacción
// se envía a Horizon. Destino: la cuenta de la fundación, configurada en VITE_FUNDACION_WALLET.
import { Asset, BASE_FEE, Horizon, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";

// Emisor del USDC de testnet que usa la API de Trustless Work (verificado en stellar.expert).
export const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
const server = new Horizon.Server(HORIZON_TESTNET);

export const DESTINO_FUNDACION: string | undefined = import.meta.env.VITE_FUNDACION_WALLET;

export async function pagarUsdc(origen: string, monto: number): Promise<string> {
  if (!DESTINO_FUNDACION) throw new Error("Falta VITE_FUNDACION_WALLET: la cuenta de la fundación en testnet.");
  if (!(monto > 0)) throw new Error("El monto debe ser mayor que cero.");

  const cuenta = await server.loadAccount(origen);
  const tx = new TransactionBuilder(cuenta, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(
      Operation.payment({
        destination: DESTINO_FUNDACION,
        asset: new Asset("USDC", USDC_ISSUER),
        amount: monto.toFixed(7),
      }),
    )
    .setTimeout(120)
    .build();

  const firmada = await signTransaction(tx.toXDR(), { networkPassphrase: Networks.TESTNET, address: origen });
  if (firmada.error) throw new Error("La wallet no firmó la transacción.");

  const enviada = await server.submitTransaction(TransactionBuilder.fromXDR(firmada.signedTxXdr, Networks.TESTNET));
  return enviada.hash;
}
