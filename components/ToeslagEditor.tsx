"use client";

import { invoerStijl, knopTekst, knopTweede } from "@/components/Formulier";
import { IconPlus } from "@/components/Iconen";
import { maakStandaardToeslagen } from "@/lib/domain/standaard";
import { formatteerTijdInvoer, maakTijdCompleet } from "@/lib/domain/tijd";
import { legeRegelInvoer, naarRegelInvoer, type RegelInvoer } from "@/lib/domain/toeslagen";
import { nl } from "@/lib/i18n/nl";

const DAGEN = [1, 2, 3, 4, 5, 6, 7];

export function standaardInvoer(): RegelInvoer[] {
  return maakStandaardToeslagen().map(naarRegelInvoer);
}

function KleinVeld({ label, ...invoer }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-tekst-zacht">{label}</span>
      <input className={`${invoerStijl} !bg-kaart !px-1 text-center !text-[min(1rem,18px)] tabular-nums`} {...invoer} />
    </label>
  );
}

export function ToeslagEditor({
  rijen,
  onWijzig,
}: {
  rijen: RegelInvoer[];
  onWijzig: (rijen: RegelInvoer[]) => void;
}) {
  const pas = (id: string, wijziging: Partial<RegelInvoer>) =>
    onWijzig(rijen.map((rij) => (rij.id === id ? { ...rij, ...wijziging } : rij)));

  const wisselDag = (rij: RegelInvoer, dag: number) =>
    pas(rij.id, {
      dagen: rij.dagen.includes(dag) ? rij.dagen.filter((d) => d !== dag) : [...rij.dagen, dag],
    });

  return (
    <div className="flex flex-col gap-3">
      {rijen.map((rij, index) => (
        <fieldset key={rij.id} className="rounded-2xl bg-vlak p-3">
          <legend className="sr-only">{nl.toeslagen.regel(index + 1)}</legend>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-tekst-zacht">{nl.toeslagen.regel(index + 1)}</span>
            <button
              type="button"
              className={`${knopTekst} text-sm`}
              onClick={() => onWijzig(rijen.filter((r) => r.id !== rij.id))}
              aria-label={`${nl.toeslagen.regel(index + 1)} ${nl.algemeen.verwijderen.toLowerCase()}`}
            >
              {nl.algemeen.verwijderen}
            </button>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {DAGEN.map((dag) => {
              const gekozen = rij.dagen.includes(dag);
              return (
                <button
                  key={dag}
                  type="button"
                  aria-pressed={gekozen}
                  aria-label={nl.dagen.lang[dag - 1]}
                  onClick={() => wisselDag(rij, dag)}
                  className={`size-11 rounded-xl text-sm font-semibold ${
                    gekozen ? "bg-primair text-op-primair" : "bg-kaart text-tekst-zacht"
                  }`}
                >
                  {nl.dagen.klein[dag - 1]}
                </button>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <KleinVeld
              label={nl.toeslagen.van}
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              placeholder="00:00"
              value={rij.van}
              onChange={(e) => pas(rij.id, { van: formatteerTijdInvoer(e.target.value) })}
              onBlur={(e) => pas(rij.id, { van: maakTijdCompleet(e.target.value) })}
            />
            <KleinVeld
              label={nl.toeslagen.tot}
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              placeholder="00:00"
              value={rij.tot}
              onChange={(e) => pas(rij.id, { tot: formatteerTijdInvoer(e.target.value) })}
              onBlur={(e) => pas(rij.id, { tot: maakTijdCompleet(e.target.value) })}
            />
            <KleinVeld
              label={nl.toeslagen.percentage}
              inputMode="decimal"
              autoComplete="off"
              maxLength={6}
              placeholder="100"
              value={rij.percentage}
              onChange={(e) => pas(rij.id, { percentage: e.target.value })}
            />
          </div>
        </fieldset>
      ))}
      <button type="button" className={knopTweede} onClick={() => onWijzig([...rijen, legeRegelInvoer()])}>
        <IconPlus width={20} height={20} />
        {nl.toeslagen.regelToevoegen}
      </button>
      <button type="button" className={knopTekst} onClick={() => onWijzig(standaardInvoer())}>
        {nl.toeslagen.standaardLaden}
      </button>
    </div>
  );
}
