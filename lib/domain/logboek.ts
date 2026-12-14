import { datumKort, datumLang } from "./opmaak";
import type { Periode } from "./periode";
import type { GwnWijziging } from "./schema";

// Het voertuiglogboek: per wagendienst het huidige gwn en de eerdere waarden.

export type LogboekRegel = {
  blokId: string;
  datum: string;
  dienstnummer: string;
  lijn: string;
  dwn: string;
  vanMin: number;
  totMin: number;
  gwn: string;
  ingevuldOp: string;
  eerder: { gwn: string; tijdstip: string }[]; // oudste eerst
  dienstVerwijderd: boolean;
};

// Volgorde van invullen. Na het terugzetten van een back-up kan een volgnummer twee keer voorkomen.
export const opInvulVolgorde = (a: GwnWijziging, b: GwnWijziging) =>
  a.volgnummer - b.volgnummer || a.tijdstip.localeCompare(b.tijdstip);

export function maakLogboek(wijzigingen: GwnWijziging[], bestaandeBlokken: Set<string>): LogboekRegel[] {
  const perBlok = new Map<string, GwnWijziging[]>();
  for (const wijziging of wijzigingen) {
    perBlok.set(wijziging.blokId, [...(perBlok.get(wijziging.blokId) ?? []), wijziging]);
  }

  const regels = [...perBlok.values()].map((rijen) => {
    const opVolgorde = [...rijen].sort(opInvulVolgorde);
    const laatste = opVolgorde[opVolgorde.length - 1];
    return {
      blokId: laatste.blokId,
      datum: laatste.datum,
      dienstnummer: laatste.dienstnummer,
      lijn: laatste.lijn,
      dwn: laatste.dwn,
      vanMin: laatste.vanMin,
      totMin: laatste.totMin,
      gwn: laatste.nieuwGwn,
      ingevuldOp: laatste.tijdstip,
      eerder: opVolgorde.slice(0, -1).map((r) => ({ gwn: r.nieuwGwn, tijdstip: r.tijdstip })),
      dienstVerwijderd: !bestaandeBlokken.has(laatste.blokId),
    };
  });

  // Nieuwste dag bovenaan; binnen een dag op volgorde van de wagendiensten.
  return regels.sort((a, b) => b.datum.localeCompare(a.datum) || a.vanMin - b.vanMin);
}

const schoon = (tekst: string) => tekst.trim().toLowerCase().replace(/[/.]/g, "-");

function datumVormen(datum: string): string[] {
  const [jaar, maand, dag] = datum.split("-");
  const d = String(Number(dag));
  const m = String(Number(maand));
  return [
    datum,
    `${dag}-${maand}-${jaar}`,
    `${d}-${m}-${jaar}`,
    `${dag}-${maand}`,
    `${d}-${m}`,
    datumKort(datum),
    datumLang(datum),
  ].map(schoon);
}

// Zoekt op gwn (ook eerdere waarden) of op datum, in de gangbare schrijfwijzen.
export function zoekInLogboek(regels: LogboekRegel[], zoekterm: string): LogboekRegel[] {
  const term = schoon(zoekterm);
  if (!term) return regels;
  return regels.filter(
    (regel) =>
      [regel.gwn, ...regel.eerder.map((e) => e.gwn)].some((gwn) => gwn.includes(term)) ||
      datumVormen(regel.datum).some((vorm) => vorm.includes(term)),
  );
}

// Voor de PDF: alleen deze periode en de oudste dag bovenaan, zoals in een echt logboek.
export function regelsInPeriode(regels: LogboekRegel[], { van, tot }: Periode): LogboekRegel[] {
  return regels
    .filter((regel) => regel.datum >= van && regel.datum <= tot)
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.vanMin - b.vanMin);
}

export type LogboekDag = { datum: string; regels: LogboekRegel[] };

export function perDag(regels: LogboekRegel[]): LogboekDag[] {
  const dagen: LogboekDag[] = [];
  for (const regel of regels) {
    const laatste = dagen[dagen.length - 1];
    if (laatste?.datum === regel.datum) laatste.regels.push(regel);
    else dagen.push({ datum: regel.datum, regels: [regel] });
  }
  return dagen;
}
