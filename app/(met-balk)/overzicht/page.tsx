"use client";

import { useState } from "react";
import { DotBedrag, Kaart, LegeToestand, PaginaKop, PeriodeKiezer, Regel, Segment } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { bedragTekst, datumKort, datumLang, maandTekst } from "@/lib/domain/opmaak";
import { berekenDiensten, binnenPeriode, maakOverzicht } from "@/lib/domain/overzicht";
import { berekenReiskosten } from "@/lib/domain/reiskosten";
import { nuInAmsterdam, periodeVan, verschuifPeriode, type PeriodeSoort } from "@/lib/domain/periode";
import { duurTekst } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

const t = nl.overzicht;
const SOORTEN: PeriodeSoort[] = ["dag", "week", "maand"];

function periodeTitel(soort: PeriodeSoort, datum: string): string {
  if (soort === "dag") return datumLang(datum);
  if (soort === "maand") return maandTekst(datum);
  const { van, tot } = periodeVan("week", datum);
  return t.weekTitel(datumKort(van), datumKort(tot));
}

export default function OverzichtPagina() {
  const [soort, setSoort] = useState<PeriodeSoort>("week");
  const [datum, setDatum] = useState(() => nuInAmsterdam().datum);

  const { gegevens, fout } = useGegevens(async () => {
    const [lijst, gebruiker, locaties] = await Promise.all([opslag.haalAlleDiensten(), opslag.haalGebruiker(), opslag.haalLocatiecodes()]);
    return { ...berekenDiensten(lijst, gebruiker?.loopafrekentijdMeetellen ?? false), reiskosten: gebruiker?.reiskosten, locaties };
  });

  const rijen = gegevens ? binnenPeriode(gegevens.rijen, periodeVan(soort, datum)) : [];
  const totaal = maakOverzicht(rijen);
  // Reiskosten per dienst; diensten waarvan een plek nog onbekend is tellen apart.
  const reizen = rijen.map((r) => berekenReiskosten(gegevens?.reiskosten, r.dienst, gegevens?.locaties ?? []));
  const toonReis = reizen.some((r) => r.ok || r.reden === "plek_onbekend");
  const reisCent = reizen.reduce((som, r) => som + (r.ok ? r.cent : 0), 0);
  const zonderPlek = reizen.filter((r) => !r.ok && r.reden === "plek_onbekend").length;

  return (
    <>
      <PaginaKop titel={t.titel} terugNaar="/menu" />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && gegevens.rijen.length === 0 && gegevens.mislukt === 0 && <LegeToestand tekst={t.leeg} />}
      {gegevens && (gegevens.rijen.length > 0 || gegevens.mislukt > 0) && (
        <div className="flex flex-col gap-4">
          {gegevens.mislukt > 0 && (
            <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
              {t.mislukt(gegevens.mislukt)}
            </p>
          )}
          <Segment
            label={t.keuze}
            opties={SOORTEN.map((optie) => ({ waarde: optie, tekst: t[optie] }))}
            waarde={soort}
            opKies={setSoort}
          />

          <PeriodeKiezer
            titel={periodeTitel(soort, datum)}
            vorigeLabel={t.vorige}
            volgendeLabel={t.volgende}
            opVorige={() => setDatum(verschuifPeriode(soort, datum, -1))}
            opVolgende={() => setDatum(verschuifPeriode(soort, datum, 1))}
          />

          {rijen.length === 0 ? (
            <LegeToestand tekst={t.leegPeriode} />
          ) : (
            <>
              <Kaart kleur="blauw">
                <h2 className="text-[15px] font-medium">
                  {t.uren} · {t.aantal(totaal.aantalDiensten)}
                </h2>
                <p className="dot mt-2 mb-2 text-[min(2.25rem,10vw)] leading-none">{duurTekst(totaal.gewerkteMin)}<span className="eenheid">u</span></p>
                <dl>
                  <Regel label={t.gewerkt} waarde={duurTekst(totaal.gewerkteMin)} sterk />
                  <Regel label={t.rijtijd} waarde={duurTekst(totaal.rijMin)} />
                  <Regel label={t.betaaldePauze} waarde={duurTekst(totaal.betaaldePauzeMin)} />
                  <Regel label={t.onbetaaldePauze} waarde={duurTekst(totaal.onbetaaldePauzeMin)} />
                  <Regel label={t.overstap} waarde={duurTekst(totaal.overstapMin)} />
                  <Regel label={t.loop} waarde={duurTekst(totaal.loopMin)} />
                </dl>
              </Kaart>
              <Kaart kleur="oranje">
                <h2 className="text-[15px] font-medium">{t.geld}</h2>
                <p className="mt-2 mb-2 text-[min(2.25rem,10vw)] leading-none"><DotBedrag cent={totaal.totaalCent} /></p>
                <dl>
                  <Regel label={t.zonderToeslag} waarde={bedragTekst(totaal.basisCent)} />
                  <Regel label={t.toeslag} waarde={bedragTekst(totaal.toeslagCent)} />
                  <Regel label={t.totaal} waarde={bedragTekst(totaal.totaalCent)} sterk />
                </dl>
                <p className="mt-1 text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
              </Kaart>
              {toonReis && (
                <Kaart>
                  <h2 className="mb-1 font-semibold">{nl.reiskosten.titel}</h2>
                  <dl>
                    <Regel label={t.reiskosten} waarde={bedragTekst(reisCent)} />
                    <div className="mt-1 border-t border-rand pt-1">
                      <Regel label={t.inclusiefReis} waarde={bedragTekst(totaal.totaalCent + reisCent)} sterk />
                    </div>
                  </dl>
                  {zonderPlek > 0 && <p className="mt-1 text-sm text-waarschuwing">{t.reisOnvolledig(zonderPlek)}</p>}
                  <p className="mt-1 text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
                </Kaart>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
