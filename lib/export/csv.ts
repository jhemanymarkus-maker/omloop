import { datumNumeriek } from "@/lib/domain/opmaak";
import { isAfgelopen, maakOverzicht, type BerekendeDienst } from "@/lib/domain/overzicht";
import type { Nu } from "@/lib/domain/periode";
import { duurTekst, minNaarTijd, weekdag } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

// CSV zoals Excel die in Nederland verwacht: puntkomma's, komma in bedragen, UTF-8 met BOM.

const t = nl.exporteren.csv;

// 132695 wordt "1326,95": zonder euroteken, zodat Excel ermee kan rekenen.
function bedragGetal(cent: number): string {
  const absoluut = Math.abs(cent);
  return `${cent < 0 ? "-" : ""}${Math.floor(absoluut / 100)},${String(absoluut % 100).padStart(2, "0")}`;
}

// Tekst die met = of + begint zou Excel als formule uitvoeren.
function tekstVeld(waarde: string): string {
  const veilig = /^[=+\-@\t\r]/.test(waarde) ? `'${waarde}` : waarde;
  return /[;"\r\n]/.test(veilig) ? `"${veilig.replaceAll('"', '""')}"` : veilig;
}

export function maandCsv(rijen: BerekendeDienst[], nu: Nu): string {
  const totaal = maakOverzicht(rijen);
  const regels = [
    t.koppen.join(";"),
    ...rijen.map(({ dienst, berekening }) =>
      [
        datumNumeriek(dienst.datum),
        nl.dagen.klein[weekdag(dienst.datum) - 1],
        tekstVeld(dienst.dienstnummer),
        minNaarTijd(dienst.vanMin),
        minNaarTijd(dienst.totMin),
        duurTekst(berekening.gewerkteMin),
        duurTekst(berekening.onbetaaldeMin),
        duurTekst(berekening.loopMin),
        bedragGetal(berekening.basisCent),
        bedragGetal(berekening.toeslagCent),
        bedragGetal(berekening.totaalCent),
        isAfgelopen(dienst, nu) ? nl.verdiensten.verdiend : nl.verdiensten.gepland,
      ].join(";"),
    ),
    [
      t.totaal,
      "",
      "",
      "",
      "",
      duurTekst(totaal.gewerkteMin),
      duurTekst(totaal.onbetaaldePauzeMin),
      duurTekst(totaal.loopMin),
      bedragGetal(totaal.basisCent),
      bedragGetal(totaal.toeslagCent),
      bedragGetal(totaal.totaalCent),
      "",
    ].join(";"),
    "",
    tekstVeld(nl.verdiensten.schatting),
  ];
  return `﻿${regels.join("\r\n")}\r\n`;
}
