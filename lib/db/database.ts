import Dexie, { type EntityTable } from "dexie";
import type {
  Blok,
  Dienst,
  ExtraCode,
  Feestdag,
  Gebruiker,
  GwnWijziging,
  Locatiecode,
  Toeslagregel,
  Wagendienst,
} from "@/lib/domain/schema";
import { BEGINPUNTEN, STANDAARD_REMISES } from "@/lib/domain/standaard";

// De database op het toestel. Schermen praten hier nooit direct mee,
// maar altijd via repository.ts.
export class OmloopDatabase extends Dexie {
  gebruiker!: EntityTable<Gebruiker, "id">;
  toeslagregels!: EntityTable<Toeslagregel, "id">;
  feestdagen!: EntityTable<Feestdag, "id">;
  locatiecodes!: EntityTable<Locatiecode, "code">;
  extraCodes!: EntityTable<ExtraCode, "code">;
  diensten!: EntityTable<Dienst, "id">;
  blokken!: EntityTable<Blok, "id">;
  wagendiensten!: EntityTable<Wagendienst, "blokId">;
  gwnWijzigingen!: EntityTable<GwnWijziging, "id">;

  constructor(naam = "omloop") {
    super(naam);
    this.version(1).stores({
      gebruiker: "id",
      toeslagregels: "id",
      feestdagen: "id, datum",
      locatiecodes: "code",
      extraCodes: "code",
      diensten: "id, datum",
      blokken: "id, dienstId",
      wagendiensten: "blokId",
      gwnWijzigingen: "id, blokId, tijdstip",
    });

    // Versie 3: de beginpunten met hun plek erbij, voor de reiskosten. THIJS heet voortaan TIJS.
    // Wat de gebruiker zelf heeft ingevuld (een naam of adres) blijft staan.
    this.version(3).upgrade(async (tx) => {
      const tabel = tx.table<Locatiecode, string>("locatiecodes");
      if ((await tx.table("gebruiker").count()) === 0) return;
      const thijs = await tabel.get("THIJS");
      if (thijs && !thijs.naam) await tabel.delete("THIJS");
      for (const punt of BEGINPUNTEN) {
        const eigen = await tabel.get(punt.code);
        const plek = eigen?.lat !== undefined ? { adres: eigen.adres, lat: eigen.lat, lon: eigen.lon } : { adres: punt.adres, lat: punt.lat, lon: punt.lon };
        await tabel.put({ ...punt, ...eigen, naam: eigen?.naam || punt.naam, remise: punt.remise || eigen?.remise, ...plek });
      }
    });

    // Versie 2: de remises worden gemarkeerd. Namen die je zelf hebt ingevuld blijven staan.
    this.version(2).upgrade(async (tx) => {
      const tabel = tx.table<Locatiecode, string>("locatiecodes");
      if ((await tx.table("gebruiker").count()) === 0) return;
      for (const code of STANDAARD_REMISES) {
        const bestaand = await tabel.get(code);
        await tabel.put({ ...(bestaand ?? { code }), remise: true });
      }
    });

    // Het gwn-logboek is bewijs: de database weigert elke wijziging of verwijdering.
    const weiger = () => {
      throw new Error("Het gwn-logboek kan alleen worden aangevuld.");
    };
    this.gwnWijzigingen.hook("updating", weiger);
    this.gwnWijzigingen.hook("deleting", weiger);
  }
}
