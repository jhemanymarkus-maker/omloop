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
      className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primair px-6 py-3 font-semibold text-op-primair"
    >
      <IconPlus />
      {nl.toevoegen.knop}
    </button>
  );
}
