# Plan topo-app

Vastgesteld op 28 november 2026. Eerste opdracht: **Topo West-Europa** (foto in `bronnen/west-europa-foto.jpg`).

## 1. Wat het wordt

Eén web-app die je kunt installeren (een PWA: een website die zich gedraagt als een app). Dezelfde app draait op de laptop in de browser en op de Android-tablet als icoon op het startscherm, ook zonder internet.

- Techniek: gewone HTML, CSS en JavaScript, zonder zwaar framework. Kaarten als SVG (een tekening die scherp blijft bij inzoomen).
- Slepen werkt met vinger én muis (Pointer Events).
- Voortgang en cijfers worden op het apparaat zelf bewaard. Er is geen account of server nodig.

## 2. Wat de foto laat zien

Het werkblad heeft een kaart met **codes** en een lijst waar de namen bij horen. De app werkt dus net zo: op de kaart staan codes, de leerling koppelt de naam eraan.

| Groep | Code op de kaart | Aantal | Items |
|---|---|---|---|
| Landen | hoofdletter, vet, zwart (A–G) | 7 | Ierland, Verenigd Koninkrijk, Nederland, Duitsland, België, Luxemburg, Frankrijk |
| Hoofdsteden | cijfer bij een stip (1–6) | 6 | Dublin, Londen, Brussel, Luxemburg, Berlijn, Parijs |
| Steden | cijfer bij een stip (7–15) | 9 | Glasgow, Liverpool, Antwerpen, Keulen, Hamburg, München, Bordeaux, Lyon, Marseille |
| Wateren | kleine letter, blauw (a–k) | 11 | Atlantische Oceaan, Het Kanaal, Noordzee, Oostzee, Middellandse Zee, Theems, Schelde, Maas, Rijn, Seine, Rhône |
| Gebieden | hoofdletter, vet, zwart (H–L) | 5 | Schotland, Engeland, Ruhrgebied, Vlaanderen, Wallonië |
| Gebergten | kleine letter, zwart (l–n) | 3 | Ardennen, Alpen, Pyreneeën |
| Plus TOPO | twee hoofdletters, schuin | 7 | NI Noord-Ierland, WA Wales, NM Normandië, BR Bretagne, CA Calais, SB Straatsburg, FF Frankfurt |

Totaal: 41 items in Cito 100 TOPO en 7 in Plus TOPO.

Kaartstijl om na te maken:

- Zee grijsblauw; kustlijnen en rivieren in blauw.
- Ierland lichtgeel, Verenigd Koninkrijk groen, Nederland oranje, België olijfgroen, Luxemburg donkergroen, Duitsland geel, Frankrijk paars, overige landen lichtgeel.
- Gebergten als grijsbruine vlek over de landkleur heen.
- Stippellijn rond het Verenigd Koninkrijk; het Ruhrgebied als gestippeld vlakje.
- Uitsnede van België linksonder, met Vlaanderen, Wallonië, Brussel, Antwerpen, Schelde, Maas en Ardennen.
- Blauwe titelbalk "Topo West-Europa" en blauwe kopjes boven de lijsten.

Bevestigd met de scherpe foto's (`bronnen/west-europa-kaart.jpg` en `bronnen/west-europa-lijst.jpg`):

- Alle cijfers (1–15) zijn rood en vet, met een zwarte stip voor de stad.
- Landen (A–G): zwart, vet, rechtop. De B van Verenigd Koninkrijk staat in zee naast de stippellijn.
- Gebieden (H–L): zwart, vet, schuin.
- Wateren (a–k): blauw, vet, kleine letter.
- Gebergten (l, m, n): zwart, kleine letter, op de grijsbruine vlek.
- Plus TOPO: gebieden (NI, WA, NM, BR) grijs en schuin; steden (CA, SB, FF) donker en rechtop met een stip.
- In de uitsnede van België staan K, L, 3, 9, g, h en l. Brussel (3) en de Maas (h) staan dus twee keer op het blad.

## 3. Hoe een foto een oefening wordt

1. Pieter uploadt de foto in Claude.
2. Claude tekent de kaart na op basis van vrije kaartgegevens (Natural Earth) en neemt kleuren, codes en lettertypes over van de foto. De foto zelf komt niet in de app: die is scheef, er staat handschrift op en de kaart is van de uitgever.
3. Claude maakt een opdrachtbestand met per item: code, naam, groep, soort (vlak, stip, lijn) en plek.
4. Pieter controleert alles in het correctiescherm van de app: punten verslepen, namen en codes aanpassen.

Elke opdracht is een eigen mapje: `opdrachten/west-europa/` met `kaart.svg` en `opdracht.json`. Een nieuwe opdracht toevoegen vraagt dus geen wijziging aan de app zelf.

## 4. Schermen

1. **Start**: overzicht van opdrachten met het laatste cijfer.
2. **Opdracht**: groepen aanvinken (Landen, Hoofdsteden, …, Plus TOPO apart) en kiezen: oefenen of toets.
3. **Oefenen: slepen**: naamkaartjes naast de kaart, slepen naar de code of het land. Goed klikt vast, fout veert terug.
4. **Oefenen: typen**: een code licht op, de leerling typt de naam.
5. **Oefenen: aanwijzen**: de app noemt een naam, de leerling tikt de plek aan.
6. **Toets**: zelfde vormen, zonder hulp en zonder tweede kans.
7. **Uitslag**: cijfer, lijst met fouten, knop "alleen de fouten oefenen".
8. **Correctiescherm**: voor Pieter, om een opdracht na te lopen.

Bij oefenen komt een fout item later terug tot het goed gaat.

## 5. Cijfer

- Formule: **cijfer = 1 + 9 × (goed ÷ totaal)**, afgerond op één decimaal. Voorbeeld: 33 van 41 goed geeft een 8,2.
- Typen: spelfout of verkeerde hoofdletter telt als fout, zoals op school. Instelbaar: half punt voor een kleine tikfout.
- Trema's en accenten (België, München, Rhône, Pyreneeën) tellen mee; de app toont een rijtje knoppen voor ë, ü, ô en é, zodat het op de tablet makkelijk typt.
- "Het Kanaal" wordt goed gerekend met en zonder "Het".

## 6. Lijken op Topoweb

De werkwijze is dezelfde: opdracht kiezen, oefenen, daarna een toets met een cijfer. Het uiterlijk van de app is eigen; de kaarten volgen het werkblad.

Wat de site topowebagteres.nl erover zegt (bekeken op 28 november 2026; alleen de verkooppagina's, de oefenomgeving zelf zit achter een login):

- Twee oefenvormen: **sleepoefeningen** en **invuloefeningen**, plus **toetsen**.
- 36 kaarten (Nederland, Europa, Wereld), elke kaart in **3 niveaus**. Hoe die niveaus verschillen staat er niet.
- Volgens de site werken de sleepoefeningen daar **niet op tablets**. Onze app moet dat juist wel kunnen; dit is het eerste wat op de tablet getest wordt.

Overgenomen idee: 3 niveaus per opdracht. Voorstel: niveau 1 slepen, niveau 2 aanwijzen, niveau 3 typen.

## 6a. Leuk om te spelen

Doel: oefenen moet voelen als een spelletje, niet als een invulblad.

- **Goed gesleept**: het kaartje klikt vast op de plek met een kort "plop"-geluid, het land of de stip licht even op en er spatten een paar sterretjes weg.
- **Goed getypt (na Enter)**: helder "ding"-geluid, de naam vliegt van het invulveld naar zijn plek op de kaart.
- **Fout**: zacht, laag geluidje en het kaartje schudt even en veert terug. Niet straffend.
- **Reeks**: bij meerdere goede antwoorden achter elkaar loopt een teller op en wordt het geluidje steeds een toontje hoger.
- **Voortgang**: de kaart vult zich met namen; een balk laat zien hoeveel er nog te gaan zijn.
- **Klaar**: confetti en een korte jingle; bij een toets telt het cijfer zichtbaar op.
- **Sterren per niveau**: 1 tot 3 sterren per opdracht, zichtbaar op het startscherm.
- Geluiden worden in de app zelf gemaakt (Web Audio), dus geen losse geluidsbestanden en het werkt zonder internet. Er komt een knop voor geluid aan of uit.
- Tijdens een **toets** geen geluid en geen effect per antwoord, anders verraadt het geluid of het goed was. Het feest komt bij de uitslag.

## 7. Bouwvolgorde en modellen

| Fase | Wat | Model |
|---|---|---|
| 1 | Dit plan | Fable (klaar) |
| 2 | Uitwerking: opbouw van `opdracht.json`, schermontwerp, kaartstijl met kleurcodes | Opus |
| 3 | Kaart West-Europa natekenen, inclusief uitsnede België | Sonnet |
| 4 | Basis-app: start, opdrachtscherm, slepen | Sonnet |
| 5 | Typen, aanwijzen, toets, cijfer, uitslag | Sonnet |
| 6 | Correctiescherm en installeren op de tablet (PWA) | Sonnet |
| 7 | Testen op laptop- en tabletformaat, nalezen, documentatie | Haiku |

## 8. Risico's

- **Plekken kloppen niet precies.** Opgelost met het correctiescherm en echte coördinaten voor steden.
- **Kleine landen zijn lastig te raken op een tablet** (Luxemburg, de uitsnede van België). Opgelost met ruime raakvlakken en inzoomen.
- **Tablet moet de app kunnen bereiken.** Voor installeren is een adres met https nodig. Aanbevolen: gratis hosting via GitHub Pages; daarna werkt de app ook zonder internet.
