"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FoutLijst, invoerStijl, knopPrimair, knopTekst, knopTweede, useHerberekenVraag, VasteActies } from "@/components/Formulier";
import { IconPlus } from "@/components/Iconen";
import { Kaart, PaginaKop } from "@/components/Onderdelen";
import { ToeslagEditor } from "@/components/ToeslagEditor";
import { opslag } from "@/lib/db/repository";
import { maakId } from "@/lib/domain/id";
import { leesFeestdagInvoer, leesRegelInvoer, naarRegelInvoer, type FeestdagInvoer, type RegelInvoer } from "@/lib/domain/toeslagen";
import { nl } from "@/lib/i18n/nl";

export default function ToeslagenPagina() {
  const router = useRouter();
  const [rijen, setRijen] = useState<RegelInvoer[] | null>(null);
  const [feestdagen, setFeestdagen] = useState<FeestdagInvoer[]>([]);
  const [toonFouten, setToonFouten] = useState(false);
  const [opslagFout, setOpslagFout] = useState(false);
  const { vraag, vraagBlad } = useHerberekenVraag();

  useEffect(() => {
    Promise.all([opslag.haalToeslagregels(), opslag.haalFeestdagen()])
      .then(([regels, dagen]) => {
        setRijen(regels.map(naarRegelInvoer));
        setFeestdagen(dagen.map((d) => ({ id: d.id, datum: d.datum, percentage: String(d.percentage).replace(".", ",") })));
      })
      .catch(() => setOpslagFout(true));
  }, []);

  const tabel = useMemo(() => leesRegelInvoer(rijen ?? []), [rijen]);
  const feest = useMemo(() => leesFeestdagInvoer(feestdagen), [feestdagen]);
  const fouten = [...tabel.fouten, ...feest.fouten];

  const pasFeestdag = (id: string, wijziging: Partial<FeestdagInvoer>) =>
    setFeestdagen((lijst) => lijst.map((d) => (d.id === id ? { ...d, ...wijziging } : d)));

  const bewaren = async () => {
    setToonFouten(true);
    setOpslagFout(false);
    if (fouten.length > 0) return;

    try {
      let herberekenen = false;
      if ((await opslag.aantalDiensten()) > 0) {
        const antwoord = await vraag();
        if (antwoord === null) return;
        herberekenen = antwoord;
      }
      await opslag.bewaarTarief({ regels: tabel.regels, feestdagen: feest.feestdagen }, herberekenen);
      router.push("/instellingen");
    } catch {
      setOpslagFout(true);
    }
  };

  return (
    <>
      <PaginaKop titel={nl.toeslagen.titel} terugNaar="/instellingen" />
      <p className="mb-4 text-tekst-zacht">{nl.toeslagen.uitleg}</p>

      {rijen && <ToeslagEditor rijen={rijen} onWijzig={setRijen} />}

      <Kaart className="mt-4">
        <h2 className="font-semibold">{nl.toeslagen.feestdagen}</h2>
        <p className="mt-1 mb-3 text-sm text-tekst-zacht">{nl.toeslagen.feestdagenUitleg}</p>
        <div className="flex flex-col gap-3">
          {feestdagen.map((dag, index) => (
            <fieldset key={dag.id} className="rounded-2xl bg-vlak p-3">
              <legend className="sr-only">{`${nl.toeslagen.feestdagen} ${index + 1}`}</legend>
              <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
                <label className="block min-w-0">
                  <span className="mb-1 block text-sm text-tekst-zacht">{nl.toeslagen.feestdagDatum}</span>
                  <input
                    type="date"
                    className={`${invoerStijl} !bg-kaart`}
                    value={dag.datum}
                    onChange={(e) => pasFeestdag(dag.id, { datum: e.target.value })}
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1 block text-sm text-tekst-zacht">{nl.toeslagen.percentage}</span>
                  <input
                    className={`${invoerStijl} !bg-kaart !px-1 text-center !text-[min(1rem,18px)]`}
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={6}
                    placeholder="200"
                    value={dag.percentage}
                    onChange={(e) => pasFeestdag(dag.id, { percentage: e.target.value })}
                  />
                </label>
              </div>
              <div className="mt-1 flex justify-end">
                <button
                  type="button"
                  className={`${knopTekst} text-sm`}
                  onClick={() => setFeestdagen((lijst) => lijst.filter((d) => d.id !== dag.id))}
                >
                  {nl.algemeen.verwijderen}
                </button>
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            className={knopTweede}
            onClick={() => setFeestdagen((lijst) => [...lijst, { id: maakId(), datum: "", percentage: "" }])}
          >
            <IconPlus width={20} height={20} />
            {nl.toeslagen.feestdagToevoegen}
          </button>
        </div>
      </Kaart>

      <FoutLijst fouten={toonFouten ? fouten : []} />
      {opslagFout && (
        <p role="alert" className="mt-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}

      <VasteActies>
        <button type="button" className={knopPrimair} onClick={bewaren}>
          {nl.algemeen.opslaan}
        </button>
      </VasteActies>
      {vraagBlad}
    </>
  );
}
