"use client";

import { useEffect, useRef, useState } from "react";
import { knopPrimair } from "@/components/Formulier";
import { IconLogo } from "@/components/Iconen";
import { nl } from "@/lib/i18n/nl";
import { ontgrendel } from "@/lib/slot";

const t = nl.slot;

// Volledig scherm zolang de app op slot zit. Er is niets van je gegevens te zien.
export function SlotScherm() {
  const [staat, setStaat] = useState<"klaar" | "bezig" | "mislukt">("klaar");
  const alGeprobeerd = useRef(false);

  const probeer = async (vanzelf = false) => {
    setStaat("bezig");
    const gelukt = await ontgrendel();
    // Lukt het vanzelf niet (de iPhone wil soms eerst een tik), dan gewoon de knop tonen, zonder foutmelding.
    if (!gelukt) setStaat(vanzelf ? "klaar" : "mislukt");
  };

  // Meteen om Face ID vragen bij het openen.
  useEffect(() => {
    if (alGeprobeerd.current) return;
    alGeprobeerd.current = true;
    void probeer(true);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-titel"
      className="fixed inset-0 z-[60] flex flex-col items-center bg-bg px-6 pt-[calc(env(safe-area-inset-top)+3rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
    >
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        <IconLogo width="4rem" height="4rem" className="mb-6" />
        <h1 id="slot-titel" className="font-display text-2xl font-semibold">
          {t.titel}
        </h1>
        <p role="status" className={`mt-3 min-h-6 ${staat === "mislukt" ? "text-waarschuwing" : "text-tekst-zacht"}`}>
          {staat === "bezig" ? t.bezig : staat === "mislukt" ? t.mislukt : ""}
        </p>
      </div>
      <div className="flex w-full max-w-md flex-col gap-4">
        <button type="button" className={knopPrimair} onClick={() => void probeer()} disabled={staat === "bezig"}>
          {t.knop}
        </button>
        <p className="text-center text-sm text-tekst-zacht">{t.hulp}</p>
      </div>
    </div>
  );
}
