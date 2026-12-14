// Leest getallen zoals je ze in Nederland typt: 15,50 of 15.50.
// Geeft null als het geen geldig getal is.
export function leesGetal(tekst: string, maxDecimalen: number): number | null {
  const schoon = tekst.trim().replace(",", ".");
  const patroon = new RegExp(`^\\d+(\\.\\d{1,${maxDecimalen}})?$`);
  return patroon.test(schoon) ? Number(schoon) : null;
}

export function leesUurloon(tekst: string): number | null {
  const waarde = leesGetal(tekst, 2);
  return waarde !== null && waarde > 0 && waarde < 1000 ? waarde : null;
}

export function leesPercentage(tekst: string): number | null {
  const waarde = leesGetal(tekst, 1);
  return waarde !== null && waarde > 0 && waarde <= 1000 ? waarde : null;
}

export function toonGetal(waarde: number, decimalen: number): string {
  return waarde.toFixed(decimalen).replace(".", ",");
}
