"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense } from "react";
import { knopPrimair, knopTekst, knopTweede, useVraag, VasteActies } from "@/components/Formulier";
import { IconPijlRechts } from "@/components/Iconen";
import { DotBedrag, Kaart, LegeToestand, PaginaKop, Regel, Waarschuwingen } from "@/components/Onderdelen";
import { BLOK_KLEUR, TijdBalk } from "@/components/TijdBalk";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { blokDuur, controleerDienst } from "@/lib/domain/berekening";
import { toonGetal } from "@/lib/domain/getallen";
import { bedragTekst, datumLang } from "@/lib/domain/opmaak";
import { berekenDiensten, perPercentage, type BerekendeDienst } from "@/lib/domain/overzicht";
import { bepaalAanloop, type Aanloop, type AanloopSoort } from "@/lib/domain/inDienst";
import { heeftExtraInfo, plaatsTekst } from "@/lib/domain/locaties";
import { berekenReiskosten } from "@/lib/domain/reiskosten";
import { isUitruk, passagiersritten, ritLabel, zichtbareRitten } from "@/lib/domain/ritten";
import type { BlokCompleet, Locatiecode, Reiskosten, Rit } from "@/lib/domain/schema";
import { duurTekst, minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

const t = nl.shift;

const Label = ({ tekst }: { tekst: string }) => (
  <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px]">{tekst}</span>
);

// Eén regel in het rooster, als tijdlijn: begintijd | stip | omschrijving | duur.
// Alle eerste regels hebben dezelfde hoogte (24 px), zodat tijd, titel en duur op één lijn staan.
// Lijn en dwn blijven groot en opvallend (groot = wagendienst).
function RoosterRij({ van, tot, duur, stip, titel, onder, groot = false, zacht = false }: {
  van: string; tot: string; duur: string; stip: React.CSSProperties; titel: string; onder?: string; groot?: boolean; zacht?: boolean;
}) {
  return (
    <div className="grid grid-cols-[3.25rem_1rem_minmax(0,1fr)_auto] gap-x-3">
      <div className="tabular-nums">
        <p className={`text-[15px] leading-6 font-semibold ${zacht ? "text-tekst-zacht" : ""}`}>{van}</p>
        <p className="text-[13px] leading-5 text-tekst-zacht">{tot}</p>
      </div>
      <div className="relative flex justify-center">
        <span aria-hidden="true" className="relative mt-[6px] size-3 rounded-full" style={stip} />
      </div>
      <div className="min-w-0">
        <p className={groot ? "text-lg leading-6 font-bold" : `text-[15px] leading-6 ${zacht ? "font-medium" : "font-semibold"}`}>{titel}</p>
        {onder && <p className="mt-0.5 text-[13px] leading-5 text-tekst-zacht">{onder}</p>}
      </div>
      <p className="text-[13px] leading-6 font-medium text-tekst-zacht tabular-nums">{duur}</p>
    </div>
  );
}

function RitRegel({ rit, dwn, locaties }: { rit: Rit; dwn: string; locaties: Locatiecode[] }) {
  const uitruk = isUitruk(rit);
  const route = uitruk
    ? t.route(plaatsTekst(rit.vanHalte, locaties), rit.totHalte)
    : t.route(rit.vanHalte, rit.totHalte);
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
      <span className="text-[15px] font-medium tabular-nums">
        {minNaarTijd(rit.vanMin)} – {minNaarTijd(rit.totMin)}
      </span>
      <span className="text-base font-bold">{ritLabel(rit, dwn)}</span>
      {(rit.vanHalte || rit.totHalte) && <span className="w-full text-sm text-tekst-zacht">{route}</span>}
      {uitruk && <span className="w-full text-sm font-semibold">{t.uitrukUitleg}</span>}
    </li>
  );
}

function BlokInhoud({ blok, locaties, aanloopSoort }: { blok: BlokCompleet; locaties: Locatiecode[]; aanloopSoort?: AanloopSoort }) {
  const wagen = blok.wagendienst;
  const halveRitten = passagiersritten(wagen?.ritten ?? []).length;
  const uitruk = wagen?.ritten.find(isUitruk);
  const onder = wagen
    ? [
        uitruk ? t.uitrijden(plaatsTekst(uitruk.vanHalte, locaties)) : "",
        halveRitten > 0 ? t.aantalRitten(halveRitten) : "",
        wagen.extraCode ? t.extraCode(wagen.extraCode) : "",
      ]
    : [aanloopSoort ? t.aanloopUitleg[aanloopSoort] : "", blok.locatie ?? "", blok.soort === "overig" ? (blok.opmerking ?? "") : ""];
  const onderTekst = onder.filter(Boolean).join(" · ");

  return (
    <RoosterRij
      van={minNaarTijd(blok.vanMin)}
      tot={minNaarTijd(blok.totMin)}
      duur={duurTekst(blokDuur(blok))}
      stip={blok.soort === "onbetaalde_pauze" ? { border: `3px solid ${BLOK_KLEUR[blok.soort]}` } : { background: BLOK_KLEUR[blok.soort] }}
      titel={wagen ? t.wagen(wagen.lijn, wagen.dwn) : aanloopSoort ? t.aanloopTitel[aanloopSoort] : nl.dienst.soorten[blok.soort]}
      groot={!!wagen}
      zacht={!wagen && !aanloopSoort}
      onder={onderTekst}
    />
  );
}

// In dienst nemen of overnemen: telt niet als rit, maar staat bovenaan de uitgeklapte ritten.
function AanloopRitRegel({ aanloop, locaties }: { aanloop: Aanloop; locaties: Locatiecode[] }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
      <span className="text-[15px] font-medium tabular-nums">
        {minNaarTijd(aanloop.vanMin)} – {minNaarTijd(aanloop.totMin)}
      </span>
      <span className="text-base font-bold">{t.aanloopTitel[aanloop.soort]}</span>
      <span className="w-full text-sm text-tekst-zacht">{plaatsTekst(aanloop.locatie, locaties)}</span>
      <span className="w-full text-sm font-semibold">{t.aanloopUitleg[aanloop.soort]}</span>
    </li>
  );
}

// Tijd aan het begin van de dienst zonder eigen regel op het rooster: hier als eigen regel.
function AanloopBlok({ aanloop, locaties }: { aanloop: Aanloop; locaties: Locatiecode[] }) {
  const duur = aanloop.totMin >= aanloop.vanMin ? aanloop.totMin - aanloop.vanMin : aanloop.totMin + 1440 - aanloop.vanMin;
  return (
    <li className="py-3">
      <RoosterRij
        van={minNaarTijd(aanloop.vanMin)}
        tot={minNaarTijd(aanloop.totMin)}
        duur={duurTekst(duur)}
        stip={{ background: BLOK_KLEUR.aanlooptijd }}
        titel={t.aanloopTitel[aanloop.soort]}
        onder={`${plaatsTekst(aanloop.locatie, locaties)} · ${t.aanloopUitleg[aanloop.soort]}`}
      />
    </li>
  );
}

function BlokRegel({
  blok,
  locaties,
  aanloop,
  aanloopSoort,
}: {
  blok: BlokCompleet;
  locaties: Locatiecode[];
  aanloop?: Aanloop;
  aanloopSoort?: AanloopSoort;
}) {
  const ritten = zichtbareRitten(blok.wagendienst?.ritten ?? []);
  const dwn = blok.wagendienst?.dwn ?? "";
  return (
    <li className="py-3">
      <BlokInhoud blok={blok} locaties={locaties} aanloopSoort={aanloopSoort} />
      {ritten.length > 0 && (
        <details className="mt-1 ml-[5.5rem]">
          <summary className={`${knopTekst} cursor-pointer`}>{t.rittenTonen(passagiersritten(ritten).length)}</summary>
          <ul className="divide-y divide-rand">
            {aanloop && <AanloopRitRegel aanloop={aanloop} locaties={locaties} />}
            {ritten.map((rit, i) => (
              <RitRegel key={i} rit={rit} dwn={dwn} locaties={locaties} />
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

function LocatieRegel({ label, code, locaties }: { label: string; code: string; locaties: Locatiecode[] }) {
  if (!code) return null;
  return <Regel label={label} waarde={plaatsTekst(code, locaties)} />;
}

function Dienst({
  rij,
  locaties,
  loopMeetellen,
  reiskosten,
  terug,
  opVerwijderd,
  opGewijzigd,
}: {
  rij: BerekendeDienst;
  locaties: Locatiecode[];
  loopMeetellen: boolean;
  reiskosten?: Reiskosten;
  terug: string;
  opVerwijderd: () => void;
  opGewijzigd: () => void;
}) {
  const reis = berekenReiskosten(reiskosten, rij.dienst, locaties);
  const km = (waarde: number) => toonGetal(waarde, 1);
  const aanloop = bepaalAanloop(rij.dienst, rij.blokken);
  const { dienst, blokken, berekening } = rij;
  const { vraag, vraagBlad } = useVraag({ titel: t.verwijderTitel, uitleg: t.verwijderUitleg, ja: t.verwijderJa, nee: t.verwijderNee });
  const verdeling = perPercentage([rij]);

  const verwijderen = async () => {
    if (!(await vraag())) return;
    await opslag.verwijderDienst(dienst.id);
    opVerwijderd();
  };

  return (
    <>
      <PaginaKop titel={datumLang(dienst.datum)} terugNaar={terug} />

      {/* Hoofdkaart: blauw = uren en rooster */}
      <Kaart kleur="blauw" groot>
        <p className="dot text-[min(2.625rem,10.5vw)] leading-none whitespace-nowrap">
          {minNaarTijd(dienst.vanMin)}<span className="pijl" aria-label="tot">→</span>{minNaarTijd(dienst.totMin)}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Label tekst={t.dienstKort(dienst.dienstnummer)} />
          {dienst.opkomstlocatie && dienst.eindlocatie && <Label tekst={t.route(dienst.opkomstlocatie, dienst.eindlocatie)} />}
          <Label tekst={t.lengteKort(duurTekst(dienst.dienstlengteMin))} />
        </div>

        <TijdBalk blokken={blokken} />
      </Kaart>
      <Waarschuwingen lijst={controleerDienst(dienst, blokken)} />

      <div className="mt-4 flex flex-col gap-4">
        {blokken.length > 0 && (
          <Kaart className="!py-2">
            <ul className="tijdlijn">
              {blokken.map((blok) => (
                <Fragment key={blok.id}>
                  {aanloop.startGat && aanloop.voorWagen.get(blok.id) === aanloop.startGat && (
                    <AanloopBlok aanloop={aanloop.startGat} locaties={locaties} />
                  )}
                  <BlokRegel
                    blok={blok}
                    locaties={locaties}
                    aanloop={aanloop.voorWagen.get(blok.id)}
                    aanloopSoort={aanloop.blokSoort.get(blok.id)}
                  />
                </Fragment>
              ))}
            </ul>
          </Kaart>
        )}

        {(heeftExtraInfo(dienst.opkomstlocatie, locaties) || heeftExtraInfo(dienst.eindlocatie, locaties)) && (
          <Kaart>
            <dl>
              <LocatieRegel label={t.opkomst} code={dienst.opkomstlocatie} locaties={locaties} />
              <LocatieRegel label={t.eind} code={dienst.eindlocatie} locaties={locaties} />
            </dl>
          </Kaart>
        )}

        <Kaart kleur="roze">
          <dl>
            <Regel
              label={t.basis(duurTekst(berekening.gewerkteMin), bedragTekst(Math.round(dienst.tarief.uurloon * 100)))}
              waarde={bedragTekst(berekening.basisCent)}
            />
            <Regel label={t.toeslag} waarde={bedragTekst(berekening.toeslagCent)} />
          </dl>
          <p className="mt-1 text-sm text-tekst-zacht">
            {verdeling.map((r) => t.opPercentage(duurTekst(r.minuten), toonGetal(r.percentage, r.percentage % 1 ? 1 : 0))).join(" · ")}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-rand pt-3">
            <p className="font-semibold">{t.verwachtBruto}</p>
            <p className="text-[min(2rem,9vw)] leading-none"><DotBedrag cent={berekening.totaalCent} /></p>
          </div>
          <p className="text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
          {berekening.loopMin > 0 && (
            <p className="mt-2 text-sm text-tekst-zacht">
              {(loopMeetellen ? t.loopMee : t.loopApart)(duurTekst(berekening.loopMin))}
            </p>
          )}
        </Kaart>

        {reis.ok && (
          <Kaart>
            <dl>
              <Regel label={nl.reiskosten.titel} waarde={bedragTekst(reis.cent)} sterk />
            </dl>
            {reis.delen.map((deel) => (
              <p key={deel.heen ? "heen" : "terug"} className="text-sm text-tekst-zacht">
                {deel.heen ? nl.reiskosten.heen(deel.naar, km(deel.km)) : nl.reiskosten.terug(deel.naar, km(deel.km))}
              </p>
            ))}
            <p className="text-sm text-tekst-zacht">
              {reis.delen.length > 0 ? `${nl.reiskosten.hemelsbreed} ` : ""}
              {nl.reiskosten.apart}
            </p>
          </Kaart>
        )}
        {!reis.ok && reis.reden === "plek_onbekend" && (
          <Kaart>
            <p className="font-semibold">{nl.reiskosten.titel}</p>
            <p className="text-sm text-tekst-zacht">{nl.reiskosten.plekOnbekend(reis.codes.join(" en "))}</p>
          </Kaart>
        )}

        <button type="button" className={knopTweede} onClick={verwijderen}>
          {t.verwijderen}
        </button>
      </div>

      <VasteActies>
        <Link href={`/toevoegen/handmatig?id=${dienst.id}`} className={knopPrimair}>
          {t.aanpassen}
          <IconPijlRechts />
        </Link>
      </VasteActies>
      {vraagBlad}
    </>
  );
}

function Inhoud() {
  const router = useRouter();
  const zoek = useSearchParams();
  const id = zoek.get("id");
  // Waar je vandaan kwam, bijvoorbeeld Home. Alleen paden binnen de app.
  const terugParam = zoek.get("terug");
  const terugVeilig = terugParam && terugParam.startsWith("/") && !terugParam.startsWith("//") ? terugParam : null;
  const { gegevens, fout, opgehaald, herladen } = useGegevens(async () => {
    const [compleet, gebruiker, locaties] = await Promise.all([
      id ? opslag.haalDienst(id) : undefined,
      opslag.haalGebruiker(),
      opslag.haalLocatiecodes(),
    ]);
    const loopMeetellen = gebruiker?.loopafrekentijdMeetellen ?? false;
    const rij = compleet && berekenDiensten([compleet], loopMeetellen).rijen[0];
    return { rij, locaties, loopMeetellen, reiskosten: gebruiker?.reiskosten };
  });

  if (fout) {
    return (
      <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
        {nl.algemeen.opslagFout}
      </p>
    );
  }
  if (!opgehaald || !gegevens) return null;
  if (!gegevens.rij) {
    return (
      <>
        <PaginaKop titel={t.titel} terugNaar={terugVeilig ?? "/kalender"} />
        <LegeToestand tekst={t.nietGevonden}>
          <Link href="/kalender" className={knopPrimair}>
            {t.naarKalender}
          </Link>
        </LegeToestand>
      </>
    );
  }
  return (
    <Dienst
      rij={gegevens.rij}
      locaties={gegevens.locaties}
      loopMeetellen={gegevens.loopMeetellen}
      reiskosten={gegevens.reiskosten}
      terug={terugVeilig ?? `/kalender?maand=${gegevens.rij.dienst.datum.slice(0, 7)}`}
      opVerwijderd={() => router.replace(terugVeilig ?? "/kalender")}
      opGewijzigd={() => void herladen()}
    />
  );
}

export default function ShiftPagina() {
  return (
    <Suspense>
      <Inhoud />
    </Suspense>
  );
}
