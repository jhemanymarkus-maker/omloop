// Ritten binnen een wagendienst. De tijd van alle ritten blijft altijd meetellen:
// die zit in de wagendienst zelf. Het gaat hier alleen om wat je ziet en telt.

// Van je laatste halte naar de eerste om weer op route te komen, zonder passagiers.
export const isVerbindingsrit = (rit: { lijn: string }) => /verbinding/i.test(rit.lijn);

// Uitrijden uit de remise, zonder passagiers. Wel belangrijk om te zien: de juiste tram de juiste richting uit.
export const isUitruk = (rit: { lijn: string }) => /uitruk/i.test(rit.lijn);

// Wat je in de lijst ziet: alles behalve verbindingsritten.
export const zichtbareRitten = <T extends { lijn: string }>(ritten: T[]): T[] => ritten.filter((rit) => !isVerbindingsrit(rit));

// Wat meetelt als rit: alleen ritten met passagiers.
export const passagiersritten = <T extends { lijn: string }>(ritten: T[]): T[] =>
  ritten.filter((rit) => !isVerbindingsrit(rit) && !isUitruk(rit));

// "7-1" voor een rit op lijn 7 met dwn 1; een uitruk heet gewoon Uitruk.
export const ritLabel = (rit: { lijn: string }, dwn: string) => (isUitruk(rit) || !dwn ? rit.lijn : `${rit.lijn}-${dwn}`);
