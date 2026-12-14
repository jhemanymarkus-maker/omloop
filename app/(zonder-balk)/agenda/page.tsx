"use client";

import { useState } from "react";
import { BestandKnoppen, useBestand } from "@/components/BestandKnoppen";
import { VasteActies } from "@/components/Formulier";
import { Kaart, LegeToestand, PaginaKop, Segment } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { nuInAmsterdam } from "@/lib/domain/periode";
import { maakAgenda } from "@/lib/export/agenda";
import { nl } from "@/lib/i18n/nl";

const t = nl.agenda;
const SLEUTEL = "omloop-agenda-toegevoegd";

type Keuze = "nieuw" | "alles";

// Welke diensten al in de agenda zijn gezet, zodat ze niet dubbel komen.
function leesToegevoegd(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SLEUTEL) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function bewaarToegevoegd(ids: string[]): void {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify([...new Set([...leesToegevoegd(), ...ids])]));
  } catch {
    // Geen opslag: dan zie je de diensten de volgende keer gewoon nog een keer.
  }
}

export default function AgendaPagina() {
  const [keuze, setKeuze] = useState<Keuze>("nieuw");
  const [toegevoegd, setToegevoegd] = useState<string[]>(() => (typeof window === "undefined" ? [] : leesToegevoegd()));
  const [vandaag] = useState(() => nuInAmsterdam().datum);
  const [klaar, setKlaar] = useState(0);
  const { gegevens, fout } = useGegevens(async () => ({
    diensten: await opslag.haalAlleDiensten(),
    locaties: await opslag.haalLocatiecodes(),
  }));

  const komend = (gegevens?.diensten ?? []).filter(({ dienst }) => dienst.datum >= vandaag);
  const gekozen = keuze === "alles" ? komend : komend.filter(({ dienst }) => !toegevoegd.includes(dienst.id));

  const { bestand, bezig, mislukt } = useBestand(
    gegevens && gekozen.length > 0 ? `${keuze}|${gekozen.map((d) => d.dienst.id).join(",")}` : null,
    async () =>
      new File([maakAgenda({ diensten: gekozen, locaties: gegevens?.locaties ?? [], nu: new Date() })], "omloop-diensten.ics", {
        type: "text/calendar",
      }),
  );

  const gebruikt = () => {
    const ids = gekozen.map((d) => d.dienst.id);
    bewaarToegevoegd(ids);
    setKlaar(ids.length);
    setToegevoegd((oud) => [...new Set([...oud, ...ids])]);
  };

  return (
    <>
      <PaginaKop titel={t.pagina} terugNaar="/menu" />
      {fout && (
        <p role="alert" className="mb-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      <div className="flex flex-col gap-4">
        <Kaart>
          <p>{t.uitleg}</p>
          <h2 className="mt-3 font-semibold">{t.stappenTitel}</h2>
          <ol className="mt-1 flex list-decimal flex-col gap-1 pl-5 text-tekst-zacht">
            {t.stappen.map((stap) => (
              <li key={stap}>{stap}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-tekst-zacht">{t.privacy}</p>
          <p className="mt-1 text-sm text-tekst-zacht">{t.wijziging}</p>
        </Kaart>
        {gegevens && (
          <>
            <Segment
              label={t.keuze}
              opties={[
                { waarde: "nieuw", tekst: t.nieuw },
                { waarde: "alles", tekst: t.alles },
              ]}
              waarde={keuze}
              opKies={setKeuze}
            />
            {gekozen.length === 0 && klaar > 0 ? (
              <Kaart>
                <p role="status" className="font-semibold">
                  {t.klaar(t.aantal(klaar))}
                </p>
              </Kaart>
            ) : gekozen.length === 0 ? (
              <LegeToestand tekst={t.geen} />
            ) : (
              <Kaart>
                <p className="font-display text-2xl font-bold">{t.aantal(gekozen.length)}</p>
              </Kaart>
            )}
          </>
        )}
      </div>
      {gekozen.length > 0 && (
        <VasteActies>
          <BestandKnoppen bestand={bestand} bezig={bezig} mislukt={mislukt} opGebruikt={gebruikt} />
        </VasteActies>
      )}
    </>
  );
}
