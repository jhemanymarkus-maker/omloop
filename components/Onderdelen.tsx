import Link from "next/link";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { IconPijlLinks, IconPijlRechts } from "@/components/Iconen";
import { nl } from "@/lib/i18n/nl";
import { bedragTekst } from "@/lib/domain/opmaak";

// Een kop die altijd op één regel past: bij een lange tekst worden de letters kleiner.
// bezet = de ruimte naast de tekst (in rem), zoals de marges en een terugknop.
export function eenRegelStijl(tekst: string, bezet: number): CSSProperties {
  return { fontSize: `min(2rem, calc((min(100vw, 28rem) - ${bezet}rem) / ${(tekst.length * 0.62).toFixed(2)}))` };
}

export function PaginaKop({
  titel,
  terugNaar,
  rechts,
}: {
  titel: string;
  terugNaar?: string;
  rechts?: ReactNode;
}) {
  const bezet = 2 + (terugNaar ? 3.5 : 0) + (rechts ? 6 : 0);
  return (
    <header className="mb-5 flex min-h-11 items-center gap-3">
      {terugNaar && (
        <Link
          href={terugNaar}
          aria-label={nl.algemeen.terug}
          className="indrukbaar glasrand grid size-11 shrink-0 place-items-center rounded-full border border-rand bg-glas"
        >
          <IconPijlLinks />
        </Link>
      )}
      <h1 className="font-display min-w-0 flex-1 leading-tight font-semibold whitespace-nowrap" style={eenRegelStijl(titel, bezet)}>
        {titel}
      </h1>
      {rechts}
    </header>
  );
}

// Kaartkleuren met een vaste betekenis (stijlgids): roze = verdiensten, blauw = uren en rooster,
// oranje = maand en totalen, paars = scannen en acties. Zonder kleur: donker glas.
export type KaartKleur = "roze" | "blauw" | "oranje" | "paars";

export function Kaart({
  children,
  className = "",
  kleur,
  groot = false,
  ...rest
}: { children: ReactNode; className?: string; kleur?: KaartKleur; groot?: boolean } & HTMLAttributes<HTMLElement>) {
  const vorm = groot ? "rounded-[28px] p-4" : "rounded-[24px] p-4";
  const vlak = kleur ? `kaart-kleur kaart-${kleur}` : "glasrand glaskaart";
  return (
    <section className={`border border-rand ${vorm} ${vlak} ${className}`} {...rest}>
      {children}
    </section>
  );
}

// Een regel met links een omschrijving en rechts de waarde.
export function Regel({ label, waarde, sterk = false }: { label: string; waarde: string; sterk?: boolean }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-1 text-[15px] ${sterk ? "font-semibold" : ""}`}>
      <dt className={sterk ? "" : "text-tekst-zacht"}>{label}</dt>
      <dd className="text-right tabular-nums">{waarde}</dd>
    </div>
  );
}

export function Waarschuwingen({ lijst }: { lijst: string[] }) {
  if (lijst.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
      <p className="font-semibold">{nl.shift.waarschuwing}</p>
      <ul className="mt-1 list-disc pl-5 text-sm">
        {lijst.map((tekst) => (
          <li key={tekst}>{tekst}</li>
        ))}
      </ul>
    </div>
  );
}

// Kiest de vorige of volgende dag, week of maand.
export function PeriodeKiezer({
  titel,
  vorigeLabel,
  volgendeLabel,
  opVorige,
  opVolgende,
}: {
  titel: string;
  vorigeLabel: string;
  volgendeLabel: string;
  opVorige: () => void;
  opVolgende: () => void;
}) {
  const knop = "grid size-11 shrink-0 place-items-center rounded-full";
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label={vorigeLabel} onClick={opVorige} className={knop}>
        <IconPijlLinks />
      </button>
      <p aria-live="polite" className="min-w-0 flex-1 text-center font-semibold">
        {titel}
      </p>
      <button type="button" aria-label={volgendeLabel} onClick={opVolgende} className={knop}>
        <IconPijlRechts />
      </button>
    </div>
  );
}

// Een rij knoppen waarvan er één is gekozen.
export function Segment<T extends string>({
  label,
  opties,
  waarde,
  opKies,
}: {
  label: string;
  opties: { waarde: T; tekst: string }[];
  waarde: T;
  opKies: (waarde: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 rounded-full border border-rand bg-glas p-1"
      style={{ gridTemplateColumns: `repeat(${opties.length}, minmax(0, 1fr))` }}
    >
      {opties.map((optie) => (
        <button
          key={optie.waarde}
          type="button"
          aria-pressed={waarde === optie.waarde}
          onClick={() => opKies(optie.waarde)}
          className={`indrukbaar min-h-11 min-w-0 rounded-full px-1 font-semibold ${waarde === optie.waarde ? "bg-primair text-op-primair" : "text-tekst-zacht"}`}
        >
          {optie.tekst}
        </button>
      ))}
    </div>
  );
}

export function LegeToestand({ tekst, children }: { tekst: string; children?: ReactNode }) {
  return (
    <Kaart className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-tekst-zacht">{tekst}</p>
      {children}
    </Kaart>
  );
}

// Bedrag in dot-matrix cijfers met het euroteken klein ervoor (stijlgids).
// Schermlezers lezen het gewone bedrag voor.
export function DotBedrag({ cent, className = "" }: { cent: number; className?: string }) {
  const tekst = bedragTekst(cent);
  return (
    <span className={`dot whitespace-nowrap ${className}`} aria-label={tekst}>
      <span aria-hidden="true">
        <span className="eenheid !ml-0 mr-[0.15em]">€</span>
        {tekst.replace("€ ", "")}
      </span>
    </span>
  );
}
