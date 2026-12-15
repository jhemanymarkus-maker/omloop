"use client";

import { useEffect } from "react";
import { opslag } from "@/lib/db/repository";
import { bewaarThema, leesThema, pasThemaToe } from "@/lib/thema";

const VERSIE = process.env.NEXT_PUBLIC_VERSIE ?? "lokaal";

// Eenmalige taken bij het openen van de app. Toont zelf niets.
export function AppStart() {
  useEffect(() => {
    pasThemaToe(leesThema());

    // Lees alvast alle diensten in (op de achtergrond), zodat Home, Kalender en Verdiensten meteen openen.
    void opslag.haalAlleDiensten().catch(() => undefined);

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
        .register(`/sw.js?v=${encodeURIComponent(VERSIE)}`)
        .then((registratie) => {
          // De service worker is per versie en haalt alles zelf op bij het installeren.
          // Opnieuw verversen is dus nooit nodig: de inhoud van één versie verandert niet.
          void registratie;
        })
        .catch(() => undefined);
    }

    // Nieuwe versie actief geworden? Als de app net geopend is, één keer herladen, zodat je
    // meteen de nieuwe versie ziet. Later niet meer, om niet midden in iets te herladen.
    const geopend = Date.now();
    const hadController = "serviceWorker" in navigator && !!navigator.serviceWorker.controller;
    const bijNieuweVersie = () => {
      if (!hadController || Date.now() - geopend > 20_000) return;
      try {
        if (sessionStorage.getItem("omloop-herladen")) return;
        sessionStorage.setItem("omloop-herladen", "1");
      } catch {
        return;
      }
      window.location.reload();
    };
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("controllerchange", bijNieuweVersie);

    return () => {
      systeem.removeEventListener("change", bijWijziging);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("controllerchange", bijNieuweVersie);
    };
  }, []);

  return null;
}
