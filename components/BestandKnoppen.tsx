"use client";

import { useEffect, useState } from "react";
import { knopPrimair, knopTweede } from "@/components/Formulier";
import { delen, downloaden, kanDelen } from "@/lib/export/delen";
import { nl } from "@/lib/i18n/nl";

const t = nl.exporteren;

// Maakt het bestand alvast zodra de keuze vaststaat. Op de iPhone mag het deelmenu
// alleen direct na een tik open, dus bij de tik moet het bestand al klaar zijn.
// sleutel: verandert als het bestand opnieuw moet; null = er valt nog niets te maken.
export function useBestand(sleutel: string | null, maak: () => Promise<File>) {
  const [staat, setStaat] = useState<{ sleutel: string; bestand?: File; mislukt?: boolean }>();

  useEffect(() => {
    if (sleutel === null) return;
    let afgebroken = false;
    maak().then(
      (bestand) => {
        if (!afgebroken) setStaat({ sleutel, bestand });
      },
      () => {
        if (!afgebroken) setStaat({ sleutel, mislukt: true });
      },
    );
    return () => {
      afgebroken = true;
    };
    // `maak` hoort bij de sleutel: die verandert mee als er iets anders gemaakt moet worden.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleutel]);

  const actueel = sleutel !== null && staat?.sleutel === sleutel ? staat : undefined;
  return { bestand: actueel?.bestand, mislukt: actueel?.mislukt ?? false, bezig: sleutel !== null && !actueel };
}

export function BestandKnoppen({
  bestand,
  bezig,
  mislukt,
  opGebruikt,
}: {
  bestand?: File;
  bezig: boolean;
  mislukt: boolean;
  opGebruikt?: () => void; // als het bestand gedeeld of gedownload is
}) {
  const [melding, setMelding] = useState("");

  if (mislukt) {
    return (
      <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
        {t.mislukt}
      </p>
    );
  }
  if (bezig || !bestand) {
    return (
      <p role="status" className="min-h-12 py-3 text-center text-tekst-zacht">
        {bezig ? t.bezig : ""}
      </p>
    );
  }

  const deelbaar = kanDelen(bestand);
  const opDownloaden = () => {
    downloaden(bestand);
    setMelding(t.gedownload(bestand.name));
    opGebruikt?.();
  };
  const opDelen = async () => {
    setMelding("");
    const uitkomst = await delen(bestand);
    if (uitkomst === "gedeeld") setMelding(t.gedeeld);
    if (uitkomst === "gedownload") setMelding(t.gedownload(bestand.name));
    if (uitkomst !== "geannuleerd") opGebruikt?.();
  };

  return (
    <>
      {deelbaar && (
        <button type="button" className={knopPrimair} onClick={opDelen}>
          {t.delen}
        </button>
      )}
      <button type="button" className={deelbaar ? knopTweede : knopPrimair} onClick={opDownloaden}>
        {t.downloaden}
      </button>
      {melding && (
        <p role="status" className="text-center text-sm break-words text-tekst-zacht">
          {melding}
        </p>
      )}
    </>
  );
}
