"use client";

import { useState } from "react";
import { DienstEditor, useDienstOpslaan } from "@/components/DienstEditor";
import { FoutLijst, knopPrimair, knopTekst, knopTweede, VasteActies } from "@/components/Formulier";
import { Kaart, PaginaKop, Regel, Waarschuwingen } from "@/components/Onderdelen";
import { berekenDienst, controleerDienst } from "@/lib/domain/berekening";
import { leesFormulier, type BlokFormulier } from "@/lib/domain/dienstInvoer";
import { passagiersritten, ritLabel } from "@/lib/domain/ritten";
import { maakId } from "@/lib/domain/id";
import { bedragTekst, datumLang } from "@/lib/domain/opmaak";
import type { ExtraCode, Locatiecode, Tarief } from "@/lib/domain/schema";
import { duurTekst } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";
import { controleerScan, scanNaarFormulier } from "@/lib/scanner/controle";
import type { ScanResultaat } from "@/lib/scanner/schema";

const t = nl.scan;

function FotoBekijken({ fotos }: { fotos: string[] }) {
  return (
    <details className="rounded-[1.75rem] border border-rand bg-kaart px-5">
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t.fotoTonen(fotos.length)}</summary>
      <div className="flex flex-col gap-3 pb-5">
        {fotos.map((adres, i) => (
          // Een tijdelijk beeld uit het geheugen van de telefoon; het wordt nergens bewaard.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={adres} src={adres} alt={t.fotoAlt(i + 1)} className="w-full rounded-xl" />
        ))}
      </div>
    </details>
  );
}

function Onderdeel({ blok }: { blok: BlokFormulier }) {
  const tijden = `${blok.van || "?"} - ${blok.tot || "?"}`;
  if (blok.soort !== "wagendienst") {
    return (
      <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
        <span>
          {nl.dienst.soorten[blok.soort]}
          {blok.locatie ? ` · ${blok.locatie}` : ""}
        </span>
        <span className="text-sm text-tekst-zacht tabular-nums">{tijden}</span>
      </li>
    );
  }
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-display text-xl leading-tight font-bold">{nl.shift.wagen(blok.lijn || "?", blok.dwn || "?")}</p>
        <p className="text-sm text-tekst-zacht tabular-nums">{tijden}</p>
      </div>
      {blok.extraCode && <p className="text-sm">{nl.shift.extraCode(blok.extraCode)}</p>}
      {blok.ritten.length > 0 && (
        <details className="mt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primair-tekst">
            {nl.shift.rittenTonen(passagiersritten(blok.ritten).length)}
          </summary>
          <ul className="flex flex-col gap-1 text-sm">
            {blok.ritten.map((rit) => (
              <li key={rit.id} className="flex flex-wrap justify-between gap-x-3">
                <span>
                  <span className="font-semibold">{ritLabel(rit, blok.dwn)}</span> {nl.shift.route(rit.vanHalte, rit.totHalte)}
                </span>
                <span className="text-tekst-zacht tabular-nums">
                  {rit.van || "?"} - {rit.tot || "?"}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

// Het controlescherm: pas na "Opslaan" komt de scan in de database.
export function ScanControleScherm({
  resultaat,
  demo,
  fotos,
  vanCamera,
  tarief,
  loopMeetellen,
  locaties,
  extraCodes,
  opOpnieuw,
}: {
  resultaat: ScanResultaat;
  demo: boolean;
  fotos: string[];
  vanCamera: boolean;
  tarief: Tarief;
  loopMeetellen: boolean;
  locaties: Locatiecode[];
  extraCodes: ExtraCode[];
  opOpnieuw: () => void;
}) {
  const [invoer] = useState(() => scanNaarFormulier(resultaat));
  const [id] = useState(maakId);
  const [nu] = useState(() => new Date().toISOString());
  const [aanpassen, setAanpassen] = useState(false);
  const [opslagFout, setOpslagFout] = useState(false);
  const { opslaan, vraagBlad } = useDienstOpslaan(id);

  const { compleet, fouten } = leesFormulier(invoer, { tarief, id, nu, bron: "scan" });
  const controle = controleerScan(resultaat);
  const scanLijst = [...(vanCamera && !demo ? [t.fotoWaarschuwing] : []), ...controle.waarschuwingen];
  const lijst = [...scanLijst, ...(compleet ? controleerDienst(compleet.dienst, compleet.blokken) : [])];
  const berekend = compleet && berekenDienst(compleet.dienst, compleet.blokken, { loopMeetellen });

  const kop = (
    <>
      <p className="text-tekst-zacht">{t.stap}</p>
      <PaginaKop
        titel={t.kloptDit}
        rechts={
          <button type="button" className={`${knopTekst} shrink-0`} onClick={opOpnieuw}>
            {t.opnieuw}
          </button>
        }
      />
      {demo && <p className="mb-4 rounded-2xl bg-vlak p-4 font-semibold">{t.demoBanner}</p>}
      <div className="mb-4">
        <FotoBekijken fotos={fotos} />
      </div>
    </>
  );

  if (aanpassen) {
    return (
      <>
        {kop}
        <Waarschuwingen lijst={scanLijst} />
        <div className="mt-4">
          <DienstEditor
            beginDatum={invoer.datum}
            beginInvoer={invoer}
            bron="scan"
            tarief={tarief}
            loopMeetellen={loopMeetellen}
            locaties={locaties}
            extraCodes={extraCodes}
          />
        </div>
      </>
    );
  }

  const bewaren = async () => {
    if (!compleet) return;
    setOpslagFout(false);
    try {
      await opslaan(compleet);
    } catch {
      setOpslagFout(true);
    }
  };

  const onbekend = (waarde: string) => waarde || t.onbekend;
  const lengte = compleet ? duurTekst(compleet.dienst.dienstlengteMin) : invoer.dienstlengte;

  return (
    <>
      {kop}
      {(invoer.datum || fouten.length > 0) && (
        <p className="mb-4 text-tekst-zacht">
          {[invoer.datum ? datumLang(invoer.datum) : "", fouten.length > 0 ? t.punten(fouten.length) : ""].filter(Boolean).join(" · ")}
        </p>
      )}

      <div className="flex flex-col gap-4">
        <Kaart>
          <dl>
            <Regel label={t.dienst} waarde={onbekend(invoer.dienstnummer)} sterk />
            <Regel
              label={t.tijden}
              waarde={`${onbekend(invoer.van)} - ${onbekend(invoer.tot)}${lengte ? ` · ${lengte}` : ""}`}
              sterk
            />
            <Regel label={t.route} waarde={nl.shift.route(onbekend(invoer.opkomstlocatie), onbekend(invoer.eindlocatie))} sterk />
          </dl>
        </Kaart>

        <Kaart>
          <h2 className="font-semibold">{t.onderdelen}</h2>
          <ul className="mt-1 divide-y divide-rand">
            {invoer.blokken.map((blok) => (
              <Onderdeel key={blok.id} blok={blok} />
            ))}
          </ul>
          {controle.opmerking && <p className="mt-2 text-sm text-tekst-zacht">{controle.opmerking}</p>}
        </Kaart>

        {berekend?.ok && (
          <Kaart>
            <dl>
              <Regel label={nl.dienst.voorbeeldGewerkt} waarde={duurTekst(berekend.gewerkteMin)} />
              <Regel label={nl.shift.verwachtBruto} waarde={bedragTekst(berekend.totaalCent)} sterk />
            </dl>
            <p className="mt-1 text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
          </Kaart>
        )}
      </div>

      <Waarschuwingen lijst={lijst} />
      <FoutLijst fouten={opslagFout ? [nl.algemeen.opslagFout] : fouten} />

      <VasteActies>
        <div className="flex flex-wrap gap-2">
          <div className="min-w-32 flex-1">
            <button type="button" className={knopTweede} onClick={() => setAanpassen(true)}>
              {t.aanpassen}
            </button>
          </div>
          {compleet && (
            <div className="min-w-44 flex-[2]">
              <button type="button" className={knopPrimair} onClick={bewaren}>
                {t.opslaan}
              </button>
            </div>
          )}
        </div>
      </VasteActies>
      {vraagBlad}
    </>
  );
}
