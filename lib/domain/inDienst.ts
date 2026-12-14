import type { BlokCompleet, Dienst } from "./schema";
import { IN_DIENST_MINUTEN, STANDAARD_REMISES } from "./standaard";

// Wat er vóór een wagendienst gebeurt:
// - tram in dienst nemen: in een remise de tram vertrekklaar maken. Herkenbaar aan de vaste tijd
//   die daarvoor staat in een remise (zie IN_DIENST_MINUTEN: 10, 11, 13 of 15 minuten);
// - overnemen van een collega: 1 of 2 minuten aanlooptijd.

export type AanloopSoort = "inDienst" | "overnemen";
export type Aanloop = { soort: AanloopSoort; vanMin: number; totMin: number; locatie: string };

export type AanloopInfo = {
  voorWagen: Map<string, Aanloop>; // per wagendienst (blok-id): wat eraan voorafgaat
  startGat?: Aanloop; // tijd tussen het begin van de dienst en het eerste onderdeel, zonder eigen regel
  blokSoort: Map<string, AanloopSoort>; // een aanlooptijd-regel die eigenlijk overnemen of in dienst nemen is
};

const duur = (van: number, tot: number) => (tot >= van ? tot - van : tot + 1440 - van);

export function soortAanloop(minuten: number, locatie: string): AanloopSoort | null {
  if (STANDAARD_REMISES.includes(locatie.trim().toUpperCase()) && IN_DIENST_MINUTEN.includes(minuten)) return "inDienst";
  if (minuten === 1 || minuten === 2) return "overnemen";
  return null;
}

// blokken staan op volgorde van de dag.
export function bepaalAanloop(
  dienst: Pick<Dienst, "opkomstlocatie" | "vanMin">,
  blokken: Pick<BlokCompleet, "id" | "soort" | "vanMin" | "totMin" | "locatie" | "wagendienst">[],
): AanloopInfo {
  const info: AanloopInfo = { voorWagen: new Map(), blokSoort: new Map() };
  const binnen = blokken.filter((b) => b.soort !== "loopafrekentijd");

  binnen.forEach((blok, i) => {
    const vorige = binnen[i - 1];

    if (blok.soort === "aanlooptijd") {
      const soort = soortAanloop(duur(blok.vanMin, blok.totMin), blok.locatie ?? dienst.opkomstlocatie);
      if (soort) info.blokSoort.set(blok.id, soort);
    }
    if (!blok.wagendienst) return;

    if (vorige?.soort === "aanlooptijd") {
      const soort = info.blokSoort.get(vorige.id);
      if (soort) info.voorWagen.set(blok.id, { soort, vanMin: vorige.vanMin, totMin: vorige.totMin, locatie: vorige.locatie ?? dienst.opkomstlocatie });
      return;
    }

    // Eerste onderdeel van de dienst: de tijd sinds het begin, die geen eigen regel heeft.
    // Een ingeklapte wagendienst begint soms al op de begintijd van de dienst (07:33),
    // terwijl de eerste rit (de uitruk) pas later vertrekt (07:43). Kijk daarom naar de eerste rit.
    const eersteRit = blok.wagendienst.ritten?.[0]?.vanMin;
    const start = eersteRit !== undefined && duur(blok.vanMin, eersteRit) < 60 ? eersteRit : blok.vanMin;
    if (!vorige && start !== dienst.vanMin) {
      const soort = soortAanloop(duur(dienst.vanMin, start), dienst.opkomstlocatie);
      if (soort) {
        const aanloop = { soort, vanMin: dienst.vanMin, totMin: start, locatie: dienst.opkomstlocatie };
        info.voorWagen.set(blok.id, aanloop);
        info.startGat = aanloop;
      }
    }
  });

  return info;
}
