"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DienstEditor } from "@/components/DienstEditor";
import { LegeToestand, PaginaKop } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { useGegevens } from "@/lib/db/useGegevens";
import { nuInAmsterdam } from "@/lib/domain/periode";
import { nl } from "@/lib/i18n/nl";

function Inhoud() {
  const zoek = useSearchParams();
  const id = zoek.get("id");
  const datum = zoek.get("datum");
  const beginDatum = datum && /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : nuInAmsterdam().datum;

  const { gegevens, fout } = useGegevens(async () => ({
    gebruiker: await opslag.haalGebruiker(),
    tarief: await opslag.haalTarief(),
    locaties: await opslag.haalLocatiecodes(),
    extraCodes: await opslag.haalExtraCodes(),
    bestaand: id ? await opslag.haalDienst(id) : undefined,
  }));

  const titel = id ? nl.dienst.aanpassenTitel : nl.toevoegen.handmatigTitel;
  const terugNaar = id ? `/shift?id=${id}` : "/";

  return (
    <>
      <PaginaKop titel={titel} terugNaar={terugNaar} />
      {fout && (
        <p role="alert" className="rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
          {nl.algemeen.opslagFout}
        </p>
      )}
      {gegevens && id && !gegevens.bestaand && <LegeToestand tekst={nl.shift.nietGevonden} />}
      {gegevens?.tarief && gegevens.gebruiker && (!id || gegevens.bestaand) && (
        <DienstEditor
          bestaand={gegevens.bestaand}
          beginDatum={beginDatum}
          tarief={gegevens.tarief}
          loopMeetellen={gegevens.gebruiker.loopafrekentijdMeetellen}
          locaties={gegevens.locaties}
          extraCodes={gegevens.extraCodes}
        />
      )}
    </>
  );
}

export default function HandmatigPagina() {
  return (
    <Suspense>
      <Inhoud />
    </Suspense>
  );
}
