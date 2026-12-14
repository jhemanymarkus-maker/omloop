"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useRef, type ReactNode } from "react";
import { IconAfbeelding, IconCamera, IconKruis, IconPotlood } from "@/components/Iconen";
import { nl } from "@/lib/i18n/nl";

const ToevoegenContext = createContext<() => void>(() => undefined);

export function useToevoegen() {
  return useContext(ToevoegenContext);
}

const KEUZES = [
  { href: "/toevoegen/scan", titel: nl.toevoegen.fotoMaken, uitleg: nl.toevoegen.fotoMakenUitleg, Icon: IconCamera },
  { href: "/toevoegen/scan", titel: nl.toevoegen.afbeeldingKiezen, uitleg: nl.toevoegen.afbeeldingKiezenUitleg, Icon: IconAfbeelding },
  { href: "/toevoegen/handmatig", titel: nl.toevoegen.handmatig, uitleg: nl.toevoegen.handmatigUitleg, Icon: IconPotlood },
] as const;

export function ToevoegenProvider({ children }: { children: ReactNode }) {
  const blad = useRef<HTMLDialogElement>(null);
  const openen = useCallback(() => blad.current?.showModal(), []);
  const sluiten = useCallback(() => blad.current?.close(), []);

  return (
    <ToevoegenContext.Provider value={openen}>
      {children}
      <dialog
        ref={blad}
        className="blad"
        aria-labelledby="toevoegen-titel"
        onClick={(e) => {
          // Tik naast het blad sluit het blad.
          if (e.target === e.currentTarget) sluiten();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="toevoegen-titel" className="font-display text-2xl font-semibold">
            {nl.toevoegen.titel}
          </h2>
          <button
            type="button"
            onClick={sluiten}
            aria-label={nl.algemeen.sluiten}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-vlak"
          >
            <IconKruis />
          </button>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {KEUZES.map(({ href, titel, uitleg, Icon }) => (
            <li key={titel}>
              <Link
                href={href}
                onClick={sluiten}
                className="flex min-h-16 items-center gap-3 rounded-2xl bg-vlak px-4 py-3"
              >
                <Icon width={24} height={24} className="shrink-0 text-primair-tekst" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{titel}</span>
                  <span className="block text-sm text-tekst-zacht">{uitleg}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </dialog>
    </ToevoegenContext.Provider>
  );
}
