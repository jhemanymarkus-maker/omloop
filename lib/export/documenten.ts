import type { LogboekRegel } from "@/lib/domain/logboek";
import { toonGetal } from "@/lib/domain/getallen";
import { bedragTekst, datumMetJaar, maandTekst, tijdstipMetJaar } from "@/lib/domain/opmaak";
import { isAfgelopen, maakOverzicht, perPercentage, type BerekendeDienst } from "@/lib/domain/overzicht";
import { nuInAmsterdam, type Periode } from "@/lib/domain/periode";
import type { Gebruiker } from "@/lib/domain/schema";
import { duurTekst, minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";
import { INHOUD_BREEDTE, maakPdf, type Kolom, type TabelRij } from "./pdf";

// De twee PDF-documenten van de app.

const t = nl.exporteren.pdf;

type Persoon = Pick<Gebruiker, "naam" | "beroep">;

function exportMoment(moment: Date): string {
  const { datum, minuten } = nuInAmsterdam(moment);
  return `${datumMetJaar(datum)} ${minNaarTijd(minuten)}`;
}

const wagen = (lijn: string, dwn: string) => `${lijn} - ${dwn}`;
const tijden = (van: number, tot: number) => `${minNaarTijd(van)} - ${minNaarTijd(tot)}`;

export function logboekPdf({
  regels,
  periode,
  persoon,
  moment,
}: {
  regels: LogboekRegel[]; // oudste eerst
  periode: Periode;
  persoon: Persoon;
  moment: Date;
}): Promise<Uint8Array> {
  const kolommen: Kolom[] = [
    { kop: t.datum, breedte: 88 },
    { kop: t.dienst, breedte: 78 },
    { kop: t.wagendienst, breedte: 72, vet: true, grootte: 11 },
    { kop: t.rittijden, breedte: 82 },
    { kop: t.gwn, breedte: 72, vet: true, grootte: 11 },
    { kop: t.ingevuldOp, breedte: INHOUD_BREEDTE - 392 },
  ];

  const rijen: TabelRij[] = regels.map((regel) => ({
    cellen: [
      datumMetJaar(regel.datum),
      regel.dienstnummer,
      wagen(regel.lijn, regel.dwn),
      tijden(regel.vanMin, regel.totMin),
      regel.gwn,
      tijdstipMetJaar(regel.ingevuldOp),
    ],
    notities: [
      ...regel.eerder.map((vorige) => ({ tekst: nl.logboek.eerder(vorige.gwn, tijdstipMetJaar(vorige.tijdstip)) })),
      ...(regel.dienstVerwijderd ? [{ tekst: nl.logboek.dienstVerwijderd, vet: true }] : []),
    ],
  }));

  return maakPdf(
    {
      titel: nl.logboek.titel,
      kopregels: [
        t.persoon(persoon.naam, persoon.beroep),
        t.periode(datumMetJaar(periode.van), datumMetJaar(periode.tot)),
        t.geexporteerd(exportMoment(moment)),
      ],
      voettekst: t.logboekVoet,
      moment,
    },
    (schrijver) => schrijver.tabel(kolommen, rijen),
  );
}

export function maandPdf({
  rijen,
  mislukt,
  maand,
  persoon,
  loopMeetellen,
  moment,
}: {
  rijen: BerekendeDienst[];
  mislukt: number;
  maand: string;
  persoon: Persoon;
  loopMeetellen: boolean;
  moment: Date;
}): Promise<Uint8Array> {
  const nu = nuInAmsterdam(moment);
  const totaal = maakOverzicht(rijen);
  const verdiend = rijen.filter((r) => isAfgelopen(r.dienst, nu)).reduce((som, r) => som + r.berekening.totaalCent, 0);
  const toeslagen = perPercentage(rijen).filter((r) => r.percentage !== 100);

  const totalen: TabelRij[] = [
    { cellen: [nl.overzicht.aantalKop, String(totaal.aantalDiensten)] },
    { cellen: [nl.overzicht.gewerkt, duurTekst(totaal.gewerkteMin)] },
    { cellen: [nl.verdiensten.basis, bedragTekst(totaal.basisCent)] },
    { cellen: [nl.verdiensten.toeslag, bedragTekst(totaal.toeslagCent)] },
    { cellen: [nl.overzicht.totaal, bedragTekst(totaal.totaalCent)], vet: true },
    { cellen: [nl.verdiensten.verdiend, bedragTekst(verdiend)] },
    { cellen: [nl.verdiensten.gepland, bedragTekst(totaal.totaalCent - verdiend)] },
    { cellen: [nl.overzicht.onbetaaldePauze, duurTekst(totaal.onbetaaldePauzeMin)] },
    { cellen: [loopMeetellen ? t.loopMee : nl.overzicht.loop, duurTekst(totaal.loopMin)] },
  ];

  const dienstKolommen: Kolom[] = [
    { kop: t.datum, breedte: 80 },
    { kop: t.dienst, breedte: 64 },
    { kop: t.tijden, breedte: 70 },
    { kop: t.gewerkt, breedte: 46, rechts: true },
    { kop: nl.verdiensten.basis, breedte: 62, rechts: true },
    { kop: nl.verdiensten.toeslag, breedte: 60, rechts: true },
    { kop: t.totaal, breedte: 66, rechts: true },
    { kop: t.status, breedte: INHOUD_BREEDTE - 448 },
  ];

  const dienstRijen: TabelRij[] = [
    ...rijen.map(({ dienst, berekening }) => ({
      cellen: [
        datumMetJaar(dienst.datum),
        dienst.dienstnummer,
        tijden(dienst.vanMin, dienst.totMin),
        duurTekst(berekening.gewerkteMin),
        bedragTekst(berekening.basisCent),
        bedragTekst(berekening.toeslagCent),
        bedragTekst(berekening.totaalCent),
        isAfgelopen(dienst, nu) ? nl.verdiensten.verdiend : nl.verdiensten.gepland,
      ],
    })),
    {
      cellen: [
        t.totaal,
        "",
        "",
        duurTekst(totaal.gewerkteMin),
        bedragTekst(totaal.basisCent),
        bedragTekst(totaal.toeslagCent),
        bedragTekst(totaal.totaalCent),
        "",
      ],
      vet: true,
    },
  ];

  return maakPdf(
    {
      titel: t.maandTitel,
      kopregels: [t.persoon(persoon.naam, persoon.beroep), maandTekst(maand), t.geexporteerd(exportMoment(moment))],
      voettekst: nl.verdiensten.schatting,
      moment,
    },
    (schrijver) => {
      schrijver.tekst(nl.verdiensten.schatting, { vet: true });
      if (mislukt > 0) schrijver.tekst(nl.overzicht.mislukt(mislukt), { vet: true });

      schrijver.kop(t.totalen);
      schrijver.tabel(
        [
          { kop: "", breedte: INHOUD_BREEDTE - 160 },
          { kop: "", breedte: 160, rechts: true },
        ],
        totalen,
      );

      schrijver.kop(t.diensten);
      schrijver.tabel(dienstKolommen, dienstRijen);

      if (toeslagen.length > 0) {
        schrijver.kop(nl.verdiensten.perPercentage);
        schrijver.tabel(
          [
            { kop: t.percentage, breedte: 160 },
            { kop: t.uren, breedte: 120, rechts: true },
            { kop: nl.verdiensten.toeslag, breedte: 120, rechts: true },
          ],
          toeslagen.map((r) => ({
            cellen: [`${toonGetal(r.percentage, r.percentage % 1 ? 1 : 0)}%`, duurTekst(r.minuten), bedragTekst(r.toeslagCent)],
          })),
        );
      }
    },
  );
}
