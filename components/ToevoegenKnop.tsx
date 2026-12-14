"use client";

import { IconPlus } from "@/components/Iconen";
import { useToevoegen } from "@/components/ToevoegenProvider";
import { nl } from "@/lib/i18n/nl";

export function ToevoegenKnop() {
  const openen = useToevoegen();
  return (
    <button
      type="button"
      onClick={openen}
      className="indrukbaar flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-knop px-6 py-3 font-semibold text-op-knop"
    >
      <IconPlus />
      {nl.toevoegen.knop}
    </button>
  );
}
