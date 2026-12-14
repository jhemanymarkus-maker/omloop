"use client";

import Link from "next/link";
import { Beginscherm } from "@/components/Beginscherm";
import { knopTekst } from "@/components/Formulier";
import { useCallback, useState } from "react";
import { IconPijlLinks, IconPijlRechts } from "@/components/Iconen";
import { eenRegelStijl, Kaart, LegeToestand } from "@/components/Onderdelen";
import { TijdBalk } from "@/components/TijdBalk";
import { ToevoegenKnop } from "@/components/ToevoegenKnop";
import { WeekCarrousel } from "@/components/WeekStrook";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { begroeting, tijdTekst, vindHuidigeDienst, type HuidigeDienst } from "@/lib/domain/home";
import { bepaalAanloop } from "@/lib/domain/inDienst";
import { plaatsTekst } from "@/lib/domain/locaties";
import { bedragTekst, datumKort, datumLang } from "@/lib/domain/opmaak";
import { berekenDiensten, binnenPeriode, dagStatus, maakOverzicht, type BerekendeDienst } from "@/lib/domain/overzicht";
import { periodeVan, verschuifPeriode, type Nu } from "@/lib/domain/periode";
import type { BlokCompleet, Locatiecode } from "@/lib/domain/schema";
import { duurTekst, minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";
import { useNu } from "@/lib/useNu";
import { useOmlaagVegen } from "@/lib/useOmlaagVegen";

const t = nl.home;

const tijden = (van: number, tot: number) => `${minNaarTijd(van)} - ${minNaarTijd(tot)}`;

// Kort overzicht van de volgende of lopende dienst. Tik erop voor alles.
function DienstKaart({ huidig, nu, locaties }: { huidig: HuidigeDienst; nu: Nu; locaties: Locatiecode[] }) {
  const { dienst, blokken } = huidig.rij;
  const eersteWagen = blokken.find((b) => b.wagendienst);
  const aanloop = eersteWagen && bepaalAanloop(dienst, blokken).voorWagen.get(eersteWagen.id);

  return (
    <Kaart className="!p-0">
      <Link
        href={`/shift?id=${dienst.id}&terug=/`}
        aria-label={t.dienstOpenen(datumLang(dienst.datum))}
        className="block rounded-[1.75rem] p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-sm font-bold tracking-wide text-primair-tekst uppercase">
            {huidig.staat === "lopend" ? t.nuBezig : t.volgendeDienst}
          </h2>
          <p className="text-sm text-tekst-zacht">
            {datumKort(dienst.datum)} · {tijdTekst(huidig, nu)}
          </p>
        </div>

        <p className="font-display mt-2 text-[min(3rem,10.8vw)] leading-none font-bold whitespace-nowrap tabular-nums">
          {minNaarTijd(dienst.vanMin)} <span className="text-tekst-zacht">→</span> {minNaarTijd(dienst.totMin)}
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold">{nl.shift.dienstKort(dienst.dienstnummer)}</p>
            {dienst.opkomstlocatie && <p className="text-tekst-zacht">{t.opkomst(plaatsTekst(dienst.opkomstlocatie, locaties))}</p>}
            {aanloop && (
              <p className="font-semibold">
                {t.aanloopOm(nl.shift.aanloopTitel[aanloop.soort], minNaarTijd(aanloop.vanMin), plaatsTekst(aanloop.locatie, locaties))}
              </p>
            )}
          </div>
          <IconPijlRechts aria-hidden="true" className="shrink-0 text-tekst-zacht" />
        </div>

        <TijdBalk blokken={blokken} />
      </Link>
    </Kaart>
  );
}

// Korte info over de dag waarop je tikte. Tik erop voor de hele dienst.
function DagInfo({ datum, rij, laatste, locaties }: { datum: string; rij?: BerekendeDienst; laatste?: string; locaties: Locatiecode[] }) {
  if (!rij) {
    return (
      <Kaart className="mt-3">
        <p className="text-tekst-zacht">{datumLang(datum)}</p>
        <p className="font-display mt-1 text-xl font-semibold">{dagStatus(datum, laatste) === "vrij" ? nl.kalender.vrij : nl.kalender.onbekend}</p>
        <Link href={`/toevoegen/handmatig?datum=${datum}`} className={`${knopTekst} -ml-2 mt-1`}>
          {nl.kalender.dienstToevoegen}
        </Link>
      </Kaart>
    );
  }
  const { dienst, blokken } = rij;
  const wagens = blokken.flatMap((b) => (b.wagendienst ? [nl.shift.wagen(b.wagendienst.lijn, b.wagendienst.dwn)] : []));
  return (
    <Kaart className="mt-3 !p-0">
      <Link href={`/shift?id=${dienst.id}&terug=/`} aria-label={t.dienstOpenen(datumLang(dienst.datum))} className="block rounded-[1.75rem] p-5">
        <p className="text-tekst-zacht">{datumLang(dienst.datum)}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="font-display text-[min(1.875rem,9vw)] leading-tight font-bold whitespace-nowrap tabular-nums">
            {minNaarTijd(dienst.vanMin)} <span className="text-tekst-zacht">→</span> {minNaarTijd(dienst.totMin)}
          </p>
          <IconPijlRechts aria-hidden="true" className="shrink-0 text-tekst-zacht" />
        </div>
        <p className="mt-1 font-semibold">{nl.shift.dienstKort(dienst.dienstnummer)}</p>
        {dienst.opkomstlocatie && <p className="text-tekst-zacht">{t.opkomst(plaatsTekst(dienst.opkomstlocatie, locaties))}</p>}
        {wagens.length > 0 && <p className="mt-1 text-sm font-semibold">{wagens.join("  ·  ")}</p>}
      </Link>
    </Kaart>
  );
}

function Week({ rijen, nu, laatste, locaties }: { rijen: BerekendeDienst[]; nu: Nu; laatste?: string; locaties: Locatiecode[] }) {
  const [datum, setDatum] = useState(nu.datum);
  const [gekozen, setGekozen] = useState<string>();
  const periode = periodeVan("week", datum);
  const dezeWeek = periode.van === periodeVan("week", nu.datum).van;
  // Tik je op een dag, dan zie je de uren en het bedrag van die dag; anders van de hele week.
  const totaal = maakOverzicht(binnenPeriode(rijen, gekozen ? { van: gekozen, tot: gekozen } : periode));
  const naarWeek = (nieuw: string) => {
    setDatum(nieuw);
    setGekozen(undefined);
  };
  const verschuif = (stappen: number) => naarWeek(verschuifPeriode("week", datum, stappen));
  const knop = "grid size-11 shrink-0 place-items-center rounded-full";
  const tegel = "min-w-[10rem] flex-1 rounded-[1.75rem] border border-rand bg-kaart p-4";
  const getal = "font-display mt-1 text-[min(1.375rem,7vw)] leading-tight font-bold whitespace-nowrap tabular-nums";

  return (
    <section aria-labelledby="week-titel">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <div className="flex min-w-0 items-center">
          <button type="button" aria-label={t.vorigeWeek} onClick={() => verschuif(-1)} className={`${knop} -ml-3`}>
            <IconPijlLinks />
          </button>
          <h2 id="week-titel" aria-live="polite" className="font-semibold whitespace-nowrap">
            {dezeWeek ? t.dezeWeek : nl.overzicht.weekTitel(datumKort(periode.van), datumKort(periode.tot))}
          </h2>
          <button type="button" aria-label={t.volgendeWeek} onClick={() => verschuif(1)} className={knop}>
            <IconPijlRechts />
          </button>
        </div>
        <Link href="/kalender" className={knopTekst}>
          {t.naarKalender}
        </Link>
      </div>
      <WeekCarrousel
        rijen={rijen}
        datum={datum}
        vandaag={nu.datum}
        laatste={laatste}
        gekozen={gekozen}
        opKies={(dag) => setGekozen(gekozen === dag ? undefined : dag)}
        opWeek={naarWeek}
      />
      <div aria-live="polite">
        {gekozen && <DagInfo datum={gekozen} rij={rijen.find((r) => r.dienst.datum === gekozen)} laatste={laatste} locaties={locaties} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-3" aria-live="polite">
        <div className={tegel}>
          <p className="text-sm text-tekst-zacht">{gekozen ? t.dagGewerkt(datumKort(gekozen)) : t.weekGewerkt}</p>
          <p className={getal}>{duurTekst(totaal.gewerkteMin)}</p>
          <p className="text-sm text-tekst-zacht">{nl.overzicht.aantal(totaal.aantalDiensten)}</p>
        </div>
        <div className={tegel}>
          <p className="text-sm text-tekst-zacht">{gekozen ? t.dagBruto(datumKort(gekozen)) : t.weekBruto}</p>
          <p className={`${getal} text-geld`}>{bedragTekst(totaal.totaalCent)}</p>
          <p className="text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
        </div>
      </div>
    </section>
  );
}

export default function HomePagina() {
  const nu = useNu();
  const [opnieuw, setOpnieuw] = useState(0);
  const terughalen = useCallback(() => setOpnieuw((n) => n + 1), []);
  useOmlaagVegen(terughalen);
  const { gegevens, fout } = useGegevens(async () => {
    const [lijst, gebruiker, locaties] = await Promise.all([opslag.haalAlleDiensten(), opslag.haalGebruiker(), opslag.haalLocatiecodes()]);
    return {
      ...berekenDiensten(lijst, gebruiker?.loopafrekentijdMeetellen ?? false),
      naam: gebruiker?.naam ?? "",
      beroep: gebruiker?.beroep ?? "",
      locaties,
    };
  });

  if (fout) {
    return (
      <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
        {nl.algemeen.opslagFout}
      </p>
    );
  }
  if (!gegevens) return null;

  const { rijen, mislukt, naam, beroep, locaties } = gegevens;
  const huidig = vindHuidigeDienst(rijen, nu);
  const laatste = rijen.at(-1)?.dienst.datum;
  const vandaagDienst = rijen.some((r) => r.dienst.datum === nu.datum);
  const vandaag = vandaagDienst ? "" : dagStatus(nu.datum, laatste) === "vrij" ? t.vandaagVrij : t.vandaagOnbekend;
  const groet = t.groet(begroeting(nu.minuten), naam);

  return (
    <>
      <Beginscherm begroeting={begroeting(nu.minuten)} naam={naam} beroep={beroep} opnieuw={opnieuw} />
      <header className="mb-5">
        <p className="text-tekst-zacht">{datumLang(nu.datum)}</p>
        <h1 className="font-display leading-tight font-semibold whitespace-nowrap" style={eenRegelStijl(groet, 2)}>
          {groet}
        </h1>
        {vandaag && rijen.length > 0 && <p className="mt-1 font-semibold">{vandaag}</p>}
      </header>

      <div className="flex flex-col gap-4">
        {mislukt > 0 && (
          <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
            {nl.overzicht.mislukt(mislukt)}
          </p>
        )}
        {rijen.length === 0 && mislukt === 0 && (
          <LegeToestand tekst={t.leeg}>
            <ToevoegenKnop />
          </LegeToestand>
        )}
        {rijen.length > 0 && !huidig && (
          <LegeToestand tekst={t.geenVolgende}>
            <ToevoegenKnop />
          </LegeToestand>
        )}
        {huidig && <DienstKaart huidig={huidig} nu={nu} locaties={locaties} />}
        {rijen.length > 0 && <Week rijen={rijen} nu={nu} laatste={laatste} locaties={locaties} />}
      </div>
    </>
  );
}
