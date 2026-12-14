import { nl } from "@/lib/i18n/nl";
import { isAfgelopen, type BerekendeDienst } from "./overzicht";
import { periodeVan, type Nu } from "./periode";
import type { BlokCompleet } from "./schema";
import { datumPlusDagen } from "./tijd";

// Alles wat het beginscherm uitrekent. Tijden zijn altijd Nederlandse tijd.

const DAG = 1440;

// 05:00 - 11:59 goedemorgen, 12:00 - 17:59 goedemiddag, 18:00 - 04:59 goedenavond.
export function begroeting(minuten: number): string {
  if (minuten >= 5 * 60 && minuten < 12 * 60) return nl.home.goedemorgen;
  if (minuten >= 12 * 60 && minuten < 18 * 60) return nl.home.goedemiddag;
  return nl.home.goedenavond;
}

export type HuidigeDienst = { rij: BerekendeDienst; staat: "lopend" | "volgend" };

// De dienst die nu bezig is, of anders de eerstvolgende. rijen staat op datum.
export function vindHuidigeDienst(rijen: BerekendeDienst[], nu: Nu): HuidigeDienst | undefined {
  const rij = rijen.find((r) => !isAfgelopen(r.dienst, nu));
  if (!rij) return undefined;
  const { datum, vanMin } = rij.dienst;
  const begonnen = datum < nu.datum || (datum === nu.datum && vanMin <= nu.minuten);
  return { rij, staat: begonnen ? "lopend" : "volgend" };
}

// Minuten sinds het begin van de dag waarop de dienst start, dus ook goed na middernacht.
const vanafDienstdag = (datum: string, nu: Nu) => (nu.datum > datum ? nu.minuten + DAG : nu.minuten);

// De wagendienst die nu rijdt, of anders de eerstvolgende van deze dienst.
export function huidigeWagendienst({ rij, staat }: HuidigeDienst, nu: Nu): BlokCompleet | undefined {
  const wagens = rij.blokken.filter((blok) => blok.wagendienst);
  if (staat === "volgend") return wagens[0];
  const klok = vanafDienstdag(rij.dienst.datum, nu);
  const { vanMin } = rij.dienst;
  return wagens.find((blok) => {
    const start = blok.vanMin < vanMin ? blok.vanMin + DAG : blok.vanMin;
    const einde = start + (blok.totMin >= blok.vanMin ? blok.totMin - blok.vanMin : blok.totMin + DAG - blok.vanMin);
    return einde > klok;
  });
}

function dagenTussen(van: string, tot: string): number {
  let dagen = 0;
  for (let dag = van; dag < tot; dag = datumPlusDagen(dag, 1)) dagen += 1;
  return dagen;
}

function duurWoorden(minuten: number): string {
  const t = nl.home;
  if (minuten >= DAG) return t.dagenUren(Math.floor(minuten / DAG), Math.floor((minuten % DAG) / 60));
  if (minuten >= 60) return t.urenMinuten(Math.floor(minuten / 60), minuten % 60);
  return t.minuten(minuten);
}

// "over 1 d 19 u" voor een volgende dienst, "nog 3 u 44 min" voor een lopende.
export function tijdTekst({ rij, staat }: HuidigeDienst, nu: Nu): string {
  const { datum, vanMin, totMin } = rij.dienst;
  if (staat === "volgend") return nl.home.over(duurWoorden(dagenTussen(nu.datum, datum) * DAG + vanMin - nu.minuten));
  const einde = totMin < vanMin ? totMin + DAG : totMin;
  return nl.home.nog(duurWoorden(einde - vanafDienstdag(datum, nu)));
}

export type WeekDag = { datum: string; rij?: BerekendeDienst };

export function weekDagen(rijen: BerekendeDienst[], datum: string): WeekDag[] {
  const { van } = periodeVan("week", datum);
  return Array.from({ length: 7 }, (_, i) => {
    const dag = datumPlusDagen(van, i);
    return { datum: dag, rij: rijen.find((r) => r.dienst.datum === dag) };
  });
}
