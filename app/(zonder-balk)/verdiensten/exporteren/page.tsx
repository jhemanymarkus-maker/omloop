"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BestandKnoppen, useBestand } from "@/components/BestandKnoppen";
import { VasteActies } from "@/components/Formulier";
import { Kaart, LegeToestand, PaginaKop, PeriodeKiezer, Regel, Segment } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { bedragTekst, maandTekst } from "@/lib/domain/opmaak";
import { berekenDiensten, maakOverzicht } from "@/lib/domain/overzicht";
import { eersteVanMaand, nuInAmsterdam, periodeVan, verschuifMaand } from "@/lib/domain/periode";
import { duurTekst } from "@/lib/domain/tijd";
import { maandCsv } from "@/lib/export/csv";
import { maandPdf } from "@/lib/export/documenten";
import { nl } from "@/lib/i18n/nl";

const t = nl.exporteren;

type Soort = "pdf" | "csv";

const OPTIES: { waarde: Soort; tekst: string }[] = [
  { waarde: "pdf", tekst: t.pdfLabel },
  { waarde: "csv", tekst: t.csvLabel },
];

function Inhoud() {
  const zoek = useSearchParams().get("maand");
  const [nu] = useState(() => nuInAmsterdam());
  const [maand, setMaand] = useState(() => (zoek && /^\d{4}-\d{2}$/.test(zoek) ? `${zoek}-01` : eersteVanMaand(nu.datum)));
  const [soort, setSoort] = useState<Soort>("pdf");

  const { gegevens, fout } = useGegevens(async () => ({
    diensten: await opslag.haalAlleDiensten(),
    gebruiker: await opslag.haalGebruiker(),
  }));

  const gebruiker = gegevens?.gebruiker;
  const { van, tot } = periodeVan("maand", maand);
  const inMaand = (gegevens?.diensten ?? []).filter(({ dienst }) => dienst.datum >= van && dienst.datum <= tot);
  const loopMeetellen = gebruiker?.loopafrekentijdMeetellen ?? false;
  const { rijen, mislukt: nietBerekend } = berekenDiensten(inMaand, loopMeetellen);
  const totaal = maakOverzicht(rijen);

  const { bestand, bezig, mislukt } = useBestand(gebruiker && rijen.length > 0 ? `${maand}|${soort}` : null, async () => {
    if (!gebruiker) throw new Error("Geen profiel.");
    const naam = `maandoverzicht-${maand.slice(0, 7)}`;
    if (soort === "csv") return new File([maandCsv(rijen, nu)], `${naam}.csv`, { type: "text/csv" });
    const pdf = await maandPdf({ rijen, mislukt: nietBerekend, maand, persoon: gebruiker, loopMeetellen, moment: new Date() });
    return new File([pdf as BlobPart], `${naam}.pdf`, { type: "application/pdf" });
  });

  return (
    <>
      <PaginaKop titel={t.urenTitel} terugNaar="/verdiensten" />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && (
        <div className="flex flex-col gap-4">
          <PeriodeKiezer
            titel={maandTekst(maand)}
            vorigeLabel={nl.verdiensten.vorige}
            volgendeLabel={nl.verdiensten.volgende}
            opVorige={() => setMaand(verschuifMaand(maand, -1))}
            opVolgende={() => setMaand(verschuifMaand(maand, 1))}
          />
          {nietBerekend > 0 && (
            <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
              {nl.overzicht.mislukt(nietBerekend)}
            </p>
          )}
          {rijen.length === 0 && <LegeToestand tekst={nl.overzicht.leegPeriode} />}
          {rijen.length > 0 && (
            <>
              <Kaart>
                <dl>
                  <Regel label={nl.overzicht.aantalKop} waarde={String(totaal.aantalDiensten)} />
                  <Regel label={nl.overzicht.gewerkt} waarde={duurTekst(totaal.gewerkteMin)} />
                  <Regel label={nl.overzicht.totaal} waarde={bedragTekst(totaal.totaalCent)} sterk />
                </dl>
                <p className="mt-1 text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
              </Kaart>
              <Segment label={t.bestandKeuze} opties={OPTIES} waarde={soort} opKies={setSoort} />
              <p className="text-sm text-tekst-zacht">{soort === "pdf" ? t.urenUitlegPdf : t.urenUitlegCsv}</p>
            </>
          )}
        </div>
      )}
      {rijen.length > 0 && (
        <VasteActies>
          <BestandKnoppen bestand={bestand} bezig={bezig} mislukt={mislukt} />
        </VasteActies>
      )}
    </>
  );
}

export default function UrenExporterenPagina() {
  return (
    <Suspense>
      <Inhoud />
    </Suspense>
  );
}
