"use client";

import { useCallback, useEffect, useState } from "react";

// Haalt gegevens uit de opslag op zodra een scherm opent.
export function useGegevens<T>(ophalen: () => Promise<T>) {
  const [gegevens, setGegevens] = useState<T | undefined>(undefined);
  const [fout, setFout] = useState(false);
  const [opgehaald, setOpgehaald] = useState(false);

  const herladen = useCallback(async () => {
    try {
      setGegevens(await ophalen());
      setFout(false);
    } catch {
      setFout(true);
    } finally {
      setOpgehaald(true);
    }
    // `ophalen` is bij ons altijd een vaste functie per scherm.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void herladen();
  }, [herladen]);

  return { gegevens, fout, opgehaald, herladen };
}
