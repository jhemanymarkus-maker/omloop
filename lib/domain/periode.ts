import { datumPlusDagen, weekdag } from "./tijd";

// Dagen, weken en maanden. Een week begint op maandag.

export type PeriodeSoort = "dag" | "week" | "maand";
export type Periode = { van: string; tot: string };

export type Nu = { datum: string; minuten: number };

// Het huidige moment in Nederland, ongeacht de klok of tijdzone van het toestel.
export function nuInAmsterdam(moment = new Date()): Nu {
  const delen = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(moment);
  const deel = (soort: string) => delen.find((d) => d.type === soort)?.value ?? "";
  return {
    datum: `${deel("year")}-${deel("month")}-${deel("day")}`,
    minuten: Number(deel("hour")) * 60 + Number(deel("minute")),
  };
}

// Een exact tijdstip met de Nederlandse tijdzone erbij, bijvoorbeeld 2026-11-11T07:35:12.000+01:00.
export function tijdstipAmsterdam(moment = new Date()): string {
  const { datum, minuten } = nuInAmsterdam(moment);
  const seconden = moment.getUTCSeconds();
  const [jaar, maand, dag] = datum.split("-").map(Number);
  const alsUtc = Date.UTC(jaar, maand - 1, dag, 0, minuten, seconden);
  const verschil = Math.round((alsUtc - Math.floor(moment.getTime() / 1000) * 1000) / 60000);
  const twee = (getal: number) => String(getal).padStart(2, "0");
  const tijd = `${twee(Math.floor(minuten / 60))}:${twee(minuten % 60)}:${twee(seconden)}`;
  const ms = String(moment.getUTCMilliseconds()).padStart(3, "0");
  const teken = verschil < 0 ? "-" : "+";
  const offset = `${twee(Math.floor(Math.abs(verschil) / 60))}:${twee(Math.abs(verschil) % 60)}`;
  return `${datum}T${tijd}.${ms}${teken}${offset}`;
}

export const eersteVanMaand = (datum: string) => `${datum.slice(0, 7)}-01`;

export function verschuifMaand(datum: string, maanden: number): string {
  const [jaar, maand] = datum.split("-").map(Number);
  const nieuw = new Date(Date.UTC(jaar, maand - 1 + maanden, 1));
  return nieuw.toISOString().slice(0, 10);
}

function laatsteVanMaand(datum: string): string {
  return datumPlusDagen(verschuifMaand(datum, 1), -1);
}

const maandagVan = (datum: string) => datumPlusDagen(datum, 1 - weekdag(datum));

export function periodeVan(soort: PeriodeSoort, datum: string): Periode {
  if (soort === "dag") return { van: datum, tot: datum };
  if (soort === "week") {
    const van = maandagVan(datum);
    return { van, tot: datumPlusDagen(van, 6) };
  }
  return { van: eersteVanMaand(datum), tot: laatsteVanMaand(datum) };
}

export function verschuifPeriode(soort: PeriodeSoort, datum: string, stappen: number): string {
  if (soort === "dag") return datumPlusDagen(datum, stappen);
  if (soort === "week") return datumPlusDagen(datum, stappen * 7);
  return verschuifMaand(datum, stappen);
}

export type KalenderDag = { datum: string; binnenMaand: boolean };

// Alle vakjes van een maandkalender: hele weken, van maandag tot en met zondag.
export function kalenderDagen(datum: string): KalenderDag[] {
  const maand = datum.slice(0, 7);
  const dagen: KalenderDag[] = [];
  const einde = datumPlusDagen(maandagVan(laatsteVanMaand(datum)), 6);
  for (let dag = maandagVan(eersteVanMaand(datum)); dag <= einde; dag = datumPlusDagen(dag, 1)) {
    dagen.push({ datum: dag, binnenMaand: dag.startsWith(maand) });
  }
  return dagen;
}
