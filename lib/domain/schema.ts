import { z } from "zod";

// Alle gegevens van de app, met controles. De TypeScript-types komen hieruit.
// Tijden zijn altijd minuten sinds middernacht (0 t/m 1440), met een aparte datum.

const minuten = z.number().int().min(0).max(1440);
const datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const heleCenten = (waarde: number) => Math.abs(waarde * 100 - Math.round(waarde * 100)) < 1e-6;

export const uurloonSchema = z.number().positive().max(999).refine(heleCenten);
export const themaSchema = z.enum(["systeem", "licht", "donker"]);

// Reiskostenvergoeding per gewerkte dag: afstand x 2 x bedrag per km, met een maximum per dag.
const breedte = z.number().min(-90).max(90);
const lengte = z.number().min(-180).max(180);

export const reiskostenSchema = z.object({
  buitenAmsterdam: z.boolean(),
  afstandKm: z.number().min(0).max(500), // enkele reis; alleen als er (nog) geen adres is
  centPerKm: z.number().int().min(0).max(1000),
  maxCentPerDag: z.number().int().min(0).max(100_000),
  adres: z.string().trim().optional(), // je huisadres, zoals gevonden bij PDOK
  lat: breedte.optional(),
  lon: lengte.optional(),
});
export type Reiskosten = z.infer<typeof reiskostenSchema>;

export const gebruikerSchema = z.object({
  id: z.string().min(1),
  naam: z.string().trim().min(1),
  beroep: z.string().trim().min(1),
  uurloon: uurloonSchema,
  thema: themaSchema,
  loopafrekentijdMeetellen: z.boolean(),
  premiumOntgrendeld: z.boolean(), // niet meer in gebruik; blijft voor oude back-ups
  reiskosten: reiskostenSchema.optional(),
});
export type Gebruiker = z.infer<typeof gebruikerSchema>;

export const toeslagregelSchema = z
  .object({
    id: z.string().min(1),
    dagen: z.array(z.number().int().min(1).max(7)).min(1), // 1 = maandag, 7 = zondag
    vanMin: minuten,
    totMin: minuten,
    percentage: z.number().positive().max(1000), // 100 = gewoon uurloon
  })
  .refine((regel) => regel.totMin > regel.vanMin);
export type Toeslagregel = z.infer<typeof toeslagregelSchema>;

export const feestdagSchema = z.object({
  id: z.string().min(1),
  datum,
  percentage: z.number().positive().max(1000), // geldt voor de hele dag
});
export type Feestdag = z.infer<typeof feestdagSchema>;

export const locatiecodeSchema = z.object({
  code: z.string().trim().min(1),
  naam: z.string().trim().optional(),
  remise: z.boolean().optional(), // hier rijd je uit of begin je
  adres: z.string().trim().optional(), // voor de reiskosten
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
});
export type Locatiecode = z.infer<typeof locatiecodeSchema>;

export const extraCodeSchema = z.object({
  code: z.string().trim().min(1),
  omschrijving: z.string().trim().optional(),
});
export type ExtraCode = z.infer<typeof extraCodeSchema>;

// Het uurloon en de toeslagen die voor een dienst zijn gebruikt.
// Zo veranderen oude diensten niet vanzelf als je je uurloon wijzigt.
export const tariefSchema = z.object({
  uurloon: uurloonSchema,
  regels: z.array(toeslagregelSchema),
  feestdagen: z.array(feestdagSchema),
});
export type Tarief = z.infer<typeof tariefSchema>;

export const dienstSchema = z.object({
  id: z.string().min(1),
  datum,
  dienstnummer: z.string().trim().min(1),
  vanMin: minuten,
  totMin: minuten, // kleiner dan vanMin als de dienst over middernacht gaat
  opkomstlocatie: z.string().trim(),
  eindlocatie: z.string().trim(),
  dienstlengteMin: z.number().int().min(0),
  bgtVanMin: minuten.optional(), // alleen om te waarschuwen; de app rekent met Van en Tot
  bgtTotMin: minuten.optional(),
  bron: z.enum(["scan", "handmatig"]),
  aangemaaktOp: z.string().min(1),
  tarief: tariefSchema,
});
export type Dienst = z.infer<typeof dienstSchema>;

export const blokSoortSchema = z.enum([
  "wagendienst",
  "betaalde_pauze",
  "onbetaalde_pauze",
  "aanlooptijd",
  "overstaptijd",
  "loopafrekentijd",
  "overig",
]);
export type BlokSoort = z.infer<typeof blokSoortSchema>;

export const blokSchema = z.object({
  id: z.string().min(1),
  dienstId: z.string().min(1),
  soort: blokSoortSchema,
  vanMin: minuten,
  totMin: minuten,
  locatie: z.string().trim().optional(),
  positie: z.enum(["voor_dienst", "na_dienst"]).optional(),
  opmerking: z.string().trim().optional(),
});
export type Blok = z.infer<typeof blokSchema>;

export const ritSchema = z.object({
  lijn: z.string().trim().min(1), // kan ook 'Uitruk' of 'Verbindingsrit' zijn
  vanMin: minuten,
  vanHalte: z.string().trim(),
  totMin: minuten,
  totHalte: z.string().trim(),
});
export type Rit = z.infer<typeof ritSchema>;

export const wagendienstSchema = z.object({
  blokId: z.string().min(1),
  lijn: z.string().trim().min(1),
  dwn: z.string().trim().min(1),
  aanmelden: z.boolean(),
  gwn: z.string().trim().optional(),
  gwnIngevuldOp: z.string().optional(),
  extraCode: z.string().trim().optional(),
  ritten: z.array(ritSchema),
});
export type Wagendienst = z.infer<typeof wagendienstSchema>;

// Een dienst met alles wat erbij hoort, in tijdsvolgorde.
export type BlokCompleet = Blok & { wagendienst?: Wagendienst };
export type DienstCompleet = { dienst: Dienst; blokken: BlokCompleet[] };

// Onveranderlijk logboek: regels worden alleen toegevoegd.
// Elke regel bewaart ook de dienst en wagendienst van dat moment,
// zodat hij leesbaar blijft als de dienst later wordt aangepast of verwijderd.
export const gwnSchema = z.string().regex(/^\d+$/);

export const gwnWijzigingSchema = z.object({
  id: z.string().min(1),
  blokId: z.string().min(1),
  volgnummer: z.number().int().positive(), // 1 = eerste invoer bij deze wagendienst
  oudGwn: gwnSchema.optional(),
  nieuwGwn: gwnSchema,
  tijdstip: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/),
  datum,
  dienstnummer: z.string().min(1),
  lijn: z.string().min(1),
  dwn: z.string().min(1),
  vanMin: minuten,
  totMin: minuten,
});
export type GwnWijziging = z.infer<typeof gwnWijzigingSchema>;
