import type { BlokFormulier, DienstFormulier } from "@/lib/domain/dienstInvoer";
import { maakId } from "@/lib/domain/id";
import { zichtbareRitten } from "@/lib/domain/ritten";
import { minNaarTijd, tijdNaarMin } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";
import type { ScanBlok, ScanResultaat } from "./schema";

// Wat de app zelf met een scan doet: invullen in het formulier en nakijken.

const DAG = 1440;
const t = nl.scan;

function naarBlok(blok: ScanBlok): BlokFormulier {
  const basis = { id: maakId(), soort: blok.soort, van: blok.van, tot: blok.tot };
  if (blok.soort === "wagendienst") {
    return {
      ...basis,
      locatie: "",
      opmerking: "",
      aanmelden: blok.aanmelden,
      lijn: blok.lijn,
      dwn: blok.dwn,
      extraCode: blok.extraCode ?? "",
      ritten: zichtbareRitten(blok.ritten).map((rit) => ({ id: maakId(), ...rit })),
    };
  }
  const aanmelden = blok.soort === "aanlooptijd" && /aanmelden/i.test(blok.opmerking ?? "");
  return {
    ...basis,
    locatie: blok.locatie ?? "",
    opmerking: aanmelden ? "" : (blok.opmerking ?? ""),
    aanmelden,
    lijn: "",
    dwn: "",
    extraCode: "",
    ritten: [],
  };
}

export function scanNaarFormulier(resultaat: ScanResultaat): DienstFormulier {
  return {
    datum: resultaat.datum ?? "",
    dienstnummer: resultaat.dienstnummer ?? "",
    van: resultaat.van ?? "",
    tot: resultaat.tot ?? "",
    dienstlengte: resultaat.dienstlengte ?? "",
    bgtVan: resultaat.bgtVan ?? "",
    bgtTot: resultaat.bgtTot ?? "",
    opkomstlocatie: resultaat.opkomstlocatie ?? "",
    eindlocatie: resultaat.eindlocatie ?? "",
    blokken: resultaat.blokken.map(naarBlok),
  };
}

export type ScanControle = {
  waarschuwingen: string[];
  opmerking?: string; // een klein verschil is normaal: melden, niet als probleem tonen
};

// Controleert volgorde, overlap en het einde van de dienst.
// Loop-/afrekentijd valt buiten de dienst en doet hier dus niet mee.
export function controleerScan(resultaat: ScanResultaat): ScanControle {
  const waarschuwingen = [...resultaat.waarschuwingen];
  const kopVan = resultaat.van ? (tijdNaarMin(resultaat.van) ?? 0) : 0;
  const naDeStart = (minuten: number) => (minuten < kopVan ? minuten + DAG : minuten);

  const blokken = resultaat.blokken
    .filter((blok) => blok.soort !== "loopafrekentijd")
    .flatMap((blok) => {
      const van = tijdNaarMin(blok.van);
      const tot = tijdNaarMin(blok.tot);
      if (van === null || tot === null) return [];
      const start = naDeStart(van);
      return [{ van: start, tot: start + (tot >= van ? tot - van : tot + DAG - van), tekst: `${blok.van} - ${blok.tot}` }];
    });

  if (blokken.some((blok, i) => i > 0 && blok.van < blokken[i - 1].van)) waarschuwingen.push(t.volgorde);

  const opTijd = [...blokken].sort((a, b) => a.van - b.van);
  opTijd.forEach((blok, i) => {
    const volgende = opTijd[i + 1];
    if (volgende && volgende.van < blok.tot) waarschuwingen.push(t.overlap(blok.tekst, volgende.tekst));
  });

  const laatste = opTijd.at(-1);
  const kopTot = resultaat.tot ? tijdNaarMin(resultaat.tot) : null;
  if (!laatste || kopTot === null) return { waarschuwingen };

  const einde = naDeStart(kopTot);
  if (laatste.tot > einde) {
    waarschuwingen.push(t.naEinde(minNaarTijd(laatste.tot % DAG), minNaarTijd(kopTot)));
    return { waarschuwingen };
  }
  return { waarschuwingen, opmerking: laatste.tot < einde ? t.gatEinde(minNaarTijd(laatste.tot % DAG), minNaarTijd(kopTot)) : undefined };
}
