"use client";

import { CodeLijst } from "@/components/CodeLijst";
import { PaginaKop } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { nl } from "@/lib/i18n/nl";

export default function ExtraCodesPagina() {
  return (
    <>
      <PaginaKop titel={nl.codes.extraTitel} terugNaar="/instellingen" />
      <p className="mb-4 text-tekst-zacht">{nl.codes.extraUitleg}</p>
      <CodeLijst
        tekstLabel={nl.codes.extraNaam}
        tekstVoorbeeld={nl.codes.extraNaamVoorbeeld}
        codeVoorbeeld={nl.codes.extraCodeVoorbeeld}
        laden={async () => (await opslag.haalExtraCodes()).map((c) => ({ code: c.code, tekst: c.omschrijving ?? "" }))}
        bewaren={({ code, tekst }) => opslag.bewaarExtraCode({ code, omschrijving: tekst || undefined })}
        verwijderen={(code) => opslag.verwijderExtraCode(code)}
      />
    </>
  );
}
