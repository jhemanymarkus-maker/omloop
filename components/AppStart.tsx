"use client";

import { useEffect } from "react";
import { opslag } from "@/lib/db/repository";
import { bewaarThema, leesThema, pasThemaToe } from "@/lib/thema";

const VERSIE = process.env.NEXT_PUBLIC_VERSIE ?? "lokaal";
const VERVERS_SLEUTEL = "omloop-ververst";
const EEN_DAG = 24 * 60 * 60 * 1000;

function moetVerversen(): boolean {
  try {
    const vorige = JSON.parse(localStorage.getItem(VERVERS_SLEUTEL) ?? "null") as { versie: string; tijd: number } | null;
    return !vorige || vorige.versie !== VERSIE || Date.now() - vorige.tijd > EEN_DAG;
  } catch {
    return true;
  }
}

function bewaarVerversing(): void {
  try {
    localStorage.setItem(VERVERS_SLEUTEL, JSON.stringify({ versie: VERSIE, tijd: Date.now() }));
  } catch {
    // Opslag geblokkeerd: dan ververst de app de volgende keer opnieuw.
  }
}

// Wacht tot de app rustig is (na het eerste scherm), zodat downloaden het openen niet vertraagt.
function naRust(taak: () => void): void {
  const start = () => ("requestIdleCallback" in window ? window.requestIdleCallback(taak, { timeout: 8000 }) : setTimeout(taak, 3000));
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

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
        .register(`/sw.js?v=${encodeURIComponent(VERSIE)}`)
        .then((registratie) => {
          // Niet bij elke start alles opnieuw downloaden: alleen bij een nieuwe versie,
          // of als de laatste keer langer dan een dag geleden is. En pas als de app al open staat.
          if (!navigator.onLine || !moetVerversen()) return;
          naRust(() => {
            registratie.active?.postMessage({ type: "verversen" });
            bewaarVerversing();
          });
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
