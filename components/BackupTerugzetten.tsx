"use client";

import { useState, type ChangeEvent } from "react";
import { knopTweede, useVraag } from "@/components/Formulier";
import { leesBackup, MAX_BACKUP_BYTES } from "@/lib/db/backup";
import { opslag, type TerugzetUitkomst } from "@/lib/db/repository";
import { tijdstipMetJaar } from "@/lib/domain/opmaak";
import { nl } from "@/lib/i18n/nl";
import { bewaarThema } from "@/lib/thema";

const t = nl.backup;

// Geen `accept` op het bestandsveld: de iPhone maakt .json-bestanden dan soms grijs.
// Of het bestand klopt, controleert de app zelf.
export function BackupTerugzetten({ opKlaar }: { opKlaar?: (uitkomst: TerugzetUitkomst) => void }) {
  const [vraagUitleg, setVraagUitleg] = useState("");
  const [fout, setFout] = useState("");
  const [gelukt, setGelukt] = useState("");
  const { vraag, vraagBlad } = useVraag({ titel: t.bevestigTitel, uitleg: vraagUitleg, ja: t.bevestigJa, nee: t.bevestigNee });

  const kies = async (gebeurtenis: ChangeEvent<HTMLInputElement>) => {
    const invoer = gebeurtenis.target;
    const bestand = invoer.files?.[0];
    invoer.value = ""; // Zo kan hetzelfde bestand nog een keer gekozen worden.
    if (!bestand) return;
    setFout("");
    setGelukt("");

    if (bestand.size > MAX_BACKUP_BYTES) {
      setFout(t.fouten.te_groot);
      return;
    }

    try {
      const gelezen = leesBackup(await bestand.text());
      if (!gelezen.ok) {
        setFout(t.fouten[gelezen.fout]);
        return;
      }
      const { backup } = gelezen;
      setVraagUitleg(
        t.bevestigUitleg(
          tijdstipMetJaar(backup.gemaaktOp),
          t.diensten(backup.gegevens.diensten.length),
          t.logboekRegels(backup.gegevens.gwnWijzigingen.length),
          t.diensten(await opslag.aantalDiensten()),
        ),
      );
      if ((await vraag()) !== true) return;

      const uitkomst = await opslag.zetBackupTerug(backup);
      bewaarThema(backup.gegevens.gebruiker.thema);
      setGelukt(
        [
          t.gelukt(t.diensten(uitkomst.diensten), t.logboekRegels(uitkomst.logboekToegevoegd)),
          uitkomst.logboekAfwijkend > 0 ? t.afwijkend(t.logboekRegels(uitkomst.logboekAfwijkend)) : "",
        ]
          .join(" ")
          .trim(),
      );
      opKlaar?.(uitkomst);
    } catch {
      setFout(t.mislukt);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-tekst-zacht">{t.terugzettenUitleg}</p>
      <label className={`${knopTweede} cursor-pointer has-[:focus-visible]:outline-2`}>
        <input type="file" className="sr-only" onChange={kies} />
        {t.bestandKiezen}
      </label>
      {fout && (
        <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {fout}
        </p>
      )}
      <p role="status" className={gelukt ? "font-semibold" : "sr-only"}>
        {gelukt}
      </p>
      {vraagBlad}
    </div>
  );
}
