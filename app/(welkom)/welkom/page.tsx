"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FoutLijst, knopPrimair, knopTekst, knopTweede, VasteActies, Veld } from "@/components/Formulier";
import { IconLogo, IconPijlLinks, IconReis } from "@/components/Iconen";
import { Kaart } from "@/components/Onderdelen";
import { standaardInvoer, ToeslagEditor } from "@/components/ToeslagEditor";
import { ToeslagWeergave } from "@/components/ToeslagWeergave";
import { opslag } from "@/lib/db/repository";
import { leesUurloon } from "@/lib/domain/getallen";
import { leesRegelInvoer, type RegelInvoer } from "@/lib/domain/toeslagen";
import { nl } from "@/lib/i18n/nl";
import { beginschermGezien } from "@/components/Beginscherm";
import { maakStandaardReiskosten } from "@/lib/domain/standaard";
import { zoekAdres } from "@/lib/pdok";
import { leesThema } from "@/lib/thema";

const AANTAL_STAPPEN = 3;

const VOORBEELD_BALK = [
  { groei: 6, kleur: "var(--rit)" },
  { groei: 1, kleur: "var(--vlak)" },
  { groei: 0.5, kleur: "var(--pauze-betaald)" },
  { groei: 3, kleur: "var(--rit)" },
  { groei: 0.6, kleur: "var(--pauze-onbetaald)" },
  { groei: 3, kleur: "var(--rit)" },
];

function VoorbeeldKaart() {
  return (
    <Kaart aria-hidden>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-tekst-zacht">{nl.welkom.voorbeeldDatum}</p>
        <span className="rounded-lg bg-vlak px-2 py-0.5 text-xs font-semibold text-tekst-zacht">
          {nl.welkom.voorbeeld}
        </span>
      </div>
      <p className="font-display mt-2 text-[min(2.25rem,11vw)] leading-none font-semibold tabular-nums">
        07:30 <span className="font-sans font-normal text-tekst-zacht">→</span> 16:00
      </p>
      <div className="mt-4 flex h-2.5 gap-1" aria-hidden="true">
        {VOORBEELD_BALK.map(({ groei, kleur }, i) => (
          <span key={i} className="rounded-full" style={{ flexGrow: groei, flexBasis: 0, background: kleur }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
        <span className="rounded-lg bg-primair px-2.5 py-1 text-op-primair">Lijn 1 · dwn 2</span>
        <span className="rounded-lg bg-primair px-2.5 py-1 text-op-primair">dwn 3</span>
        <span className="rounded-lg bg-vlak px-2.5 py-1">A → B</span>
      </div>
    </Kaart>
  );
}

export default function WelkomPagina() {
  const router = useRouter();
  const [stap, setStap] = useState(0);
  const [accountMelding, setAccountMelding] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [opslagFout, setOpslagFout] = useState(false);
  const [adres, setAdres] = useState("");
  const [adresFout, setAdresFout] = useState(false);

  const [naam, setNaam] = useState("");
  const [beroep, setBeroep] = useState("");
  const [uurloonTekst, setUurloonTekst] = useState("");
  const [toonFouten, setToonFouten] = useState(false);

  const [rijen, setRijen] = useState<RegelInvoer[]>(standaardInvoer);
  const [aanpassen, setAanpassen] = useState(false);
  const [toonTabelFouten, setToonTabelFouten] = useState(false);
  const tabel = useMemo(() => leesRegelInvoer(rijen), [rijen]);

  useEffect(() => {
    opslag
      .haalGebruiker()
      .then((gebruiker) => {
        if (gebruiker) router.replace("/");
      })
      .catch(() => undefined);
  }, [router]);

  const uurloon = leesUurloon(uurloonTekst);
  const foutNaam = toonFouten && !naam.trim() ? nl.profiel.foutNaam : undefined;
  const foutBeroep = toonFouten && !beroep.trim() ? nl.profiel.foutBeroep : undefined;
  const foutUurloon = toonFouten && uurloon === null ? nl.profiel.foutUurloon : undefined;

  const naarToeslagen = () => {
    setToonFouten(true);
    if (naam.trim() && beroep.trim() && uurloon !== null) setStap(2);
  };

  const naarPremium = () => {
    setToonTabelFouten(true);
    if (tabel.fouten.length > 0) setAanpassen(true);
    else setStap(3);
  };

  const afronden = async () => {
    if (uurloon === null) return;
    setBezig(true);
    setOpslagFout(false);
    try {
      // Het adres is niet verplicht. Wordt het niet gevonden, dan kun je het later invullen bij Reiskosten.
      let reiskosten = maakStandaardReiskosten();
      if (adres.trim() && !adresFout) {
        const gevonden = await zoekAdres(adres);
        if (!gevonden) {
          setAdresFout(true);
          setBezig(false);
          return;
        }
        reiskosten = {
          ...reiskosten,
          adres: gevonden.weergave,
          lat: gevonden.lat,
          lon: gevonden.lon,
          buitenAmsterdam: gevonden.woonplaats.toLowerCase() !== "amsterdam",
        };
      }
      await opslag.rondWelkomAf({ naam, beroep, uurloon, thema: leesThema(), regels: tabel.regels, reiskosten });
      beginschermGezien();
      router.replace("/");
    } catch {
      setOpslagFout(true);
      setBezig(false);
    }
  };

  if (stap === 0) {
    return (
      <div className="flex min-h-[calc(100dvh-env(safe-area-inset-top)-1.5rem)] flex-col pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="flex items-center gap-2">
          <IconLogo />
          <span className="font-display text-2xl font-semibold">{nl.app.naam}</span>
        </div>
        <div className="mt-5">
          <VoorbeeldKaart />
        </div>
        <h1 className="font-display mt-6 text-[min(2.25rem,10.5vw)] leading-tight font-semibold">
          {nl.welkom.koptekst1}
          <br />
          {nl.welkom.koptekst2}
        </h1>
        <p className="mt-2 text-tekst-zacht">{nl.welkom.uitleg}</p>
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <button type="button" className={knopPrimair} onClick={() => setStap(1)}>
            {nl.welkom.snelBeginnen}
          </button>
          <button type="button" className={knopTweede} onClick={() => setAccountMelding(true)}>
            {nl.welkom.accountAanmaken}
          </button>
          <Link href="/welkom/terugzetten" className={`${knopTekst} self-center`}>
            {nl.welkom.backupTerugzetten}
          </Link>
          <p role="status" className="text-center text-sm text-tekst-zacht">
            {accountMelding ? nl.welkom.binnenkort : nl.welkom.voetnoot}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex min-h-11 items-center gap-3">
        <button
          type="button"
          aria-label={nl.algemeen.terug}
          onClick={() => setStap(stap - 1)}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-rand bg-kaart"
        >
          <IconPijlLinks />
        </button>
        <span className="text-tekst-zacht">{nl.welkom.stap(stap, AANTAL_STAPPEN)}</span>
      </div>

      {stap === 1 && (
        <>
          <h1 className="font-display mt-4 text-[min(2rem,9.5vw)] leading-tight font-semibold">
            {nl.welkom.gegevensTitel}
          </h1>
          <p className="mt-1 text-tekst-zacht">{nl.welkom.gegevensUitleg}</p>
          <div className="mt-5 flex flex-col gap-4">
            <Veld
              label={nl.profiel.naam}
              placeholder={nl.profiel.naamVoorbeeld}
              autoComplete="given-name"
              value={naam}
              onChange={(e) => setNaam(e.target.value)}
              fout={foutNaam}
            />
            <Veld
              label={nl.profiel.beroep}
              placeholder={nl.profiel.beroepVoorbeeld}
              value={beroep}
              onChange={(e) => setBeroep(e.target.value)}
              fout={foutBeroep}
            />
            <Veld
              label={nl.profiel.uurloon}
              placeholder={nl.profiel.uurloonVoorbeeld}
              hint={nl.profiel.uurloonHint}
              inputMode="decimal"
              autoComplete="off"
              value={uurloonTekst}
              onChange={(e) => setUurloonTekst(e.target.value)}
              fout={foutUurloon}
            />
          </div>
          <VasteActies>
            <button type="button" className={knopPrimair} onClick={naarToeslagen}>
              {nl.welkom.volgende}
            </button>
          </VasteActies>
        </>
      )}

      {stap === 2 && (
        <>
          <h1 className="font-display mt-4 text-[min(2rem,9.5vw)] leading-tight font-semibold">
            {nl.welkom.toeslagenTitel}
          </h1>
          <p className="mt-1 text-tekst-zacht">{nl.welkom.toeslagenUitleg}</p>
          <p className="mt-1 text-sm text-tekst-zacht">{nl.toeslagen.uitleg}</p>
          {aanpassen ? (
            <div className="mt-4">
              <ToeslagEditor rijen={rijen} onWijzig={setRijen} />
            </div>
          ) : (
            <Kaart className="mt-4">
              <ToeslagWeergave regels={tabel.regels} />
              <div className="mt-2 flex justify-end">
                <button type="button" className={knopTekst} onClick={() => setAanpassen(true)}>
                  {nl.toeslagen.aanpassen}
                </button>
              </div>
            </Kaart>
          )}
          <FoutLijst fouten={toonTabelFouten ? tabel.fouten : []} />
          <VasteActies>
            <button type="button" className={knopPrimair} onClick={naarPremium}>
              {nl.welkom.volgende}
            </button>
          </VasteActies>
        </>
      )}

      {stap === 3 && (
        <>
          <h1 className="font-display mt-4 text-[min(2rem,9.5vw)] leading-tight font-semibold">
            {nl.welkom.premiumTitel}
          </h1>
          <p className="mt-1 text-tekst-zacht">{nl.welkom.premiumUitleg}</p>
          <Kaart className="mt-4 flex flex-col gap-2">
            <IconReis className="text-primair-tekst" />
            <Veld
              label={nl.reiskosten.adres}
              hint={nl.reiskosten.adresHint}
              autoComplete="street-address"
              value={adres}
              onChange={(e) => {
                setAdres(e.target.value);
                setAdresFout(false);
              }}
            />
            <p className="text-sm text-tekst-zacht">{nl.reiskosten.adresPrivacy}</p>
            {adresFout && (
              <p role="alert" className="text-sm text-waarschuwing">
                {nl.welkom.adresNietGevonden}
              </p>
            )}
          </Kaart>
          <p className="mt-4 text-center text-sm text-tekst-zacht">{nl.welkom.privacy}</p>
          {opslagFout && (
            <p role="alert" className="mt-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
              {nl.algemeen.opslagFout}
            </p>
          )}
          <VasteActies>
            <button type="button" className={knopPrimair} disabled={bezig} onClick={afronden}>
              {nl.welkom.klaar}
            </button>
          </VasteActies>
        </>
      )}
    </div>
  );
}
