import Dexie from "dexie";
import { z } from "zod";
import { sorteerBlokken } from "@/lib/domain/berekening";
import { maakId } from "@/lib/domain/id";
import { maakLogboek, opInvulVolgorde, type LogboekRegel } from "@/lib/domain/logboek";
import { tijdstipAmsterdam } from "@/lib/domain/periode";
import {
  blokSchema,
  dienstSchema,
  gwnSchema,
  gwnWijzigingSchema,
  wagendienstSchema,
  extraCodeSchema,
  feestdagSchema,
  gebruikerSchema,
  locatiecodeSchema,
  toeslagregelSchema,
  uurloonSchema,
  type BlokCompleet,
  type Dienst,
  type DienstCompleet,
  type ExtraCode,
  type Feestdag,
  type Gebruiker,
  type GwnWijziging,
  type Locatiecode,
  type Tarief,
  type Toeslagregel,
} from "@/lib/domain/schema";
import { maakStandaardLocatiecodes } from "@/lib/domain/standaard";
import { controleerToeslagen } from "@/lib/domain/toeslagen";
import { BACKUP_VERSIE, backupSchema, type Backup } from "./backup";
import { OmloopDatabase } from "./database";

// De repository is de enige toegang tot de opgeslagen gegevens. Als er later
// cloudopslag komt, hoeft alleen dit bestand te veranderen, niet de schermen.

const GEBRUIKER_ID = "ik";

export type WelkomInvoer = Pick<Gebruiker, "naam" | "beroep" | "uurloon" | "thema" | "reiskosten"> & {
  regels: Toeslagregel[];
};

export type TariefWijziging = {
  uurloon?: number;
  regels?: Toeslagregel[];
  feestdagen?: Feestdag[];
};

export type GebruikerWijziging = Partial<
  Pick<Gebruiker, "naam" | "beroep" | "thema" | "loopafrekentijdMeetellen" | "reiskosten">
>;

export interface Opslag {
  haalGebruiker(): Promise<Gebruiker | undefined>;
  rondWelkomAf(invoer: WelkomInvoer): Promise<void>;
  werkGebruikerBij(wijziging: GebruikerWijziging): Promise<void>;
  haalToeslagregels(): Promise<Toeslagregel[]>;
  haalFeestdagen(): Promise<Feestdag[]>;
  haalTarief(): Promise<Tarief | undefined>;
  // herberekenen = true: ook alle bestaande diensten krijgen het nieuwe tarief.
  bewaarTarief(wijziging: TariefWijziging, herberekenen: boolean): Promise<void>;
  aantalDiensten(): Promise<number>;
  haalDienst(id: string): Promise<DienstCompleet | undefined>;
  haalAlleDiensten(): Promise<DienstCompleet[]>;
  dienstOpDatum(datum: string): Promise<Dienst | undefined>;
  // vervangtId: een andere dienst die hiermee wegvalt. Ingevulde gwn's blijven behouden.
  bewaarDienst(compleet: DienstCompleet, vervangtId?: string): Promise<void>;
  verwijderDienst(id: string): Promise<void>;
  // Zet het gwn bij een wagendienst en voegt een regel toe aan het logboek.
  bewaarGwn(blokId: string, gwn: string): Promise<void>;
  haalLogboek(): Promise<LogboekRegel[]>;
  haalLocatiecodes(): Promise<Locatiecode[]>;
  bewaarLocatiecode(code: Locatiecode): Promise<void>;
  verwijderLocatiecode(code: string): Promise<void>;
  haalExtraCodes(): Promise<ExtraCode[]>;
  bewaarExtraCode(code: ExtraCode): Promise<void>;
  verwijderExtraCode(code: string): Promise<void>;
  haalBackup(): Promise<Backup>;
  // Vervangt alles door de back-up, behalve het gwn-logboek: dat wordt alleen aangevuld.
  zetBackupTerug(backup: Backup): Promise<TerugzetUitkomst>;
}

export type TerugzetUitkomst = {
  diensten: number;
  logboekToegevoegd: number;
  logboekAfwijkend: number; // regels die al bestonden met andere inhoud; die zijn niet overgenomen
};

function controleerRegels(regels: Toeslagregel[]): Toeslagregel[] {
  const gelezen = z.array(toeslagregelSchema).parse(regels);
  const fouten = controleerToeslagen(gelezen);
  if (fouten.length > 0) throw new Error(fouten.join(" "));
  return gelezen;
}

function opNaam<T extends { code: string }>(lijst: T[]): T[] {
  return lijst.sort((a, b) => a.code.localeCompare(b.code));
}

export class DexieOpslag implements Opslag {
  // Alle diensten met hun blokken worden maar één keer ingelezen en daarna hergebruikt door elk scherm
  // (Home, Kalender, Verdiensten, Overzicht...). Bij elke wijziging in de opslag (ook uit een ander
  // tabblad) wordt dit weggegooid en de volgende keer opnieuw gelezen, dus je ziet nooit oude gegevens.
  private alleDiensten?: Promise<DienstCompleet[]>;

  constructor(private readonly db: OmloopDatabase) {
    if (typeof window !== "undefined") Dexie.on("storagemutated", () => this.wisCache());
  }

  wisCache() {
    this.alleDiensten = undefined;
  }

  haalGebruiker() {
    return this.db.gebruiker.get(GEBRUIKER_ID);
  }

  async rondWelkomAf(invoer: WelkomInvoer) {
    const gebruiker = gebruikerSchema.parse({
      id: GEBRUIKER_ID,
      naam: invoer.naam,
      beroep: invoer.beroep,
      uurloon: invoer.uurloon,
      thema: invoer.thema,
      loopafrekentijdMeetellen: false,
      premiumOntgrendeld: false,
      reiskosten: invoer.reiskosten,
    });
    const regels = controleerRegels(invoer.regels);

    await this.db.transaction(
      "rw",
      [this.db.gebruiker, this.db.toeslagregels, this.db.locatiecodes],
      async () => {
        await this.db.gebruiker.put(gebruiker);
        await this.db.toeslagregels.clear();
        await this.db.toeslagregels.bulkPut(regels);
        await this.db.locatiecodes.bulkPut(maakStandaardLocatiecodes());
      },
    );
  }

  async werkGebruikerBij(wijziging: GebruikerWijziging) {
    const huidig = await this.haalGebruiker();
    if (!huidig) return;
    await this.db.gebruiker.put(gebruikerSchema.parse({ ...huidig, ...wijziging }));
  }

  async haalToeslagregels() {
    const regels = await this.db.toeslagregels.toArray();
    return regels.sort((a, b) => a.dagen[0] - b.dagen[0] || a.vanMin - b.vanMin);
  }

  haalFeestdagen() {
    return this.db.feestdagen.orderBy("datum").toArray();
  }

  async haalTarief(): Promise<Tarief | undefined> {
    const gebruiker = await this.haalGebruiker();
    if (!gebruiker) return undefined;
    return {
      uurloon: gebruiker.uurloon,
      regels: await this.haalToeslagregels(),
      feestdagen: await this.haalFeestdagen(),
    };
  }

  async bewaarTarief(wijziging: TariefWijziging, herberekenen: boolean) {
    const { db } = this;
    const uurloon = wijziging.uurloon === undefined ? undefined : uurloonSchema.parse(wijziging.uurloon);
    const regels = wijziging.regels && controleerRegels(wijziging.regels);
    const feestdagen = wijziging.feestdagen && z.array(feestdagSchema).parse(wijziging.feestdagen);

    await db.transaction("rw", [db.gebruiker, db.toeslagregels, db.feestdagen, db.diensten], async () => {
      if (uurloon !== undefined) await db.gebruiker.update(GEBRUIKER_ID, { uurloon });
      if (regels) {
        await db.toeslagregels.clear();
        await db.toeslagregels.bulkPut(regels);
      }
      if (feestdagen) {
        await db.feestdagen.clear();
        await db.feestdagen.bulkPut(feestdagen);
      }
      if (herberekenen) {
        const tarief = await this.haalTarief();
        if (tarief) await db.diensten.toCollection().modify({ tarief });
      }
    });
  }

  aantalDiensten() {
    return this.db.diensten.count();
  }

  private async metBlokken(diensten: Dienst[]): Promise<DienstCompleet[]> {
    const blokken = await this.db.blokken
      .where("dienstId")
      .anyOf(diensten.map((d) => d.id))
      .toArray();
    const wagens = await this.db.wagendiensten.bulkGet(blokken.map((b) => b.id));
    // Per dienst groeperen in één ronde (sneller dan voor elke dienst alle blokken af te lopen).
    const perDienst = new Map<string, BlokCompleet[]>();
    blokken.forEach((blok, i) => {
      const lijst = perDienst.get(blok.dienstId);
      const compleet: BlokCompleet = { ...blok, wagendienst: wagens[i] };
      if (lijst) lijst.push(compleet);
      else perDienst.set(blok.dienstId, [compleet]);
    });
    return diensten.map((dienst) => ({ dienst, blokken: sorteerBlokken(perDienst.get(dienst.id) ?? [], dienst) }));
  }

  async haalDienst(id: string) {
    const dienst = await this.db.diensten.get(id);
    return dienst && (await this.metBlokken([dienst]))[0];
  }

  // Alles in één leestransactie (een consistent beeld) en per tabel in één keer ophalen: dat is voor
  // IndexedDB veel sneller dan duizenden losse opzoekingen, vooral als er veel diensten zijn.
  private leesAlles(): Promise<DienstCompleet[]> {
    const { db } = this;
    return db.transaction("r", [db.diensten, db.blokken, db.wagendiensten], async () => {
      const [diensten, blokken, wagens] = await Promise.all([
        db.diensten.orderBy("datum").toArray(),
        db.blokken.toArray(),
        db.wagendiensten.toArray(),
      ]);
      const wagenPerBlok = new Map(wagens.map((w) => [w.blokId, w]));
      const perDienst = new Map<string, BlokCompleet[]>();
      for (const blok of blokken) {
        const compleet: BlokCompleet = { ...blok, wagendienst: wagenPerBlok.get(blok.id) };
        const lijst = perDienst.get(blok.dienstId);
        if (lijst) lijst.push(compleet);
        else perDienst.set(blok.dienstId, [compleet]);
      }
      return diensten.map((dienst) => ({ dienst, blokken: sorteerBlokken(perDienst.get(dienst.id) ?? [], dienst) }));
    });
  }

  haalAlleDiensten() {
    if (!this.alleDiensten) {
      const laden = this.leesAlles();
      this.alleDiensten = laden;
      // Mislukt het lezen, dan niet onthouden: de volgende keer opnieuw proberen.
      laden.catch(() => {
        if (this.alleDiensten === laden) this.alleDiensten = undefined;
      });
    }
    return this.alleDiensten;
  }

  dienstOpDatum(datum: string) {
    return this.db.diensten.where("datum").equals(datum).first();
  }

  async bewaarDienst({ dienst, blokken }: DienstCompleet, vervangtId?: string) {
    const { db } = this;
    const nieuweDienst = dienstSchema.parse(dienst);
    const oudeIds = vervangtId ? [dienst.id, vervangtId] : [dienst.id];

    await db.transaction("rw", [db.diensten, db.blokken, db.wagendiensten], async () => {
      const oudeBlokken = await db.blokken.where("dienstId").anyOf(oudeIds).toArray();
      const oudeBlokIds = oudeBlokken.map((b) => b.id);
      const oudeWagens = (await db.wagendiensten.bulkGet(oudeBlokIds)).filter((w) => w !== undefined);

      // Eerst op hetzelfde blok koppelen, daarna op gelijke lijn en dwn.
      const vrij = new Map(oudeWagens.map((w) => [w.blokId, w]));
      const koppeling = new Map<string, (typeof oudeWagens)[number]>();
      for (const { id } of blokken) {
        const oud = vrij.get(id);
        if (oud) {
          koppeling.set(id, oud);
          vrij.delete(id);
        }
      }
      for (const blok of blokken) {
        if (!blok.wagendienst || koppeling.has(blok.id)) continue;
        const oud = [...vrij.values()].find((w) => w.lijn === blok.wagendienst?.lijn && w.dwn === blok.wagendienst?.dwn);
        if (oud) {
          koppeling.set(blok.id, oud);
          vrij.delete(oud.blokId);
        }
      }

      await db.blokken.bulkDelete(oudeBlokIds);
      await db.wagendiensten.bulkDelete(oudeBlokIds);
      if (vervangtId && vervangtId !== dienst.id) await db.diensten.delete(vervangtId);

      await db.diensten.put(nieuweDienst);
      for (const { wagendienst, ...blok } of blokken) {
        const oud = koppeling.get(blok.id);
        // Een gekoppeld blok houdt zijn oude nummer, zodat het gwn-logboek erbij blijft horen.
        const blokId = oud?.blokId ?? blok.id;
        await db.blokken.put(blokSchema.parse({ ...blok, id: blokId, dienstId: dienst.id }));
        if (wagendienst) {
          await db.wagendiensten.put(
            wagendienstSchema.parse({
              ...wagendienst,
              blokId,
              gwn: wagendienst.gwn ?? oud?.gwn,
              gwnIngevuldOp: wagendienst.gwnIngevuldOp ?? oud?.gwnIngevuldOp,
            }),
          );
        }
      }
    });
  }

  async bewaarGwn(blokId: string, gwn: string) {
    const { db } = this;
    const nieuwGwn = gwnSchema.parse(gwn);
    const tijdstip = tijdstipAmsterdam();

    await db.transaction("rw", [db.wagendiensten, db.blokken, db.diensten, db.gwnWijzigingen], async () => {
      const wagen = await db.wagendiensten.get(blokId);
      const blok = await db.blokken.get(blokId);
      const dienst = blok && (await db.diensten.get(blok.dienstId));
      if (!wagen || !blok || !dienst) throw new Error("Wagendienst niet gevonden.");
      if (wagen.gwn === nieuwGwn) return;

      const eerder = await db.gwnWijzigingen.where("blokId").equals(blokId).count();
      await db.gwnWijzigingen.add(
        gwnWijzigingSchema.parse({
          id: maakId(),
          blokId,
          volgnummer: eerder + 1,
          oudGwn: wagen.gwn,
          nieuwGwn,
          tijdstip,
          datum: dienst.datum,
          dienstnummer: dienst.dienstnummer,
          lijn: wagen.lijn,
          dwn: wagen.dwn,
          vanMin: blok.vanMin,
          totMin: blok.totMin,
        }),
      );
      await db.wagendiensten.update(blokId, { gwn: nieuwGwn, gwnIngevuldOp: tijdstip });
    });
  }

  async haalLogboek() {
    const [wijzigingen, blokIds] = await Promise.all([
      this.db.gwnWijzigingen.toArray(),
      this.db.blokken.toCollection().primaryKeys(),
    ]);
    return maakLogboek(wijzigingen, new Set(blokIds));
  }

  // Het gwn-logboek blijft met opzet staan: dat wordt nooit verwijderd.
  async verwijderDienst(id: string) {
    const { db } = this;
    await db.transaction("rw", [db.diensten, db.blokken, db.wagendiensten], async () => {
      const blokIds = (await db.blokken.where("dienstId").equals(id).toArray()).map((b) => b.id);
      await db.wagendiensten.bulkDelete(blokIds);
      await db.blokken.bulkDelete(blokIds);
      await db.diensten.delete(id);
    });
  }

  async haalLocatiecodes() {
    return opNaam(await this.db.locatiecodes.toArray());
  }

  async bewaarLocatiecode(code: Locatiecode) {
    await this.db.locatiecodes.put(locatiecodeSchema.parse(code));
  }

  async verwijderLocatiecode(code: string) {
    await this.db.locatiecodes.delete(code);
  }

  async haalExtraCodes() {
    return opNaam(await this.db.extraCodes.toArray());
  }

  async bewaarExtraCode(code: ExtraCode) {
    await this.db.extraCodes.put(extraCodeSchema.parse(code));
  }

  async verwijderExtraCode(code: string) {
    await this.db.extraCodes.delete(code);
  }

  async haalBackup() {
    const { db } = this;
    const tabellen = [
      db.gebruiker,
      db.toeslagregels,
      db.feestdagen,
      db.locatiecodes,
      db.extraCodes,
      db.diensten,
      db.blokken,
      db.wagendiensten,
      db.gwnWijzigingen,
    ];
    // In één transactie, zodat de back-up één moment vastlegt.
    return db.transaction("r", tabellen, async () => {
      const gebruiker = await this.haalGebruiker();
      if (!gebruiker) throw new Error("Er is nog geen profiel.");
      return backupSchema.parse({
        app: "Omloop",
        versie: BACKUP_VERSIE,
        gemaaktOp: tijdstipAmsterdam(),
        gegevens: {
          gebruiker,
          toeslagregels: await db.toeslagregels.toArray(),
          feestdagen: await db.feestdagen.toArray(),
          locatiecodes: await db.locatiecodes.toArray(),
          extraCodes: await db.extraCodes.toArray(),
          diensten: await db.diensten.toArray(),
          blokken: await db.blokken.toArray(),
          wagendiensten: await db.wagendiensten.toArray(),
          gwnWijzigingen: await db.gwnWijzigingen.toArray(),
        },
      });
    });
  }

  async zetBackupTerug({ gegevens: g }: Backup): Promise<TerugzetUitkomst> {
    const { db } = this;
    const vervangen = [
      db.toeslagregels,
      db.feestdagen,
      db.locatiecodes,
      db.extraCodes,
      db.diensten,
      db.blokken,
      db.wagendiensten,
    ];

    // Eén transactie: lukt iets niet, dan blijft alles zoals het was.
    return db.transaction("rw", [db.gebruiker, db.gwnWijzigingen, ...vervangen], async () => {
      await db.gebruiker.clear();
      await db.gebruiker.put({ ...g.gebruiker, id: GEBRUIKER_ID });
      await Promise.all(vervangen.map((tabel) => tabel.clear()));
      await db.toeslagregels.bulkPut(g.toeslagregels);
      await db.feestdagen.bulkPut(g.feestdagen);
      await db.locatiecodes.bulkPut(g.locatiecodes);
      await db.extraCodes.bulkPut(g.extraCodes);
      await db.diensten.bulkPut(g.diensten);
      await db.blokken.bulkPut(g.blokken);
      await db.wagendiensten.bulkPut(g.wagendiensten);

      const huidig = await db.gwnWijzigingen.bulkGet(g.gwnWijzigingen.map((w) => w.id));
      const nieuw = g.gwnWijzigingen.filter((_, i) => huidig[i] === undefined);
      const afwijkend = g.gwnWijzigingen.filter((w, i) => {
        const bestaand = huidig[i];
        return bestaand && JSON.stringify(gwnWijzigingSchema.parse(bestaand)) !== JSON.stringify(w);
      });
      await db.gwnWijzigingen.bulkAdd(nieuw);

      // Het logboek is leidend: elke wagendienst krijgt het laatst vastgelegde gwn.
      const laatste = new Map<string, GwnWijziging>();
      for (const rij of (await db.gwnWijzigingen.toArray()).sort(opInvulVolgorde)) laatste.set(rij.blokId, rij);
      for (const wagen of await db.wagendiensten.toArray()) {
        const rij = laatste.get(wagen.blokId);
        if (rij) await db.wagendiensten.update(wagen.blokId, { gwn: rij.nieuwGwn, gwnIngevuldOp: rij.tijdstip });
      }

      return { diensten: g.diensten.length, logboekToegevoegd: nieuw.length, logboekAfwijkend: afwijkend.length };
    });
  }
}

// Elke schrijfactie gooit de onthouden lijst met diensten meteen weg (naast de automatische melding van
// de database zelf), zodat een scherm dat direct daarna opent altijd de nieuwste gegevens leest.
const SCHRIJVEN = ["rondWelkomAf", "bewaarTarief", "bewaarDienst", "bewaarGwn", "verwijderDienst", "zetBackupTerug"] as const;
for (const naam of SCHRIJVEN) {
  const proto = DexieOpslag.prototype as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
  const origineel = proto[naam];
  proto[naam] = async function (this: { wisCache(): void }, ...args: unknown[]) {
    this.wisCache();
    try {
      return await origineel.apply(this, args);
    } finally {
      this.wisCache();
    }
  };
}

export const opslag: Opslag = new DexieOpslag(new OmloopDatabase());
