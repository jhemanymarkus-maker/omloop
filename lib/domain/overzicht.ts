import { berekenDienst, blokDuur, telDienstenOp, type Berekening, type Totalen } from "./berekening";
import type { Periode, Nu } from "./periode";
import type { BlokSoort, DienstCompleet } from "./schema";
import { datumPlusDagen } from "./tijd";

// Telt diensten op voor de overzichten, de kalender en de verdiensten.

export type BerekendeDienst = DienstCompleet & { berekening: Berekening };

type Uitkomst = { rijen: BerekendeDienst[]; mislukt: number };
// Dezelfde lijst (zoals de opslag die hergebruikt) met dezelfde instelling hoeft maar één keer doorgerekend.
const onthouden = new WeakMap<DienstCompleet[], Map<boolean, Uitkomst>>();

export function berekenDiensten(lijst: DienstCompleet[], loopMeetellen: boolean): Uitkomst {
  const bewaard = onthouden.get(lijst)?.get(loopMeetellen);
  if (bewaard) return bewaard;
  const rijen: BerekendeDienst[] = [];
  let mislukt = 0;
  for (const item of lijst) {
    const uitkomst = berekenDienst(item.dienst, item.blokken, { loopMeetellen });
    if (uitkomst.ok) rijen.push({ ...item, berekening: uitkomst });
    else mislukt += 1;
  }
  const resultaat = { rijen, mislukt };
  const perInstelling = onthouden.get(lijst) ?? new Map<boolean, Uitkomst>();
  perInstelling.set(loopMeetellen, resultaat);
  onthouden.set(lijst, perInstelling);
  return resultaat;
}

export const binnenPeriode = (rijen: BerekendeDienst[], { van, tot }: Periode) =>
  rijen.filter(({ dienst }) => dienst.datum >= van && dienst.datum <= tot);

export type OverzichtTotalen = Totalen & {
  aantalDiensten: number;
  rijMin: number;
  betaaldePauzeMin: number;
  onbetaaldePauzeMin: number;
  overstapMin: number;
  loopMin: number;
};

function somVanSoort(rijen: BerekendeDienst[], soort: BlokSoort): number {
  return rijen
    .flatMap((r) => r.blokken)
    .filter((b) => b.soort === soort)
    .reduce((totaal, b) => totaal + blokDuur(b), 0);
}

export function maakOverzicht(rijen: BerekendeDienst[]): OverzichtTotalen {
  return {
    ...telDienstenOp(rijen.map((r) => r.berekening)),
    aantalDiensten: rijen.length,
    rijMin: somVanSoort(rijen, "wagendienst"),
    betaaldePauzeMin: somVanSoort(rijen, "betaalde_pauze"),
    onbetaaldePauzeMin: rijen.reduce((totaal, r) => totaal + r.berekening.onbetaaldeMin, 0),
    overstapMin: somVanSoort(rijen, "overstaptijd"),
    loopMin: rijen.reduce((totaal, r) => totaal + r.berekening.loopMin, 0),
  };
}

export type PercentageRegel = { percentage: number; minuten: number; toeslagCent: number };

// Uren en toeslag per percentage. Een afgeronde regel kan een cent schelen met de
// totale toeslag; dat verschil gaat naar de grootste regel, zodat de lijst precies optelt.
export function perPercentage(rijen: BerekendeDienst[]): PercentageRegel[] {
  const groepen = new Map<number, { minuten: number; exact: number }>();
  for (const { dienst, berekening } of rijen) {
    for (const stukje of berekening.stukjes) {
      const groep = groepen.get(stukje.percentage) ?? { minuten: 0, exact: 0 };
      groep.minuten += stukje.minuten;
      groep.exact += (stukje.minuten / 60) * dienst.tarief.uurloon * (stukje.percentage - 100);
      groepen.set(stukje.percentage, groep);
    }
  }

  const regels = [...groepen.entries()]
    .sort(([a], [b]) => a - b)
    .map(([percentage, { minuten, exact }]) => ({ percentage, minuten, toeslagCent: Math.round(exact) }));

  const totaal = rijen.reduce((som, r) => som + r.berekening.toeslagCent, 0);
  const verschil = totaal - regels.reduce((som, r) => som + r.toeslagCent, 0);
  const grootste = regels
    .filter((r) => r.percentage !== 100)
    .reduce<PercentageRegel | undefined>((a, b) => (!a || b.toeslagCent > a.toeslagCent ? b : a), undefined);
  if (grootste) grootste.toeslagCent += verschil;
  return regels;
}

// Is de dienst al voorbij? Zo niet, dan is hij nog gepland.
export function isAfgelopen(dienst: DienstCompleet["dienst"], nu: Nu): boolean {
  const eindDatum = dienst.totMin < dienst.vanMin ? datumPlusDagen(dienst.datum, 1) : dienst.datum;
  return eindDatum < nu.datum || (eindDatum === nu.datum && dienst.totMin <= nu.minuten);
}

// Dag zonder dienst: "Vrij" tot en met de laatst bekende dienst, daarna onbekend.
export function dagStatus(datum: string, laatsteDienst: string | undefined): "vrij" | "onbekend" {
  return laatsteDienst !== undefined && datum <= laatsteDienst ? "vrij" : "onbekend";
}
