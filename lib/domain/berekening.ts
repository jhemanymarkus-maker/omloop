import { nl } from "@/lib/i18n/nl";
import type { Blok, Dienst, Tarief } from "./schema";
import { datumPlusDagen, duurTekst, minNaarTijd, weekdag } from "./tijd";
import { controleerToeslagen } from "./toeslagen";

// Rekent uit hoeveel uur een dienst telt en wat die ongeveer oplevert.
// Alles gebeurt in hele minuten en hele getallen, zodat er geen afrondfoutjes insluipen.

const DAG = 1440;

// Een stuk tijd op de tijdlijn van de dienst. 0 is middernacht aan het begin van de dienstdatum;
// de waarden kunnen dus onder 0 (de dag ervoor) of boven 1440 (de dag erna) komen.
type Interval = { van: number; tot: number };

type DienstInvoer = Pick<Dienst, "datum" | "vanMin" | "totMin" | "tarief">;
type BlokInvoer = Pick<Blok, "soort" | "vanMin" | "totMin" | "positie">;

export type Stukje = {
  datum: string;
  vanMin: number;
  totMin: number;
  minuten: number;
  percentage: number;
};

export type Totalen = {
  gewerkteMin: number;
  basisCent: number;
  toeslagCent: number;
  totaalCent: number;
};

export type Berekening = Totalen & {
  onbetaaldeMin: number;
  loopMin: number; // staat altijd apart, ook als het niet meetelt
  stukjes: Stukje[];
};

export type Uitkomst = ({ ok: true } & Berekening) | { ok: false; fouten: string[] };

const modDag = (minuten: number) => ((minuten % DAG) + DAG) % DAG;
export const blokDuur = (blok: Pick<BlokInvoer, "vanMin" | "totMin">) =>
  blok.totMin >= blok.vanMin ? blok.totMin - blok.vanMin : blok.totMin + DAG - blok.vanMin;
const som = (intervallen: Interval[]) => intervallen.reduce((totaal, i) => totaal + i.tot - i.van, 0);

function dienstInterval(dienst: Pick<DienstInvoer, "vanMin" | "totMin">): Interval {
  return { van: dienst.vanMin, tot: dienst.totMin < dienst.vanMin ? dienst.totMin + DAG : dienst.totMin };
}

// Een pauze valt binnen de dienst. Ligt de tijd vóór de start, dan is het na middernacht.
function pauzeInterval(blok: BlokInvoer, dienst: Interval): Interval {
  const van = blok.vanMin < dienst.van ? blok.vanMin + DAG : blok.vanMin;
  return { van, tot: van + blokDuur(blok) };
}

// Loop-/afrekentijd valt buiten de dienst, ervoor of erna.
function loopInterval(blok: BlokInvoer, dienst: Interval): Interval {
  const ervoor = modDag(dienst.van - blok.vanMin);
  const erna = modDag(blok.vanMin - dienst.tot);
  const isErvoor = blok.positie ? blok.positie === "voor_dienst" : ervoor <= erna;
  const van = isErvoor ? dienst.van - ervoor : dienst.tot + erna;
  return { van, tot: van + blokDuur(blok) };
}

type Kop = Pick<DienstInvoer, "vanMin" | "totMin">;

// Staat de looptijd vóór of na de dienst? Hoeft dan niet apart ingevuld te worden.
export function bepaalLoopPositie(blok: Pick<BlokInvoer, "vanMin">, dienst: Kop): "voor_dienst" | "na_dienst" {
  const kop = dienstInterval(dienst);
  return modDag(kop.van - blok.vanMin) <= modDag(blok.vanMin - kop.tot) ? "voor_dienst" : "na_dienst";
}

type RitTijd = { vanMin: number; totMin: number };

// Zet ritten in de volgorde van de dag. Een rit die vóór het begin van de dienst lijkt te
// liggen, is na middernacht (24:30 staat opgeslagen als 00:30 en hoort dus achteraan).
export function sorteerRitten<R extends RitTijd>(ritten: R[], dienstVanMin: number): R[] {
  const start = (rit: R) => (rit.vanMin < dienstVanMin ? rit.vanMin + DAG : rit.vanMin);
  return [...ritten].sort((a, b) => start(a) - start(b));
}

// Zet de blokken in de volgorde van de dag, ook over middernacht. De ritten binnen een
// wagendienst gaan mee, zodat ook al opgeslagen diensten goed op volgorde staan.
export function sorteerBlokken<T extends BlokInvoer & { wagendienst?: { ritten: RitTijd[] } }>(blokken: T[], dienst: Kop): T[] {
  const kop = dienstInterval(dienst);
  const start = (blok: T) =>
    (blok.soort === "loopafrekentijd" ? loopInterval(blok, kop) : pauzeInterval(blok, kop)).van;
  return [...blokken]
    .sort((a, b) => start(a) - start(b))
    .map((blok) =>
      blok.wagendienst ? { ...blok, wagendienst: { ...blok.wagendienst, ritten: sorteerRitten(blok.wagendienst.ritten, kop.van) } } : blok,
    );
}

// Van en Tot uit de kop, min de onbetaalde pauze.
export function berekenDienstlengte(dienst: Kop, blokken: BlokInvoer[]): number {
  const kop = dienstInterval(dienst);
  return som(aftrekken(kop, onbetaaldeIntervallen(blokken, kop)));
}

function aftrekken(basis: Interval, weg: Interval[]): Interval[] {
  return weg.reduce<Interval[]>(
    (rest, w) =>
      rest
        .flatMap((i) => [
          { van: i.van, tot: Math.min(i.tot, w.van) },
          { van: Math.max(i.van, w.tot), tot: i.tot },
        ])
        .filter((i) => i.tot > i.van),
    basis.tot > basis.van ? [basis] : [],
  );
}

function samenvoegen(intervallen: Interval[]): Interval[] {
  const klaar: Interval[] = [];
  for (const i of [...intervallen].sort((a, b) => a.van - b.van)) {
    const vorige = klaar.at(-1);
    if (vorige && i.van <= vorige.tot) vorige.tot = Math.max(vorige.tot, i.tot);
    else if (i.tot > i.van) klaar.push({ ...i });
  }
  return klaar;
}

function vakkenVanDatum(datum: string, tarief: Tarief) {
  const feestdag = tarief.feestdagen.find((f) => f.datum === datum);
  if (feestdag) return [{ vanMin: 0, totMin: DAG, percentage: feestdag.percentage }];
  const dag = weekdag(datum);
  return tarief.regels.filter((r) => r.dagen.includes(dag)).sort((a, b) => a.vanMin - b.vanMin);
}

// Knipt de tijd in stukjes per kalenderdag en per toeslagvak.
function maakStukjes(intervallen: Interval[], datum: string, tarief: Tarief): Stukje[] {
  const stukjes: Stukje[] = [];
  for (const interval of intervallen) {
    for (let dag = Math.floor(interval.van / DAG); dag * DAG < interval.tot; dag++) {
      const dagVan = Math.max(interval.van, dag * DAG) - dag * DAG;
      const dagTot = Math.min(interval.tot, (dag + 1) * DAG) - dag * DAG;
      const dagDatum = datumPlusDagen(datum, dag);
      for (const vak of vakkenVanDatum(dagDatum, tarief)) {
        const vanMin = Math.max(dagVan, vak.vanMin);
        const totMin = Math.min(dagTot, vak.totMin);
        if (totMin > vanMin) {
          stukjes.push({ datum: dagDatum, vanMin, totMin, minuten: totMin - vanMin, percentage: vak.percentage });
        }
      }
    }
  }
  return stukjes;
}

// Uurloon in centen en percentage in tienden geeft hele getallen; deze noemer zet ze terug naar centen.
const NOEMER = 60 * 1000;
const naarCenten = (teller: number) => Math.floor((teller + NOEMER / 2) / NOEMER); // half omhoog

function bedragen(stukjes: Stukje[], uurloon: number) {
  const uurloonCent = Math.round(uurloon * 100);
  const gewerkteMin = stukjes.reduce((totaal, s) => totaal + s.minuten, 0);
  const totaalTeller = stukjes.reduce(
    (totaal, s) => totaal + s.minuten * uurloonCent * Math.round(s.percentage * 10),
    0,
  );
  const basisCent = naarCenten(gewerkteMin * uurloonCent * 1000);
  const totaalCent = naarCenten(totaalTeller);
  // De toeslag is het verschil, zodat basis + toeslag op het scherm altijd precies het totaal is.
  return { gewerkteMin, basisCent, toeslagCent: totaalCent - basisCent, totaalCent };
}

function onbetaaldeIntervallen(blokken: BlokInvoer[], dienst: Interval): Interval[] {
  return blokken.filter((b) => b.soort === "onbetaalde_pauze").map((b) => pauzeInterval(b, dienst));
}

export function berekenDienst(
  dienst: DienstInvoer,
  blokken: BlokInvoer[],
  opties: { loopMeetellen: boolean },
): Uitkomst {
  const fouten = controleerToeslagen(dienst.tarief.regels);
  if (fouten.length > 0) return { ok: false, fouten };

  const kop = dienstInterval(dienst);
  const betaald = aftrekken(kop, onbetaaldeIntervallen(blokken, kop));
  const loop = samenvoegen(blokken.filter((b) => b.soort === "loopafrekentijd").map((b) => loopInterval(b, kop)));
  const teTellen = samenvoegen(opties.loopMeetellen ? [...betaald, ...loop] : betaald);
  const stukjes = maakStukjes(teTellen, dienst.datum, dienst.tarief);

  return {
    ok: true,
    ...bedragen(stukjes, dienst.tarief.uurloon),
    onbetaaldeMin: som([kop]) - som(betaald),
    loopMin: som(loop),
    stukjes,
  };
}

// Week- en maandtotalen zijn de som van de al afgeronde diensten.
export function telDienstenOp(diensten: Totalen[]): Totalen {
  return diensten.reduce(
    (totaal, d) => ({
      gewerkteMin: totaal.gewerkteMin + d.gewerkteMin,
      basisCent: totaal.basisCent + d.basisCent,
      toeslagCent: totaal.toeslagCent + d.toeslagCent,
      totaalCent: totaal.totaalCent + d.totaalCent,
    }),
    { gewerkteMin: 0, basisCent: 0, toeslagCent: 0, totaalCent: 0 },
  );
}

// Waarschuwingen: ze blokkeren niets, maar vragen de gebruiker even te kijken.
export function controleerDienst(
  dienst: Pick<Dienst, "vanMin" | "totMin" | "dienstlengteMin" | "bgtVanMin" | "bgtTotMin">,
  blokken: BlokInvoer[],
): string[] {
  const waarschuwingen: string[] = [];
  const berekend = berekenDienstlengte(dienst, blokken);
  if (berekend !== dienst.dienstlengteMin) {
    waarschuwingen.push(nl.berekening.dienstlengteWijktAf(duurTekst(dienst.dienstlengteMin), duurTekst(berekend)));
  }

  const { bgtVanMin, bgtTotMin } = dienst;
  if (
    bgtVanMin !== undefined &&
    bgtTotMin !== undefined &&
    (bgtVanMin !== dienst.vanMin || bgtTotMin !== dienst.totMin)
  ) {
    waarschuwingen.push(
      nl.berekening.bgtWijktAf(
        `${minNaarTijd(bgtVanMin)} - ${minNaarTijd(bgtTotMin)}`,
        `${minNaarTijd(dienst.vanMin)} - ${minNaarTijd(dienst.totMin)}`,
      ),
    );
  }
  return waarschuwingen;
}
