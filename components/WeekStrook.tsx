"use client";

import { useEffect, useMemo, useRef } from "react";
import { weekDagen, type WeekDag } from "@/lib/domain/home";
import { datumLang } from "@/lib/domain/opmaak";
import { dagStatus, type BerekendeDienst } from "@/lib/domain/overzicht";
import { periodeVan, verschuifPeriode } from "@/lib/domain/periode";
import { minNaarTijd, weekdag } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

// Ruimte tussen de vakjes: zoveel als past terwijl elk vakje minstens 44 px breed blijft.
// 308 px = 7 vakjes van 44 px. Op de smalste telefoon is dat 2 px, op bredere tot 8 px.
export const DAGEN_TUSSENRUIMTE = { gap: "clamp(2px, calc((100% - 308px) / 6), 8px)" };

// Ruimte links en rechts van elke week: zo staat de laatste dag (zo) niet tegen de rand
// en zie je bij het vegen duidelijk waar de ene week ophoudt en de volgende begint.
// Op de smalste telefoon (320 px) is er geen ruimte over: daar blijft het 0, zodat elk vakje 44 px houdt.
const WEEK_RAND = { paddingInline: "clamp(0px, calc((100% - 340px) / 2), 14px)" };

const EXTRA_WEKEN = 8; // zoveel weken voor en na je diensten kun je nog vegen

function Vak({
  dag,
  vandaag,
  gekozen,
  laatste,
  opKies,
}: {
  dag: WeekDag;
  vandaag: boolean;
  gekozen: boolean;
  laatste?: string;
  opKies: () => void;
}) {
  const nummer = Number(dag.datum.slice(8));
  const vorm = `flex min-h-[5.25rem] w-full flex-col items-center gap-0.5 rounded-xl border pt-1.5 pb-1 ${
    vandaag ? "border-2 border-primair-tekst" : "border-rand"
  } ${gekozen ? "outline-2 outline-offset-1 outline-tekst" : ""}`;
  const klein = "text-[min(0.6875rem,12px)] leading-tight";
  const eerste = dag.rij?.blokken.find((b) => b.wagendienst)?.wagendienst;
  const status = dagStatus(dag.datum, laatste);
  const inhoud = dag.rij ? minNaarTijd(dag.rij.dienst.vanMin) : status === "vrij" ? nl.kalender.vrij : nl.kalender.onbekend;

  return (
    <button
      type="button"
      onClick={opKies}
      aria-pressed={gekozen}
      aria-current={vandaag ? "date" : undefined}
      aria-label={nl.kalender.dagLabel(datumLang(dag.datum), inhoud)}
      className={`${vorm} ${dag.rij ? "bg-vlak" : "bg-kaart"}`}
    >
      <span className={`${klein} text-tekst-zacht`}>{nl.dagen.kort[weekdag(dag.datum) - 1]}</span>
      <span className="text-[min(1rem,18px)] leading-tight font-semibold">{nummer}</span>
      {dag.rij ? (
        <>
          <span className={`${klein} tabular-nums`}>{minNaarTijd(dag.rij.dienst.vanMin)}</span>
          {eerste && <span className={`${klein} font-bold text-primair-tekst`}>{`${eerste.lijn}-${eerste.dwn}`}</span>}
        </>
      ) : status === "vrij" ? (
        <span className={`${klein} text-tekst-zacht`}>{nl.kalender.vrij}</span>
      ) : (
        <span aria-hidden="true" className="mt-1.5 w-5 border-t-2 border-dashed border-tekst-zacht" />
      )}
    </button>
  );
}

// De weken naast elkaar. Je veegt er soepel doorheen; bij loslaten valt hij vast op een hele week.
export function WeekCarrousel({
  rijen,
  datum,
  vandaag,
  laatste,
  gekozen,
  opKies,
  opWeek,
}: {
  rijen: BerekendeDienst[];
  datum: string; // een dag in de week die je ziet
  vandaag: string;
  laatste?: string;
  gekozen?: string;
  opKies: (datum: string) => void;
  opWeek: (datum: string) => void;
}) {
  const strook = useRef<HTMLDivElement>(null);
  const wachten = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eersteKeer = useRef(true);
  const vingerOp = useRef(false);
  const vanVegen = useRef<string | null>(null);

  const weken = useMemo(() => {
    const eerste = [vandaag, rijen[0]?.dienst.datum].filter((d): d is string => Boolean(d)).sort()[0];
    const laatsteDag = [vandaag, laatste].filter((d): d is string => Boolean(d)).sort().at(-1) ?? vandaag;
    const begin = periodeVan("week", verschuifPeriode("week", eerste, -EXTRA_WEKEN)).van;
    const einde = periodeVan("week", verschuifPeriode("week", laatsteDag, EXTRA_WEKEN)).van;
    const lijst: string[] = [];
    for (let week = begin; week <= einde; week = verschuifPeriode("week", week, 1)) lijst.push(week);
    return lijst;
  }, [rijen, vandaag, laatste]);

  const huidige = periodeVan("week", datum).van;
  const index = Math.max(0, weken.indexOf(huidige));

  // Pijltjes of een andere week van buitenaf: schuif ernaartoe.
  // Kwam de nieuwe week juist van het vegen zelf, dan niet nog eens schuiven: dat gaf gehaper.
  useEffect(() => {
    const el = strook.current;
    if (!el) return;
    if (vanVegen.current === weken[index]) {
      vanVegen.current = null;
      return;
    }
    const doel = index * el.clientWidth;
    const rustig = eersteKeer.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    eersteKeer.current = false;
    if (Math.abs(el.scrollLeft - doel) < 2) return;
    el.scrollTo({ left: doel, behavior: rustig ? "instant" : "smooth" });
  }, [index, weken]);

  // Welke week staat er nu? Pas kijken als je vinger los is en het scrollen stopt, anders hapert het.
  const bepaalWeek = () => {
    const el = strook.current;
    if (!el || el.clientWidth === 0 || vingerOp.current) return;
    const nieuw = weken[Math.round(el.scrollLeft / el.clientWidth)];
    if (nieuw && nieuw !== huidige) {
      vanVegen.current = nieuw;
      opWeek(nieuw);
    }
  };
  const bijScrollen = () => {
    if (wachten.current) clearTimeout(wachten.current);
    wachten.current = setTimeout(bepaalWeek, 150);
  };

  return (
    <div
      ref={strook}
      role="group"
      aria-label={nl.home.weekLabel}
      data-carrousel
      onScroll={bijScrollen}
      onTouchStart={() => {
        vingerOp.current = true;
      }}
      onTouchEnd={() => {
        vingerOp.current = false;
        bijScrollen();
      }}
      onTouchCancel={() => {
        vingerOp.current = false;
        bijScrollen();
      }}
      className="carrousel -mx-4 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-1"
    >
      {weken.map((week) => (
        <div
          key={week}
          className="grid w-full shrink-0 snap-center snap-always grid-cols-7"
          style={{ ...DAGEN_TUSSENRUIMTE, ...WEEK_RAND }}
          aria-hidden={week !== huidige || undefined}
          inert={week !== huidige || undefined}
        >
          {weekDagen(rijen, week).map((dag) => (
            <Vak
              key={dag.datum}
              dag={dag}
              vandaag={dag.datum === vandaag}
              gekozen={dag.datum === gekozen}
              laatste={laatste}
              opKies={() => opKies(dag.datum)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
