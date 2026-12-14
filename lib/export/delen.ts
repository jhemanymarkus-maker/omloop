// Geeft een bestand mee aan het deelmenu van de telefoon, of downloadt het.

export function kanDelen(bestand: File): boolean {
  return typeof navigator.canShare === "function" && navigator.canShare({ files: [bestand] });
}

export function downloaden(bestand: File): void {
  const adres = URL.createObjectURL(bestand);
  const link = document.createElement("a");
  link.href = adres;
  link.download = bestand.name;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  // Niet meteen opruimen: de browser is het bestand dan nog aan het ophalen.
  setTimeout(() => URL.revokeObjectURL(adres), 60_000);
}

export type DeelUitkomst = "gedeeld" | "geannuleerd" | "gedownload";

// De iPhone opent het deelmenu alleen direct na een tik.
// Daarom moet het bestand al klaar zijn voordat deze functie wordt aangeroepen.
export async function delen(bestand: File): Promise<DeelUitkomst> {
  if (!kanDelen(bestand)) {
    downloaden(bestand);
    return "gedownload";
  }
  try {
    await navigator.share({ files: [bestand] });
    return "gedeeld";
  } catch (fout) {
    if (fout instanceof DOMException && fout.name === "AbortError") return "geannuleerd";
    downloaden(bestand);
    return "gedownload";
  }
}
