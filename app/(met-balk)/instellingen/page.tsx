"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { knopPrimair, knopTekst, Schakelaar, useHerberekenVraag, Veld } from "@/components/Formulier";
import { IconPijlRechts } from "@/components/Iconen";
import { Kaart, PaginaKop } from "@/components/Onderdelen";
import { ThemaKiezer } from "@/components/ThemaKiezer";
import { ToeslagWeergave } from "@/components/ToeslagWeergave";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { leesUurloon, toonGetal } from "@/lib/domain/getallen";
import type { Gebruiker } from "@/lib/domain/schema";
import { nl } from "@/lib/i18n/nl";
import { kanSlot, slotIsAan, zetSlotAan, zetSlotUit } from "@/lib/slot";

function ProfielKaart({ gebruiker, opgeslagen }: { gebruiker: Gebruiker; opgeslagen: () => void }) {
  const [naam, setNaam] = useState(gebruiker.naam);
  const [beroep, setBeroep] = useState(gebruiker.beroep);
  const [uurloonTekst, setUurloonTekst] = useState(toonGetal(gebruiker.uurloon, 2));
  const [toonFouten, setToonFouten] = useState(false);
  const [melding, setMelding] = useState<"" | "ok" | "fout">("");
  const { vraag, vraagBlad } = useHerberekenVraag();

  const uurloon = leesUurloon(uurloonTekst);

  const bewaren = async () => {
    setToonFouten(true);
    setMelding("");
    if (!naam.trim() || !beroep.trim() || uurloon === null) return;

    try {
      const anderLoon = uurloon !== gebruiker.uurloon;
      let herberekenen = false;
      if (anderLoon && (await opslag.aantalDiensten()) > 0) {
        const antwoord = await vraag();
        if (antwoord === null) return;
        herberekenen = antwoord;
      }
      await opslag.werkGebruikerBij({ naam, beroep });
      if (anderLoon) await opslag.bewaarTarief({ uurloon }, herberekenen);
      setMelding("ok");
      opgeslagen();
    } catch {
      setMelding("fout");
    }
  };

  return (
    <Kaart>
      <h2 className="mb-3 font-semibold">{nl.instellingen.profiel}</h2>
      <div className="flex flex-col gap-4">
        <Veld
          label={nl.profiel.naam}
          value={naam}
          onChange={(e) => setNaam(e.target.value)}
          fout={toonFouten && !naam.trim() ? nl.profiel.foutNaam : undefined}
        />
        <Veld
          label={nl.profiel.beroep}
          value={beroep}
          onChange={(e) => setBeroep(e.target.value)}
          fout={toonFouten && !beroep.trim() ? nl.profiel.foutBeroep : undefined}
        />
        <Veld
          label={nl.profiel.uurloon}
          hint={nl.profiel.uurloonHint}
          inputMode="decimal"
          autoComplete="off"
          value={uurloonTekst}
          onChange={(e) => setUurloonTekst(e.target.value)}
          fout={toonFouten && uurloon === null ? nl.profiel.foutUurloon : undefined}
        />
        <button type="button" className={knopPrimair} onClick={bewaren}>
          {nl.algemeen.opslaan}
        </button>
        <p role="status" className={`min-h-5 text-center text-sm ${melding === "fout" ? "text-waarschuwing" : "text-geld"}`}>
          {melding === "ok" ? nl.algemeen.opgeslagen : melding === "fout" ? nl.algemeen.opslagFout : ""}
        </p>
      </div>
      {vraagBlad}
    </Kaart>
  );
}

// Face ID-slot aan of uit. Hoort bij dit toestel, niet bij de back-up.
function SlotKaart() {
  const [aan, setAan] = useState(false);
  const [mogelijk, setMogelijk] = useState<boolean | null>(null);
  const [fout, setFout] = useState(false);

  useEffect(() => {
    setAan(slotIsAan());
    void kanSlot().then(setMogelijk);
  }, []);

  if (mogelijk === null) return null;

  return (
    <Kaart>
      {mogelijk || aan ? (
        <Schakelaar
          label={nl.instellingen.slotTitel}
          uitleg={nl.instellingen.slotUitleg}
          aan={aan}
          onWijzig={async (nieuw) => {
            setFout(false);
            if (!nieuw) {
              zetSlotUit();
              setAan(false);
              return;
            }
            try {
              await zetSlotAan();
              setAan(true);
            } catch {
              setFout(true);
            }
          }}
        />
      ) : (
        <>
          <h2 className="font-semibold">{nl.instellingen.slotTitel}</h2>
          <p className="text-sm text-tekst-zacht">{nl.instellingen.slotNietMogelijk}</p>
        </>
      )}
      <p role="status" className="text-sm text-waarschuwing">
        {fout ? nl.instellingen.slotMislukt : ""}
      </p>
    </Kaart>
  );
}

function RegelLink({ href, titel, uitleg }: { href: string; titel: string; uitleg: string }) {
  return (
    <Link href={href} className="flex min-h-16 items-center gap-3 px-5 py-3">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titel}</span>
        <span className="block text-sm text-tekst-zacht">{uitleg}</span>
      </span>
      <IconPijlRechts width={20} height={20} className="shrink-0 text-tekst-zacht" />
    </Link>
  );
}

export default function InstellingenPagina() {
  const { gegevens, fout, herladen } = useGegevens(async () => ({
    gebruiker: await opslag.haalGebruiker(),
    regels: await opslag.haalToeslagregels(),
    feestdagen: await opslag.haalFeestdagen(),
  }));
  const gebruiker = gegevens?.gebruiker;

  return (
    <>
      <PaginaKop titel={nl.instellingen.titel} terugNaar="/menu" />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gebruiker && gegevens && (
        <div className="flex flex-col gap-4">
          <ProfielKaart gebruiker={gebruiker} opgeslagen={herladen} />

          <Kaart>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
              <h2 className="font-semibold">{nl.toeslagen.titel}</h2>
              <Link href="/instellingen/toeslagen" className={`${knopTekst} shrink-0`}>
                {nl.toeslagen.aanpassen}
              </Link>
            </div>
            <ToeslagWeergave regels={gegevens.regels} />
            <p className="mt-2 text-sm text-tekst-zacht">{nl.toeslagen.feestdagenAantal(gegevens.feestdagen.length)}</p>
          </Kaart>

          <Kaart>
            <h2 className="mb-3 font-semibold">{nl.instellingen.weergave}</h2>
            <ThemaKiezer />
          </Kaart>

          <Kaart>
            <Schakelaar
              label={nl.instellingen.loopTitel}
              uitleg={nl.instellingen.loopUitleg}
              aan={gebruiker.loopafrekentijdMeetellen}
              onWijzig={async (aan) => {
                await opslag.werkGebruikerBij({ loopafrekentijdMeetellen: aan });
                await herladen();
              }}
            />
          </Kaart>

          <SlotKaart />

          <div className="rounded-[1.75rem] border border-rand bg-kaart">
            <div className="border-b border-rand">
              <RegelLink
                href="/instellingen/locatiecodes"
                titel={nl.instellingen.locatiecodes}
                uitleg={nl.instellingen.locatiecodesUitleg}
              />
            </div>
            <RegelLink
              href="/instellingen/extra-codes"
              titel={nl.instellingen.extraCodes}
              uitleg={nl.instellingen.extraCodesUitleg}
            />
          </div>

          <div className="rounded-[1.75rem] border border-rand bg-kaart">
            <div className="border-b border-rand">
              <RegelLink
                href="/verdiensten/exporteren"
                titel={nl.instellingen.urenExporteren}
                uitleg={nl.instellingen.urenExporterenUitleg}
              />
            </div>
            <RegelLink href="/instellingen/back-up" titel={nl.instellingen.backup} uitleg={nl.instellingen.backupUitleg} />
          </div>

          <Kaart>
            <h2 className="mb-3 font-semibold">{nl.instellingen.beginscherm}</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-tekst-zacht">
              {nl.instellingen.beginschermStappen.map((stap) => (
                <li key={stap}>{stap}</li>
              ))}
            </ol>
          </Kaart>

          <p className="text-center text-sm text-tekst-zacht">{nl.instellingen.privacy}</p>
        </div>
      )}
    </>
  );
}
