import { z } from "zod";
import {
  blokSchema,
  dienstSchema,
  extraCodeSchema,
  feestdagSchema,
  gebruikerSchema,
  gwnWijzigingSchema,
  locatiecodeSchema,
  toeslagregelSchema,
  wagendienstSchema,
} from "@/lib/domain/schema";
import { controleerToeslagen } from "@/lib/domain/toeslagen";

// Het back-upbestand: alles uit de opslag op het toestel, met controles bij het inlezen.

export const BACKUP_VERSIE = 1;
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

const gegevensSchema = z.object({
  gebruiker: gebruikerSchema,
  toeslagregels: z.array(toeslagregelSchema),
  feestdagen: z.array(feestdagSchema),
  locatiecodes: z.array(locatiecodeSchema),
  extraCodes: z.array(extraCodeSchema),
  diensten: z.array(dienstSchema),
  blokken: z.array(blokSchema),
  wagendiensten: z.array(wagendienstSchema),
  gwnWijzigingen: z.array(gwnWijzigingSchema),
});

export const backupSchema = z.object({
  app: z.literal("Omloop"),
  versie: z.number().int().positive(),
  gemaaktOp: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/),
  gegevens: gegevensSchema,
});
export type Backup = z.infer<typeof backupSchema>;
export type BackupGegevens = z.infer<typeof gegevensSchema>;

export type BackupFout = "geen_omloop" | "nieuwere_versie" | "beschadigd";
export type GelezenBackup = { ok: true; backup: Backup } | { ok: false; fout: BackupFout };

const uniek = (lijst: string[]) => new Set(lijst).size === lijst.length;

// Klopt het bestand ook onderling? Elke regel moet bij iets bestaands horen.
function isSamenhangend(g: BackupGegevens): boolean {
  if (controleerToeslagen(g.toeslagregels).length > 0) return false;

  const dienstIds = g.diensten.map((d) => d.id);
  const blokIds = g.blokken.map((b) => b.id);
  if (
    !uniek(dienstIds) ||
    !uniek(blokIds) ||
    !uniek(g.wagendiensten.map((w) => w.blokId)) ||
    !uniek(g.gwnWijzigingen.map((w) => w.id))
  ) {
    return false;
  }

  const diensten = new Set(dienstIds);
  const wagenBlokken = new Set(g.blokken.filter((b) => b.soort === "wagendienst").map((b) => b.id));
  return g.blokken.every((b) => diensten.has(b.dienstId)) && g.wagendiensten.every((w) => wagenBlokken.has(w.blokId));
}

export function leesBackup(tekst: string): GelezenBackup {
  let ruw: unknown;
  try {
    ruw = JSON.parse(tekst);
  } catch {
    return { ok: false, fout: "geen_omloop" };
  }

  const kop = z.object({ app: z.literal("Omloop"), versie: z.number() }).safeParse(ruw);
  if (!kop.success) return { ok: false, fout: "geen_omloop" };
  if (kop.data.versie > BACKUP_VERSIE) return { ok: false, fout: "nieuwere_versie" };

  const backup = backupSchema.safeParse(ruw);
  if (!backup.success || !isSamenhangend(backup.data.gegevens)) return { ok: false, fout: "beschadigd" };
  return { ok: true, backup: backup.data };
}
