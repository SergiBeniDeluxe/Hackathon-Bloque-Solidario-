import { useCallback, useState } from "react";
import { getAddress, isConnected, requestAccess } from "@stellar/freighter-api";

// Wallet Varial (antes Freighter) con la API de Freighter, en Stellar Testnet.
// Si la extensión no está disponible, la UI ofrece una wallet de demostración (fallback del CLAUDE.md).
export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async () => {
    setError(null);
    try {
      const c = await isConnected();
      if (c.error || !c.isConnected) {
        setError("No encontramos la wallet Varial. Instálala o usa la wallet de demostración.");
        return;
      }
      const access = await requestAccess();
      if (access.error) {
        setError("Permiso denegado en la wallet.");
        return;
      }
      const a = await getAddress();
      if (a.error || !a.address) {
        setError("No se pudo leer la dirección de la wallet.");
        return;
      }
      setAddress(a.address);
    } catch {
      setError("No se pudo conectar la wallet.");
    }
  }, []);

  const connectDemo = useCallback(() => {
    setError(null);
    setAddress("GDEMO" + Math.random().toString(36).slice(2, 10).toUpperCase());
  }, []);

  return { address, error, connect, connectDemo, connected: address !== null };
}
