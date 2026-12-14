"use client";

import { useEffect, useState } from "react";
import { invoerStijl, knopTekst, knopTweede, Schakelaar } from "@/components/Formulier";
import { IconPlus } from "@/components/Iconen";
import { Kaart } from "@/components/Onderdelen";
import { nl } from "@/lib/i18n/nl";

// vlag: een extra aan/uit per code, zoals "remise" bij locatiecodes.
export type CodeRegel = { code: string; tekst: string; vlag?: boolean };

// Lijst met codes en een eigen omschrijving. Wijzigingen worden direct bewaard.
export function CodeLijst({
  laden,
  bewaren,
  verwijderen,
  tekstLabel,
  tekstVoorbeeld,
  codeVoorbeeld,
  vlagLabel,
}: {
  laden: () => Promise<CodeRegel[]>;
  bewaren: (regel: CodeRegel) => Promise<void>;
  verwijderen: (code: string) => Promise<void>;
  tekstLabel: string;
  tekstVoorbeeld: string;
  codeVoorbeeld: string;
  vlagLabel?: string;
}) {
  const [regels, setRegels] = useState<CodeRegel[] | null>(null);
  const [nieuweCode, setNieuweCode] = useState("");
  const [nieuweTekst, setNieuweTekst] = useState("");
  const [fout, setFout] = useState("");

  useEffect(() => {
    laden()
      .then(setRegels)
      .catch(() => setFout(nl.algemeen.opslagFout));
    // `laden` is per scherm een vaste functie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (regels === null) return fout ? <p role="alert">{fout}</p> : null;

  const wijzig = (code: string, deel: Partial<CodeRegel>) => {
    const huidig = regels.find((r) => r.code === code);
    if (!huidig) return;
    const nieuw = { ...huidig, ...deel };
    setRegels(regels.map((r) => (r.code === code ? nieuw : r)));
    bewaren(nieuw).catch(() => setFout(nl.algemeen.opslagFout));
  };

  const voegToe = async () => {
    const code = nieuweCode.trim().toUpperCase();
    setFout("");
    if (!code) return setFout(nl.codes.foutLeeg);
    if (regels.some((r) => r.code === code)) return setFout(nl.codes.foutDubbel);
    try {
      const regel = { code, tekst: nieuweTekst.trim() };
      await bewaren(regel);
      setRegels([...regels, regel].sort((a, b) => a.code.localeCompare(b.code)));
      setNieuweCode("");
      setNieuweTekst("");
    } catch {
      setFout(nl.algemeen.opslagFout);
    }
  };

  const haalWeg = async (code: string) => {
    try {
      await verwijderen(code);
      setRegels(regels.filter((r) => r.code !== code));
    } catch {
      setFout(nl.algemeen.opslagFout);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {regels.length === 0 ? (
        <Kaart className="py-8 text-center text-tekst-zacht">{nl.codes.leeg}</Kaart>
      ) : (
        <ul className="flex flex-col gap-2">
          {regels.map((regel) => (
            <li key={regel.code} className="rounded-2xl border border-rand bg-kaart p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{regel.code}</span>
                <button
                  type="button"
                  className={`${knopTekst} text-sm`}
                  aria-label={nl.codes.verwijderCode(regel.code)}
                  onClick={() => haalWeg(regel.code)}
                >
                  {nl.algemeen.verwijderen}
                </button>
              </div>
              <input
                className={`${invoerStijl} !text-[min(1rem,17px)]`}
                aria-label={`${tekstLabel} ${regel.code}`}
                placeholder={tekstVoorbeeld}
                value={regel.tekst}
                onChange={(e) => wijzig(regel.code, { tekst: e.target.value })}
              />
              {vlagLabel && (
                <div className="mt-1">
                  <Schakelaar label={vlagLabel} aan={Boolean(regel.vlag)} onWijzig={(aan) => wijzig(regel.code, { vlag: aan })} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Kaart>
        <div className="flex flex-col gap-3">
          <label className="block">
            <span className="mb-1 block font-semibold">{nl.codes.code}</span>
            <input
              className={invoerStijl}
              placeholder={codeVoorbeeld}
              autoCapitalize="characters"
              autoComplete="off"
              value={nieuweCode}
              onChange={(e) => setNieuweCode(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold">{tekstLabel}</span>
            <input
              className={invoerStijl}
              placeholder={tekstVoorbeeld}
              autoComplete="off"
              value={nieuweTekst}
              onChange={(e) => setNieuweTekst(e.target.value)}
            />
          </label>
          {fout && (
            <p role="alert" className="text-sm text-waarschuwing">
              {fout}
            </p>
          )}
          <button type="button" className={knopTweede} onClick={voegToe}>
            <IconPlus width={20} height={20} />
            {nl.algemeen.toevoegen}
          </button>
        </div>
      </Kaart>
    </div>
  );
}
