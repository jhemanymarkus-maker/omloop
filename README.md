# Omloop

Omloop is een app voor bus- en trambestuurders. Je leest je rooster uit een screenshot, ziet je uren en geschatte bruto verdiensten, en houdt bij welk voertuig (gwn) je wanneer hebt gereden.

Alle bedragen zijn een schatting, geen loonstrook. Je gegevens blijven op je eigen toestel.

## Wat je nodig hebt

- [Node.js](https://nodejs.org) (de LTS-versie). Daarmee draait de app op je computer.

Krijg je in PowerShell op Windows de melding dat scripts zijn uitgeschakeld? Typ dan `npm.cmd` in plaats van `npm`, en `npx.cmd` in plaats van `npx`.

## Installeren

Open een terminal in deze map en voer dit één keer uit:

```bash
npm install
```

## Starten op je computer

```bash
npm run dev
```

Open daarna `http://localhost:3000` in je browser.

Zonder sleutel werkt de scanner in **demo-modus**: je krijgt dan een vast voorbeeldrooster. Zo kun je alles uitproberen zonder kosten.

## De echte scanner aanzetten

1. Kopieer `.env.example` naar een nieuw bestand met de naam `.env.local`.
2. Vul in:
   - `ANTHROPIC_API_KEY`: je sleutel van Anthropic.
   - `SCAN_TOEGANGSCODE`: een code die je zelf verzint. Die vul je één keer in de app in, zodat niet iedereen op jouw kosten kan scannen.
3. Stel bij Anthropic een **bestedingslimiet** in.
4. Start de app opnieuw.

Het bestand `.env.local` gaat nooit in git en niet naar de browser. Zet je sleutel nooit in de code.

## Testen

| Opdracht | Wat het doet |
|---|---|
| `npm test` | Controleert alle berekeningen, de opslag en de scannerregels. |
| `npm run test:e2e` | Klikt automatisch door alle schermen, op verschillende schermbreedtes. Gebruikt nooit je echte sleutel. |
| `npm run typecheck` | Zoekt naar programmeerfouten in de code. |
| `npm run build` | Controleert of de app gebouwd kan worden. |
| `npm run test:scanner` | Vergelijkt de echte scanner met je screenshots in `docs/voorbeelden`. **Kost een paar cent per keer.** |

## Online zetten op Vercel

Vercel is de dienst die de app op internet zet. Dat is nodig om hem op je iPhone te gebruiken.

1. Log één keer in:

   ```bash
   npx vercel login
   ```

2. Zet de app online. Beantwoord de vragen met Enter, dan gelden de standaardkeuzes:

   ```bash
   npx vercel
   ```

3. Ga op [vercel.com](https://vercel.com) naar je project, dan **Settings → Environment Variables**, en voeg toe:
   - `ANTHROPIC_API_KEY`
   - `SCAN_TOEGANGSCODE`
   - `ANTHROPIC_MODEL` (mag weg; standaard is `claude-sonnet-5-5`)

4. Zet de definitieve versie online:

   ```bash
   npx vercel --prod
   ```

Je krijgt een adres dat eindigt op `.vercel.app`. Screenshots en `.env.local` gaan niet mee: dat staat in `.vercelignore`.

## Op je iPhone zetten

1. Open het `.vercel.app`-adres in **Safari**. Dit moet Safari zijn.
2. Tik onderin op de **deelknop** (het vierkantje met het pijltje omhoog).
3. Kies **Zet op beginscherm** en tik op **Voeg toe**.
4. Open Omloop voortaan via het icoon op je beginscherm.

De gegevens van de app in Safari en die op je beginscherm kunnen los van elkaar staan. Gebruik daarom vanaf het begin het icoon op je beginscherm.

Ook gegevens op je computer staan los van je iPhone. Wil je ze overzetten, gebruik dan een back-up.

## Back-up maken

Een iPhone kan de gegevens van een webapp wissen als je hem lang niet opent. Maak dus regelmatig een back-up.

- **Maken:** Menu → Instellingen → Back-up → Delen of Downloaden. Bewaar het bestand op een veilige plek, bijvoorbeeld in iCloud Drive.
- **Terugzetten:** op hetzelfde scherm, via **Bestand kiezen**. Op een lege app kan dat ook vanaf het welkomstscherm.

Bij terugzetten worden je diensten en instellingen vervangen. Je voertuiglogboek wordt alleen aangevuld: daaruit verdwijnt nooit iets.

In het bestand staan je naam, uurloon, diensten en voertuiglogboek. Deel het dus niet zomaar.

## Privacy

- Je diensten, instellingen en voertuiglogboek staan alleen op je eigen toestel.
- Een foto of screenshot gaat alleen naar de server om uitgelezen te worden en wordt daarna niet bewaard of gelogd.
- De app gebruikt geen trackers en geen externe scripts.
