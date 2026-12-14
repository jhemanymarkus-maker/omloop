"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import {
  datumStijl,
  FoutLijst,
  invoerStijl,
  knopPrimair,
  knopTekst,
  knopTweede,
  useVraag,
  VasteActies,
  Veld,
} from "@/components/Formulier";
import { IconPlus } from "@/components/Iconen";
import { Kaart, Regel, Waarschuwingen } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { berekenDienst, controleerDienst } from "@/lib/domain/berekening";
import {
  leegBlok,
  leegFormulier,
  legeRit,
  leesFormulier,
  naarFormulier,
  type BlokFormulier,
  type DienstFormulier,
  type RitInvoer,
} from "@/lib/domain/dienstInvoer";
import { maakId } from "@/lib/domain/id";
import { bedragTekst } from "@/lib/domain/opmaak";
import type { BlokSoort, Dienst, DienstCompleet, ExtraCode, Locatiecode, Tarief } from "@/lib/domain/schema";
import { duurTekst, formatteerDuurInvoer, formatteerTijdInvoer, maakTijdCompleet } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

const SOORTEN = Object.keys(nl.dienst.soorten) as BlokSoort[];

// In de smalle kolommen van een rit moet de hele waarde passen, ook met grotere tekst.
const smalleInvoer = `${invoerStijl} !px-1.5 !text-[min(1rem,18px)]`;

function TijdVeld({
  label,
  waarde,
  opWijzig,
  className = invoerStijl,
}: {
  label: string;
  waarde: string;
  opWijzig: (tekst: string) => void;
  className?: string;
}) {
  return (
    <Veld
      label={label}
      className={className}
      inputMode="numeric"
      autoComplete="off"
      placeholder="00:00"
      value={waarde}
      onChange={(e) => opWijzig(formatteerTijdInvoer(e.target.value))}
      onBlur={(e) => opWijzig(maakTijdCompleet(e.target.value))}
    />
  );
}

const TweeNaastElkaar = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 items-end gap-3">{children}</div>
);

function RitVelden({
  nummer,
  rit,
  opWijzig,
  opVerwijder,
}: {
  nummer: number;
  rit: RitInvoer;
  opWijzig: (wijziging: Partial<RitInvoer>) => void;
  opVerwijder: () => void;
}) {
  const t = nl.dienst;
  return (
    <fieldset aria-label={t.rit(nummer)} className="flex flex-col gap-3 rounded-xl border border-dashed border-rand p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p className="font-semibold">{t.rit(nummer)}</p>
        <button type="button" className={knopTekst} aria-label={`${t.ritVerwijderen} ${nummer}`} onClick={opVerwijder}>
          {nl.algemeen.verwijderen}
        </button>
      </div>
      <Veld label={t.lijn} placeholder={t.ritLijnVoorbeeld} value={rit.lijn} onChange={(e) => opWijzig({ lijn: e.target.value })} />
      <TweeNaastElkaar>
        <TijdVeld label={t.van} className={smalleInvoer} waarde={rit.van} opWijzig={(van) => opWijzig({ van })} />
        <TijdVeld label={t.tot} className={smalleInvoer} waarde={rit.tot} opWijzig={(tot) => opWijzig({ tot })} />
      </TweeNaastElkaar>
      <TweeNaastElkaar>
        <Veld label={t.vanHalte} className={smalleInvoer} list="locatiecodes" autoCapitalize="characters" value={rit.vanHalte} onChange={(e) => opWijzig({ vanHalte: e.target.value })} />
        <Veld label={t.totHalte} className={smalleInvoer} list="locatiecodes" autoCapitalize="characters" value={rit.totHalte} onChange={(e) => opWijzig({ totHalte: e.target.value })} />
      </TweeNaastElkaar>
    </fieldset>
  );
}

function BlokVelden({
  nummer,
  blok,
  opWijzig,
  opVerwijder,
}: {
  nummer: number;
  blok: BlokFormulier;
  opWijzig: (wijziging: Partial<BlokFormulier>) => void;
  opVerwijder: () => void;
}) {
  const t = nl.dienst;
  const soortId = useId();
  const isWagendienst = blok.soort === "wagendienst";

  const pasRit = (id: string, wijziging: Partial<RitInvoer>) =>
    opWijzig({ ritten: blok.ritten.map((r) => (r.id === id ? { ...r, ...wijziging } : r)) });

  return (
    <fieldset aria-label={t.blok(nummer)} className="flex flex-col gap-3 rounded-[1.25rem] border border-rand bg-kaart p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p className="font-semibold">{t.blok(nummer)}</p>
        <button type="button" className={knopTekst} aria-label={`${t.blok(nummer)} ${nl.algemeen.verwijderen.toLowerCase()}`} onClick={opVerwijder}>
          {nl.algemeen.verwijderen}
        </button>
      </div>

      <div>
        <label htmlFor={soortId} className="mb-1 block font-semibold">
          {t.soort}
        </label>
        <select
          id={soortId}
          className={invoerStijl}
          value={blok.soort}
          onChange={(e) => opWijzig({ soort: e.target.value as BlokSoort })}
        >
          {SOORTEN.map((soort) => (
            <option key={soort} value={soort}>
              {t.soorten[soort]}
            </option>
          ))}
        </select>
      </div>

      <TweeNaastElkaar>
        <TijdVeld label={t.van} waarde={blok.van} opWijzig={(van) => opWijzig({ van })} />
        <TijdVeld label={t.tot} waarde={blok.tot} opWijzig={(tot) => opWijzig({ tot })} />
      </TweeNaastElkaar>

      {isWagendienst ? (
        <>
          <TweeNaastElkaar>
            <Veld label={t.lijn} autoComplete="off" value={blok.lijn} onChange={(e) => opWijzig({ lijn: e.target.value })} />
            <Veld label={t.dwn} inputMode="numeric" autoComplete="off" value={blok.dwn} onChange={(e) => opWijzig({ dwn: e.target.value })} />
          </TweeNaastElkaar>
          <Veld label={t.extraCode} list="extracodes" autoComplete="off" value={blok.extraCode} onChange={(e) => opWijzig({ extraCode: e.target.value })} />
        </>
      ) : (
        <Veld label={t.locatie} list="locatiecodes" autoCapitalize="characters" autoComplete="off" value={blok.locatie} onChange={(e) => opWijzig({ locatie: e.target.value })} />
      )}

      {blok.soort === "overig" && (
        <Veld label={t.omschrijving} value={blok.opmerking} onChange={(e) => opWijzig({ opmerking: e.target.value })} />
      )}


      {isWagendienst && (
        <div className="flex flex-col gap-3">
          {blok.ritten.map((rit, index) => (
            <RitVelden
              key={rit.id}
              nummer={index + 1}
              rit={rit}
              opWijzig={(wijziging) => pasRit(rit.id, wijziging)}
              opVerwijder={() => opWijzig({ ritten: blok.ritten.filter((r) => r.id !== rit.id) })}
            />
          ))}
          <button type="button" className={knopTweede} onClick={() => opWijzig({ ritten: [...blok.ritten, legeRit()] })}>
            <IconPlus />
            {t.ritToevoegen}
          </button>
        </div>
      )}
    </fieldset>
  );
}

// Bewaart een dienst. Staat er op die datum al een andere, dan eerst vragen:
// vervangen of annuleren. Ingevulde gwn's blijven bij vervangen behouden.
export function useDienstOpslaan(id: string) {
  const t = nl.dienst;
  const router = useRouter();
  const { vraag, vraagBlad } = useVraag({ titel: t.bestaatTitel, uitleg: t.bestaatUitleg, ja: t.bestaatJa, nee: t.bestaatNee });

  const opslaan = async (compleet: DienstCompleet) => {
    const andere = await opslag.dienstOpDatum(compleet.dienst.datum);
    const botsing = andere && andere.id !== id ? andere.id : undefined;
    if (botsing && !(await vraag())) return;
    await opslag.bewaarDienst(compleet, botsing);
    router.replace(`/shift?id=${id}`);
  };

  return { opslaan, vraagBlad };
}

export function DienstEditor({
  bestaand,
  beginDatum,
  beginInvoer,
  bron,
  tarief,
  loopMeetellen,
  locaties,
  extraCodes,
}: {
  bestaand?: DienstCompleet;
  beginDatum: string;
  beginInvoer?: DienstFormulier; // bijvoorbeeld wat de scanner heeft gelezen
  bron?: Dienst["bron"];
  tarief: Tarief;
  loopMeetellen: boolean;
  locaties: Locatiecode[];
  extraCodes: ExtraCode[];
}) {
  const t = nl.dienst;
  const [invoer, setInvoer] = useState<DienstFormulier>(
    () => beginInvoer ?? (bestaand ? naarFormulier(bestaand) : leegFormulier(beginDatum)),
  );
  const [id] = useState(() => bestaand?.dienst.id ?? maakId());
  const [nu] = useState(() => new Date().toISOString());
  const [fouten, setFouten] = useState<string[]>([]);
  const { opslaan, vraagBlad } = useDienstOpslaan(id);

  const context = { tarief: bestaand?.dienst.tarief ?? tarief, bestaand: bestaand?.dienst, id, nu, bron };
  const { compleet, fouten: huidigeFouten } = leesFormulier(invoer, context);
  const berekend = compleet && berekenDienst(compleet.dienst, compleet.blokken, { loopMeetellen });

  const pas = (wijziging: Partial<DienstFormulier>) => setInvoer((oud) => ({ ...oud, ...wijziging }));
  const pasBlok = (blokId: string, wijziging: Partial<BlokFormulier>) =>
    setInvoer((oud) => ({ ...oud, blokken: oud.blokken.map((b) => (b.id === blokId ? { ...b, ...wijziging } : b)) }));

  const bewaren = async () => {
    setFouten(huidigeFouten);
    if (!compleet) return;
    try {
      await opslaan(compleet);
    } catch {
      setFouten([nl.algemeen.opslagFout]);
    }
  };

  return (
    <>
      <datalist id="locatiecodes">
        {locaties.map((l) => (
          <option key={l.code} value={l.code}>
            {l.naam}
          </option>
        ))}
      </datalist>
      <datalist id="extracodes">
        {extraCodes.map((c) => (
          <option key={c.code} value={c.code}>
            {c.omschrijving}
          </option>
        ))}
      </datalist>

      <div className="flex flex-col gap-4">
        <Kaart className="flex flex-col gap-4" aria-label={t.gegevens}>
          <Veld label={t.datum} type="date" className={datumStijl} value={invoer.datum} onChange={(e) => pas({ datum: e.target.value })} />
          <Veld
            label={t.dienstnummer}
            placeholder={t.dienstnummerVoorbeeld}
            autoCapitalize="characters"
            autoComplete="off"
            value={invoer.dienstnummer}
            onChange={(e) => pas({ dienstnummer: e.target.value })}
          />
          <TweeNaastElkaar>
            <TijdVeld label={t.van} waarde={invoer.van} opWijzig={(van) => pas({ van })} />
            <TijdVeld label={t.tot} waarde={invoer.tot} opWijzig={(tot) => pas({ tot })} />
          </TweeNaastElkaar>
          <Veld
            label={t.dienstlengte}
            hint={t.dienstlengteHint(compleet && !invoer.dienstlengte.trim() ? duurTekst(compleet.dienst.dienstlengteMin) : "")}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0:00"
            value={invoer.dienstlengte}
            onChange={(e) => pas({ dienstlengte: formatteerDuurInvoer(e.target.value) })}
          />
          <TweeNaastElkaar>
            <TijdVeld label={t.bgtVan} waarde={invoer.bgtVan} opWijzig={(bgtVan) => pas({ bgtVan })} />
            <TijdVeld label={t.bgtTot} waarde={invoer.bgtTot} opWijzig={(bgtTot) => pas({ bgtTot })} />
          </TweeNaastElkaar>
          <Veld label={t.opkomstlocatie} list="locatiecodes" autoCapitalize="characters" autoComplete="off" placeholder={t.locatieVoorbeeld} value={invoer.opkomstlocatie} onChange={(e) => pas({ opkomstlocatie: e.target.value })} />
          <Veld label={t.eindlocatie} list="locatiecodes" autoCapitalize="characters" autoComplete="off" placeholder={t.locatieVoorbeeld} value={invoer.eindlocatie} onChange={(e) => pas({ eindlocatie: e.target.value })} />
        </Kaart>

        <section className="flex flex-col gap-3" aria-labelledby="blokken-titel">
          <div>
            <h2 id="blokken-titel" className="font-semibold">
              {t.blokken}
            </h2>
            <p className="text-sm text-tekst-zacht">{t.blokkenUitleg}</p>
          </div>
          {invoer.blokken.map((blok, index) => (
            <BlokVelden
              key={blok.id}
              nummer={index + 1}
              blok={blok}
              opWijzig={(wijziging) => pasBlok(blok.id, wijziging)}
              opVerwijder={() => pas({ blokken: invoer.blokken.filter((b) => b.id !== blok.id) })}
            />
          ))}
          <button type="button" className={knopTweede} onClick={() => pas({ blokken: [...invoer.blokken, leegBlok()] })}>
            <IconPlus />
            {t.blokToevoegen}
          </button>
        </section>

        {berekend?.ok && (
          <Kaart>
            <dl>
              <Regel label={t.voorbeeldGewerkt} waarde={duurTekst(berekend.gewerkteMin)} />
              <Regel label={nl.shift.verwachtBruto} waarde={bedragTekst(berekend.totaalCent)} sterk />
            </dl>
            <p className="mt-1 text-sm text-tekst-zacht">{nl.verdiensten.schatting}</p>
          </Kaart>
        )}
      </div>

      {compleet && <Waarschuwingen lijst={controleerDienst(compleet.dienst, compleet.blokken)} />}
      <FoutLijst fouten={fouten} />

      <VasteActies>
        <button type="button" className={knopPrimair} onClick={bewaren}>
          {nl.algemeen.opslaan}
        </button>
      </VasteActies>
      {vraagBlad}
    </>
  );
}
