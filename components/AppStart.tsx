"use client";

import { useEffect } from "react";
import { opslag } from "@/lib/db/repository";
import { bewaarThema, leesThema, pasThemaToe } from "@/lib/thema";

// Eenmalige taken bij het openen van de app. Toont zelf niets.
export function AppStart() {
  useEffect(() => {
    pasThemaToe(leesThema());

    // De database is leidend; de kopie in localStorage is er alleen tegen wit flitsen.
    opslag
      .haalGebruiker()
      .then((gebruiker) => {
        if (gebruiker && gebruiker.thema !== leesThema()) bewaarThema(gebruiker.thema);
      })
      .catch(() => undefined);

    // Volg de instelling van het toestel als het thema op "systeem" staat.
    const systeem = window.matchMedia("(prefers-color-scheme: dark)");
    const bijWijziging = () => {
      if (leesThema() === "systeem") pasThemaToe("systeem");
    };
    systeem.addEventListener("change", bijWijziging);

    // Vraag de browser om onze gegevens niet zomaar te wissen.
    void navigator.storage?.persist?.().catch(() => undefined);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registratie) => {
          if (navigator.onLine) registratie.active?.postMessage({ type: "verversen" });
        })
        .catch(() => undefined);
    }

    return () => systeem.removeEventListener("change", bijWijziging);
  }, []);

  return null;
}
