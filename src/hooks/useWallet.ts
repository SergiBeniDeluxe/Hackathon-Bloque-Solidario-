import { useState } from "react";

// Wallet Varial (antes Freighter). Mock: genera una dirección pública de Testnet simulada.
export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const connect = () => setAddress("GTEST" + Math.random().toString(36).slice(2, 10).toUpperCase());
  return { address, connect, connected: address !== null };
}
