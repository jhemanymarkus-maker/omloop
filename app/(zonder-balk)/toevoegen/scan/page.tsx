"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { knopPrimair, knopTekst, knopTweede, VasteActies, Veld } from "@/components/Formulier";
import { IconAfbeelding, IconCamera, IconKruis } from "@/components/Iconen";
import { Kaart, PaginaKop, Segment } from "@/components/Onderdelen";
import { ScanControleScherm } from "@/components/ScanControle";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { maakId } from "@/lib/domain/id";
import { nl } from "@/lib/i18n/nl";
import { bewaarCode, haalScanStatus, leesCode, verstuurScan } from "@/lib/scanner/browser";
import { DEMO_VOORBEELDEN } from "@/lib/scanner/demo";
import type { ScanResultaat, ScanStatus } from "@/lib/scanner/schema";

const t = nl.scan;
const MAX_FOTOS = 4;
const DEMO_OPTIES = DEMO_VOORBEELDEN.map((v, i) => ({ waarde: String(i), tekst: v.label }));

type Foto = { id: string; bestand: File; adres: string; vanCamera: boolean };
type Gelezen = { resultaat: ScanResultaat; demo: boolean };

function BestandKnop({
  tekst,
  icoon,
  camera,
  opKies,
}: {
  tekst: string;
  icoon: React.ReactNode;
  camera: boolean;
  opKies: (bestanden: File[], vanCamera: boolean) => void;
}) {
  const kies = (gebeurtenis: ChangeEvent<HTMLInputElement>) => {
    opKies([...(gebeurtenis.target.files ?? [])], camera);
    gebeurtenis.target.value = "";
  };
  return (
    <label className={`${knopTweede} cursor-pointer has-[:focus-visible]:outline-2`}>
      {camera ? (
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={kies} />
      ) : (
        <input type="file" accept="image/*" multiple className="sr-only" onChange={kies} />
      )}
      {icoon}
      {tekst}
    </label>
  );
}

export default function ScanPagina() {
  const { gegevens, fout: opslagFout } = useGegevens(async () => ({
    gebruiker: await opslag.haalGebruiker(),
    tarief: await opslag.haalTarief(),
    locaties: await opslag.haalLocatiecodes(),
    extraCodes: await opslag.haalExtraCodes(),
  }));

  const [status, setStatus] = useState<ScanStatus | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [voorbeeld, setVoorbeeld] = useState("0");
  const [code, setCode] = useState("");
  const [codeTonen, setCodeTonen] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");
  const [gelezen, setGelezen] = useState<Gelezen | null>(null);

  // De beelden staan alleen in het geheugen; bij het verlaten van het scherm zijn ze weg.
  const adressen = useRef<string[]>([]);
  useEffect(
    () => () => {
      adressen.current.forEach((adres) => URL.revokeObjectURL(adres));
    },
    [],
  );

  useEffect(() => {
    const bewaard = leesCode();
    setCode(bewaard);
    void haalScanStatus().then((antwoord) => {
      setStatus(antwoord);
      if (antwoord === "echt" && !bewaard) setCodeTonen(true);
    });
  }, []);

  const toevoegen = (bestanden: File[], vanCamera: boolean) => {
    setFout("");
    if (fotos.length + bestanden.length > MAX_FOTOS) setFout(t.teVeel);
    const nieuw = bestanden.slice(0, MAX_FOTOS - fotos.length).map((bestand) => {
      const adres = URL.createObjectURL(bestand);
      adressen.current.push(adres);
      return { id: maakId(), bestand, adres, vanCamera };
    });
    setFotos((oud) => [...oud, ...nieuw]);
  };

  const lezen = async () => {
    setFout("");
    if (status === "echt" && !code.trim()) {
      setCodeTonen(true);
      setFout(t.foutGeenCode);
      return;
    }
    setBezig(true);
    const uitkomst = await verstuurScan(
      fotos.map((f) => f.bestand),
      code.trim(),
      Number(voorbeeld),
    );
    setBezig(false);

    if (uitkomst.ok) {
      if (status === "echt") bewaarCode(code.trim());
      setCodeTonen(false);
      setGelezen({ resultaat: uitkomst.resultaat, demo: uitkomst.demo });
      window.scrollTo(0, 0);
      return;
    }
    if (uitkomst.fout === "code") {
      bewaarCode("");
      setCode("");
      setCodeTonen(true);
    }
    setFout(t.fouten[uitkomst.fout]);
  };

  if (gelezen && gegevens?.tarief && gegevens.gebruiker) {
    return (
      <ScanControleScherm
        resultaat={gelezen.resultaat}
        demo={gelezen.demo}
        fotos={fotos.map((f) => f.adres)}
        vanCamera={fotos.some((f) => f.vanCamera)}
        tarief={gegevens.tarief}
        loopMeetellen={gegevens.gebruiker.loopafrekentijdMeetellen}
        locaties={gegevens.locaties}
        extraCodes={gegevens.extraCodes}
        opOpnieuw={() => setGelezen(null)}
      />
    );
  }

  return (
    <>
      <PaginaKop titel={t.titel} terugNaar="/" />
      {opslagFout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}

      <div className="flex flex-col gap-4">
        {status === "demo" && (
          <Kaart>
            <h2 className="font-semibold">{t.demoTitel}</h2>
            <p className="mt-1 text-sm text-tekst-zacht">{t.demoUitleg}</p>
            <div className="mt-3">
              <Segment label={t.demoKeuze} opties={DEMO_OPTIES} waarde={voorbeeld} opKies={setVoorbeeld} />
            </div>
          </Kaart>
        )}

        {/* Paars = scannen en acties */}
        <Kaart kleur="paars" groot>
          <p className="text-[15px]">{t.uitleg}</p>
          <div className="mt-4 flex flex-col gap-2">
            <BestandKnop tekst={t.fotoMaken} icoon={<IconCamera aria-hidden="true" />} camera opKies={toevoegen} />
            <BestandKnop tekst={t.afbeeldingKiezen} icoon={<IconAfbeelding aria-hidden="true" />} camera={false} opKies={toevoegen} />
          </div>
          {fotos.length > 0 && (
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {fotos.map((foto, i) => (
                <li key={foto.id} className="relative">
                  {/* Een tijdelijk beeld uit het geheugen van de telefoon; het wordt nergens bewaard. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={foto.adres} alt={t.foto(i + 1, fotos.length)} className="h-44 w-full rounded-xl bg-vlak object-cover object-top" />
                  <button
                    type="button"
                    aria-label={t.verwijder(i + 1)}
                    onClick={() => setFotos(fotos.filter((f) => f.id !== foto.id))}
                    className="absolute top-1 right-1 grid size-11 place-items-center rounded-full bg-kaart"
                  >
                    <IconKruis />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Kaart>

        {codeTonen && (
          <Kaart>
            <Veld label={t.code} hint={t.codeUitleg} autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          </Kaart>
        )}

        {status === "niet_ingesteld" && (
          <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
            {t.fouten.niet_ingesteld}
          </p>
        )}
        {fout && (
          <div role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
            <p>{fout}</p>
            <Link href="/toevoegen/handmatig" className={`${knopTekst} -ml-2`}>
              {t.handmatig}
            </Link>
          </div>
        )}

        <p className="text-center text-sm text-tekst-zacht">{t.privacy}</p>
      </div>

      {fotos.length > 0 && (
        <VasteActies>
          <button type="button" className={knopPrimair} disabled={bezig} onClick={lezen}>
            {bezig ? t.bezig : t.lezen}
          </button>
          {bezig && (
            <p role="status" className="text-center text-sm text-tekst-zacht">
              {t.bezigUitleg}
            </p>
          )}
        </VasteActies>
      )}
    </>
  );
}
