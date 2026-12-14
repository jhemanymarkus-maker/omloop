// Omzetten tussen "HH:MM" op het scherm en minuten sinds middernacht.

export function minNaarTijd(minuten: number): string {
  const uren = Math.floor(minuten / 60);
  return `${String(uren).padStart(2, "0")}:${String(minuten % 60).padStart(2, "0")}`;
}

// Een duur zoals op het rooster: 511 minuten wordt 8:31.
export function duurTekst(minuten: number): string {
  return `${Math.floor(minuten / 60)}:${String(minuten % 60).padStart(2, "0")}`;
}

// Zet de dubbele punt er tijdens het typen zelf tussen: 831 wordt 8:31.
export function formatteerDuurInvoer(tekst: string): string {
  const cijfers = tekst.replace(/\D/g, "").slice(0, 4);
  return cijfers.length > 2 ? `${cijfers.slice(0, -2)}:${cijfers.slice(-2)}` : cijfers;
}

function naarDatum(datum: string): Date {
  const [jaar, maand, dag] = datum.split("-").map(Number);
  return new Date(Date.UTC(jaar, maand - 1, dag));
}

// 1 = maandag, 7 = zondag. Rekent in UTC, zodat zomer- en wintertijd geen dag kunnen verschuiven.
export function weekdag(datum: string): number {
  return naarDatum(datum).getUTCDay() || 7;
}

export function datumPlusDagen(datum: string, dagen: number): string {
  const nieuw = naarDatum(datum);
  nieuw.setUTCDate(nieuw.getUTCDate() + dagen);
  return nieuw.toISOString().slice(0, 10);
}

// Geeft null als de tekst geen geldige tijd is. "24:00" is middernacht aan het eind van de dag.
export function tijdNaarMin(tekst: string): number | null {
  const treffer = /^(\d{1,2}):(\d{2})$/.exec(tekst.trim());
  if (!treffer) return null;
  const uren = Number(treffer[1]);
  const minuten = Number(treffer[2]);
  if (minuten > 59 || uren > 24 || (uren === 24 && minuten !== 0)) return null;
  return uren * 60 + minuten;
}

// Zet de dubbele punt er tijdens het typen zelf tussen: 1800 wordt 18:00.
export function formatteerTijdInvoer(tekst: string): string {
  const cijfers = tekst.replace(/\D/g, "").slice(0, 4);
  return cijfers.length > 2 ? `${cijfers.slice(0, 2)}:${cijfers.slice(2)}` : cijfers;
}

// GVB schrijft tijden na middernacht door: 24:50 is 00:50 en 25:35 is 01:35.
// Ook 7:43, 07.43 en 07:43:00 worden 07:43. Geeft null als het geen tijd is.
// 24:00 blijft 24:00: dat is middernacht aan het eind van de dag.
export function gvbTijd(tekst: string): string | null {
  const treffer = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(tekst.trim());
  if (!treffer) return null;
  let uren = Number(treffer[1]);
  const minuten = Number(treffer[2]);
  if (minuten > 59 || uren > 47) return null;
  if (uren > 24 || (uren === 24 && minuten > 0)) uren -= 24;
  return `${String(uren).padStart(2, "0")}:${treffer[2]}`;
}

// Maakt een halve invoer af als je het veld verlaat: 6 wordt 06:00, 600 wordt 06:00, 25:35 wordt 01:35.
export function maakTijdCompleet(tekst: string): string {
  const cijfers = tekst.replace(/\D/g, "");
  let kandidaat = tekst;
  if (cijfers.length === 1 || cijfers.length === 2) kandidaat = `${cijfers.padStart(2, "0")}:00`;
  else if (cijfers.length === 3) kandidaat = `0${cijfers[0]}:${cijfers.slice(1)}`;
  return gvbTijd(kandidaat) ?? tekst;
}
