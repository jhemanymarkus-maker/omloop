import { nl } from "@/lib/i18n/nl";
import { leesPercentage } from "./getallen";
import { maakId } from "./id";
import type { Feestdag, Toeslagregel } from "./schema";
import { minNaarTijd, tijdNaarMin } from "./tijd";

const DAG_MINUTEN = 1440;
const DAGEN = [1, 2, 3, 4, 5, 6, 7];

type Vak = Pick<Toeslagregel, "vanMin" | "totMin" | "percentage">;

function vakkenVanDag(regels: Toeslagregel[], dag: number): Vak[] {
  return regels.filter((r) => r.dagen.includes(dag)).sort((a, b) => a.vanMin - b.vanMin);
}

// Controleert per dag: geen overlap, en alle 24 uur gedekt.
export function controleerToeslagen(regels: Toeslagregel[]): string[] {
  if (regels.length === 0) return [nl.toeslagen.foutLeeg];

  const fouten: string[] = [];
  for (const dag of DAGEN) {
    const naam = nl.dagen.lang[dag - 1];
    let bereikt = 0;
    for (const vak of vakkenVanDag(regels, dag)) {
      if (vak.vanMin < bereikt) {
        fouten.push(nl.toeslagen.foutOverlap(naam, minNaarTijd(vak.vanMin), minNaarTijd(bereikt)));
      } else if (vak.vanMin > bereikt) {
        fouten.push(nl.toeslagen.foutGat(naam, minNaarTijd(bereikt), minNaarTijd(vak.vanMin)));
      }
      bereikt = Math.max(bereikt, vak.totMin);
    }
    if (bereikt < DAG_MINUTEN) {
      fouten.push(nl.toeslagen.foutGat(naam, minNaarTijd(bereikt), minNaarTijd(DAG_MINUTEN)));
    }
  }
  return fouten;
}

// Invoer zoals die in het formulier staat: alles nog als tekst.
export type RegelInvoer = {
  id: string;
  dagen: number[];
  van: string;
  tot: string;
  percentage: string;
};

export function naarRegelInvoer(regel: Toeslagregel): RegelInvoer {
  return {
    id: regel.id,
    dagen: regel.dagen,
    van: minNaarTijd(regel.vanMin),
    tot: minNaarTijd(regel.totMin),
    percentage: String(regel.percentage).replace(".", ","),
  };
}

export function legeRegelInvoer(): RegelInvoer {
  return { id: maakId(), dagen: [], van: "", tot: "", percentage: "" };
}

export function leesRegelInvoer(invoer: RegelInvoer[]): { regels: Toeslagregel[]; fouten: string[] } {
  const regels: Toeslagregel[] = [];
  const fouten: string[] = [];

  invoer.forEach((rij, index) => {
    const nummer = index + 1;
    const vanMin = tijdNaarMin(rij.van);
    const totMin = tijdNaarMin(rij.tot);
    const percentage = leesPercentage(rij.percentage);
    const voor = fouten.length;

    if (rij.dagen.length === 0) fouten.push(nl.toeslagen.foutGeenDag(nummer));
    if (vanMin === null || totMin === null) fouten.push(nl.toeslagen.foutTijd(nummer));
    else if (totMin <= vanMin) fouten.push(nl.toeslagen.foutVolgorde(nummer));
    if (percentage === null) fouten.push(nl.toeslagen.foutPercentage(nummer));

    if (fouten.length === voor) {
      regels.push({
        id: rij.id,
        dagen: [...rij.dagen].sort((a, b) => a - b),
        vanMin: vanMin as number,
        totMin: totMin as number,
        percentage: percentage as number,
      });
    }
  });

  return { regels, fouten: fouten.length > 0 ? fouten : controleerToeslagen(regels) };
}

export type FeestdagInvoer = { id: string; datum: string; percentage: string };

export function leesFeestdagInvoer(invoer: FeestdagInvoer[]): { feestdagen: Feestdag[]; fouten: string[] } {
  const feestdagen: Feestdag[] = [];
  const fouten: string[] = [];
  const gezien = new Set<string>();

  invoer.forEach((rij, index) => {
    const nummer = index + 1;
    const percentage = leesPercentage(rij.percentage);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rij.datum)) fouten.push(nl.toeslagen.foutFeestdagDatum(nummer));
    else if (gezien.has(rij.datum)) fouten.push(nl.toeslagen.foutFeestdagDubbel(nummer));
    if (percentage === null) fouten.push(nl.toeslagen.foutFeestdagPercentage(nummer));
    gezien.add(rij.datum);
    if (percentage !== null) feestdagen.push({ id: rij.id, datum: rij.datum, percentage });
  });

  return { feestdagen: [...feestdagen].sort((a, b) => a.datum.localeCompare(b.datum)), fouten };
}

export type DagGroep = { label: string; vakken: Vak[] };

// Voegt opeenvolgende dagen met dezelfde tijdvakken samen, bijvoorbeeld DI-VR.
export function groepeerDagen(regels: Toeslagregel[]): DagGroep[] {
  const groepen: (DagGroep & { eerste: number; laatste: number; sleutel: string })[] = [];
  for (const dag of DAGEN) {
    const vakken = vakkenVanDag(regels, dag);
    const sleutel = vakken.map((v) => `${v.vanMin}-${v.totMin}-${v.percentage}`).join("|");
    const vorige = groepen.at(-1);
    if (vorige && vorige.sleutel === sleutel) vorige.laatste = dag;
    else groepen.push({ label: "", vakken, eerste: dag, laatste: dag, sleutel });
  }
  return groepen.map(({ vakken, eerste, laatste }) => {
    const van = nl.dagen.kort[eerste - 1];
    return { vakken, label: eerste === laatste ? van : `${van}–${nl.dagen.kort[laatste - 1]}` };
  });
}
