import { nl } from "@/lib/i18n/nl";
import { bepaalLoopPositie, berekenDienstlengte, sorteerBlokken } from "./berekening";
import { maakId } from "./id";
import { zichtbareRitten } from "./ritten";
import {
  dienstSchema,
  type BlokCompleet,
  type BlokSoort,
  type Dienst,
  type DienstCompleet,
  type Rit,
  type Tarief,
} from "./schema";
import { minNaarTijd, tijdNaarMin, duurTekst } from "./tijd";

// Het formulier van een dienst: alles nog als tekst, zoals het getypt is.

const AANMELDEN = "Aanmelden"; // zoals het op het rooster staat

export type RitInvoer = { id: string; lijn: string; van: string; vanHalte: string; tot: string; totHalte: string };

export type BlokFormulier = {
  id: string;
  soort: BlokSoort;
  van: string;
  tot: string;
  locatie: string;
  opmerking: string;
  aanmelden: boolean;
  lijn: string;
  dwn: string;
  extraCode: string;
  ritten: RitInvoer[];
};

export type DienstFormulier = {
  datum: string;
  dienstnummer: string;
  van: string;
  tot: string;
  dienstlengte: string;
  bgtVan: string;
  bgtTot: string;
  opkomstlocatie: string;
  eindlocatie: string;
  blokken: BlokFormulier[];
};

export function legeRit(): RitInvoer {
  return { id: maakId(), lijn: "", van: "", vanHalte: "", tot: "", totHalte: "" };
}

export function leegBlok(soort: BlokSoort = "wagendienst"): BlokFormulier {
  return {
    id: maakId(),
    soort,
    van: "",
    tot: "",
    locatie: "",
    opmerking: "",
    aanmelden: false,
    lijn: "",
    dwn: "",
    extraCode: "",
    ritten: [],
  };
}

export function leegFormulier(datum: string): DienstFormulier {
  return {
    datum,
    dienstnummer: "",
    van: "",
    tot: "",
    dienstlengte: "",
    bgtVan: "",
    bgtTot: "",
    opkomstlocatie: "",
    eindlocatie: "",
    blokken: [],
  };
}

const tijdOfLeeg = (minuten: number | undefined) => (minuten === undefined ? "" : minNaarTijd(minuten));

export function naarFormulier({ dienst, blokken }: DienstCompleet): DienstFormulier {
  return {
    datum: dienst.datum,
    dienstnummer: dienst.dienstnummer,
    van: minNaarTijd(dienst.vanMin),
    tot: minNaarTijd(dienst.totMin),
    dienstlengte: duurTekst(dienst.dienstlengteMin),
    bgtVan: tijdOfLeeg(dienst.bgtVanMin),
    bgtTot: tijdOfLeeg(dienst.bgtTotMin),
    opkomstlocatie: dienst.opkomstlocatie,
    eindlocatie: dienst.eindlocatie,
    blokken: blokken.map((blok) => ({
      id: blok.id,
      soort: blok.soort,
      van: minNaarTijd(blok.vanMin),
      tot: minNaarTijd(blok.totMin),
      locatie: blok.locatie ?? "",
      opmerking: blok.soort === "aanlooptijd" ? "" : (blok.opmerking ?? ""),
      aanmelden: blok.wagendienst?.aanmelden ?? blok.opmerking === AANMELDEN,
      lijn: blok.wagendienst?.lijn ?? "",
      dwn: blok.wagendienst?.dwn ?? "",
      extraCode: blok.wagendienst?.extraCode ?? "",
      ritten: zichtbareRitten(blok.wagendienst?.ritten ?? []).map((rit) => ({
        id: maakId(),
        lijn: rit.lijn,
        van: minNaarTijd(rit.vanMin),
        vanHalte: rit.vanHalte,
        tot: minNaarTijd(rit.totMin),
        totHalte: rit.totHalte,
      })),
    })),
  };
}

const zonderLeeg = (tekst: string) => tekst.trim() || undefined;

export type Context = { tarief: Tarief; bestaand?: Dienst; id: string; nu: string; bron?: Dienst["bron"] };

export function leesFormulier(
  invoer: DienstFormulier,
  { tarief, bestaand, id, nu, bron = "handmatig" }: Context,
): { compleet?: DienstCompleet; fouten: string[] } {
  const t = nl.dienst;
  const fouten: string[] = [];

  const vanMin = tijdNaarMin(invoer.van);
  const totMin = tijdNaarMin(invoer.tot);
  const bgtVanMin = invoer.bgtVan.trim() ? tijdNaarMin(invoer.bgtVan) : undefined;
  const bgtTotMin = invoer.bgtTot.trim() ? tijdNaarMin(invoer.bgtTot) : undefined;
  const dienstlengteMin = invoer.dienstlengte.trim() ? tijdNaarMin(invoer.dienstlengte) : undefined;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(invoer.datum)) fouten.push(t.foutDatum);
  if (!invoer.dienstnummer.trim()) fouten.push(t.foutDienstnummer);
  if (vanMin === null || totMin === null) fouten.push(t.foutTijden);
  if (dienstlengteMin === null) fouten.push(t.foutDienstlengte);
  if (bgtVanMin === null || bgtTotMin === null) fouten.push(t.foutBgt);

  const blokken: BlokCompleet[] = [];
  invoer.blokken.forEach((rij, index) => {
    const nummer = index + 1;
    const blokVan = tijdNaarMin(rij.van);
    const blokTot = tijdNaarMin(rij.tot);
    const voor = fouten.length;
    if (blokVan === null || blokTot === null) fouten.push(t.foutBlokTijd(nummer));

    const isWagendienst = rij.soort === "wagendienst";
    if (isWagendienst && !rij.lijn.trim()) fouten.push(t.foutLijn(nummer));
    if (isWagendienst && !rij.dwn.trim()) fouten.push(t.foutDwn(nummer));

    const ritten: Rit[] = [];
    if (isWagendienst) {
      rij.ritten.forEach((rit, ritIndex) => {
        const ritVan = tijdNaarMin(rit.van);
        const ritTot = tijdNaarMin(rit.tot);
        if (!rit.lijn.trim() || ritVan === null || ritTot === null) {
          fouten.push(t.foutRit(nummer, ritIndex + 1));
        } else {
          ritten.push({ lijn: rit.lijn.trim(), vanMin: ritVan, vanHalte: rit.vanHalte.trim(), totMin: ritTot, totHalte: rit.totHalte.trim() });
        }
      });
    }

    if (fouten.length > voor) return;
    blokken.push({
      id: rij.id,
      dienstId: id,
      soort: rij.soort,
      vanMin: blokVan as number,
      totMin: blokTot as number,
      locatie: zonderLeeg(rij.locatie),
      opmerking: rij.soort === "aanlooptijd" ? (rij.aanmelden ? AANMELDEN : undefined) : zonderLeeg(rij.opmerking),
      wagendienst: isWagendienst
        ? {
            blokId: rij.id,
            lijn: rij.lijn.trim(),
            dwn: rij.dwn.trim(),
            aanmelden: rij.aanmelden,
            extraCode: zonderLeeg(rij.extraCode),
            ritten, // sorteerBlokken zet ze hieronder op de volgorde van de dag, ook over middernacht
          }
        : undefined,
    });
  });

  if (fouten.length > 0) return { fouten };

  const kop = { vanMin: vanMin as number, totMin: totMin as number };
  const metPositie = blokken.map((blok) =>
    blok.soort === "loopafrekentijd" ? { ...blok, positie: bepaalLoopPositie(blok, kop) } : blok,
  );

  const dienst = dienstSchema.parse({
    id,
    datum: invoer.datum,
    dienstnummer: invoer.dienstnummer,
    ...kop,
    opkomstlocatie: invoer.opkomstlocatie,
    eindlocatie: invoer.eindlocatie,
    dienstlengteMin: dienstlengteMin ?? berekenDienstlengte(kop, metPositie),
    bgtVanMin: bgtVanMin ?? undefined,
    bgtTotMin: bgtTotMin ?? undefined,
    bron: bestaand?.bron ?? bron,
    aangemaaktOp: bestaand?.aangemaaktOp ?? nu,
    tarief,
  });

  return { compleet: { dienst, blokken: sorteerBlokken(metPositie, kop) }, fouten: [] };
}
