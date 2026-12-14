// Zoekt een adres op bij PDOK, de kaartdienst van de Nederlandse overheid.
// Alleen het adres gaat naar PDOK; afstanden rekent de app daarna zelf uit.
// De gebruiker heeft hiervoor toestemming gegeven (10 november 2026).

export type GevondenAdres = { weergave: string; woonplaats: string; lat: number; lon: number };

const ADRES = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free";

export async function zoekAdres(tekst: string): Promise<GevondenAdres | null> {
  const zoek = new URLSearchParams({
    q: tekst.trim(),
    rows: "1",
    fl: "weergavenaam,woonplaatsnaam,centroide_ll",
    fq: "type:(adres OR postcode OR weg)",
  });
  try {
    const antwoord = await fetch(`${ADRES}?${zoek}`, { signal: AbortSignal.timeout(15_000) });
    if (!antwoord.ok) return null;
    const document = (await antwoord.json())?.response?.docs?.[0];
    const punt = /POINT\(([-\d.]+) ([-\d.]+)\)/.exec(document?.centroide_ll ?? "");
    if (!punt) return null;
    return {
      weergave: String(document.weergavenaam ?? tekst),
      woonplaats: String(document.woonplaatsnaam ?? ""),
      lon: Number(punt[1]),
      lat: Number(punt[2]),
    };
  } catch {
    return null;
  }
}
