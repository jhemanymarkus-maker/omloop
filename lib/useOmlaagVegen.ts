"use client";

import { useEffect } from "react";

const DREMPEL = 110; // zo ver (px) omlaag vegen telt

// Bovenaan de pagina omlaag vegen: dan gebeurt er iets (op Home: het beginscherm komt terug).
// Alleen als je al helemaal bovenaan staat, zodat gewoon terug scrollen het niet opent.
export function useOmlaagVegen(opVegen: () => void) {
  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    const neer = (e: TouchEvent) => {
      const vinger = e.touches[0];
      start = window.scrollY <= 0 && e.touches.length === 1 && vinger ? { x: vinger.clientX, y: vinger.clientY } : null;
    };
    const los = (e: TouchEvent) => {
      const begin = start;
      start = null;
      const vinger = e.changedTouches[0];
      if (!begin || !vinger || window.scrollY > 0) return;
      const dy = vinger.clientY - begin.y;
      const dx = vinger.clientX - begin.x;
      if (dy > DREMPEL && Math.abs(dx) < dy / 2) opVegen();
    };
    window.addEventListener("touchstart", neer, { passive: true });
    window.addEventListener("touchend", los, { passive: true });
    return () => {
      window.removeEventListener("touchstart", neer);
      window.removeEventListener("touchend", los);
    };
  }, [opVegen]);
}
