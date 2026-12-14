import { z } from "zod";
import { gvbTijd } from "@/lib/domain/tijd";

// Wat de scanner teruggeeft. Tijden blijven hier tekst: wat niet te lezen is,
// wordt op het controlescherm door de gebruiker zelf ingevuld.

const tekstOfNull = z.string().nullable();

const ritSchema = z.object({
  lijn: z.string(),
  van: z.string(),
  vanHalte: z.string(),
  tot: z.string(),
  totHalte: z.string(),
});

const wagendienstBlok = z.object({
  soort: z.literal("wagendienst"),
  lijn: z.string(),
  dwn: z.string(),
  aanmelden: z.boolean(),
  gwn: z.null(),
  extraCode: tekstOfNull,
  van: z.string(),
  tot: z.string(),
  ritten: z.array(ritSchema),
});

const overigBlok = z.object({
  soort: z.enum(["betaalde_pauze", "onbetaalde_pauze", "aanlooptijd", "overstaptijd", "loopafrekentijd", "overig"]),
  van: z.string(),
  tot: z.string(),
  locatie: tekstOfNull,
  positie: z.enum(["voor_dienst", "na_dienst"]).nullable(),
  opmerking: tekstOfNull,
});

export const scanResultaatSchema = z.object({
  datum: tekstOfNull,
  dienstnummer: tekstOfNull,
  van: tekstOfNull,
  tot: tekstOfNull,
  bgtVan: tekstOfNull,
  bgtTot: tekstOfNull,
  opkomstlocatie: tekstOfNull,
  eindlocatie: tekstOfNull,
  dienstlengte: tekstOfNull,
  blokken: z.array(z.discriminatedUnion("soort", [wagendienstBlok, overigBlok])),
  waarschuwingen: z.array(z.string()),
});
export type ScanResultaat = z.infer<typeof scanResultaatSchema>;
export type ScanBlok = ScanResultaat["blokken"][number];

export const SCAN_FOUTEN = ["code", "te_groot", "type", "te_veel", "niet_leesbaar", "geen_rooster", "niet_ingesteld", "server"] as const;
export type ScanFout = (typeof SCAN_FOUTEN)[number];

export const scanAntwoordSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), demo: z.boolean(), resultaat: scanResultaatSchema }),
  z.object({ ok: z.literal(false), fout: z.enum(SCAN_FOUTEN) }),
]);
export type ScanAntwoord = z.infer<typeof scanAntwoordSchema>;

export type ScanStatus = "demo" | "echt" | "niet_ingesteld";

// Een tijd als 7:43, 07.43, 07:43:00 of 25:35 (GVB voor 01:35) wordt HH:MM. Iets anders is niet gelezen.
const tijdOfNull = (waarde: string | null) => (waarde ? gvbTijd(waarde) : null);

// Een dienstlengte is een duur en wordt dus niet omgerekend; "7:10" blijft zonder voorloopnul.
function duurOfNull(waarde: string | null): string | null {
  const treffer = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(waarde?.trim() ?? "");
  if (!treffer || Number(treffer[2]) > 59) return null;
  return `${Number(treffer[1])}:${treffer[2]}`;
}

const datumOfNull = (waarde: string | null) => (waarde && /^\d{4}-\d{2}-\d{2}$/.test(waarde.trim()) ? waarde.trim() : null);
const schoon = (waarde: string | null) => waarde?.trim() || null;

const MAX_WAARSCHUWINGEN = 10;
const MAX_WAARSCHUWING_LENGTE = 300;

// De server controleert alles wat het model teruggeeft voordat de app het ziet.
export function normaliseerScan(ruw: ScanResultaat): ScanResultaat {
  return {
    datum: datumOfNull(ruw.datum),
    dienstnummer: schoon(ruw.dienstnummer),
    van: tijdOfNull(ruw.van),
    tot: tijdOfNull(ruw.tot),
    bgtVan: tijdOfNull(ruw.bgtVan),
    bgtTot: tijdOfNull(ruw.bgtTot),
    opkomstlocatie: schoon(ruw.opkomstlocatie),
    eindlocatie: schoon(ruw.eindlocatie),
    dienstlengte: duurOfNull(ruw.dienstlengte),
    blokken: ruw.blokken.map((blok) => {
      const tijden = { van: tijdOfNull(blok.van) ?? "", tot: tijdOfNull(blok.tot) ?? "" };
      if (blok.soort !== "wagendienst") {
        return { ...blok, ...tijden, locatie: schoon(blok.locatie), opmerking: schoon(blok.opmerking) };
      }
      return {
        ...blok,
        ...tijden,
        gwn: null, // Het gwn staat niet op het rooster; dat vult de bestuurder zelf in.
        lijn: blok.lijn.trim(),
        dwn: blok.dwn.trim(),
        extraCode: schoon(blok.extraCode),
        ritten: blok.ritten.map((rit) => ({
          lijn: rit.lijn.trim(),
          van: tijdOfNull(rit.van) ?? "",
          vanHalte: rit.vanHalte.trim(),
          tot: tijdOfNull(rit.tot) ?? "",
          totHalte: rit.totHalte.trim(),
        })),
      };
    }),
    waarschuwingen: ruw.waarschuwingen
      .map((tekst) => tekst.trim().slice(0, MAX_WAARSCHUWING_LENGTE))
      .filter(Boolean)
      .slice(0, MAX_WAARSCHUWINGEN),
  };
}

export const isLeeg = (r: ScanResultaat) => !r.datum && !r.dienstnummer && !r.van && !r.tot && r.blokken.length === 0;
