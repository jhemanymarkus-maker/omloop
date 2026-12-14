"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { IconLogo } from "@/components/Iconen";
import { nl } from "@/lib/i18n/nl";

const SLEUTEL = "omloop-beginscherm-gezien";
const DREMPEL = 80; // zo ver (px) omhoog vegen sluit het scherm

// Het beginscherm verschijnt één keer per keer dat je de app opent.
export function beginschermGezien(): void {
  try {
    sessionStorage.setItem(SLEUTEL, "1");
  } catch {
    // Geen opslag: dan zie je het beginscherm gewoon nog een keer.
  }
}

function alGezien(): boolean {
  try {
    return sessionStorage.getItem(SLEUTEL) === "1";
  } catch {
    return false;
  }
}

// Een rustig scherm met je begroeting en je beroep. Veeg omhoog (of tik op de knop) voor je rooster.
// opnieuw: telt op als je het beginscherm terughaalt (omlaag vegen bovenaan Home).
export function Beginscherm({ begroeting, naam, beroep, opnieuw = 0 }: { begroeting: string; naam: string; beroep: string; opnieuw?: number }) {
  const [zichtbaar, setZichtbaar] = useState(() => !alGezien());
  const [verschuiving, setVerschuiving] = useState(0);
  const [weg, setWeg] = useState(false);
  const [vanBoven, setVanBoven] = useState(false);
  const start = useRef<number | null>(null);
  const knop = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (opnieuw === 0) return;
    setWeg(false);
    setVerschuiving(0);
    setVanBoven(true);
    setZichtbaar(true);
  }, [opnieuw]);

  useEffect(() => {
    if (zichtbaar) knop.current?.focus({ preventScroll: true });
  }, [zichtbaar]);

  if (!zichtbaar) return null;

  const sluiten = () => {
    beginschermGezien();
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rustig) {
      setZichtbaar(false);
      return;
    }
    setWeg(true);
    setTimeout(() => setZichtbaar(false), 300);
  };

  const neer = (e: PointerEvent) => {
    // Een tik op de knop is geen veeg: die moet gewoon als tik aankomen.
    if ((e.target as Element).closest("button")) return;
    start.current = e.clientY;
  };
  const beweeg = (e: PointerEvent) => {
    if (start.current === null) return;
    const verschil = Math.min(0, e.clientY - start.current);
    // Pas vasthouden als je echt veegt, zodat de vinger het scherm niet kwijtraakt.
    if (verschil < -10 && !e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.setPointerCapture?.(e.pointerId);
    setVerschuiving(verschil);
  };
  const los = () => {
    if (start.current === null) return;
    start.current = null;
    if (verschuiving < -DREMPEL) sluiten();
    else setVerschuiving(0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={nl.welkom.beginLabel}
      onPointerDown={neer}
      onPointerMove={beweeg}
      onPointerUp={los}
      onPointerCancel={los}
      className={`${vanBoven ? "beginscherm-in " : ""}fixed inset-0 z-50 flex touch-none flex-col items-center bg-bg px-6 pt-[calc(env(safe-area-inset-top)+3rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] select-none`}
      style={{
        transform: weg ? "translateY(-100%)" : `translateY(${verschuiving}px)`,
        transition: start.current === null ? "transform 300ms ease-out" : "none",
      }}
    >
      <div className="flex w-full flex-1 flex-col items-center justify-center text-center">
        <IconLogo width="4rem" height="4rem" className="mb-6" />
        <p className="text-xl text-tekst-zacht">{begroeting},</p>
        <p className="font-display mt-1 w-full text-[min(2.5rem,11vw)] leading-tight font-semibold break-words">{naam}</p>
        <p className="mt-3 text-lg text-tekst-zacht">{beroep}</p>
      </div>
      <button
        ref={knop}
        type="button"
        onClick={sluiten}
        aria-label={nl.welkom.naarHome}
        className="flex min-h-14 min-w-44 flex-col items-center justify-center gap-1 rounded-full px-6 font-semibold text-tekst-zacht"
      >
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="m6 15 6-6 6 6" />
        </svg>
        {nl.welkom.veegOmhoog}
      </button>
    </div>
  );
}
