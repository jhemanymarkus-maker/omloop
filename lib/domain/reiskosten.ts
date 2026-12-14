import type { Locatiecode, Reiskosten } from "./schema";

// Reiskosten per gewerkte dag, in centen.
// Met een adres: hemelsbreed van huis naar je opkomstlocatie, plus van je eindlocatie naar huis.
// Zonder adres (oude manier): je enkele reisafstand x 2.
// Altijd: bedrag per km, met een maximum per dag. Alleen als je buiten Amsterdam woont.

type Plek = { lat: number; lon: number };

const heeftPlek = (p: { lat?: number; lon?: number } | undefined): p is Plek =>
  p?.lat !== undefined && p.lon !== undefined;

// Afstand in een rechte lijn over de aarde, in km.
export function hemelsbreedKm(a: Plek, b: Plek): number {
  const rad = (graden: number) => (graden * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export type Reisdeel = { naar: string; km: number; heen: boolean };

export type ReisUitkomst =
  | { ok: true; cent: number; km: number; delen: Reisdeel[] }
  | { ok: false; reden: "amsterdam" | "geen_adres" | "plek_onbekend"; codes: string[] };

export function berekenReiskosten(
  reiskosten: Reiskosten | undefined,
  dienst: { opkomstlocatie: string; eindlocatie: string },
  locaties: Locatiecode[],
): ReisUitkomst {
  if (!reiskosten?.buitenAmsterdam) return { ok: false, reden: "amsterdam", codes: [] };
  const bedrag = (km: number) => Math.min(Math.round(reiskosten.centPerKm * km), reiskosten.maxCentPerDag);

  if (!heeftPlek(reiskosten)) {
    if (reiskosten.afstandKm <= 0) return { ok: false, reden: "geen_adres", codes: [] };
    const km = reiskosten.afstandKm * 2;
    return { ok: true, cent: bedrag(km), km, delen: [] };
  }

  const plek = (code: string) => locaties.find((l) => l.code === code);
  const heen = plek(dienst.opkomstlocatie);
  const terug = plek(dienst.eindlocatie);
  const onbekend = [
    ...new Set([dienst.opkomstlocatie, dienst.eindlocatie].filter((code, i) => !heeftPlek([heen, terug][i]) && code)),
  ];
  if (!heeftPlek(heen) || !heeftPlek(terug)) return { ok: false, reden: "plek_onbekend", codes: onbekend };

  const delen: Reisdeel[] = [
    { naar: dienst.opkomstlocatie, km: hemelsbreedKm(reiskosten, heen), heen: true },
    { naar: dienst.eindlocatie, km: hemelsbreedKm(terug, reiskosten), heen: false },
  ];
  const km = delen[0].km + delen[1].km;
  return { ok: true, cent: bedrag(km), km, delen };
}
