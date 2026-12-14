import { scanAntwoordSchema, type ScanAntwoord, type ScanFout, type ScanStatus } from "./schema";

// Het deel van de scanner dat op de telefoon draait.

const CODE_SLEUTEL = "omloop-scan-code";
const MAX_LANGE_ZIJDE = 2000;
const STREEF_BYTES = 1024 * 1024; // Vier afbeeldingen moeten samen door de server kunnen.
const KWALITEITEN = [0.85, 0.7, 0.55];
const WACHTTIJD = 90_000;

export function leesCode(): string {
  try {
    return localStorage.getItem(CODE_SLEUTEL) ?? "";
  } catch {
    return "";
  }
}

export function bewaarCode(code: string): void {
  try {
    if (code) localStorage.setItem(CODE_SLEUTEL, code);
    else localStorage.removeItem(CODE_SLEUTEL);
  } catch {
    // Opslag geblokkeerd: de code geldt dan alleen voor nu.
  }
}

async function laadAfbeelding(bestand: File): Promise<HTMLImageElement> {
  const adres = URL.createObjectURL(bestand);
  try {
    const beeld = new Image();
    beeld.src = adres;
    await beeld.decode();
    return beeld;
  } finally {
    // Pas opruimen na het decoderen; daarna staat het beeld in het geheugen.
    setTimeout(() => URL.revokeObjectURL(adres), 1000);
  }
}

// Verkleint in de browser, zodat er zo min mogelijk over het internet gaat.
export async function verklein(bestand: File): Promise<Blob> {
  const beeld = await laadAfbeelding(bestand);
  const schaal = Math.min(1, MAX_LANGE_ZIJDE / Math.max(beeld.naturalWidth, beeld.naturalHeight));
  const doek = document.createElement("canvas");
  doek.width = Math.max(1, Math.round(beeld.naturalWidth * schaal));
  doek.height = Math.max(1, Math.round(beeld.naturalHeight * schaal));
  const pen = doek.getContext("2d");
  if (!pen) throw new Error("Geen tekenvlak");
  pen.fillStyle = "#fff"; // Een doorzichtige achtergrond wordt in JPEG anders zwart.
  pen.fillRect(0, 0, doek.width, doek.height);
  pen.drawImage(beeld, 0, 0, doek.width, doek.height);

  let resultaat: Blob | null = null;
  for (const kwaliteit of KWALITEITEN) {
    resultaat = await new Promise<Blob | null>((klaar) => doek.toBlob(klaar, "image/jpeg", kwaliteit));
    if (resultaat && resultaat.size <= STREEF_BYTES) break;
  }
  if (!resultaat) throw new Error("Verkleinen mislukt");
  return resultaat;
}

export type ScanUitkomst = ScanAntwoord | { ok: false; fout: ScanFout | "geen_internet" | "niet_te_openen" };

export async function verstuurScan(bestanden: File[], code: string, voorbeeld: number): Promise<ScanUitkomst> {
  let verkleind: Blob[];
  try {
    verkleind = await Promise.all(bestanden.map(verklein));
  } catch {
    return { ok: false, fout: "niet_te_openen" };
  }

  const formulier = new FormData();
  verkleind.forEach((blob, i) => formulier.append("afbeelding", blob, `scan-${i + 1}.jpg`));
  formulier.append("voorbeeld", String(voorbeeld));

  try {
    const antwoord = await fetch("/api/scan", {
      method: "POST",
      body: formulier,
      headers: { "x-toegangscode": encodeURIComponent(code) },
      signal: AbortSignal.timeout(WACHTTIJD),
    });
    const gelezen = scanAntwoordSchema.safeParse(await antwoord.json());
    return gelezen.success ? gelezen.data : { ok: false, fout: "server" };
  } catch {
    return { ok: false, fout: "geen_internet" };
  }
}

export async function haalScanStatus(): Promise<ScanStatus | null> {
  try {
    const antwoord = await fetch("/api/scan", { cache: "no-store" });
    const { status } = (await antwoord.json()) as { status?: ScanStatus };
    return status ?? null;
  } catch {
    return null;
  }
}
