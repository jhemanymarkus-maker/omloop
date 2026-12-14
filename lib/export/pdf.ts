import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { nl } from "@/lib/i18n/nl";

// Tekent een A4-document met koptekst, tabellen en paginanummers.
// Tekst wordt altijd afgebroken op de kolombreedte, dus er valt nooit iets van de pagina.

const A4: [number, number] = [595.28, 841.89];
const MARGE = 42;
const BOVEN = A4[1] - MARGE;
const ONDER = MARGE + 24; // Daaronder staat de voettekst.
const CEL_OPVULLING = 4;
const RIJ_OPVULLING = 5;
const NOTITIE_GROOTTE = 8.5;
const NOTITIE_REGEL = 11;

export const INHOUD_BREEDTE = A4[0] - 2 * MARGE;

const KLEUR = {
  tekst: rgb(0.1, 0.1, 0.12),
  zacht: rgb(0.33, 0.33, 0.36),
  lijn: rgb(0.78, 0.78, 0.76),
  kop: rgb(0.93, 0.93, 0.91),
};

// De ingebouwde PDF-letters kennen alleen West-Europese tekens (dus wel é, ë en €).
const BEKEND_TEKEN = /[\x20-\x7e\xa1-\xac\xae-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;
const LOSSE_LETTERS: Record<string, string> = { ı: "i", ł: "l", Ł: "L", đ: "d", Đ: "D" };

// Vervangt tekens die de PDF-letters niet kennen, want daar crasht de PDF anders op.
export function veiligeTekst(tekst: string): string {
  return [...tekst.normalize("NFC")]
    .map((teken) => {
      if (BEKEND_TEKEN.test(teken)) return teken;
      if (/\s|­/.test(teken)) return " ";
      if (LOSSE_LETTERS[teken]) return LOSSE_LETTERS[teken];
      const kaal = teken.normalize("NFD").replace(/\p{M}/gu, "");
      return kaal && [...kaal].every((t) => BEKEND_TEKEN.test(t)) ? kaal : "?";
    })
    .join("");
}

// Verdeelt tekst over regels die in de breedte passen. Een te lang woord wordt gesplitst.
export function breekAf(tekst: string, font: PDFFont, grootte: number, breedte: number): string[] {
  const past = (stuk: string) => font.widthOfTextAtSize(stuk, grootte) <= breedte;
  const regels: string[] = [];
  let huidig = "";

  for (const woord of tekst.split(" ").filter(Boolean)) {
    const samen = huidig ? `${huidig} ${woord}` : woord;
    if (past(samen)) {
      huidig = samen;
      continue;
    }
    if (huidig) regels.push(huidig);
    let rest = woord;
    while (!past(rest)) {
      let lengte = 1;
      while (lengte < rest.length && past(rest.slice(0, lengte + 1))) lengte += 1;
      regels.push(rest.slice(0, lengte));
      rest = rest.slice(lengte);
    }
    huidig = rest;
  }
  if (huidig) regels.push(huidig);
  return regels.length > 0 ? regels : [""];
}

export type Kolom = { kop: string; breedte: number; rechts?: boolean; vet?: boolean; grootte?: number };
export type Notitie = { tekst: string; vet?: boolean };
export type TabelRij = { cellen: string[]; notities?: Notitie[]; vet?: boolean };
type Tekstopmaak = { grootte?: number; vet?: boolean; zacht?: boolean };

export class PdfSchrijver {
  private pagina: PDFPage;
  private y = BOVEN;

  constructor(
    private readonly doc: PDFDocument,
    private readonly gewoon: PDFFont,
    private readonly dik: PDFFont,
  ) {
    this.pagina = doc.addPage(A4);
  }

  private nieuwePagina() {
    this.pagina = this.doc.addPage(A4);
    this.y = BOVEN;
  }

  private teken(tekst: string, x: number, y: number, font: PDFFont, grootte: number, kleur = KLEUR.tekst) {
    this.pagina.drawText(tekst, { x, y, font, size: grootte, color: kleur });
  }

  ruimte(punten: number) {
    this.y -= punten;
  }

  tekst(tekst: string, { grootte = 10, vet = false, zacht = false }: Tekstopmaak = {}) {
    const font = vet ? this.dik : this.gewoon;
    const regelHoogte = grootte * 1.3;
    for (const regel of breekAf(veiligeTekst(tekst), font, grootte, INHOUD_BREEDTE)) {
      if (this.y - regelHoogte < ONDER) this.nieuwePagina();
      this.y -= regelHoogte;
      this.teken(regel, MARGE, this.y + grootte * 0.25, font, grootte, zacht ? KLEUR.zacht : KLEUR.tekst);
    }
  }

  // Een tussenkop blijft op dezelfde pagina als het begin van wat eronder komt.
  kop(tekst: string) {
    if (this.y - 70 < ONDER) this.nieuwePagina();
    this.ruimte(12);
    this.tekst(tekst, { grootte: 12, vet: true });
    this.ruimte(5);
  }

  tabel(kolommen: Kolom[], rijen: TabelRij[]) {
    const fontVan = (kolom: Kolom, rij?: TabelRij) => (kolom.vet || rij?.vet ? this.dik : this.gewoon);
    const grootteVan = (kolom: Kolom) => kolom.grootte ?? 9.5;
    const binnen = (kolom: Kolom) => kolom.breedte - 2 * CEL_OPVULLING;
    const metKop = kolommen.some((k) => k.kop);

    const kopCellen = kolommen.map((k) => breekAf(veiligeTekst(k.kop), this.dik, 9, binnen(k)));
    const kopHoogte = metKop ? Math.max(...kopCellen.map((c) => c.length)) * 11.5 + 2 * RIJ_OPVULLING : 0;

    const tekenCel = (regels: string[], kolom: Kolom, links: number, boven: number, font: PDFFont, grootte: number, hoogte: number) => {
      regels.forEach((regel, i) => {
        const x = kolom.rechts
          ? links + kolom.breedte - CEL_OPVULLING - font.widthOfTextAtSize(regel, grootte)
          : links + CEL_OPVULLING;
        this.teken(regel, x, boven - RIJ_OPVULLING - grootte * 0.85 - i * hoogte, font, grootte);
      });
    };

    const tekenKop = () => {
      if (!metKop) return;
      this.pagina.drawRectangle({ x: MARGE, y: this.y - kopHoogte, width: INHOUD_BREEDTE, height: kopHoogte, color: KLEUR.kop });
      let links = MARGE;
      kolommen.forEach((kolom, i) => {
        tekenCel(kopCellen[i], kolom, links, this.y, this.dik, 9, 11.5);
        links += kolom.breedte;
      });
      this.y -= kopHoogte;
    };

    const metingen = rijen.map((rij) => {
      const cellen = kolommen.map((kolom, i) =>
        breekAf(veiligeTekst(rij.cellen[i] ?? ""), fontVan(kolom, rij), grootteVan(kolom), binnen(kolom)),
      );
      const notities = (rij.notities ?? []).flatMap(({ tekst, vet }) =>
        breekAf(veiligeTekst(tekst), vet ? this.dik : this.gewoon, NOTITIE_GROOTTE, INHOUD_BREEDTE - 2 * CEL_OPVULLING).map((regel) => ({
          regel,
          vet,
        })),
      );
      const hoogte = Math.max(...kolommen.map((k, i) => cellen[i].length * grootteVan(k) * 1.25)) + 2 * RIJ_OPVULLING;
      return { cellen, notities, hoogte };
    });

    // De kop komt nooit los onderaan een pagina te staan.
    const eerste = metingen[0];
    if (eerste && this.y - kopHoogte - eerste.hoogte - (eerste.notities.length > 0 ? NOTITIE_REGEL : 0) < ONDER) this.nieuwePagina();
    tekenKop();

    rijen.forEach((rij, r) => {
      const { cellen, notities, hoogte } = metingen[r];
      // Een rij en zijn eerste notitie blijven bij elkaar.
      if (this.y - hoogte - (notities.length > 0 ? NOTITIE_REGEL : 0) < ONDER) {
        this.nieuwePagina();
        tekenKop();
      }

      let links = MARGE;
      kolommen.forEach((kolom, i) => {
        const grootte = grootteVan(kolom);
        tekenCel(cellen[i], kolom, links, this.y, fontVan(kolom, rij), grootte, grootte * 1.25);
        links += kolom.breedte;
      });
      this.y -= hoogte;

      for (const { regel, vet } of notities) {
        if (this.y - NOTITIE_REGEL < ONDER) {
          this.nieuwePagina();
          tekenKop();
        }
        this.teken(regel, MARGE + CEL_OPVULLING, this.y - NOTITIE_GROOTTE, vet ? this.dik : this.gewoon, NOTITIE_GROOTTE, vet ? KLEUR.tekst : KLEUR.zacht);
        this.y -= NOTITIE_REGEL;
      }
      if (notities.length > 0) this.y -= 3;

      this.pagina.drawLine({
        start: { x: MARGE, y: this.y },
        end: { x: MARGE + INHOUD_BREEDTE, y: this.y },
        thickness: 0.5,
        color: KLEUR.lijn,
      });
    });
  }
}

export type PdfOpbouw = {
  titel: string;
  kopregels: string[];
  voettekst: string;
  moment: Date;
};

export async function maakPdf(
  { titel, kopregels, voettekst, moment }: PdfOpbouw,
  vul: (schrijver: PdfSchrijver) => void,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(veiligeTekst(titel));
  doc.setCreator(nl.app.naam);
  doc.setProducer(nl.app.naam);
  doc.setCreationDate(moment);
  doc.setModificationDate(moment);

  const gewoon = await doc.embedFont(StandardFonts.Helvetica);
  const dik = await doc.embedFont(StandardFonts.HelveticaBold);
  const schrijver = new PdfSchrijver(doc, gewoon, dik);

  schrijver.tekst(titel, { grootte: 20, vet: true });
  schrijver.ruimte(4);
  for (const regel of kopregels) schrijver.tekst(regel);
  schrijver.ruimte(10);
  vul(schrijver);

  const paginas = doc.getPages();
  const voet = breekAf(veiligeTekst(voettekst), gewoon, 8, INHOUD_BREEDTE - 80)[0];
  paginas.forEach((pagina, i) => {
    const nummer = nl.exporteren.pdf.pagina(i + 1, paginas.length);
    pagina.drawText(voet, { x: MARGE, y: MARGE, font: gewoon, size: 8, color: KLEUR.zacht });
    pagina.drawText(nummer, {
      x: MARGE + INHOUD_BREEDTE - gewoon.widthOfTextAtSize(nummer, 8),
      y: MARGE,
      font: gewoon,
      size: 8,
      color: KLEUR.zacht,
    });
  });

  return doc.save();
}
