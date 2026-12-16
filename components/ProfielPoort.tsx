"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { opslag } from "@/lib/db/repository";
import { SlotScherm } from "@/components/SlotScherm";
import { nl } from "@/lib/i18n/nl";
import { useOpSlot } from "@/lib/slot";

// Onthoudt dat het profiel al gecontroleerd is, zodat wisselen tussen schermen met en zonder
// onderbalk niet opnieuw wacht op de database.
let profielBekend = false;

// Laat de schermen pas zien als er een profiel is; anders naar het welkomstscherm.
export function ProfielPoort({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [staat, setStaat] = useState<"laden" | "klaar" | "fout">(profielBekend ? "klaar" : "laden");
  const opSlot = useOpSlot(); // Face ID-slot: eerst ontgrendelen

  useEffect(() => {
    let afgebroken = false;
    opslag
      .haalGebruiker()
      .then((gebruiker) => {
        if (afgebroken) return;
        if (gebruiker) {
          profielBekend = true;
          setStaat("klaar");
        }
        else router.replace("/welkom");
      })
      .catch(() => {
        if (!afgebroken) setStaat("fout");
      });
    return () => {
      afgebroken = true;
    };
  }, [router]);

  if (staat === "fout") {
    return (
      <p role="alert" className="mx-auto max-w-md p-6 text-center text-tekst-zacht">
        {nl.algemeen.opslagFout}
      </p>
    );
  }
  // Laden duurt meestal een fractie van een seconde. Het teken verschijnt pas na 0,3 s,
  // zodat het niet flitst, maar je nooit naar een leeg scherm kijkt.
  if (staat !== "klaar") {
    return (
      <div role="status" aria-live="polite" className="laden-teken grid min-h-dvh place-items-center">
        <span className="flex items-center gap-3 text-tekst-zacht">
          <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {nl.algemeen.laden}
        </span>
      </div>
    );
  }
  return opSlot ? <SlotScherm /> : children;
}
