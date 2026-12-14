"use client";

import { CodeLijst } from "@/components/CodeLijst";
import { PaginaKop } from "@/components/Onderdelen";
import { opslag } from "@/lib/db/repository";
import { nl } from "@/lib/i18n/nl";

export default function LocatiecodesPagina() {
  return (
    <>
      <PaginaKop titel={nl.codes.locatieTitel} terugNaar="/instellingen" />
      <p className="mb-4 text-tekst-zacht">{nl.codes.locatieUitleg}</p>
      <CodeLijst
        tekstLabel={nl.codes.locatieNaam}
        tekstVoorbeeld={nl.codes.locatieNaamVoorbeeld}
        codeVoorbeeld={nl.codes.locatieCodeVoorbeeld}
        vlagLabel={nl.locaties.isRemise}
        laden={async () => (await opslag.haalLocatiecodes()).map((c) => ({ code: c.code, tekst: c.naam ?? "", vlag: c.remise }))}
        bewaren={({ code, tekst, vlag }) => opslag.bewaarLocatiecode({ code, naam: tekst || undefined, remise: vlag || undefined })}
        verwijderen={(code) => opslag.verwijderLocatiecode(code)}
      />
    </>
  );
}
