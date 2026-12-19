// Sello Renova verificable en Stellar Testnet.
// La fundación firma con su wallet (Varial/Freighter) una transacción manageData que registra
// un ID anónimo de organización y un hash del sello. No se escribe ningún dato personal.
import { BASE_FEE, Networks, Operation, TransactionBuilder, Horizon } from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";
import { sha256Hex } from "../services/evidence";

export const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
const server = new Horizon.Server(HORIZON_TESTNET);

export async function publishSelloRenova(params: { foundationAddress: string; orgId: string; credentialId: string }) {
  const { foundationAddress, orgId, credentialId } = params;
  // Límites de manageData: nombre y valor de 64 bytes como máximo.
  const name = ("SR-" + orgId).slice(0, 64);
  const value = (await sha256Hex(credentialId)).slice(0, 64);

  const account = await server.loadAccount(foundationAddress);
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.manageData({ name, value }))
    .setTimeout(120)
    .build();

  const signed = await signTransaction(tx.toXDR(), { networkPassphrase: Networks.TESTNET, address: foundationAddress });
  if (signed.error) throw new Error("La wallet no firmó la transacción.");

  const submitted = TransactionBuilder.fromXDR(signed.signedTxXdr, Networks.TESTNET);
  const result = await server.submitTransaction(submitted);
  return { txHash: result.hash, name, value };
}
