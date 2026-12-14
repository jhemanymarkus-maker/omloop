// Face ID-slot (wens van 12 november 2026).
//
// Een app op het beginscherm (PWA) kan Face ID niet rechtstreeks aanroepen. Het kan wel via een
// passkey: de iPhone vraagt dan om Face ID (of de toegangscode) voordat de app verder mag.
// Er is geen account en geen server: de passkey blijft op dit toestel.
//
// Let op: dit is een slot op de deur, geen versleuteling. De gegevens zelf blijven gewoon op het toestel staan.
// Het slot hoort bij dit toestel en zit daarom niet in de back-up (anders zit je op een nieuwe telefoon op slot).

import { useSyncExternalStore } from "react";

export const SLOT_SLEUTEL = "omloop-slot"; // id van de passkey; leeg = slot uit
const WEG_SLEUTEL = "omloop-slot-weg"; // wanneer de app naar de achtergrond ging
export const OPNIEUW_NA_MS = 5 * 60 * 1000; // na 5 minuten weg weer op slot

const opDitToestel = { authenticatorAttachment: "platform" as const, userVerification: "required" as const };

const willekeurig = (lengte: number) => crypto.getRandomValues(new Uint8Array(lengte));

const naarTekst = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const naarBytes = (tekst: string) => Uint8Array.from(atob(tekst), (teken) => teken.charCodeAt(0));

function lees(sleutel: string): string | null {
  try {
    return localStorage.getItem(sleutel);
  } catch {
    return null;
  }
}

function schrijf(sleutel: string, waarde: string | null): void {
  try {
    if (waarde === null) localStorage.removeItem(sleutel);
    else localStorage.setItem(sleutel, waarde);
  } catch {
    // Geen opslag: dan blijft het slot gewoon uit.
  }
}

// Kan dit toestel Face ID, Touch ID of een toegangscode gebruiken voor een passkey?
export async function kanSlot(): Promise<boolean> {
  try {
    return Boolean(window.PublicKeyCredential) && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

export const slotIsAan = () => Boolean(lees(SLOT_SLEUTEL));

// --- Is de app nu open of op slot? Gedeeld door alle schermen. ---

let ontgrendeld = false;
const luisteraars = new Set<() => void>();
const meld = () => luisteraars.forEach((l) => l());

function abonneer(luisteraar: () => void) {
  luisteraars.add(luisteraar);
  return () => luisteraars.delete(luisteraar);
}

export function useOpSlot(): boolean {
  return useSyncExternalStore(
    abonneer,
    () => slotIsAan() && !ontgrendeld,
    () => false,
  );
}

// Ging de app langer dan 5 minuten naar de achtergrond, dan weer op slot.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      schrijf(WEG_SLEUTEL, String(Date.now()));
      return;
    }
    const weg = Number(lees(WEG_SLEUTEL));
    if (ontgrendeld && weg && Date.now() - weg >= OPNIEUW_NA_MS) {
      ontgrendeld = false;
      meld();
    }
  });
}

// Zet het slot aan: de iPhone maakt een passkey en vraagt meteen om Face ID.
// Gooit een fout als het niet lukt of als je annuleert.
export async function zetSlotAan(): Promise<void> {
  const sleutel = await navigator.credentials.create({
    publicKey: {
      challenge: willekeurig(32),
      rp: { name: "Omloop" },
      // Bewust niet je naam: alleen "Omloop", zo staat er niets persoonlijks in de passkey.
      user: { id: willekeurig(16), name: "Omloop", displayName: "Omloop" },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { ...opDitToestel, residentKey: "preferred" },
      attestation: "none",
      timeout: 60_000,
    },
  });
  if (!(sleutel instanceof PublicKeyCredential)) throw new Error("Geen passkey gemaakt");
  schrijf(SLOT_SLEUTEL, naarTekst(sleutel.rawId));
  ontgrendeld = true;
  meld();
}

export function zetSlotUit(): void {
  schrijf(SLOT_SLEUTEL, null);
  ontgrendeld = false;
  meld();
}

// Vraag om Face ID. Geeft true als het gelukt is.
export async function ontgrendel(): Promise<boolean> {
  const id = lees(SLOT_SLEUTEL);
  if (!id) return true;
  try {
    const bewijs = await navigator.credentials.get({
      publicKey: {
        challenge: willekeurig(32),
        allowCredentials: [{ type: "public-key", id: naarBytes(id) }],
        userVerification: "required",
        timeout: 60_000,
      },
    });
    if (!bewijs) return false;
    ontgrendeld = true;
    meld();
    return true;
  } catch {
    return false;
  }
}
