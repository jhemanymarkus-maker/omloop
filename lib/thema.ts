export type Thema = "systeem" | "licht" | "donker";

export const THEMA_SLEUTEL = "omloop-thema";

const KLEUR = { licht: "#f4f3ef", donker: "#050507" } as const;

// Draait vóór de eerste weergave, zodat het scherm niet even wit flitst.
export const themaStartScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEMA_SLEUTEL,
)});var d=t==="donker"||(t!=="licht"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();`;

function isThema(waarde: string | null): waarde is Thema {
  return waarde === "systeem" || waarde === "licht" || waarde === "donker";
}

export function leesThema(): Thema {
  try {
    const waarde = localStorage.getItem(THEMA_SLEUTEL);
    return isThema(waarde) ? waarde : "systeem";
  } catch {
    return "systeem";
  }
}

export function pasThemaToe(thema: Thema): void {
  const donker =
    thema === "donker" ||
    (thema === "systeem" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = donker ? "dark" : "light";
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", donker ? KLEUR.donker : KLEUR.licht));
}

export function bewaarThema(thema: Thema): void {
  try {
    localStorage.setItem(THEMA_SLEUTEL, thema);
  } catch {
    // Opslag geblokkeerd: het thema geldt dan alleen voor deze sessie.
  }
  pasThemaToe(thema);
}
