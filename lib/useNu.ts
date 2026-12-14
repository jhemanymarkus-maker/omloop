"use client";

import { useEffect, useState } from "react";
import { nuInAmsterdam, type Nu } from "@/lib/domain/periode";

// Het huidige moment, dat vanzelf bijwerkt: elke minuut en bij terugkeer naar de app.
export function useNu(): Nu {
  const [nu, setNu] = useState(() => nuInAmsterdam());

  useEffect(() => {
    const ververs = () =>
      setNu((oud) => {
        const nieuw = nuInAmsterdam();
        return nieuw.datum === oud.datum && nieuw.minuten === oud.minuten ? oud : nieuw;
      });
    ververs();
    const klok = setInterval(ververs, 15_000);
    document.addEventListener("visibilitychange", ververs);
    window.addEventListener("focus", ververs);
    window.addEventListener("pageshow", ververs);
    return () => {
      clearInterval(klok);
      document.removeEventListener("visibilitychange", ververs);
      window.removeEventListener("focus", ververs);
      window.removeEventListener("pageshow", ververs);
    };
  }, []);

  return nu;
}
