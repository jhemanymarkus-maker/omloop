"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { opslag } from "@/lib/db/repository";
import { SlotScherm } from "@/components/SlotScherm";
import { nl } from "@/lib/i18n/nl";
import { useOpSlot } from "@/lib/slot";

// Laat de schermen pas zien als er een profiel is; anders naar het welkomstscherm.
export function ProfielPoort({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [staat, setStaat] = useState<"laden" | "klaar" | "fout">("laden");
  const opSlot = useOpSlot(); // Face ID-slot: eerst ontgrendelen

  useEffect(() => {
    let afgebroken = false;
    opslag
      .haalGebruiker()
      .then((gebruiker) => {
        if (afgebroken) return;
        if (gebruiker) setStaat("klaar");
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
  if (staat !== "klaar") return null;
  return opSlot ? <SlotScherm /> : children;
}
