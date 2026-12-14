"use client";

import { useState } from "react";
import { BackupTerugzetten } from "@/components/BackupTerugzetten";
import { BestandKnoppen, useBestand } from "@/components/BestandKnoppen";
import { Kaart, PaginaKop } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { nuInAmsterdam } from "@/lib/domain/periode";
import { nl } from "@/lib/i18n/nl";

const t = nl.backup;

export default function BackupPagina() {
  const [versie, setVersie] = useState(0); // Na het terugzetten wordt het bestand opnieuw gemaakt.
  const { bestand, bezig, mislukt } = useBestand(String(versie), async () => {
    const backup = await opslag.haalBackup();
    return new File([JSON.stringify(backup)], `omloop-backup-${nuInAmsterdam().datum}.json`, { type: "application/json" });
  });

  return (
    <>
      <PaginaKop titel={t.titel} terugNaar="/instellingen" />
      <div className="flex flex-col gap-4">
        <Kaart>
          <h2 className="mb-2 font-semibold">{t.maken}</h2>
          <p className="text-tekst-zacht">{t.uitleg}</p>
          <p className="mt-2 text-sm text-tekst-zacht">{t.privacy}</p>
          <div className="mt-4 flex flex-col gap-2">
            <BestandKnoppen bestand={bestand} bezig={bezig} mislukt={mislukt} />
          </div>
        </Kaart>
        <Kaart>
          <h2 className="mb-2 font-semibold">{t.terugzetten}</h2>
          <BackupTerugzetten opKlaar={() => setVersie((v) => v + 1)} />
        </Kaart>
      </div>
    </>
  );
}
