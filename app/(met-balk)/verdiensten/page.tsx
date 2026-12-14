"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { knopTweede } from "@/components/Formulier";
import { IconPijlRechts } from "@/components/Iconen";
import { DotBedrag, Kaart, LegeToestand, PaginaKop, PeriodeKiezer, Regel } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { toonGetal } from "@/lib/domain/getallen";
import { bedragTekst, datumKort, maandTekst } from "@/lib/domain/opmaak";
import {
  berekenDiensten,
  binnenPeriode,
  isAfgelopen,
  maakOverzicht,
  perPercentage,
  type BerekendeDienst,
} from "@/lib/domain/overzicht";
import { nuInAmsterdam, periodeVan, verschuifMaand, type Nu } from "@/lib/domain/periode";
import { duurTekst, minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

const t = nl.verdiensten;
const MAX_LABELS = 12;

// Gepland is gestreept, zodat het verschil ook zonder kleur te zien is.
function vulling(kleur: string, gepland: boolean): CSSProperties {
  return gepland
    ? { backgroundImage: `repeating-linear-gradient(135deg, ${kleur} 0 3px, transparent 3px 6px)`, boxShadow: `inset 0 0 0 1px ${kleur}` }
    : { background: kleur };
}

function Legenda({ kleur, tekst, gepland = false }: { kleur: string; tekst: string; gepland?: boolean }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className="size-3 rounded-[4px]" style={vulling(kleur, gepland)} />
      {tekst}
    </li>
  );
}

function Grafiek({ rijen, nu }: { rijen: BerekendeDienst[]; nu: Nu }) {
  const hoogste = Math.max(...rijen.map((r) => r.berekening.totaalCent), 1);
  const stap = Math.ceil(rijen.length / MAX_LABELS);
  const procent = (cent: number) => `${(cent / hoogste) * 100}%`;

  return (
    <Kaart>
      <h2 className="font-semibold">{t.perDienst}</h2>
      <div className="mt-3 flex h-36 items-stretch gap-[2px] border-b border-rand">
        {rijen.map(({ dienst, berekening }) => {
          const gepland = !isAfgelopen(dienst, nu);
          const toeslag = Math.max(berekening.toeslagCent, 0);
          return (
            <div
              key={dienst.id}
              role="img"
              aria-label={t.grafiekLabel(datumKort(dienst.datum), bedragTekst(berekening.totaalCent), gepland ? t.gepland : t.verdiend)}
              title={`${datumKort(dienst.datum)}: ${bedragTekst(berekening.totaalCent)}`}
              className="flex max-w-9 min-w-0 flex-1 flex-col justify-end gap-[2px]"
            >
              {toeslag > 0 && (
                <span className="rounded-t-[4px]" style={{ height: procent(toeslag), ...vulling("var(--grafiek-toeslag)", gepland) }} />
              )}
              <span
                className={toeslag > 0 ? "" : "rounded-t-[4px]"}
                style={{ height: procent(berekening.totaalCent - toeslag), ...vulling("var(--grafiek-basis)", gepland) }}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-1 flex gap-[2px]">
        {rijen.map(({ dienst }, i) => (
          <span key={dienst.id} className="flex max-w-9 min-w-0 flex-1 justify-center text-[min(0.6875rem,12px)] text-tekst-zacht">
            {i % stap === 0 ? Number(dienst.datum.slice(8)) : ""}
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-tekst-zacht">
        <Legenda kleur="var(--grafiek-basis)" tekst={t.basis} />
        <Legenda kleur="var(--grafiek-toeslag)" tekst={t.toeslag} />
        <Legenda kleur="var(--tekst-zacht)" tekst={t.streepjes} gepland />
      </ul>
    </Kaart>
  );
}

function Maand({ rijen, nu }: { rijen: BerekendeDienst[]; nu: Nu }) {
  const totaal = maakOverzicht(rijen);
  const verdiend = rijen.filter((r) => isAfgelopen(r.dienst, nu)).reduce((som, r) => som + r.berekening.totaalCent, 0);
  const toeslagen = perPercentage(rijen).filter((r) => r.percentage !== 100);

  return (
    <div className="flex flex-col gap-4">
      <Kaart kleur="roze" groot>
        <p className="text-[15px] font-medium">{t.brutoMaand}</p>
        <p className="mt-5 text-[min(4.75rem,19vw)] leading-none"><DotBedrag cent={totaal.totaalCent} /></p>
        <p className="mt-2 text-sm">{t.schatting}</p>
        {/* Basis (wit) en toeslag (accent) als één balk */}
        <div aria-hidden="true" className="mt-5 flex h-2 gap-[3px]">
          <span className="rounded-l-full bg-white/85" style={{ flexGrow: totaal.basisCent }} />
          {totaal.toeslagCent > 0 && <span className="rounded-r-full bg-primair" style={{ flexGrow: totaal.toeslagCent }} />}
        </div>
        <dl className="mt-2">
          <Regel label={t.basis} waarde={bedragTekst(totaal.basisCent)} />
          <Regel label={t.toeslag} waarde={bedragTekst(totaal.toeslagCent)} />
          <div className="mt-1 border-t border-rand pt-1">
            <Regel label={t.verdiend} waarde={bedragTekst(verdiend)} />
            <Regel label={t.gepland} waarde={bedragTekst(totaal.totaalCent - verdiend)} />
          </div>
        </dl>
      </Kaart>

      <Grafiek rijen={rijen} nu={nu} />

      {toeslagen.length > 0 && (
        <Kaart>
          <h2 className="mb-1 font-semibold">{t.perPercentage}</h2>
          <dl>
            {toeslagen.map((r) => (
              <Regel
                key={r.percentage}
                label={t.percentageRegel(toonGetal(r.percentage, r.percentage % 1 ? 1 : 0), duurTekst(r.minuten))}
                waarde={bedragTekst(r.toeslagCent)}
              />
            ))}
          </dl>
        </Kaart>
      )}

      <Kaart>
        <h2 className="mb-1 font-semibold">{t.alleDiensten}</h2>
        <ul className="divide-y divide-rand">
          {rijen.map(({ dienst, berekening }) => (
            <li key={dienst.id}>
              <Link href={`/shift?id=${dienst.id}`} className="flex min-h-12 items-center gap-2 py-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{datumKort(dienst.datum)}</span>
                  <span className="block text-sm text-tekst-zacht tabular-nums">
                    {minNaarTijd(dienst.vanMin)} - {minNaarTijd(dienst.totMin)} ·{" "}
                    {isAfgelopen(dienst, nu) ? t.verdiend : t.gepland}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{bedragTekst(berekening.totaalCent)}</span>
                <IconPijlRechts width={18} height={18} className="shrink-0 text-tekst-zacht" />
              </Link>
            </li>
          ))}
        </ul>
      </Kaart>
    </div>
  );
}

export default function VerdienstenPagina() {
  const [nu] = useState(() => nuInAmsterdam());
  const [maand, setMaand] = useState(() => nu.datum);

  const { gegevens, fout } = useGegevens(async () => {
    const [lijst, gebruiker] = await Promise.all([opslag.haalAlleDiensten(), opslag.haalGebruiker()]);
    return berekenDiensten(lijst, gebruiker?.loopafrekentijdMeetellen ?? false);
  });

  const rijen = gegevens ? binnenPeriode(gegevens.rijen, periodeVan("maand", maand)) : [];
  const heeftDiensten = gegevens && (gegevens.rijen.length > 0 || gegevens.mislukt > 0);

  return (
    <>
      <PaginaKop titel={t.titel} />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && !heeftDiensten && <LegeToestand tekst={t.leeg} />}
      {heeftDiensten && (
        <>
          {gegevens.mislukt > 0 && (
            <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
              {nl.overzicht.mislukt(gegevens.mislukt)}
            </p>
          )}
          <div className="mb-4">
            <PeriodeKiezer
              titel={maandTekst(maand)}
              vorigeLabel={t.vorige}
              volgendeLabel={t.volgende}
              opVorige={() => setMaand(verschuifMaand(maand, -1))}
              opVolgende={() => setMaand(verschuifMaand(maand, 1))}
            />
          </div>
          {rijen.length === 0 ? <LegeToestand tekst={nl.overzicht.leegPeriode} /> : <Maand rijen={rijen} nu={nu} />}
          {rijen.length > 0 && (
            <Link href={`/verdiensten/exporteren?maand=${maand.slice(0, 7)}`} className={`${knopTweede} mt-4`}>
              {nl.exporteren.urenKnop}
            </Link>
          )}
        </>
      )}
      {!heeftDiensten && <p className="mt-3 text-center text-sm text-tekst-zacht">{t.schatting}</p>}
    </>
  );
}
