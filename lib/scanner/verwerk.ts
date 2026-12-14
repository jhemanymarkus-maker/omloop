import { createHash, timingSafeEqual } from "node:crypto";
import { DEMO_VOORBEELDEN } from "./demo";
import type { Afbeelding, ScanLezer } from "./lezer";
import { isLeeg, normaliseerScan, type ScanAntwoord, type ScanFout, type ScanStatus } from "./schema";

// Alles wat de server met een scan doet. De afbeelding wordt nergens bewaard of gelogd.

export const MAX_AFBEELDINGEN = 4;
export const MAX_TOTAAL_BYTES = 8 * 1024 * 1024;
const FORMULIER_MARGE = 64 * 1024;

export type ScanOmgeving = { apiSleutel?: string; toegangscode?: string; model: string };

export const scanStatus = ({ apiSleutel, toegangscode }: ScanOmgeving): ScanStatus =>
  !apiSleutel ? "demo" : toegangscode ? "echt" : "niet_ingesteld";

// Telt verzoeken per verzender. Staat in het geheugen: een extra rem naast de
// bestedingslimiet bij Anthropic, geen harde garantie.
export class Beperking {
  private bezoeken = new Map<string, number[]>();

  constructor(
    private readonly perMinuut: number,
    private readonly perDag: number,
  ) {}

  magDoor(sleutel: string, nu: number): boolean {
    const dagGeleden = nu - 86_400_000;
    const recent = (this.bezoeken.get(sleutel) ?? []).filter((t) => t > dagGeleden);
    const laatsteMinuut = recent.filter((t) => t > nu - 60_000);
    if (laatsteMinuut.length >= this.perMinuut || recent.length >= this.perDag) {
      this.bezoeken.set(sleutel, recent);
      return false;
    }
    if (this.bezoeken.size > 10_000) this.bezoeken.clear();
    this.bezoeken.set(sleutel, [...recent, nu]);
    return true;
  }
}

const STATUS: Record<ScanFout, number> = {
  code: 401,
  te_groot: 413,
  type: 415,
  te_veel: 429,
  niet_leesbaar: 422,
  geen_rooster: 422,
  niet_ingesteld: 503,
  server: 502,
};

// Altijd een vaste foutcode: interne details gaan nooit terug naar de gebruiker.
const fout = (code: ScanFout) => Response.json({ ok: false, fout: code } satisfies ScanAntwoord, { status: STATUS[code] });

// Via de vingerafdruk, zodat de vergelijking altijd even lang duurt.
function codeKlopt(gegeven: string, juist: string): boolean {
  const afdruk = (tekst: string) => createHash("sha256").update(tekst).digest();
  return timingSafeEqual(afdruk(gegeven), afdruk(juist));
}

// Kijkt naar de eerste bytes van het bestand; wat de browser beweert telt niet.
export function herkenType(data: Buffer): Afbeelding["type"] | null {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (data.length >= 12 && data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

function leesCode(verzoek: Request): string {
  try {
    return decodeURIComponent(verzoek.headers.get("x-toegangscode") ?? "");
  } catch {
    return "";
  }
}

export async function verwerkScan(
  verzoek: Request,
  { omgeving, lezer, beperking, nu = Date.now() }: { omgeving: ScanOmgeving; lezer: ScanLezer; beperking: Beperking; nu?: number },
): Promise<Response> {
  const status = scanStatus(omgeving);
  if (status === "niet_ingesteld") return fout("niet_ingesteld");

  if (status === "echt") {
    const afzender = verzoek.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "onbekend";
    if (!beperking.magDoor(afzender, nu)) return fout("te_veel");
    if (!codeKlopt(leesCode(verzoek), omgeving.toegangscode ?? "")) return fout("code");
  }

  if (Number(verzoek.headers.get("content-length") ?? 0) > MAX_TOTAAL_BYTES + FORMULIER_MARGE) return fout("te_groot");

  let formulier: FormData;
  try {
    formulier = await verzoek.formData();
  } catch {
    return fout("type");
  }

  const bestanden = formulier.getAll("afbeelding").filter((waarde): waarde is File => waarde instanceof File);
  if (bestanden.length === 0 || bestanden.length > MAX_AFBEELDINGEN) return fout("type");
  if (bestanden.reduce((som, b) => som + b.size, 0) > MAX_TOTAAL_BYTES) return fout("te_groot");

  const afbeeldingen: Afbeelding[] = [];
  for (const bestand of bestanden) {
    const data = Buffer.from(await bestand.arrayBuffer());
    const type = herkenType(data);
    if (!type) return fout("type");
    afbeeldingen.push({ data, type });
  }

  if (status === "demo") {
    const gekozen = Number(formulier.get("voorbeeld") ?? 0);
    const voorbeeld = DEMO_VOORBEELDEN[gekozen] ?? DEMO_VOORBEELDEN[0];
    return Response.json({ ok: true, demo: true, resultaat: voorbeeld.resultaat } satisfies ScanAntwoord);
  }

  try {
    const ruw = await lezer(afbeeldingen);
    if (!ruw) return fout("niet_leesbaar");
    const resultaat = normaliseerScan(ruw);
    if (isLeeg(resultaat)) return fout("geen_rooster");
    return Response.json({ ok: true, demo: false, resultaat } satisfies ScanAntwoord);
  } catch (oorzaak) {
    // Alleen de soort fout, nooit de inhoud: daarin kunnen roostergegevens staan.
    console.error("Scan mislukt:", oorzaak instanceof Error ? oorzaak.name : "onbekend");
    return fout("server");
  }
}
