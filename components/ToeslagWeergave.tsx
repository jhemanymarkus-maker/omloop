import type { Toeslagregel } from "@/lib/domain/schema";
import { minNaarTijd } from "@/lib/domain/tijd";
import { groepeerDagen } from "@/lib/domain/toeslagen";

const MINIMUM_VOOR_LABEL = 240; // Alleen vakken van 4 uur of langer krijgen een getal.

// Elk percentage boven 100 krijgt een eigen, gelijkmatig oplopende kleursterkte.
function maakSterkte(percentages: number[]) {
  const toeslagen = percentages.filter((p) => p > 100);
  return (percentage: number) => {
    const plek = toeslagen.indexOf(percentage);
    return plek === -1 ? 0 : (plek + 1) / toeslagen.length;
  };
}

function achtergrond(deel: number): string {
  return deel === 0 ? "var(--vlak)" : `color-mix(in srgb, var(--primair) ${Math.round(deel * 100)}%, var(--kaart))`;
}

// Toont de toeslagentabel als balkjes per dag.
export function ToeslagWeergave({ regels }: { regels: Toeslagregel[] }) {
  const groepen = groepeerDagen(regels);
  const percentages = [...new Set(regels.map((r) => r.percentage))].sort((a, b) => a - b);
  const sterkte = maakSterkte(percentages);

  return (
    <div>
      <div className="flex flex-col gap-1.5">
        {groepen.map(({ label, vakken }) => (
          <div key={label} className="flex items-center gap-2">
            <span className="w-[52px] shrink-0 text-[min(0.75rem,13px)] leading-none font-medium whitespace-nowrap text-tekst-zacht">
              {label}
            </span>
            <div className="flex h-7 min-w-0 flex-1 gap-0.5">
              {vakken.map((vak) => {
                const deel = sterkte(vak.percentage);
                const tekst = `${minNaarTijd(vak.vanMin)} - ${minNaarTijd(vak.totMin)}: ${vak.percentage}%`;
                return (
                  <div
                    key={vak.vanMin}
                    role="img"
                    aria-label={`${label} ${tekst}`}
                    title={tekst}
                    className={`grid min-w-0 place-items-center rounded-md text-[min(0.6875rem,12px)] font-semibold ${
                      deel >= 0.55 ? "text-op-primair" : "text-tekst"
                    }`}
                    style={{
                      flexGrow: vak.totMin - vak.vanMin,
                      flexBasis: 0,
                      background: achtergrond(deel),
                    }}
                  >
                    {vak.totMin - vak.vanMin >= MINIMUM_VOOR_LABEL ? vak.percentage : ""}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between pl-[60px] text-[min(0.6875rem,12px)] text-tekst-zacht" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((uur) => (
          <span key={uur}>{String(uur).padStart(2, "0")}</span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-tekst-zacht">
        {percentages.map((p) => (
          <li key={p} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-3 rounded-[4px]"
              style={{ background: achtergrond(sterkte(p)) }}
            />
            {p}%
          </li>
        ))}
      </ul>
    </div>
  );
}
