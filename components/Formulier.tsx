"use client";

import { useEffect, useRef, useState, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { nl } from "@/lib/i18n/nl";

export const knopPrimair =
  "indrukbaar flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-knop px-6 py-3 font-semibold text-op-knop";
export const knopTweede =
  "indrukbaar glasrand flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-rand bg-glas px-6 py-3 font-semibold text-tekst";
export const knopTekst =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl px-2 font-semibold text-primair-tekst";
export const invoerStijl =
  "min-h-11 w-full min-w-0 rounded-[20px] border border-rand-veld bg-kaart px-4 py-2 text-base text-tekst placeholder:text-tekst-zacht focus:border-primair-tekst focus:outline-none focus:ring-2 focus:ring-primair/60";
// Een datum is kort: het veld hoeft niet over de hele breedte.
export const datumStijl = `${invoerStijl} max-w-[11rem]`;

export function Veld({
  label,
  hint,
  fout,
  ...invoer
}: { label: string; hint?: string; fout?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const uitlegId = `${id}-uitleg`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={fout ? true : undefined}
        aria-describedby={hint || fout ? uitlegId : undefined}
        className={invoerStijl}
        {...invoer}
      />
      {(hint || fout) && (
        <p id={uitlegId} className={`mt-1 text-sm ${fout ? "text-waarschuwing" : "text-tekst-zacht"}`}>
          {fout ?? hint}
        </p>
      )}
    </div>
  );
}

// Knoppen onderin die altijd bereikbaar blijven. De dichte achtergrond
// zorgt dat er geen tekst onderdoor schijnt.
export function VasteActies({ children }: { children: ReactNode }) {
  return (
    // De balk loopt door tot de onderrand van het scherm (de marge onderin de pagina wordt opgeheven) en
    // vervaagt naar boven. De achtergrond is onderaan dicht, zodat er geen tekst achter de knop schijnt.
    <div className="sticky bottom-0 z-10 -mx-4 -mb-[calc(env(safe-area-inset-bottom)+1.5rem)] mt-auto flex flex-col gap-2 bg-gradient-to-t from-bg/80 from-40% to-transparent px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      {children}
    </div>
  );
}

export function FoutLijst({ fouten }: { fouten: string[] }) {
  const lijst = useRef<HTMLDivElement>(null);
  const aantal = fouten.length;

  useEffect(() => {
    if (aantal > 0) lijst.current?.scrollIntoView({ block: "center" });
  }, [aantal]);

  if (aantal === 0) return null;
  return (
    <div ref={lijst} role="alert" className="mt-4 rounded-2xl bg-waarschuwing-vlak p-4 text-waarschuwing">
      <p className="font-semibold">{nl.toeslagen.foutenTitel}</p>
      <ul className="mt-1 list-disc pl-5 text-sm">
        {fouten.map((fout) => (
          <li key={fout}>{fout}</li>
        ))}
      </ul>
    </div>
  );
}

export function Schakelaar({
  aan,
  onWijzig,
  label,
  uitleg,
}: {
  aan: boolean;
  onWijzig: (aan: boolean) => void;
  label: string;
  uitleg?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aan}
      onClick={() => onWijzig(!aan)}
      className="flex min-h-11 w-full items-center gap-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {uitleg && <span className="block text-sm text-tekst-zacht">{uitleg}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-[30px] w-[52px] shrink-0 items-center rounded-full border p-[3px] ${
          aan ? "justify-end border-primair bg-primair" : "justify-start border-rand-veld bg-vlak"
        }`}
      >
        <span className={`size-[22px] rounded-full ${aan ? "bg-op-primair" : "bg-tekst-zacht"}`} />
      </span>
    </button>
  );
}

export const useHerberekenVraag = () => useVraag(nl.herberekenen);

// Stelt een vraag in een blad dat omhoog schuift.
// Antwoord: true, false, of null als de gebruiker het blad wegtikt.
export function useVraag(teksten: { titel: string; uitleg: string; ja: string; nee: string }) {
  const titelId = useId();
  const blad = useRef<HTMLDialogElement>(null);
  const [oplossen, setOplossen] = useState<((antwoord: boolean | null) => void) | null>(null);

  useEffect(() => {
    if (oplossen) blad.current?.showModal();
  }, [oplossen]);

  const vraag = () => new Promise<boolean | null>((klaar) => setOplossen(() => klaar));

  const kies = (antwoord: boolean | null) => {
    blad.current?.close();
    oplossen?.(antwoord);
    setOplossen(null);
  };

  const vraagBlad = (
    <dialog
      ref={blad}
      className="blad"
      aria-labelledby={titelId}
      onCancel={(e) => {
        e.preventDefault();
        kies(null);
      }}
    >
      <h2 id={titelId} className="font-display text-2xl font-semibold">
        {teksten.titel}
      </h2>
      <p className="mt-2 text-tekst-zacht">{teksten.uitleg}</p>
      <div className="mt-4 flex flex-col gap-2">
        <button type="button" className={knopPrimair} onClick={() => kies(true)}>
          {teksten.ja}
        </button>
        <button type="button" className={knopTweede} onClick={() => kies(false)}>
          {teksten.nee}
        </button>
      </div>
    </dialog>
  );

  return { vraag, vraagBlad };
}
