import { blokDuur } from "@/lib/domain/berekening";
import type { BlokCompleet, BlokSoort } from "@/lib/domain/schema";
import { nl } from "@/lib/i18n/nl";

export const BLOK_KLEUR: Record<BlokSoort, string> = {
  wagendienst: "var(--rit)",
  betaalde_pauze: "var(--pauze-betaald)",
  onbetaalde_pauze: "var(--pauze-onbetaald)",
  aanlooptijd: "var(--loop)",
  overstaptijd: "var(--overstap)",
  loopafrekentijd: "var(--loop)",
  overig: "var(--tekst-zacht)",
};

// De dienst als gekleurde balk. Dezelfde informatie staat er altijd ook als tekst bij.
export function TijdBalk({ blokken }: { blokken: BlokCompleet[] }) {
  if (blokken.length === 0) return null;
  return (
    <div aria-hidden="true" className="mt-4 flex h-2.5 gap-[2px]" title={nl.shift.tijdlijn}>
      {blokken.map((blok) => (
        <span
          key={blok.id}
          className="rounded-full"
          style={
            blok.soort === "onbetaalde_pauze"
              ? { flexGrow: blokDuur(blok), flexBasis: 4, border: `2px solid ${BLOK_KLEUR[blok.soort]}` }
              : { flexGrow: blokDuur(blok), flexBasis: 4, background: BLOK_KLEUR[blok.soort] }
          }
        />
      ))}
    </div>
  );
}
