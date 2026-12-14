import type { ScanBlok, ScanResultaat } from "./schema";

// Voor de demo-modus: de echte roosters van 11, 12 en 13 november 2026, overgenomen
// uit de screenshots. Dienen ook als verwachte uitkomst van de echte scanner.

type RitRegel = [lijn: string, van: string, vanHalte: string, tot: string, totHalte: string];

const VERBINDING = "Verbindingsrit";

function wagen(lijn: string, dwn: string, van: string, tot: string, ritten: RitRegel[], aanmelden = false): ScanBlok {
  return {
    soort: "wagendienst",
    lijn,
    dwn,
    aanmelden,
    gwn: null,
    extraCode: null,
    van,
    tot,
    ritten: ritten.map(([ritLijn, ritVan, vanHalte, ritTot, totHalte]) => ({ lijn: ritLijn, van: ritVan, vanHalte, tot: ritTot, totHalte })),
  };
}

type OverigeSoort = Exclude<ScanBlok["soort"], "wagendienst">;

function deel(
  soort: OverigeSoort,
  van: string,
  tot: string,
  locatie: string,
  extra: { positie?: "voor_dienst" | "na_dienst"; opmerking?: string } = {},
): ScanBlok {
  return { soort, van, tot, locatie, positie: extra.positie ?? null, opmerking: extra.opmerking ?? null };
}

const WO_11: ScanResultaat = {
  datum: "2026-11-11",
  dienstnummer: "007D/019",
  van: "07:33",
  tot: "16:44",
  bgtVan: "07:33",
  bgtTot: "16:44",
  opkomstlocatie: "RL",
  eindlocatie: "FLP",
  dienstlengte: "8:31",
  blokken: [
    wagen(
      "7",
      "8",
      "07:43",
      "11:40",
      [
        ["Uitruk", "07:43", "RL", "07:53", "FPL"],
        ["7", "07:53", "FPL", "08:08", "FLP"],
        [VERBINDING, "08:08", "FLP", "08:10", "FLP"],
        ["7", "08:16", "FLP", "09:01", "SLP"],
        ["7", "09:04", "SLP", "09:52", "FLP"],
        [VERBINDING, "09:52", "FLP", "09:54", "FLP"],
        ["7", "10:00", "FLP", "10:47", "SLP"],
        ["7", "10:50", "SLP", "11:38", "FLP"],
        [VERBINDING, "11:38", "FLP", "11:40", "FLP"],
      ],
      true,
    ),
    deel("onbetaalde_pauze", "11:45", "12:25", "FLP"),
    deel("betaalde_pauze", "12:25", "12:46", "FLP"),
    deel("aanlooptijd", "12:46", "12:48", "FLP"),
    wagen("7", "4", "12:48", "14:29", [
      ["7", "12:48", "FLP", "13:36", "SLP"],
      ["7", "13:39", "SLP", "14:27", "FLP"],
      [VERBINDING, "14:27", "FLP", "14:29", "FLP"],
    ]),
    deel("overstaptijd", "14:34", "14:58", "FLP"),
    deel("aanlooptijd", "14:58", "15:00", "FLP"),
    wagen("7", "6", "15:00", "16:41", [
      ["7", "15:00", "FLP", "15:48", "SLP"],
      ["7", "15:51", "SLP", "16:39", "FLP"],
      [VERBINDING, "16:39", "FLP", "16:41", "FLP"],
    ]),
    deel("loopafrekentijd", "16:44", "16:55", "FLP", { positie: "na_dienst" }),
  ],
  waarschuwingen: [],
};

const DO_12: ScanResultaat = {
  datum: "2026-11-12",
  dienstnummer: "0506/008",
  van: "14:37",
  tot: "21:47",
  bgtVan: "14:37",
  bgtTot: "21:47",
  opkomstlocatie: "AVS",
  eindlocatie: "AVS",
  dienstlengte: "7:10",
  blokken: [
    deel("loopafrekentijd", "14:26", "14:37", "AVS", { positie: "voor_dienst" }),
    deel("aanlooptijd", "14:37", "14:39", "AVS", { opmerking: "Aanmelden" }),
    wagen("5", "5", "14:39", "17:32", [
      ["5", "14:39", "AVS", "15:20", "VHS"],
      ["5", "15:22", "VHS", "16:02", "AVS"],
      ["5", "16:08", "AVS", "16:49", "VHS"],
      ["5", "16:51", "VHS", "17:32", "AVS"],
    ]),
    deel("betaalde_pauze", "17:36", "18:48", "AVS"),
    deel("aanlooptijd", "18:48", "18:50", "AVS"),
    wagen("5", "3", "18:50", "21:40", [
      ["5", "18:50", "AVS", "19:28", "VHS"],
      ["5", "19:31", "VHS", "20:09", "AVS"],
      ["5", "20:19", "AVS", "20:56", "VHS"],
      ["5", "21:03", "VHS", "21:40", "AVS"],
    ]),
  ],
  waarschuwingen: [],
};

const VR_13: ScanResultaat = {
  datum: "2026-11-13",
  dienstnummer: "013D/006",
  van: "15:07",
  tot: "23:28",
  bgtVan: "15:07",
  bgtTot: "23:28",
  opkomstlocatie: "LZP",
  eindlocatie: "LZP",
  dienstlengte: "8:21",
  blokken: [
    deel("loopafrekentijd", "14:56", "15:07", "LZP", { positie: "voor_dienst" }),
    deel("aanlooptijd", "15:07", "15:09", "LZP", { opmerking: "Aanmelden" }),
    // Ingeklapt eindigt deze wagendienst om 19:10, de laatste rit om 19:08.
    wagen("13", "5", "15:09", "19:10", [
      ["13", "15:09", "LZP", "15:45", "ZLS"],
      [VERBINDING, "15:45", "ZLS", "15:47", "ZLS"],
      ["13", "15:49", "ZLS", "16:25", "LZP"],
      [VERBINDING, "16:25", "LZP", "16:26", "LZP"],
      ["13", "16:30", "LZP", "17:06", "ZLS"],
      [VERBINDING, "17:06", "ZLS", "17:08", "ZLS"],
      ["13", "17:10", "ZLS", "17:46", "LZP"],
      [VERBINDING, "17:46", "LZP", "17:47", "LZP"],
      ["13", "17:54", "LZP", "18:30", "ZLS"],
      [VERBINDING, "18:30", "ZLS", "18:32", "ZLS"],
      ["13", "18:33", "ZLS", "19:07", "LZP"],
      [VERBINDING, "19:07", "LZP", "19:08", "LZP"],
    ]),
    deel("betaalde_pauze", "19:10", "19:43", "LZP"),
    deel("aanlooptijd", "19:43", "19:45", "LZP"),
    wagen("13", "6", "19:45", "23:23", [
      ["13", "19:45", "LZP", "20:17", "ZLS"],
      [VERBINDING, "20:17", "ZLS", "20:19", "ZLS"],
      ["13", "20:20", "ZLS", "20:54", "LZP"],
      [VERBINDING, "20:54", "LZP", "20:55", "LZP"],
      ["13", "21:00", "LZP", "21:32", "ZLS"],
      [VERBINDING, "21:32", "ZLS", "21:34", "ZLS"],
      ["13", "21:35", "ZLS", "22:08", "LZP"],
      [VERBINDING, "22:08", "LZP", "22:09", "LZP"],
      ["13", "22:15", "LZP", "22:45", "ZLS"],
      [VERBINDING, "22:45", "ZLS", "22:47", "ZLS"],
      ["13", "22:49", "ZLS", "23:22", "LZP"],
      [VERBINDING, "23:22", "LZP", "23:23", "LZP"],
    ]),
  ],
  waarschuwingen: [],
};

export const DEMO_VOORBEELDEN = [
  { label: "wo 11 nov", resultaat: WO_11 },
  { label: "do 12 nov", resultaat: DO_12 },
  { label: "vr 13 nov", resultaat: VR_13 },
];
