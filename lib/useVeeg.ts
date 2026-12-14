"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

const DREMPEL = 50; // zo ver (px) opzij vegen telt als vegen

// Naar links vegen = volgende, naar rechts = vorige. Op en neer scrollen blijft gewoon werken.
export function useVeeg(opVolgende: () => void, opVorige: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const geveegd = useRef(false);

  return {
    style: { touchAction: "pan-y" as const },
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY };
      geveegd.current = false;
    },
    onPointerUp: (e: PointerEvent) => {
      const begin = start.current;
      start.current = null;
      if (!begin) return;
      const dx = e.clientX - begin.x;
      const dy = e.clientY - begin.y;
      if (Math.abs(dx) < DREMPEL || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      geveegd.current = true;
      if (dx < 0) opVolgende();
      else opVorige();
    },
    onPointerCancel: () => {
      start.current = null;
    },
    // Na een veeg geen dag openen: dat was geen tik.
    onClickCapture: (e: MouseEvent) => {
      if (!geveegd.current) return;
      geveegd.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
