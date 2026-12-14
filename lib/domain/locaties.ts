import { nl } from "@/lib/i18n/nl";
import type { Locatiecode } from "./schema";

// Een locatiecode met de naam erbij als die bekend is, en altijd zichtbaar als het een remise is.
export function plaatsTekst(code: string, locaties: Locatiecode[]): string {
  const locatie = locaties.find((l) => l.code === code);
  if (!locatie) return code;
  const remise = locatie.remise && !/remise/i.test(locatie.naam ?? "") ? nl.locaties.remise : "";
  return [code, locatie.naam, remise].filter(Boolean).join(" · ");
}

export const heeftExtraInfo = (code: string, locaties: Locatiecode[]) =>
  locaties.some((l) => l.code === code && (l.naam || l.remise));
