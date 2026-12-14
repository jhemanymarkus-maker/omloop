"use client";

import { useState } from "react";
import { knopPrimair, knopTweede, Schakelaar, Veld } from "@/components/Formulier";
import { Kaart, PaginaKop, PeriodeKiezer, Regel, Segment } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { leesUurloon, toonGetal } from "@/lib/domain/getallen";
import { bedragTekst, datumKort, datumLang, maandTekst } from "@/lib/domain/opmaak";
import { nuInAmsterdam, periodeVan, verschuifPeriode, type PeriodeSoort } from "@/lib/domain/periode";
import { berekenReiskosten } from "@/lib/domain/reiskosten";
import type { Locatiecode, Reiskosten } from "@/lib/domain/schema";
import { maakStandaardReiskosten } from "@/lib/domain/standaard";
import { nl } from "@/lib/i18n/nl";
import { zoekAdres } from "@/lib/pdok";

const t = nl.reiskosten;
const SOORTEN: PeriodeSoort[] = ["dag", "week", "maand"];

const kmTekst = (km: number) => toonGetal(km, 1);

function periodeTitel(soort: PeriodeSoort, datum: string): string {
  if (soort === "dag") return datumLang(datum);
  if (soort === "maand") return maandTekst(datum);
  const { van, tot } = periodeVan("week", datum);
  return nl.overzicht.weekTitel(datumKort(van), datumKort(tot));
}

// Je adres en je regeling. Het adres wordt één keer opgezocht bij PDOK.
function Regeling({ begin, opOpgeslagen }: { begin: Reiskosten; opOpgeslagen: () => void }) {
  const [adres, setAdres] = useState(begin.adres ?? "");
  const [plek, setPlek] = useState(begin.lat !== undefined ? { lat: begin.lat, lon: begin.lon as number, weergave: begin.adres ?? "" } : null);
  const [buiten, setBuiten] = useState(begin.buitenAmsterdam);
  const [woonplaats, setWoonplaats] = useState("");
  const [perKm, setPerKm] = useState(toonGetal(begin.centPerKm / 100, 2));
  const [max, setMax] = useState(toonGetal(begin.maxCentPerDag / 100, 2));
  const [zoeken, setZoeken] = useState<"" | "bezig" | "niet">("");
  const [toonFouten, setToonFouten] = useState(false);
  const [melding, setMelding] = useState<"" | "ok" | "fout">("");

  const euroPerKm = leesUurloon(perKm);
  const euroMax = leesUurloon(max);

  const opzoeken = async () => {
    if (!adres.trim()) return;
    setZoeken("bezig");
    const gevonden = await zoekAdres(adres);
    if (!gevonden) {
      setZoeken("niet");
      return;
    }
    setZoeken("");
    setPlek(gevonden);
    setAdres(gevonden.weergave);
    setWoonplaats(gevonden.woonplaats);
    if (gevonden.woonplaats) setBuiten(gevonden.woonplaats.toLowerCase() !== "amsterdam");
  };

  const bewaren = async () => {
    setToonFouten(true);
    setMelding("");
    if (euroPerKm === null || euroMax === null) return;
    try {
      await opslag.werkGebruikerBij({
        reiskosten: {
          ...begin,
          buitenAmsterdam: buiten,
          centPerKm: Math.round(euroPerKm * 100),
          maxCentPerDag: Math.round(euroMax * 100),
          adres: plek ? plek.weergave : undefined,
          lat: plek?.lat,
          lon: plek?.lon,
        },
      });
      setMelding("ok");
      opOpgeslagen();
    } catch {
      setMelding("fout");
    }
  };

  return (
    <Kaart>
      <h2 className="mb-1 font-semibold">{t.regeling}</h2>
      <p className="mb-3 text-sm text-tekst-zacht">{t.uitleg}</p>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Veld
            label={t.adres}
            hint={t.adresHint}
            autoComplete="street-address"
            value={adres}
            onChange={(e) => {
              setAdres(e.target.value);
              setPlek(null);
            }}
          />
          <button type="button" className={knopTweede} onClick={opzoeken} disabled={zoeken === "bezig"}>
            {zoeken === "bezig" ? t.adresBezig : t.adresZoeken}
          </button>
          <p role="status" className="text-sm">
            {zoeken === "niet" ? (
              <span className="text-waarschuwing">{t.adresNietGevonden}</span>
            ) : plek ? (
              <span className="font-semibold">
                {t.adresGevonden(plek.weergave)} {woonplaats && t.woonplaats(woonplaats)}
              </span>
            ) : null}
          </p>
          <p className="text-sm text-tekst-zacht">{t.adresPrivacy}</p>
        </div>
        <Schakelaar label={t.buitenAmsterdam} uitleg={t.buitenAmsterdamUitleg} aan={buiten} onWijzig={setBuiten} />
        <Veld
          label={t.perKm}
          inputMode="decimal"
          autoComplete="off"
          value={perKm}
          onChange={(e) => setPerKm(e.target.value)}
          fout={toonFouten && euroPerKm === null ? t.foutBedrag : undefined}
        />
        <Veld
          label={t.maxPerDag}
          inputMode="decimal"
          autoComplete="off"
          value={max}
          onChange={(e) => setMax(e.target.value)}
          fout={toonFouten && euroMax === null ? t.foutBedrag : undefined}
        />
        <button type="button" className={knopPrimair} onClick={bewaren}>
          {nl.algemeen.opslaan}
        </button>
        <p role="status" className={`min-h-5 text-center text-sm ${melding === "fout" ? "text-waarschuwing" : "text-geld"}`}>
          {melding === "ok" ? nl.algemeen.opgeslagen : melding === "fout" ? nl.algemeen.opslagFout : ""}
        </p>
      </div>
    </Kaart>
  );
}

// Een plek uit je rooster waarvan nog niet bekend is waar die ligt.
function OntbrekendePlek({ locatie, opOpgeslagen }: { locatie: Locatiecode; opOpgeslagen: () => void }) {
  const [adres, setAdres] = useState(locatie.adres ?? "");
  const [status, setStatus] = useState<"" | "bezig" | "niet">("");

  const opzoeken = async () => {
    if (!adres.trim()) return;
    setStatus("bezig");
    const gevonden = await zoekAdres(adres);
    if (!gevonden) {
      setStatus("niet");
      return;
    }
    await opslag.bewaarLocatiecode({ ...locatie, adres: gevonden.weergave, lat: gevonden.lat, lon: gevonden.lon });
    setStatus("");
    opOpgeslagen();
  };

  return (
    <li className="flex flex-col gap-2 py-3">
      <Veld label={t.beginpuntAdres(locatie.code)} hint={locatie.naam} value={adres} onChange={(e) => setAdres(e.target.value)} />
      <button type="button" className={knopTweede} onClick={opzoeken} disabled={status === "bezig"}>
        {status === "bezig" ? t.adresBezig : t.adresZoeken}
      </button>
      {status === "niet" && (
        <p role="alert" className="text-sm text-waarschuwing">
          {t.adresNietGevonden}
        </p>
      )}
    </li>
  );
}

export default function ReiskostenPagina() {
  const [soort, setSoort] = useState<PeriodeSoort>("week");
  const [datum, setDatum] = useState(() => nuInAmsterdam().datum);
  const { gegevens, fout, herladen } = useGegevens(async () => ({
    gebruiker: await opslag.haalGebruiker(),
    diensten: await opslag.haalAlleDiensten(),
    locaties: await opslag.haalLocatiecodes(),
  }));

  const regeling = gegevens?.gebruiker?.reiskosten;
  const locaties = gegevens?.locaties ?? [];
  const { van, tot } = periodeVan(soort, datum);
  const inPeriode = (gegevens?.diensten ?? []).filter(({ dienst }) => dienst.datum >= van && dienst.datum <= tot);
  const uitkomsten = inPeriode.map(({ dienst }) => ({ dienst, reis: berekenReiskosten(regeling, dienst, locaties) }));
  const totaalCent = uitkomsten.reduce((som, u) => som + (u.reis.ok ? u.reis.cent : 0), 0);

  // Plekken uit al je diensten waarvan we niet weten waar ze liggen.
  const gebruikteCodes = new Set((gegevens?.diensten ?? []).flatMap(({ dienst }) => [dienst.opkomstlocatie, dienst.eindlocatie]).filter(Boolean));
  const ontbrekend = [...gebruikteCodes]
    .map((code) => locaties.find((l) => l.code === code) ?? { code })
    .filter((l) => l.lat === undefined);

  const bovenaan =
    !regeling?.buitenAmsterdam ? t.amsterdam : regeling.lat === undefined && regeling.afstandKm <= 0 ? t.geenAdres : null;

  return (
    <>
      <PaginaKop titel={t.titel} terugNaar="/menu" />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && (
        <div className="flex flex-col gap-4">
          {bovenaan ? (
            <Kaart>
              <p className="text-tekst-zacht">{bovenaan}</p>
            </Kaart>
          ) : (
            <>
              <Segment
                label={nl.overzicht.keuze}
                opties={SOORTEN.map((optie) => ({ waarde: optie, tekst: nl.overzicht[optie] }))}
                waarde={soort}
                opKies={setSoort}
              />
              <PeriodeKiezer
                titel={periodeTitel(soort, datum)}
                vorigeLabel={nl.overzicht.vorige}
                volgendeLabel={nl.overzicht.volgende}
                opVorige={() => setDatum(verschuifPeriode(soort, datum, -1))}
                opVolgende={() => setDatum(verschuifPeriode(soort, datum, 1))}
              />
              <Kaart>
                <dl>
                  {uitkomsten.map(({ dienst, reis }) => (
                    <Regel
                      key={dienst.id}
                      label={t.dienstRegel(datumKort(dienst.datum), reis.ok ? kmTekst(reis.km) : "?")}
                      waarde={reis.ok ? bedragTekst(reis.cent) : "–"}
                    />
                  ))}
                  <div className="mt-1 border-t border-rand pt-1">
                    <Regel label={t.deze} waarde={bedragTekst(totaalCent)} sterk />
                  </div>
                </dl>
                <p className="mt-1 text-sm text-tekst-zacht">
                  {nl.overzicht.aantal(uitkomsten.length)} · {t.apart}
                </p>
                {regeling?.lat !== undefined && <p className="text-sm text-tekst-zacht">{t.hemelsbreed}</p>}
              </Kaart>
            </>
          )}

          {regeling?.lat !== undefined && ontbrekend.length > 0 && (
            <Kaart>
              <h2 className="font-semibold">{t.beginpunten}</h2>
              <p className="text-sm text-tekst-zacht">{t.beginpuntenUitleg}</p>
              <ul className="divide-y divide-rand">
                {ontbrekend.map((locatie) => (
                  <OntbrekendePlek key={locatie.code} locatie={locatie} opOpgeslagen={() => void herladen()} />
                ))}
              </ul>
            </Kaart>
          )}

          <Regeling key={JSON.stringify(regeling ?? null)} begin={regeling ?? maakStandaardReiskosten()} opOpgeslagen={() => void herladen()} />
        </div>
      )}
    </>
  );
}
