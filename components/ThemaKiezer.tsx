"use client";

import { useEffect, useState } from "react";
import { opslag } from "@/lib/db/repository";
import { nl } from "@/lib/i18n/nl";
import { bewaarThema, leesThema, type Thema } from "@/lib/thema";

const OPTIES: { waarde: Thema; label: string }[] = [
  { waarde: "donker", label: nl.instellingen.donker },
  { waarde: "licht", label: nl.instellingen.licht },
  { waarde: "systeem", label: nl.instellingen.systeem },
];

export function ThemaKiezer() {
  const [thema, setThema] = useState<Thema | null>(null);

  useEffect(() => setThema(leesThema()), []);

  return (
    <div
      role="radiogroup"
      aria-label={nl.instellingen.weergave}
      className="grid grid-cols-3 gap-1 rounded-2xl bg-vlak p-1"
    >
      {OPTIES.map(({ waarde, label }) => (
        <button
          key={waarde}
          type="button"
          role="radio"
          aria-checked={thema === waarde}
          onClick={() => {
            bewaarThema(waarde);
            setThema(waarde);
            void opslag.werkGebruikerBij({ thema: waarde }).catch(() => undefined);
          }}
          className={`min-h-11 min-w-0 rounded-xl px-1 text-sm font-semibold ${
            thema === waarde ? "bg-kaart text-tekst shadow-sm" : "text-tekst-zacht"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
