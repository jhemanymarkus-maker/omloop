# Omloop: vaste regels voor elke sessie

Omloop is een Nederlandse PWA voor bus- en trambestuurders: rooster uitlezen uit een screenshot, uren en bruto verdiensten tonen, en een bewijsarchief van voertuigen (gwn) bijhouden.

Volledige opdracht: `docs/omloop-masterprompt.md`. Volledige beschrijving: `docs/rooster-app-spec.md`. Lees die bij twijfel.

## Besluiten van de opdrachtgever (9 november 2026)

Deze gaan boven de spec, de masterprompt en de ontwerpen.

1. **Navigatie:** onderbalk Home · Kalender · + · Verdienst · Menu (Logboek vervangen op 10 november 2026). Overzicht, Verdiensten, Instellingen en premium staan onder Menu.
2. **Geen Vroeg/Laat/Nacht/Vrij om te kiezen.** De kalender toont tijd en lijn-dwn. Een dag zonder dienst heet "Vrij" tot en met de laatst bekende dienst, daarna "Nog niet bekend".
3. **Feestdagen zitten in versie 1:** eenvoudige lijst met datum en één percentage voor de hele dag.
4. **BGT:** de app rekent met Van/Tot en waarschuwt als BGT afwijkt.
5. **Afronding per dienst:** eerst basis en totaal op centen afronden, daarna **toeslag = totaal - basis**. Zo klopt de optelling altijd op het scherm.
6. **Scanner:** beveiligd met een eenvoudige toegangscode (`SCAN_TOEGANGSCODE` op de server, één keer invullen in de app), plus een bestedingslimiet bij Anthropic.

Op het scherm heet het "dwn" en "gwn", niet "DN".

## Werkwijze

- De opdrachtgever is **geen programmeur**. Leg alles uit in eenvoudig Nederlands (MBO niveau 4). Een vakterm leg je in één zin uit.
- Bouw in de fases uit sectie 12 van de masterprompt. Na elke fase: laten zien wat werkt en hoe je het test, tests draaien, git-commit, en **stoppen en vragen of je door mag**.
- Verzin niets over roosters, toeslagen of bedragen. Vraag het.
- Geen extra functies en geen extra bibliotheken zonder te vragen en uit te leggen waarom.

## Volgorde bij tegenstrijdigheden

1. Wat de gebruiker in de chat zegt
2. `rooster-app-spec.md`
3. `omloop-masterprompt.md`
4. De ontwerpafbeeldingen

## Bestanden

- Ontwerp: `docs/ontwerp/` (de PDF en een PNG per scherm, 10 schermen).
- Echte roosterscreenshots staan in `docs/voorbeelden/` (11, 12 en 13 november 2026). Nog niet aangeleverd: 8 november en de PDF-weergave van 8 november. Nodig voor fase 7. **Ontbreekt een bestand: zeg het meteen en ga niet gokken.**
- Gezien op die screenshots, belangrijk voor de scanner (fase 7):
  - `FPL` en `FLP` zijn **twee verschillende locaties** (bevestigd door de opdrachtgever): altijd letterlijk overnemen, nooit "verbeteren".
  - `Loop-/afrekentijd` en `Loopafrekentijd` zijn dezelfde soort.
  - `» Aanmelden` kan achter een wagendienst staan, maar ook achter `Aanlooptijd`.
  - Een ingeklapte wagendienst toont begin en einde; dat einde kan later zijn dan de laatste rit (13 nov: `13 - 5` tot 19:10, laatste rit tot 19:08).
- Screenshots en foto's van roosters kunnen een naam bevatten: nooit opslaan in de app en niet in git zetten.

## Begrippen (altijd correct gebruiken)

| Begrip | Betekenis |
|---|---|
| Lijn | Routenummer. In een rit kan dit ook `Uitruk` of `Verbindingsrit` zijn. |
| Dienstwagennummer (dwn) | Welke wagen van de lijn. `13 - 2` = lijn 13, dwn 2. |
| Wagendienst | Blok met label `lijn - dwn`, bevat meerdere ritten. `» Aanmelden` = daar meld je je aan. |
| Rit | Heen en terug: van beginhalte naar eindpunt en weer terug. Van beginhalte naar eindpunt is een **halve rit**. Alleen ritten met passagiers tellen mee. |
| Uitruk | Uitrijden uit de remise, zonder passagiers. Telt niet als rit, maar wel tonen: belangrijk om de juiste tram de juiste richting uit te rijden. |
| Verbindingsrit | Van je laatste halte naar de eerste om weer op route te komen, zonder passagiers. Niet tonen en niet tellen als rit. |
| Grootwagennummer (gwn) | Het echte voertuig. Staat niet in het rooster, komt ~10 minuten voor de rit. Hoort bij een **wagendienst**, niet bij de hele dag. |
| Dienst | Eén werkdag, met dienstnummer zoals `007D/019`. |
| Van / Tot / BGT van / BGT tot | Gewerkte tijd volgens het systeem. **Altijd de kop gebruiken, niet de som van de blokken.** |
| Betaalde pauze | Telt mee als werktijd. |
| Onbetaalde pauze | Telt niet mee. |
| Aanlooptijd, overstaptijd | Binnen de dienst, tellen mee. Overstaptijd = overstappen van het ene voertuig naar het andere. |
| Loop-/afrekentijd | Voor of na de dienst, buiten Van/Tot. Niet betaald: alleen tijd om van je wagen af te stappen. Standaard apart tonen en niet meetellen; instelbaar. |
| Tijden na middernacht | GVB schrijft door: 24:45 = 00:45, 24:50 = 00:50, 25:35 = 01:35. De app rekent dat zelf om. |
| Locatiecodes | RH = Remise Havenstraat, VLP = Valeriusplein, CS = Centraal Station, ONPN = Oudenaardeplantsoen. De rest vult de gebruiker aan. |
| Remises | RH (Remise Havenstraat), RL (Remise Lekstraat), LMP (Legmeerpolder) en TIJS zijn remises: daar rijd je uit of begin je. Heel belangrijk, dus duidelijk tonen. De code is TIJS, niet THIJS. Adres van TIJS en DTP nog onbekend. |
| Tram in dienst nemen | Tram vertrekklaar maken in de remise, vóór de wagendienst. Herkenbaar aan een gat van precies 10, 11, 13 of 15 minuten in een remise tussen de begintijd van de dienst en de eerste rit (vaak de uitruk) (wens 12 nov 2026). Tonen in de dienst en bovenaan de uitgeklapte ritten; telt niet als rit. |
| Overnemen | Van een collega overnemen = aanlooptijd van 1 of 2 minuten vóór een wagendienst. Ook tonen bij de uitgeklapte ritten. |
| Aanmelden | Er is geen aanmeldfunctie: "Aanmelden" niet tonen. |
| Meldingen | 1 uur voor een dienst, via een agendabestand (.ics) dat de gebruiker in de Agenda-app zet. Geen server. |
| Reiskosten | € 0,23 per km als je buiten Amsterdam woont, maximaal € 13,80 per dag (startwaarden, instelbaar). Per dienst: hemelsbreed huis → opkomstlocatie plus eindlocatie → huis. Adres één keer opzoeken bij PDOK (toestemming gegeven 10 nov 2026); afstanden rekent de app zelf. Geen premium. |

## Instellingen: niets persoonlijks in de code

Alles wat per persoon verschilt is een instelling: uurloon, toeslagentabel, feestdagen, loop-/afrekentijd meetellen, locatiecodes, extra codes (zoals `13G`), reiskostenregeling, thema.

- €17,02 is **alleen een testwaarde** in tests, nooit een standaard in de app.
- De standaard toeslagentabel uit sectie 6 van de masterprompt is alleen een startpunt en volledig te bewerken. Percentage = totale uitbetaling per uur (100% = gewoon uurloon).
- Toeslagentabel valideren: geen overlap per dag, en alle 24 uur gedekt.

## Gwn-bewijsarchief (kernfunctie)

**Niet meer in gebruik (wens 10 november 2026):** gwn invullen, de gwn-waarschuwing en het voertuiglogboek zijn uit de app gehaald. Al ingevulde gwn-regels blijven in de opgeslagen gegevens en de back-up staan (nooit verwijderen).

- Bij elke wagendienst (dagoverzicht, shift-detail, home) een duidelijke knop **Gwn invullen**. Maximaal 3 tikken, numeriek toetsenbord.
- Bij opslaan: tijdstip vastleggen (ISO, Europe/Amsterdam) en een regel in `GwnWijziging`.
- Het gwn-logboek wordt **alleen aangevuld, nooit overschreven of verwijderd**.
- Zonder gwn: rustige markering "Gwn nog invullen". Op home een waarschuwing als de eerstvolgende of lopende wagendienst nog geen gwn heeft.
- Voertuiglogboek: eigen scherm, zoeken op gwn of datum, PDF-export (A4) per week, maand of eigen datums, delen via het deelmenu.

## Ontwerp en interface

**Stijl sinds 15 december 2026: "donkere glas-UI" met gewone cijfers (geen dot-matrix; alleen de stippenrij als achtergrond)** (stijlgids van de opdrachtgever). Gaat boven de oude ontwerpafbeeldingen.
- Basis bijna zwart (#050507), kaarten #121216 met rand wit 12% en lichtlijn bovenaan; hoeken 44 px (hoofdkaart), 32 px (kaart), 20 px (veld), knoppen als pil.
- Kaartverlopen met vaste betekenis: roze = verdiensten, blauw = uren en rooster, oranje = maand en totalen, paars = scannen en acties (`Kaart kleur=...`). Tekst daarop altijd wit.
- Cijfers en tijden in Space Grotesk (`.dot`, `DotBedrag`), de rest ook in Space Grotesk. Eenheid (€, u) klein naast het cijfer.
- Eén accent #D9F23A, alleen voor selectie en voortgang. Hoofdknop = witte pil met zwarte tekst (licht: zwarte pil).
- Onderbalk blijft 5 tabs (bevestigd 15 dec 2026), als zwevende glazen pil.
- Lichte modus blijft bestaan: zelfde kaarten op een lichte achtergrond; accenttekst donker olijf (#4D5A00).

- Simpel, zakelijk, rustig. Volg de opbouw van de ontwerpen; geen merken of logo's van de werkgever.
- Licht en donker met eigen palet, als tokens: `--bg`, `--tekst`, `--primair`, `--rit`, `--pauze-betaald`, `--pauze-onbetaald`, `--overstap`, `--loop`, `--waarschuwing`. Contrast minimaal WCAG AA. Volgt standaard het toestel.
- Alle teksten in `lib/i18n/nl.ts`. Notatie: 24-uurs, "wo 11 nov", `€ 114,23`.
- Tikvlakken minimaal 44 px. Belangrijkste knoppen onderin, bereikbaar met één hand.
- **Lijn, dwn en gwn altijd groot en opvallend.**
- Kleur is nooit het enige signaal: altijd ook een icoon of label.
- Bedragen altijd met "schatting, geen loonstrook".
- Duidelijke lege toestanden en laadindicatoren. Werkt met grotere tekstgrootte van de iPhone.

### Niets mag afgeknipt of bedekt zijn (uitdrukkelijke wens)

- De onderbalk en vaste knoppen mogen nooit inhoud bedekken: elke scrollpagina krijgt onderaan ruimte ter hoogte van de balk plus `env(safe-area-inset-bottom)`.
- Vaste knoppen onderin staan op een eigen, dichte achtergrond, zodat er geen tekst onderdoor schijnt.
- Bladen die omhoog schuiven (bottom sheets) moeten scrollen en de opslaan-knop altijd zichtbaar houden.
- Controleer elk scherm op 320, 375, 390 en 430 px breed en met grotere tekst, in licht en donker.

## Rekenen

Rekenlogica staat los in `lib/domain` en is getest (sectie 7 van de masterprompt). Tijden als minuten sinds middernacht plus een aparte datum. Geen loonstrook- of belastingberekening.

## Privacy en veiligheid

`ANTHROPIC_API_KEY` alleen als serveromgevingsvariabele, nooit in code, git of browser. Afbeeldingen en de naam van de bestuurder niet opslaan of loggen. Geen externe scripts of trackers zonder toestemming. Geen accounts of cloudopslag in versie 1 (wel de repository-laag in `lib/db`).

Face ID-slot (wens 12 nov 2026): via een passkey op het toestel (`lib/slot.ts`), aan/uit in Instellingen. Geen account of server; de passkey heet "Omloop", nooit de naam van de bestuurder. Het slot hoort bij het toestel en zit niet in de back-up. Op slot bij openen en na 5 minuten op de achtergrond. Het is een slot, geen versleuteling.
