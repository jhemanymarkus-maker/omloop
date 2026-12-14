import { nl } from "@/lib/i18n/nl";
import { weekdag } from "./tijd";

// Hoe bedragen en datums er op het scherm uitzien.

// 132695 wordt "€ 1.326,95".
export function bedragTekst(cent: number): string {
  const absoluut = Math.abs(cent);
  const euro = String(Math.floor(absoluut / 100)).replace(/\B(?=(\d{3})+$)/g, ".");
  const centen = String(absoluut % 100).padStart(2, "0");
  return `€ ${cent < 0 ? "-" : ""}${euro},${centen}`;
}

const delen = (datum: string) => datum.split("-").map(Number) as [number, number, number];

// "wo 11 nov"
export function datumKort(datum: string): string {
  const [, maand, dag] = delen(datum);
  return `${nl.dagen.klein[weekdag(datum) - 1]} ${dag} ${nl.maanden.kort[maand - 1]}`;
}

// "Woensdag 11 november"
export function datumLang(datum: string): string {
  const [, maand, dag] = delen(datum);
  return `${nl.dagen.lang[weekdag(datum) - 1]} ${dag} ${nl.maanden.lang[maand - 1]}`;
}

// Een opgeslagen tijdstip staat al in Nederlandse tijd: "wo 11 nov 07:35".
export function tijdstipTekst(tijdstip: string): string {
  return `${datumKort(tijdstip.slice(0, 10))} ${tijdstip.slice(11, 16)}`;
}

// Met jaartal, voor documenten die later nog gelezen moeten worden: "wo 11 nov 2026".
export const datumMetJaar = (datum: string) => `${datumKort(datum)} ${datum.slice(0, 4)}`;

// "wo 11 nov 2026 07:35"
export const tijdstipMetJaar = (tijdstip: string) => `${datumMetJaar(tijdstip.slice(0, 10))} ${tijdstip.slice(11, 16)}`;

// "11-11-2026", de vorm die Excel als datum herkent.
export function datumNumeriek(datum: string): string {
  const [jaar, maand, dag] = datum.split("-");
  return `${dag}-${maand}-${jaar}`;
}

// "November 2026"
export function maandTekst(datum: string): string {
  const [jaar, maand] = delen(datum);
  const naam = nl.maanden.lang[maand - 1];
  return `${naam[0].toUpperCase()}${naam.slice(1)} ${jaar}`;
}
