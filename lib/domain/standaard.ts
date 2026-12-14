import { maakId } from "./id";
import type { Locatiecode, Reiskosten, Toeslagregel } from "./schema";

// Startwaarden die de gebruiker zelf helemaal kan aanpassen.
// Dit is de enige plek in de code waar deze waarden staan.

const uur = (u: number) => u * 60;
const DI_TOT_VR = [2, 3, 4, 5];

const STANDAARD_REGELS: [number[], number, number, number][] = [
  [[1], 0, 6, 170],
  [[1], 6, 18, 100],
  [[1], 18, 22, 125],
  [[1], 22, 24, 140],
  [DI_TOT_VR, 0, 6, 140],
  [DI_TOT_VR, 6, 18, 100],
  [DI_TOT_VR, 18, 22, 125],
  [DI_TOT_VR, 22, 24, 140],
  [[6], 0, 18, 140],
  [[6], 18, 24, 170],
  [[7], 0, 6, 170],
  [[7], 6, 18, 150],
  [[7], 18, 24, 170],
];

export function maakStandaardToeslagen(): Toeslagregel[] {
  return STANDAARD_REGELS.map(([dagen, van, tot, percentage]) => ({
    id: maakId(),
    dagen: [...dagen],
    vanMin: uur(van),
    totMin: uur(tot),
    percentage,
  }));
}

// Remises: hier rijd je uit of begin je.
export const STANDAARD_REMISES = ["RH", "RL", "LMP", "TIJS"];

// Hoeveel minuten er staan voor het in dienst nemen van een tram in een remise
// (wens van 12 november 2026: 10, 11, 13 of 15 minuten, in elke remise).
// Staat er precies zoveel tijd tussen het begin van de dienst en de eerste rit (vaak de uitruk),
// dan is dat tram in dienst nemen.
export const IN_DIENST_MINUTEN = [10, 11, 13, 15];

// De beginpunten van tram, met de plaats volgens PDOK (de kaartdienst van de overheid,
// opgezocht op 10 november 2026). Nodig voor de reiskosten. Van TIJS en DTP is de plek
// nog niet bekend: die vult de gebruiker zelf in.
const p = (lat: number, lon: number) => ({ lat, lon });
export const BEGINPUNTEN: Locatiecode[] = [
  { code: "RH", naam: "Remise Havenstraat", remise: true, adres: "Havenstraat, Amsterdam", ...p(52.34856236, 4.85497182) },
  { code: "RL", naam: "Remise Lekstraat", remise: true, adres: "Kromme-Mijdrechtstraat 25, Amsterdam", ...p(52.34576332, 4.90908065) },
  { code: "TIJS", remise: true },
  { code: "LMP", naam: "Legmeerpolder", remise: true, adres: "J.C. van Hattumweg 3B, Amstelveen", ...p(52.27076769, 4.83109864) },
  { code: "MTH", naam: "Matterhorn", adres: "Matterhorn, Amsterdam", ...p(52.35353747, 4.77376226) },
  { code: "SLN", naam: "Oudenaardeplantsoen", adres: "Oudenaardeplantsoen, Amsterdam", ...p(52.34657842, 4.80275899) },
  { code: "DTP", naam: "Drentepark" },
  { code: "AVS", naam: "Handelsweg", adres: "Handelsweg, Amstelveen", ...p(52.30166496, 4.86613701) },
  { code: "WWK", naam: "Lodewijk van Deysselhof", adres: "Lodewijk van Deysselhof, Amstelveen", ...p(52.27426031, 4.82885521) },
  { code: "FLP", naam: "Flevopark", adres: "Flevopark, Amsterdam", ...p(52.36160392, 4.95009801) },
  { code: "AMS", naam: "Julianaplein", adres: "Julianaplein, Amsterdam", ...p(52.34655705, 4.91926049) },
  { code: "LZP", naam: "Lambertus Zijlplein", adres: "Lambertus Zijlplein, Amsterdam", ...p(52.37815331, 4.80181462) },
  { code: "DGP", naam: "Dijkgraafplein", adres: "Dijkgraafplein, Amsterdam", ...p(52.35567357, 4.78645382) },
  { code: "SLD", naam: "Sloterdijk", adres: "Amsterdam-Sloterdijk, Amsterdam", ...p(52.39159744, 4.84484733) },
  { code: "VUMC", naam: "De Boelelaan", adres: "De Boelelaan, Amsterdam", ...p(52.33499837, 4.87357585) },
  { code: "UHC", naam: "J.C. van Hattumweg", adres: "J.C. van Hattumweg 3B, Amstelveen", ...p(52.27076769, 4.83109864) },
  { code: "DMSS", naam: "Sniep", adres: "Sniep, Diemen", ...p(52.33241299, 4.97849678) },
];

export function maakStandaardLocatiecodes(): Locatiecode[] {
  return [
    ...BEGINPUNTEN,
    { code: "VLP", naam: "Valeriusplein" },
    { code: "CS", naam: "Centraal Station" },
    { code: "ONPN", naam: "Oudenaardeplantsoen" },
    { code: "VHS" },
  ];
}

// Startwaarden voor de reiskosten, volledig aan te passen.
export function maakStandaardReiskosten(): Reiskosten {
  return { buitenAmsterdam: false, afstandKm: 0, centPerKm: 23, maxCentPerDag: 1380 };
}
