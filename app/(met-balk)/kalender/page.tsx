"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { knopTweede } from "@/components/Formulier";
import { Kaart, PaginaKop, PeriodeKiezer } from "@/components/Onderdelen";
import { DAGEN_TUSSENRUIMTE } from "@/components/WeekStrook";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { bedragTekst, datumLang, maandTekst } from "@/lib/domain/opmaak";
import { berekenDiensten, dagStatus, type BerekendeDienst } from "@/lib/domain/overzicht";
import { eersteVanMaand, kalenderDagen, nuInAmsterdam, verschuifMaand, type KalenderDag } from "@/lib/domain/periode";
import type { BlokCompleet } from "@/lib/domain/schema";
import { minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";
import { useVeeg } from "@/lib/useVeeg";

const t = nl.kalender;

const wagendiensten = (rij: BerekendeDienst) => rij.blokken.flatMap((b) => (b.wagendienst ? [b.wagendienst] : []));
const tijden = (rij: BerekendeDienst) => `${minNaarTijd(rij.dienst.vanMin)} - ${minNaarTijd(rij.dienst.totMin)}`;

function Vak({
  dag,
  rij,
  laatste,
  vandaag,
  gekozen,
  opKies,
}: {
  dag: KalenderDag;
  rij?: BerekendeDienst;
  laatste?: string;
  vandaag: boolean;
  gekozen: boolean;
  opKies: () => void;
}) {
  const nummer = Number(dag.datum.slice(8));
  const vorm = `flex min-h-[3.25rem] w-full flex-col items-center rounded-2xl border pt-1 pb-0.5 ${
    vandaag ? "border-2 border-primair-tekst" : dag.binnenMaand ? "border-rand" : "border-transparent"
  }`;
  const kleine = "text-[min(0.625rem,11px)] leading-tight";
  const nummerStijl = "text-[min(0.9375rem,16px)] leading-tight font-semibold";

  if (!dag.binnenMaand) {
    return (
      <span aria-hidden="true" className={`${vorm} text-tekst-zacht opacity-60`}>
        <span className="text-[min(0.9375rem,16px)] leading-tight">{nummer}</span>
      </span>
    );
  }

  const aria = { "aria-current": vandaag ? ("date" as const) : undefined };

  if (rij) {
    const eerste = wagendiensten(rij)[0];
    const wagenTekst = wagendiensten(rij).map((w) => t.wagenLabel(w.lijn, w.dwn)).join(", ");
    return (
      <Link
        href={`/shift?id=${rij.dienst.id}`}
        aria-label={t.dagLabel(datumLang(dag.datum), t.dienstLabel(tijden(rij), wagenTekst))}
        className={`${vorm} bg-vlak`}
        draggable={false}
        {...aria}
      >
        <span className={nummerStijl}>{nummer}</span>
        <span className={`${kleine} tabular-nums`}>{minNaarTijd(rij.dienst.vanMin)}</span>
        {eerste && <span className={`${kleine} font-bold text-primair-tekst`}>{`${eerste.lijn}-${eerste.dwn}`}</span>}
      </Link>
    );
  }

  const status = dagStatus(dag.datum, laatste);
  return (
    <button
      type="button"
      onClick={opKies}
      aria-label={t.dagLabel(datumLang(dag.datum), status === "vrij" ? t.vrij : t.onbekend)}
      aria-pressed={gekozen}
      className={`indrukbaar ${vorm} ${gekozen ? "!border-primair bg-primair text-op-primair [&_*]:!text-op-primair" : "bg-kaart"}`}
      {...aria}
    >
      <span className={nummerStijl}>{nummer}</span>
      {status === "vrij" ? (
        <span className={`${kleine} text-tekst-zacht`}>{t.vrij}</span>
      ) : (
        <span aria-hidden="true" className="mt-1.5 w-5 border-t-2 border-dashed border-tekst-zacht" />
      )}
    </button>
  );
}

function DagKaart({
  datum,
  rij,
  laatste,
  vandaag,
}: {
  datum: string;
  rij?: BerekendeDienst;
  laatste?: string;
  vandaag: boolean;
}) {
  const titel = `${vandaag ? `${t.vandaag} · ` : ""}${datumLang(datum)}`;
  if (!rij) {
    return (
      <Kaart>
        <p className="text-tekst-zacht">{titel}</p>
        <p className="font-display mt-1 text-2xl font-semibold">{dagStatus(datum, laatste) === "vrij" ? t.vrij : t.onbekend}</p>
        <Link href={`/toevoegen/handmatig?datum=${datum}`} className={`${knopTweede} mt-4`}>
          {t.dienstToevoegen}
        </Link>
      </Kaart>
    );
  }
  return (
    <Kaart>
      <p className="text-tekst-zacht">{titel}</p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-display text-[min(1.875rem,9vw)] font-bold tabular-nums">{tijden(rij)}</p>
        <p className="font-semibold text-geld tabular-nums">{bedragTekst(rij.berekening.totaalCent)}</p>
      </div>
      <p className="text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
      {wagendiensten(rij).length > 0 && (
        <ul className="mt-2 divide-y divide-rand">
          {rij.blokken
            .filter((blok) => blok.wagendienst)
            .map((blok) => (
              <li key={blok.id} className="py-3">
                <p className="font-display text-xl leading-tight font-bold">
                  {nl.shift.wagen(blok.wagendienst?.lijn ?? "", blok.wagendienst?.dwn ?? "")}
                </p>
                <p className="text-sm text-tekst-zacht tabular-nums">
                  {minNaarTijd(blok.vanMin)} - {minNaarTijd(blok.totMin)}
                </p>
              </li>
            ))}
        </ul>
      )}
      <Link href={`/shift?id=${rij.dienst.id}`} className={`${knopTweede} mt-4`}>
        {t.bekijken}
      </Link>
    </Kaart>
  );
}

function Inhoud() {
  const zoek = useSearchParams().get("maand");
  const [vandaag] = useState(() => nuInAmsterdam().datum);
  const [maand, setMaand] = useState(() => (zoek && /^\d{4}-\d{2}$/.test(zoek) ? `${zoek}-01` : eersteVanMaand(vandaag)));
  const [gekozen, setGekozen] = useState(vandaag);
  const dagKaart = useRef<HTMLDivElement>(null);
  const veeg = useVeeg(
    () => setMaand(verschuifMaand(maand, 1)),
    () => setMaand(verschuifMaand(maand, -1)),
  );

  const { gegevens, fout, herladen } = useGegevens(async () => {
    const [lijst, gebruiker] = await Promise.all([opslag.haalAlleDiensten(), opslag.haalGebruiker()]);
    return berekenDiensten(lijst, gebruiker?.loopafrekentijdMeetellen ?? false);
  });

  const opDatum = useMemo(() => new Map(gegevens?.rijen.map((r) => [r.dienst.datum, r])), [gegevens]);
  const laatste = gegevens?.rijen.at(-1)?.dienst.datum;

  return (
    <>
      <PaginaKop titel={t.titel} />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && gegevens.mislukt > 0 && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.overzicht.mislukt(gegevens.mislukt)}
        </p>
      )}
      {/* Over de volle breedte: zo blijft elk vakje minstens 44 px en past er ruimte tussen. */}
      <section className="-mx-4">
        <div className="px-3">
          <PeriodeKiezer
            titel={maandTekst(maand)}
            vorigeLabel={t.vorige}
            volgendeLabel={t.volgende}
            opVorige={() => setMaand(verschuifMaand(maand, -1))}
            opVolgende={() => setMaand(verschuifMaand(maand, 1))}
          />
        </div>
        <div className="grid grid-cols-7" style={DAGEN_TUSSENRUIMTE} aria-hidden="true">
          {nl.dagen.kort.map((dag) => (
            <span key={dag} className="py-1 text-center text-[min(0.75rem,13px)] text-tekst-zacht">
              {dag}
            </span>
          ))}
        </div>
        <div role="group" aria-label={t.maandLabel} className="grid grid-cols-7 select-none" {...veeg} style={{ ...DAGEN_TUSSENRUIMTE, rowGap: "4px", ...veeg.style }}>
          {kalenderDagen(maand).map((dag) => (
            <Vak
              key={dag.datum}
              dag={dag}
              rij={opDatum.get(dag.datum)}
              laatste={laatste}
              vandaag={dag.datum === vandaag}
              gekozen={dag.datum === gekozen}
              opKies={() => {
                setGekozen(dag.datum);
                dagKaart.current?.scrollIntoView({ block: "nearest" });
              }}
            />
          ))}
        </div>
        <p className="mt-1 flex items-center justify-center gap-2 text-sm text-tekst-zacht">
          <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-tekst-zacht" />
          {t.onbekend}
        </p>
      </section>

      <div ref={dagKaart} aria-live="polite" className="mt-4 scroll-mb-[var(--balk-ruimte)]">
        {gegevens && (
          <DagKaart datum={gekozen} rij={opDatum.get(gekozen)} laatste={laatste} vandaag={gekozen === vandaag} />
        )}
      </div>
    </>
  );
}

export default function KalenderPagina() {
  return (
    <Suspense>
      <Inhoud />
    </Suspense>
  );
}
