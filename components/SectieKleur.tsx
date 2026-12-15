"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Geeft de achtergrond per sectie een eigen kleur bovenaan (zie globals.css, data-sectie).
const SECTIES: [string, string][] = [
  ["/kalender", "kalender"],
  ["/verdiensten", "verdiensten"],
  ["/overzicht", "overzicht"],
  ["/toevoegen", "scannen"],
  ["/menu", "menu"],
  ["/instellingen", "menu"],
  ["/reiskosten", "menu"],
  ["/agenda", "menu"],
];

export function SectieKleur() {
  const pad = usePathname();
  useEffect(() => {
    const sectie = SECTIES.find(([p]) => pad === p || pad.startsWith(p + "/"))?.[1] ?? "home";
    document.documentElement.dataset.sectie = sectie;
  }, [pad]);
  return null;
}
