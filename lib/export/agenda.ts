import { bepaalAanloop } from "@/lib/domain/inDienst";
import { plaatsTekst } from "@/lib/domain/locaties";
import { datumMetJaar } from "@/lib/domain/opmaak";
import type { DienstCompleet, Locatiecode } from "@/lib/domain/schema";
import { datumPlusDagen, minNaarTijd } from "@/lib/domain/tijd";
import { nl } from "@/lib/i18n/nl";

// Een agendabestand (.ics) met je diensten en een herinnering 1 uur vooraf.
// De iPhone geeft de melding zelf; er gaat niets naar een server.

const t = nl.agenda;

// De Nederlandse tijdzone, zodat zomer- en wintertijd vanzelf goed gaan.
const TIJDZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Amsterdam",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

const ontsnap = (tekst: string) => tekst.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Regels langer dan 75 bytes worden volgens de regels van het bestandsformaat afgebroken.
function vouw(regel: string): string {
  const delen: string[] = [];
  let huidig = "";
  let bytes = 0;
  for (const teken of regel) {
    const lengte = new TextEncoder().encode(teken).length;
    if (bytes + lengte > (delen.length === 0 ? 75 : 74)) {
      delen.push(huidig);
      huidig = "";
      bytes = 0;
    }
    huidig += teken;
    bytes += lengte;
  }
  delen.push(huidig);
  return delen.join("\r\n ");
}

const lokaal = (datum: string, minuten: number) => {
  const dag = minuten >= 1440 ? datumPlusDagen(datum, 1) : datum;
  return `${dag.replace(/-/g, "")}T${minNaarTijd(minuten % 1440).replace(":", "")}00`;
};

const utc = (moment: Date) => moment.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Wat je in de melding ziet: datum, begin → eind, en je opkomst.
export function agendaTitel({ dienst }: DienstCompleet): string {
  return t.titel(datumMetJaar(dienst.datum), minNaarTijd(dienst.vanMin), minNaarTijd(dienst.totMin));
}

export function maakAgenda({ diensten, locaties, nu }: { diensten: DienstCompleet[]; locaties: Locatiecode[]; nu: Date }): string {
  const regels = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Omloop//Diensten//NL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...TIJDZONE];

  for (const compleet of diensten) {
    const { dienst, blokken } = compleet;
    const eindDatum = dienst.totMin <= dienst.vanMin ? datumPlusDagen(dienst.datum, 1) : dienst.datum;
    const wagens = blokken.flatMap((b) => (b.wagendienst ? [nl.shift.wagen(b.wagendienst.lijn, b.wagendienst.dwn)] : []));
    const eersteWagen = blokken.find((b) => b.wagendienst);
    const aanloop = eersteWagen && bepaalAanloop(dienst, blokken).voorWagen.get(eersteWagen.id);
    const opkomst = dienst.opkomstlocatie ? nl.home.opkomst(plaatsTekst(dienst.opkomstlocatie, locaties)) : "";
    const titel = agendaTitel(compleet);
    const omschrijving = [
      nl.shift.dienstKort(dienst.dienstnummer),
      wagens.join(", "),
      aanloop ? nl.home.aanloopOm(nl.shift.aanloopTitel[aanloop.soort], minNaarTijd(aanloop.vanMin), plaatsTekst(aanloop.locatie, locaties)) : "",
    ]
      .filter(Boolean)
      .join("\n");

    regels.push(
      "BEGIN:VEVENT",
      `UID:${dienst.id}@omloop`,
      `DTSTAMP:${utc(nu)}`,
      `DTSTART;TZID=Europe/Amsterdam:${lokaal(dienst.datum, dienst.vanMin)}`,
      `DTEND;TZID=Europe/Amsterdam:${lokaal(eindDatum, dienst.totMin === 0 ? 0 : dienst.totMin)}`,
      `SUMMARY:${ontsnap(titel)}`,
      ...(opkomst ? [`LOCATION:${ontsnap(opkomst)}`] : []),
      `DESCRIPTION:${ontsnap(omschrijving)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${ontsnap([titel, opkomst].filter(Boolean).join(" · "))}`,
      "TRIGGER:-PT1H",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  regels.push("END:VCALENDAR");
  return `${regels.map(vouw).join("\r\n")}\r\n`;
}
