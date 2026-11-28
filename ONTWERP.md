# Bouwontwerp topo-app

Uitwerking van `PLAN.md` (fase 2). Opgesteld op 28 november 2026.
Dit bestand is het bouwboek voor de bouwers (Sonnet-agents). Wat hier staat, geldt. Waar dit ontwerp afwijkt van het plan of iets beslist dat het plan openliet, staat dat in **hoofdstuk 0**.

Bronnen voor de kaartbouwer (alleen om na te kijken, komen nooit in de app):

| Bestand | Wat erop staat | Let op |
|---|---|---|
| `bronnen/west-europa-kaart.jpg` | hele kaart, rechtop | zonnestreep over Schotland/Noordzee en Duitsland; schaduw op Spanje/Italië |
| `bronnen/west-europa-detail-noord.jpg` | Britse eilanden, Benelux, Duitsland | **90 graden gedraaid**: noorden ligt rechts in de foto |
| `bronnen/west-europa-detail-zuid.jpg` | Frankrijk, Alpen, Pyreneeën, uitsnede België | **90 graden gedraaid**: noorden ligt rechts in de foto |
| `bronnen/west-europa-lijst.jpg` | de lijst met codes en namen | handschrift is van de leerling, de gedrukte tekst geldt |
| `bronnen/west-europa-foto.jpg` | eerste, minder scherpe foto | alleen als reserve |

Tip voor wie de detailfoto's bekijkt: draai ze eerst een kwartslag (bijvoorbeeld met Python/PIL `rotate(90, expand=True)`), dan staat het noorden boven.

---

## 0. Besluiten waar het plan ruimte liet

1. **Toets**: standaard in de vorm *typen* (zoals het proefwerk op papier). Op het opdrachtscherm kan de leerling de toetsvorm wisselen naar aanwijzen of slepen. Zo volgt het plan ("zelfde vormen") en is er toch één duidelijke standaard.
2. **Niveaus**: zoals het plan voorstelt: niveau 1 = slepen, niveau 2 = aanwijzen, niveau 3 = typen.
3. **Sterren**: per niveau 0 tot 3 sterren, op basis van hoeveel items de leerling **in één keer goed** had: 60% of meer = 1 ster, 80% of meer = 2 sterren, 100% = 3 sterren. Sterren tellen alleen als alle Cito 100 TOPO-groepen in de ronde zaten (anders haal je met één groep makkelijk 3 sterren). De beste score blijft staan.
4. **Plus TOPO**: net als op het werkblad ("kleur de bolletjes die je ook voor de toets leert") kan de leerling per Plus-item een bolletje aanzetten. Plus TOPO staat standaard uit.
5. **Waar posities wonen**: `opdracht.json` bevat de *aardrijkskundige* plek (lengte- en breedtegraad, welke Natural Earth-vorm). Het hulpscript rekent dat om naar `kaart.svg`. Het correctiescherm verschuift dingen in pixels en schrijft dat als `correctie` terug in `opdracht.json`; het script neemt die correcties over als het opnieuw draait. Zo gaat een correctie nooit verloren.
6. **Noord-Ierland** krijgt dezelfde groene kleur als de rest van het VK. Op de foto oogt het iets grijzer, maar dat lijkt drukwerk/licht te zijn. (Twijfelpunt, zie einde.)
7. **De foto's** en de gedownloade geodata komen niet online: `.gitignore` sluit `bronnen/` en `tools/kaart/data/` uit.
8. **Ardennen**: staan op het werkblad alleen in de uitsnede België, niet op de grote kaart. Zo nemen we het over. Hetzelfde geldt voor K (Vlaanderen), L (Wallonië), 9 (Antwerpen) en g (Schelde). Brussel (3) en Maas (h) staan op beide kaarten.

---

## 1. Mappen en bestanden

De app is een statische PWA: gewone HTML, CSS en JavaScript-modules (`<script type="module">`). Geen framework, geen bouwstap. Draaien op de laptop: `python3 -m http.server 8000` in de projectmap en dan `http://localhost:8000` openen.

```
Topo/
├── index.html                 één pagina; laadt css/*.css en js/main.js
├── manifest.webmanifest       naam, iconen, kleuren, display: standalone
├── sw.js                      service worker (offline)
├── .gitignore                 bronnen/, tools/kaart/data/, tools/kaart/node_modules/
├── PLAN.md, ONTWERP.md
├── css/
│   ├── app.css                basis, kleuren, knoppen, schermindeling   (taak 2)
│   ├── kaart.css              kaartviewer, markeringen, namen-pillen     (taak 3)
│   ├── oefenen.css            sleepkaartjes, typveld, tekenknoppen       (taak 3 + 4, zie §7)
│   ├── effecten.css           schudden, sterretjes, reeksteller          (taak 4)
│   └── correctie.css          correctiescherm                            (taak 5)
├── js/
│   ├── main.js                opstarten, router, app-object              (taak 2)
│   ├── opslag.js              alles rond localStorage                    (taak 2)
│   ├── opdracht.js            opdracht + kaart laden, correcties toepassen (taak 2)
│   ├── ui.js                  kleine bouwstenen: voortgangsbalk, reeks, werkbalk (taak 2)
│   ├── kaart.js               SVG tonen, zoomen, raakdetectie, markeren   (taak 3)
│   ├── sessie.js              wachtrij, reeks, uitslag berekenen         (taak 4)
│   ├── nakijken.js            antwoord vergelijken, cijfer, sterren      (taak 4)
│   ├── geluid.js              Web Audio-geluiden                          (taak 4)
│   ├── effecten.js            sterretjes, schudden, vliegen, confetti, optellen (taak 4)
│   └── schermen/
│       ├── start.js           (taak 2)
│       ├── kiezen.js          (taak 2)
│       ├── uitslag.js         (taak 2)
│       ├── slepen.js          (taak 3)
│       ├── aanwijzen.js       (taak 3)
│       ├── typen.js           (taak 4)
│       └── correctie.js       (taak 5)
├── fonts/
│   ├── arimo-400.woff2, arimo-700.woff2, arimo-400-italic.woff2, arimo-700-italic.woff2
│   └── LICENSE-arimo.txt
├── icons/
│   ├── icon-192.png, icon-512.png, icon-maskable-512.png
├── opdrachten/
│   ├── index.json             lijst van opdrachten
│   └── west-europa/
│       ├── opdracht.json      inhoud (hoofdstuk 2)
│       └── kaart.svg          gemaakt door het hulpscript (hoofdstuk 3)
├── tools/
│   └── kaart/
│       ├── package.json       devDependencies: mapshaper, d3-geo
│       ├── maak-kaart.mjs     het hulpscript
│       ├── stijl.json         kleuren en lettergroottes van de kaart
│       ├── data/              gedownloade Natural Earth-bestanden (niet in git)
│       └── LEESMIJ.md         hoe je het script draait (kort)
└── tests/
    ├── nakijken.test.mjs      node --test (taak 4)
    ├── sessie.test.mjs        node --test (taak 4)
    ├── fixtures/mini-kaart.svg  kleine proefkaart met dezelfde id-regels (taak 3)
    └── TESTLIJST.md           handmatige testlijst voor de Haiku-agent (hoofdstuk 7)
```

`opdrachten/index.json`:

```json
[
  { "id": "west-europa", "titel": "Topo West-Europa", "map": "west-europa" }
]
```

Een nieuwe opdracht toevoegen = een mapje met `opdracht.json` + `kaart.svg` en één regel in `index.json`. De app-code verandert niet.

**Lettertype**: **Arimo** (vrije licentie, Apache 2.0). Het lijkt op Helvetica/Arial, en dat is precies de letter van de codes op de kaart (rechte, vette schreefloze letters). Haal de woff2-bestanden uit het npm-pakket `@fontsource/arimo` (map `files/`, subset `latin`) en zet ze in `fonts/`. Zelf meeleveren, dus geen Google Fonts-link: de app moet offline werken.

---

## 2. opdracht.json

### 2.1 Velden bovenaan

| Veld | Betekenis |
|---|---|
| `versie` | altijd `1` (voor later, als de opbouw verandert) |
| `id` | gelijk aan de mapnaam |
| `titel` | wat in de blauwe titelbalk staat |
| `kaart` | bestandsnaam van de kaart, `"kaart.svg"` |
| `kaarten` | de deelkaarten binnen de SVG: hoofdkaart en uitsneden |
| `blokken` | Cito 100 TOPO en Plus TOPO, met wat standaard aanstaat |
| `groepen` | de kopjes uit de lijst, in volgorde |
| `codestijlen` | hoe een code eruitziet (kleur, vet, schuin) |
| `items` | de 48 items |

### 2.2 Velden per item

| Veld | Verplicht | Betekenis |
|---|---|---|
| `id` | ja | korte naam zonder hoofdletters, accenten of spaties; uniek; wordt gebruikt in de SVG |
| `code` | ja | precies zoals op de kaart: `A`, `1`, `a`, `NI` … (let op: `L` en `l` zijn verschillende items) |
| `naam` | ja | de juiste naam zoals op de lijst |
| `groep` | ja | id van de groep |
| `soort` | ja | `vlak` (land, gebied, gebergte), `stip` (stad), `lijn` (rivier) of `label` (zee: alleen een code in het water) |
| `stijl` | ja | sleutel uit `codestijlen` |
| `antwoorden` | ja | alle schrijfwijzen die goed zijn bij typen; de `naam` staat er altijd in |
| `kaarten` | ja | op welke deelkaart(en) het item staat: `["hoofd"]`, `["belgie"]` of beide |
| `geo` | ja | invoer voor het kaartscript (zie 2.3) |
| `correctie` | nee | door het correctiescherm geschreven verschuivingen in SVG-eenheden, per kaart; begint leeg `{}` |

### 2.3 Het veld `geo`

- `punt`: `[lengtegraad, breedtegraad]` van een stad (echte coördinaten).
- `codeKant`: per kaart waar de code naast de stip staat: `boven`, `onder`, `links`, `rechts`, `linksboven`, `rechtsboven`, `linksonder`, `rechtsonder`. Afstand: 5 eenheden tussen stip en tekst.
- `code`: per kaart `[lengte, breedte]` waar het midden van de code staat (voor vlakken, lijnen en zeeën).
- `bron`: waar de vorm vandaan komt:
  - `{"laag": "eenheden", "veld": "SU_A3", "waarden": [...]}` = Natural Earth *admin 0 map units*
  - `{"laag": "admin1", "land": "FRA", "veld": "region", "waarden": [...]}` = Natural Earth *admin 1*
  - `{"laag": "rivieren", "veld": "name_en", "waarden": [...]}` = Natural Earth *rivers + lake centerlines*
  - `{"laag": "hand", "vorm": [[lon,lat], ...]}` = zelf getekende vorm (Ruhrgebied)
  - `{"laag": "band", "lijn": [[lon,lat], ...], "breedte": 60}` = gebergte als dikke band (breedte in SVG-eenheden)
  - `{"laag": "ellips", "kaart": "belgie", "midden": [lon,lat], "rx": 95, "ry": 62, "draai": -12}` = gebergte als ovale vlek (straal in SVG-eenheden, draaiing in graden)

De `code`-posities hieronder zijn geschat van de foto's. Ze hoeven niet perfect: het correctiescherm is ervoor.

### 2.4 Volledig bestand

Neem dit letterlijk over in `opdrachten/west-europa/opdracht.json`.

```json
{
  "versie": 1,
  "id": "west-europa",
  "titel": "Topo West-Europa",
  "kaart": "kaart.svg",
  "kaarten": [
    { "id": "hoofd", "naam": "West-Europa" },
    { "id": "belgie", "naam": "Uitsnede België" }
  ],
  "blokken": [
    { "id": "cito", "naam": "Cito 100 TOPO", "standaardAan": true },
    { "id": "plus", "naam": "Plus TOPO", "standaardAan": false }
  ],
  "groepen": [
    { "id": "landen",      "naam": "Landen",      "blok": "cito" },
    { "id": "hoofdsteden", "naam": "Hoofdsteden", "blok": "cito" },
    { "id": "steden",      "naam": "Steden",      "blok": "cito" },
    { "id": "wateren",     "naam": "Wateren",     "blok": "cito" },
    { "id": "gebieden",    "naam": "Gebieden",    "blok": "cito" },
    { "id": "gebergten",   "naam": "Gebergten",   "blok": "cito" },
    { "id": "plus",        "naam": "Plus TOPO",   "blok": "plus" }
  ],
  "codestijlen": {
    "land":        { "kleur": "#1a1a1a", "vet": true,  "schuin": false, "grootte": 22 },
    "gebied":      { "kleur": "#1a1a1a", "vet": true,  "schuin": true,  "grootte": 20 },
    "stad":        { "kleur": "#d6204e", "vet": true,  "schuin": false, "grootte": 17 },
    "water":       { "kleur": "#1f78c1", "vet": true,  "schuin": false, "grootte": 18 },
    "gebergte":    { "kleur": "#1a1a1a", "vet": false, "schuin": false, "grootte": 18 },
    "plus-gebied": { "kleur": "#5a5a5a", "vet": false, "schuin": true,  "grootte": 15 },
    "plus-stad":   { "kleur": "#2b2b2b", "vet": false, "schuin": false, "grootte": 15 }
  },
  "items": [
    { "id": "ierland", "code": "A", "naam": "Ierland", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Ierland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["IRL"] }, "code": { "hoofd": [-8.1, 53.2] } },
      "correctie": {} },
    { "id": "verenigd-koninkrijk", "code": "B", "naam": "Verenigd Koninkrijk", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Verenigd Koninkrijk"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["ENG", "SCT", "WLS", "NIR"] }, "code": { "hoofd": [1.6, 54.6] } },
      "correctie": {} },
    { "id": "nederland", "code": "C", "naam": "Nederland", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Nederland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["NLX"] }, "code": { "hoofd": [5.9, 52.35] } },
      "correctie": {} },
    { "id": "duitsland", "code": "D", "naam": "Duitsland", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Duitsland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["DEU"] }, "code": { "hoofd": [10.3, 50.6] } },
      "correctie": {} },
    { "id": "belgie", "code": "E", "naam": "België", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["België"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["BFR", "BWR", "BCR"] }, "code": { "hoofd": [4.55, 50.3] } },
      "correctie": {} },
    { "id": "luxemburg-land", "code": "F", "naam": "Luxemburg", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Luxemburg"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["LUX"] }, "code": { "hoofd": [5.95, 49.85] } },
      "correctie": {} },
    { "id": "frankrijk", "code": "G", "naam": "Frankrijk", "groep": "landen", "soort": "vlak", "stijl": "land",
      "antwoorden": ["Frankrijk"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["FXX"] }, "code": { "hoofd": [2.6, 46.6] } },
      "correctie": {} },

    { "id": "dublin", "code": "1", "naam": "Dublin", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Dublin"], "kaarten": ["hoofd"],
      "geo": { "punt": [-6.26, 53.35], "codeKant": { "hoofd": "linksonder" } }, "correctie": {} },
    { "id": "londen", "code": "2", "naam": "Londen", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Londen"], "kaarten": ["hoofd"],
      "geo": { "punt": [-0.13, 51.51], "codeKant": { "hoofd": "boven" } }, "correctie": {} },
    { "id": "brussel", "code": "3", "naam": "Brussel", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Brussel"], "kaarten": ["hoofd", "belgie"],
      "geo": { "punt": [4.35, 50.85], "codeKant": { "hoofd": "boven", "belgie": "rechts" } }, "correctie": {} },
    { "id": "luxemburg-stad", "code": "4", "naam": "Luxemburg", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Luxemburg"], "kaarten": ["hoofd"],
      "geo": { "punt": [6.13, 49.61], "codeKant": { "hoofd": "rechts" } }, "correctie": {} },
    { "id": "berlijn", "code": "5", "naam": "Berlijn", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Berlijn"], "kaarten": ["hoofd"],
      "geo": { "punt": [13.40, 52.52], "codeKant": { "hoofd": "links" } }, "correctie": {} },
    { "id": "parijs", "code": "6", "naam": "Parijs", "groep": "hoofdsteden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Parijs"], "kaarten": ["hoofd"],
      "geo": { "punt": [2.35, 48.86], "codeKant": { "hoofd": "rechts" } }, "correctie": {} },

    { "id": "glasgow", "code": "7", "naam": "Glasgow", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Glasgow"], "kaarten": ["hoofd"],
      "geo": { "punt": [-4.25, 55.86], "codeKant": { "hoofd": "onder" } }, "correctie": {} },
    { "id": "liverpool", "code": "8", "naam": "Liverpool", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Liverpool"], "kaarten": ["hoofd"],
      "geo": { "punt": [-2.99, 53.41], "codeKant": { "hoofd": "rechtsboven" } }, "correctie": {} },
    { "id": "antwerpen", "code": "9", "naam": "Antwerpen", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Antwerpen"], "kaarten": ["belgie"],
      "geo": { "punt": [4.40, 51.22], "codeKant": { "belgie": "rechtsonder" } }, "correctie": {} },
    { "id": "keulen", "code": "10", "naam": "Keulen", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Keulen"], "kaarten": ["hoofd"],
      "geo": { "punt": [6.96, 50.94], "codeKant": { "hoofd": "rechts" } }, "correctie": {} },
    { "id": "hamburg", "code": "11", "naam": "Hamburg", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Hamburg"], "kaarten": ["hoofd"],
      "geo": { "punt": [9.99, 53.55], "codeKant": { "hoofd": "rechtsboven" } }, "correctie": {} },
    { "id": "munchen", "code": "12", "naam": "München", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["München"], "kaarten": ["hoofd"],
      "geo": { "punt": [11.58, 48.14], "codeKant": { "hoofd": "boven" } }, "correctie": {} },
    { "id": "bordeaux", "code": "13", "naam": "Bordeaux", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Bordeaux"], "kaarten": ["hoofd"],
      "geo": { "punt": [-0.58, 44.84], "codeKant": { "hoofd": "rechtsonder" } }, "correctie": {} },
    { "id": "lyon", "code": "14", "naam": "Lyon", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Lyon"], "kaarten": ["hoofd"],
      "geo": { "punt": [4.84, 45.76], "codeKant": { "hoofd": "linksboven" } }, "correctie": {} },
    { "id": "marseille", "code": "15", "naam": "Marseille", "groep": "steden", "soort": "stip", "stijl": "stad",
      "antwoorden": ["Marseille"], "kaarten": ["hoofd"],
      "geo": { "punt": [5.37, 43.30], "codeKant": { "hoofd": "linksonder" } }, "correctie": {} },

    { "id": "atlantische-oceaan", "code": "a", "naam": "Atlantische Oceaan", "groep": "wateren", "soort": "label", "stijl": "water",
      "antwoorden": ["Atlantische Oceaan"], "kaarten": ["hoofd"],
      "geo": { "code": { "hoofd": [-9.2, 46.3] } }, "correctie": {} },
    { "id": "het-kanaal", "code": "b", "naam": "Het Kanaal", "groep": "wateren", "soort": "label", "stijl": "water",
      "antwoorden": ["Het Kanaal", "het Kanaal", "Kanaal"], "kaarten": ["hoofd"],
      "geo": { "code": { "hoofd": [-2.4, 50.05] } }, "correctie": {} },
    { "id": "noordzee", "code": "c", "naam": "Noordzee", "groep": "wateren", "soort": "label", "stijl": "water",
      "antwoorden": ["Noordzee"], "kaarten": ["hoofd"],
      "geo": { "code": { "hoofd": [3.6, 56.3] } }, "correctie": {} },
    { "id": "oostzee", "code": "d", "naam": "Oostzee", "groep": "wateren", "soort": "label", "stijl": "water",
      "antwoorden": ["Oostzee"], "kaarten": ["hoofd"],
      "geo": { "code": { "hoofd": [14.0, 55.5] } }, "correctie": {} },
    { "id": "middellandse-zee", "code": "e", "naam": "Middellandse Zee", "groep": "wateren", "soort": "label", "stijl": "water",
      "antwoorden": ["Middellandse Zee"], "kaarten": ["hoofd"],
      "geo": { "code": { "hoofd": [6.2, 41.8] } }, "correctie": {} },
    { "id": "theems", "code": "f", "naam": "Theems", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Theems"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Thames"] }, "code": { "hoofd": [-1.0, 51.3] } },
      "correctie": {} },
    { "id": "schelde", "code": "g", "naam": "Schelde", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Schelde"], "kaarten": ["belgie"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Scheldt"] }, "code": { "belgie": [3.25, 50.45] } },
      "correctie": {} },
    { "id": "maas", "code": "h", "naam": "Maas", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Maas"], "kaarten": ["hoofd", "belgie"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Meuse"] }, "code": { "hoofd": [5.6, 49.3], "belgie": [5.35, 50.55] } },
      "correctie": {} },
    { "id": "rijn", "code": "i", "naam": "Rijn", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Rijn"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Rhine"] }, "code": { "hoofd": [7.25, 50.15] } },
      "correctie": {} },
    { "id": "seine", "code": "j", "naam": "Seine", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Seine"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Seine"] }, "code": { "hoofd": [2.0, 49.1] } },
      "correctie": {} },
    { "id": "rhone", "code": "k", "naam": "Rhône", "groep": "wateren", "soort": "lijn", "stijl": "water",
      "antwoorden": ["Rhône"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "rivieren", "veld": "name_en", "waarden": ["Rhône"] }, "code": { "hoofd": [4.55, 44.6] } },
      "correctie": {} },

    { "id": "schotland", "code": "H", "naam": "Schotland", "groep": "gebieden", "soort": "vlak", "stijl": "gebied",
      "antwoorden": ["Schotland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["SCT"] }, "code": { "hoofd": [-4.3, 57.1] } },
      "correctie": {} },
    { "id": "engeland", "code": "I", "naam": "Engeland", "groep": "gebieden", "soort": "vlak", "stijl": "gebied",
      "antwoorden": ["Engeland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["ENG"] }, "code": { "hoofd": [-1.4, 52.9] } },
      "correctie": {} },
    { "id": "ruhrgebied", "code": "J", "naam": "Ruhrgebied", "groep": "gebieden", "soort": "vlak", "stijl": "gebied",
      "antwoorden": ["Ruhrgebied"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "hand", "vorm": [[6.60,51.55],[6.75,51.66],[7.20,51.69],[7.65,51.63],[7.90,51.55],[7.75,51.38],[7.30,51.33],[6.95,51.36],[6.65,51.42],[6.60,51.55]] },
               "code": { "hoofd": [7.3, 51.5] } },
      "correctie": {} },
    { "id": "vlaanderen", "code": "K", "naam": "Vlaanderen", "groep": "gebieden", "soort": "vlak", "stijl": "gebied",
      "antwoorden": ["Vlaanderen"], "kaarten": ["belgie"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["BFR"] }, "code": { "belgie": [3.75, 50.95] } },
      "correctie": {} },
    { "id": "wallonie", "code": "L", "naam": "Wallonië", "groep": "gebieden", "soort": "vlak", "stijl": "gebied",
      "antwoorden": ["Wallonië"], "kaarten": ["belgie"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["BWR"] }, "code": { "belgie": [4.4, 50.45] } },
      "correctie": {} },

    { "id": "ardennen", "code": "l", "naam": "Ardennen", "groep": "gebergten", "soort": "vlak", "stijl": "gebergte",
      "antwoorden": ["Ardennen"], "kaarten": ["belgie"],
      "geo": { "bron": { "laag": "ellips", "kaart": "belgie", "midden": [5.45, 49.95], "rx": 95, "ry": 62, "draai": -12 },
               "code": { "belgie": [5.5, 49.9] } },
      "correctie": {} },
    { "id": "alpen", "code": "m", "naam": "Alpen", "groep": "gebergten", "soort": "vlak", "stijl": "gebergte",
      "antwoorden": ["Alpen"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "band", "breedte": 62, "lijn": [[7.2,43.9],[6.6,44.8],[6.6,45.8],[7.4,46.4],[8.6,46.7],[10.3,47.0],[12.0,47.2],[13.8,47.3],[16.5,47.4]] },
               "code": { "hoofd": [8.9, 46.6] } },
      "correctie": {} },
    { "id": "pyreneeen", "code": "n", "naam": "Pyreneeën", "groep": "gebergten", "soort": "vlak", "stijl": "gebergte",
      "antwoorden": ["Pyreneeën"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "band", "breedte": 40, "lijn": [[-1.7,43.15],[-0.5,42.85],[0.8,42.7],[2.0,42.5],[3.1,42.45]] },
               "code": { "hoofd": [0.6, 42.55] } },
      "correctie": {} },

    { "id": "noord-ierland", "code": "NI", "naam": "Noord-Ierland", "groep": "plus", "soort": "vlak", "stijl": "plus-gebied",
      "antwoorden": ["Noord-Ierland"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["NIR"] }, "code": { "hoofd": [-6.75, 54.65] } },
      "correctie": {} },
    { "id": "wales", "code": "WA", "naam": "Wales", "groep": "plus", "soort": "vlak", "stijl": "plus-gebied",
      "antwoorden": ["Wales"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "eenheden", "veld": "SU_A3", "waarden": ["WLS"] }, "code": { "hoofd": [-3.7, 52.3] } },
      "correctie": {} },
    { "id": "normandie", "code": "NM", "naam": "Normandië", "groep": "plus", "soort": "vlak", "stijl": "plus-gebied",
      "antwoorden": ["Normandië"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "admin1", "land": "FRA", "veld": "region", "waarden": ["Normandie"] }, "code": { "hoofd": [0.2, 49.1] } },
      "correctie": {} },
    { "id": "bretagne", "code": "BR", "naam": "Bretagne", "groep": "plus", "soort": "vlak", "stijl": "plus-gebied",
      "antwoorden": ["Bretagne"], "kaarten": ["hoofd"],
      "geo": { "bron": { "laag": "admin1", "land": "FRA", "veld": "region", "waarden": ["Bretagne"] }, "code": { "hoofd": [-3.0, 48.1] } },
      "correctie": {} },
    { "id": "calais", "code": "CA", "naam": "Calais", "groep": "plus", "soort": "stip", "stijl": "plus-stad",
      "antwoorden": ["Calais"], "kaarten": ["hoofd"],
      "geo": { "punt": [1.86, 50.95], "codeKant": { "hoofd": "onder" } }, "correctie": {} },
    { "id": "straatsburg", "code": "SB", "naam": "Straatsburg", "groep": "plus", "soort": "stip", "stijl": "plus-stad",
      "antwoorden": ["Straatsburg"], "kaarten": ["hoofd"],
      "geo": { "punt": [7.75, 48.58], "codeKant": { "hoofd": "links" } }, "correctie": {} },
    { "id": "frankfurt", "code": "FF", "naam": "Frankfurt", "groep": "plus", "soort": "stip", "stijl": "plus-stad",
      "antwoorden": ["Frankfurt"], "kaarten": ["hoofd"],
      "geo": { "punt": [8.68, 50.11], "codeKant": { "hoofd": "rechts" } }, "correctie": {} }
  ]
}
```

Telling ter controle: 7 landen, 6 hoofdsteden, 9 steden, 11 wateren, 5 gebieden, 3 gebergten = 41 Cito; 7 Plus. Totaal 48.

Het veld `correctie` (door het correctiescherm gevuld), bijvoorbeeld:

```json
"correctie": { "hoofd": { "code": [412.5, 388.0], "stip": [405.1, 392.3] } }
```

Getallen zijn SVG-eenheden (`viewBox`), dus de plek *na* projectie. Als die er staat, gebruikt het script die plek in plaats van de berekende.

---

## 3. De kaart

### 3.1 Wat werkt (gecontroleerd op 28 november 2026)

- Internet werkt. De Natural Earth-bestanden zijn te downloaden van `https://naciscdn.org/naturalearth/10m/...` (getest, HTTP 200):
  - `cultural/ne_10m_admin_0_map_units.zip` (5,0 MB)
  - `cultural/ne_10m_admin_1_states_provinces.zip` (14,9 MB)
  - `physical/ne_10m_rivers_lake_centerlines.zip` (2,1 MB)
  - `physical/ne_10m_lakes.zip`
  - (`physical/ne_10m_rivers_europe.zip` bestaat ook, maar bevat de rivieren die we nodig hebben niet; niet gebruiken)
- De npm-registry is bereikbaar. Node v24 staat op de laptop. Python 3 met PIL is er; Python-geopakketten (shapely, pyproj) **niet**. Daarom: het script in Node.
- Gecontroleerd in de attributen:
  - *Map units* heeft `SU_A3` = `ENG`, `SCT`, `WLS`, `NIR` (VK), `BFR` (Vlaanderen, heet "Flemish"), `BWR` (Wallonië), `BCR` (Brussel), `NLX` (Nederland zonder Caribisch deel), `FXX` (Frankrijk zonder overzee, met Corsica), `DEU`, `LUX`, `IRL`. **Vlaanderen en Wallonië komen dus uit map units; admin 1 is alleen nodig voor Normandië en Bretagne.**
  - *Admin 1* voor Frankrijk heeft veld `region` met de waarden `Normandie` en `Bretagne` (nieuwe regio's). Let op: tekstvelden in de dbf zijn opgevuld met nul-tekens; altijd trimmen.
  - *Rivers + lake centerlines* heeft `name_en` = `Thames`, `Scheldt`, `Meuse`, `Rhine`, `Seine`, `Rhône` (de Rijn bestaat uit meerdere stukken; neem alle stukken met `name_en` = `Rhine`; de Rhône heeft ook een stuk door het Meer van Genève, featurecla `Lake Centerline`, dat mag erbij).

### 3.2 Het hulpscript `tools/kaart/maak-kaart.mjs`

Eenmalig draaien: `cd tools/kaart && npm install && node maak-kaart.mjs west-europa`. Uitvoer: `opdrachten/west-europa/kaart.svg`.

Stappen:

1. **Downloaden** (alleen als `data/` nog leeg is) van de vijf zip-bestanden hierboven en uitpakken in `data/`.
2. **Voorbewerken met mapshaper** (als bibliotheek: `mapshaper.runCommands`, of als CLI via `npx mapshaper`):
   - inlezen, `-clip bbox=-14,36,19,63` (ruim om de kaart heen),
   - `-simplify 15% keep-shapes` (doel: hele SVG onder 700 kB),
   - per laag naar GeoJSON in het geheugen of in `data/tmp/`.
   - Grenslijnen maken met `-lines`: kust (buitenlijn) apart van landsgrenzen (lijnen tussen verschillende `ADM0_A3`) en regiogrenzen (lijnen tussen `ENG`/`SCT`/`WLS`, en in de uitsnede tussen `BFR`/`BWR`/`BCR`).
3. **Projecteren met d3-geo**: `geoConicConformal()` (Lambert conform kegel, zoals in de schoolatlas), `.parallels([44, 58])`, `.rotate([-2.5, 0])`, en dan `.fitExtent([[0,0],[1000,1400]], ...)` op een MultiPoint van vier punten: `[-11, 51]` (links), `[15.7, 51]` (rechts), `[2.5, 61]` (boven), `[2.5, 38.8]` (onder). Controle achteraf: Shetland moet bovenaan net in beeld zijn, de bovenkant van Sardinië onderaan rechts, Berlijn ruim binnen de rechterrand, de westkust van Ierland met wat zee links ervan. Als het erg afwijkt van de foto: alleen `rotate` (tussen 0 en -5) en de vier punten bijstellen.
4. **Uitsnede België**: tweede projectie, zelfde type, `fitExtent` met de punten `[2.4, 49.35]` en `[6.5, 51.55]` binnen het kader (zie 3.5). Alles in de uitsnede wordt afgeknipt met een `clipPath` in de vorm van het kader.
5. **SVG schrijven** met coördinaten afgerond op 1 decimaal, met de lagen en id's uit 3.3 en de kleuren uit 3.4.
6. **Correcties toepassen**: staat er in `opdracht.json` bij een item `correctie.<kaart>.code` of `.stip`, gebruik dan die plek.
7. **Controlerapport** naar de terminal: per item of het gevonden is (bijvoorbeeld "rivier Meuse: 2 stukken"), en een waarschuwing als een item uit `opdracht.json` geen vorm heeft gekregen.

### 3.3 Opbouw van kaart.svg en de id's

```
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400" id="topokaart">
  <defs> clipPaths (land-hoofd, land-belgie, kader-belgie), <style> met de klassen </style> </defs>
  <g id="hoofd" data-kaart="hoofd">
    <rect class="zee" .../>
    <g class="laag-land">      landvlakken (overige landen + items)  </g>
    <g class="laag-meren">     meren in zeekleur                       </g>
    <g class="laag-gebergte" clip-path="url(#land-hoofd)"> Alpen, Pyreneeën </g>
    <g class="laag-kust">      kustlijnen                              </g>
    <g class="laag-grenzen">   landsgrenzen, regiogrenzen (gestreept)  </g>
    <g class="laag-rivieren">  rivieren                                </g>
    <g class="laag-lijnen">    stippellijn VK, rand Ruhrgebied          </g>
    <g class="laag-raak">      onzichtbare raakvlakken (Normandië, Bretagne, rivier-raaklijnen) </g>
    <g class="laag-stippen">   stadsstippen                            </g>
    <g class="laag-codes">     alle codes (tekst)                      </g>
  </g>
  <g id="belgie" data-kaart="belgie">
    <path class="kader-belgie" .../>   (witte rand)
    <g clip-path="url(#kader-belgie)"> zelfde lagen als hierboven </g>
  </g>
  <g id="namen"></g>   (leeg; hier zet de app de ingevulde namen)
</svg>
```

**Regels voor id's en kenmerken** (hier leunen alle andere taken op):

- Elk element dat bij een item hoort heeft `data-item="<item-id>"` en `data-rol="<rol>"`.
- `id` = `<kaart>-<item-id>-<rol>`, bijvoorbeeld `hoofd-brussel-stip`, `belgie-brussel-stip`, `hoofd-frankrijk-vlak`.
- Rollen: `vlak` (gevuld gebied), `lijn` (zichtbare rivier), `raak` (onzichtbaar raakvlak of brede raaklijn), `stip` (cirkel), `code` (tekst).
- Een vlak dat uit meerdere stukken bestaat is een `<g>` met die id; daarbinnen gewone `<path>`'s. Het **VK** is een `<g id="hoofd-verenigd-koninkrijk-vlak" data-item="verenigd-koninkrijk" data-rol="vlak">` met daarin de vier delen, die zelf weer `data-item` hebben: `hoofd-schotland-vlak`, `hoofd-engeland-vlak`, `hoofd-wales-vlak`, `hoofd-noord-ierland-vlak`. Een tik op Engeland raakt dus *twee* items (engeland en verenigd-koninkrijk); de app zoekt alle voorouders met `data-item` op.
- **België** op de hoofdkaart: `<g id="hoofd-belgie-vlak">` met de drie delen (zonder eigen item, geen binnengrenzen). In de uitsnede: `belgie-vlaanderen-vlak`, `belgie-wallonie-vlak` en een Brussel-gewest zonder item, met een eigen dunne rand (het rondje om 3).
- **Normandië en Bretagne**: alleen als `raak` (doorzichtig, `fill="transparent"`, geen rand). Op de foto zijn ze niet afgebakend; alleen de code staat erin.
- **Rivieren**: zichtbare `lijn` plus een tweede, onzichtbaar pad met rol `raak` (zelfde vorm, `stroke="transparent"`, `stroke-width="14"`, `pointer-events="stroke"`), zodat een vinger de rivier makkelijk raakt.
- **Zeeën** hebben alleen een `code`. Raken gaat via "dichtstbijzijnde zeecode" (zie 4.3).
- Landvlakken die geen item zijn: `class="land land-overig"`, zonder `data-item`.
- Codes: `<text data-item=".." data-rol="code" class="code code-<stijl>" text-anchor="middle" dominant-baseline="central">`. Bij steden gebruikt het script `codeKant` om de tekst naast de stip te zetten (bij `links` is text-anchor `end`, bij `rechts` `start`).
- Stippen: `<circle r="3.2" class="stip">`.

### 3.4 Kleuren (gecorrigeerd voor zon en schaduw)

Gemeten op de foto's (plekken zonder zonnestreep), daarna lichter en minder grauw gemaakt omdat papier onder lamplicht donkerder en geler oogt dan het drukwerk is.

| Onderdeel | Hex | Opmerking |
|---|---|---|
| Zee, meren | `#a8bdc9` | grijsblauw |
| Kustlijn | `#2b86c5` | dikte 0,8 |
| Rivieren | `#2b86c5` | dikte 1,6, ronde uiteinden |
| Ierland | `#f3e88e` | lichtgeel, iets voller dan "overige" |
| Overige landen | `#f2ecb3` | bleek lichtgeel (Spanje, Italië, Scandinavië, Polen …) |
| Verenigd Koninkrijk (ook Noord-Ierland) | `#9fbe7e` | groen |
| Nederland | `#f2973e` | oranje |
| België (hoofdkaart en uitsnede) | `#a39d4c` | olijfgroen |
| Luxemburg | `#5e7044` | donkergroen |
| Duitsland | `#f7e43c` | geel |
| Frankrijk (ook Corsica) | `#a3a3d8` | lila/paars |
| Gebergtevlek | `#8f8377`, `fill-opacity: 0.85` | grijsbruin, landgrenzen blijven zichtbaar |
| Landsgrens | `#6d5b4b` | dikte 0,9 |
| Regiogrens (Schotland/Engeland/Wales, Vlaanderen/Wallonië) | `#6d5b4b` | dikte 0,8, `stroke-dasharray: 3 2` |
| Stippellijn VK en rand Ruhrgebied | `#4d4d4d` | zie 3.5 |
| Stadsstip | `#1a1a1a` | straal 3,2 |
| Codes | zie `codestijlen` | rood `#d6204e`, blauw `#1f78c1`, zwart `#1a1a1a`, plus grijs `#5a5a5a`, plus donker `#2b2b2b` |
| Kader uitsnede | wit `#ffffff` 7 breed, met buitenlijn `#9a9a9a` 1 breed | |
| Titelbalk en kopjes (app) | `#2c74b3` | witte vette tekst |

Zet deze waarden ook in `tools/kaart/stijl.json`, zodat ze op één plek staan.

### 3.5 Bijzondere onderdelen

- **Gebergtevlekken (Alpen, Pyreneeën)**: geen vlak uit de geodata, maar een dikke lijn: `<path d="..." fill="none" stroke="#8f8377" stroke-opacity="0.85" stroke-width="<breedte>" stroke-linecap="round" stroke-linejoin="round">`. De lijn gaat door de punten in `geo.bron.lijn`, vloeiend gemaakt met `d3.line().curve(d3.curveCatmullRom)` (zit in d3-shape; mag ook met eigen Catmull-Rom-code). Laag `laag-gebergte` ligt boven de landkleur en onder grenzen en rivieren, en wordt afgeknipt op het land (`clip-path="url(#land-hoofd)"`), net als op de foto. Voor raken: `pointer-events="stroke"`. Vergelijk de Alpenboog met de detailfoto zuid: de boog loopt van boven Nice langs de Frans-Italiaanse grens omhoog, buigt over Zwitserland en loopt door Oostenrijk de kaart uit; de Po-vlakte binnen de boog blijft geel.
- **Ardennen** (alleen uitsnede): een `<ellipse>` met midden op de geprojecteerde `midden`, `rx`/`ry` in SVG-eenheden, gedraaid met `transform="rotate(draai cx cy)"`. Zelfde kleur, afgeknipt op land. Op de foto bedekt de vlek het zuidoosten van België en loopt hij over de grens heen door in Luxemburg en Frankrijk.
- **Stippellijn rond het VK**: een gesloten, vloeiende lijn (`d3.curveCatmullRomClosed`) door deze punten (lon, lat), met de klok mee vanaf zuidwest van Cornwall:
  `[-6.6,49.6] [-8.2,51.0] [-6.6,52.6] [-5.8,53.6] [-6.3,54.0] [-7.6,54.05] [-8.4,54.6] [-7.6,55.5] [-8.0,56.8] [-7.9,58.4] [-6.0,59.3] [-2.8,61.0] [-0.3,61.0] [0.2,59.5] [-0.6,57.8] [0.8,55.2] [2.2,53.3] [2.0,51.4] [1.0,50.5] [-1.5,50.25] [-4.0,49.9]`
  Opmaak: `stroke="#4d4d4d" stroke-width="1.6" stroke-dasharray="0.1 4.5" stroke-linecap="round" fill="none"` (ronde puntjes). De lijn moet heel Groot-Brittannië, Noord-Ierland, Man, de Hebriden, Orkney en Shetland omsluiten, en Ierland niet. Vergelijk met de detailfoto noord en stel punten bij waar de lijn door land gaat. De code **B** staat in de Noordzee buiten de lijn.
- **Ruhrgebied**: het vlak uit `geo.bron.vorm`, gevuld met de kleur van Duitsland, met rand `stroke="#333" stroke-width="0.9" stroke-dasharray="1.5 2"`. Code J erin.
- **Uitsnede België**: linksonder, over de hoofdkaart heen (Golf van Biskaje en Noord-Spanje vallen eronder, net als op de foto). Kader als pad in SVG-eenheden: `M0,1035 L265,1035 L380,1150 L380,1400 L0,1400 Z` (rechtsboven een schuine hoek). Binnen de uitsnede: België in olijfgroen, **alle buurlanden (ook Nederland) in "overige landen"-lichtgeel**, zee grijsblauw, Schelde en Maas met codes, Brussel en Antwerpen met stippen, taalgrens Vlaanderen/Wallonië gestreept, Brussels gewest met een dunne rand, Ardennenvlek. Grenzen van buurlanden in de uitsnede wel tekenen.
- **Overige rivieren** (alleen decoratie, geen item): Elbe, Loire, Garonne, Main, Mosel, Donau uit dezelfde rivierlaag, zelfde blauw, dikte 1,1.
- **Wat niet op de kaart komt**: de titel (die staat in de app), handschrift, de nummering van de pagina.

### 3.6 Plaats van de codes volgens de foto's

De geschatte posities in `opdracht.json` komen uit de drie kaartfoto's. Aandachtspunten voor wie de kaart nakijkt:

- **B** staat in de Noordzee, oostelijk van de stippellijn, ter hoogte van Noord-Engeland.
- **E** staat onder de 3 van Brussel; **F** op Luxemburg met de 4 er rechtsonder.
- **NI**, **WA**, **NM** en **BR** zijn grijs en schuin; **CA**, **SB** en **FF** staan rechtop naast een stip.
- **h** staat op de hoofdkaart in Frankrijk langs de Maas, ten zuiden van België.
- **f** staat ten westen van Londen, net onder de Theems.
- **J** staat in het gestippelde vlakje, ten oosten van de Rijn en ten noordoosten van Keulen (10).

---

## 4. Schermen en gedrag

### 4.1 Algemeen

- Bovenaan elk scherm een blauwe balk (`#2c74b3`) met titel, een terugknop links en rechts de knop **geluid aan/uit** (luidspreker-icoon als inline SVG).
- Lettertype Arimo. Basisgrootte 18 px; op schermen breder dan 1000 px 17 px.
- **Raakvlakken**: alle knoppen en kaartjes minstens 48 × 48 CSS-pixels, 8 px tussenruimte.
- **Liggend** (breedte ≥ hoogte, en altijd op de laptop): kaart links (ongeveer 64% van de breedte), paneel rechts.
  **Staand**: kaart boven (ongeveer 58% van de hoogte), paneel onder.
  Wissel met een CSS-mediaquery `(orientation: portrait)`; de kaart past zich aan zonder herladen.
- Pagina zelf scrolt niet tijdens het oefenen (`overflow: hidden` op het oefenscherm, `touch-action: none` op kaart en kaartjes). Lijsten in het paneel mogen wel scrollen.
- Router met hash, zodat de terugknop van Android werkt:
  `#/start`, `#/opdracht/west-europa`, `#/oefen/west-europa/slepen`, `#/oefen/west-europa/aanwijzen`, `#/oefen/west-europa/typen`, `#/toets/west-europa/typen`, `#/uitslag/west-europa`, `#/correctie/west-europa`.
  De sessiegegevens (welke items) gaan in het geheugen mee. Wordt de pagina herladen midden in een ronde, dan gaat de app terug naar het opdrachtscherm.
- `prefers-reduced-motion`: geen confetti, geen vliegende namen; wel kleurflits en geluid.

### 4.2 Kaartviewer (gedeeld door alle oefenschermen)

- De SVG wordt als tekst opgehaald en **inline** in de pagina gezet (niet als `<img>`), zodat je er elementen in kunt aanklikken en kleuren.
- **Inzoomen** door de `viewBox` aan te passen (blijft scherp):
  - laptop: muiswiel zoomt rond de muis; slepen met de muis op de kaart schuift (alleen als ingezoomd);
  - tablet: knijpen met twee vingers zoomt, één vinger schuift (alleen als ingezoomd; anders is één vinger een tik);
  - altijd zichtbare knoppen rechtsonder op de kaart: **+**, **−**, **passend** (hele kaart), **België** (zoomt naar de uitsnede).
  - Zoom tussen 1× en 6×.
- Een **tik** is: aanraken en loslaten binnen 350 ms en minder dan 10 px bewegen.
- Namen die al goed zijn verschijnen als een **pil** (wit vlak, afgeronde hoeken, donkere tekst 13 eenheden) naast de code, in de laag `#namen`. Bij items die op twee kaarten staan op beide.

### 4.3 Raakregel (slepen en aanwijzen)

Op een punt op het scherm verzamelt de app alle items die "eronder" liggen:

1. stippen binnen 24 CSS-px van het punt;
2. codes binnen 24 CSS-px;
3. rivieren (rol `raak`, de brede onzichtbare lijn);
4. vlakken die het punt bevatten (`document.elementsFromPoint` en dan van elk element alle voorouders met `data-item`);
5. ligt het punt alleen op zee: de zee-code die het dichtst bij is (alleen zeeën met een code op die deelkaart).

Het antwoord is **goed als het juiste item in die verzameling zit**. Dat is ruim, met opzet: wie "Alpen" in de band boven Frankrijk sleept, krijgt het goed, en wie daar "Frankrijk" neerlegt ook. 24 px is in CSS-pixels, dus bij inzoomen wordt het raakgebied op de kaart vanzelf kleiner.

### 4.4 Startscherm

- Titel "Topo" in de blauwe balk; tandwiel rechts voor instellingen.
- Per opdracht een grote kaart (minstens 120 px hoog) met: titel, klein voorbeeld van de kaart (de SVG verkleind), **3 rijtjes sterren** (niveau 1, 2, 3, elk 0–3 sterren, goud `#f5b301`, lege ster grijs), en het **laatste toetscijfer** met datum ("Laatste toets: 8,2 op 27 nov").
- Tik op de kaart → opdrachtscherm.
- Instellingen (paneel dat openschuift): geluid aan/uit, "half punt voor een kleine tikfout" aan/uit, en onderaan klein: "Correctiescherm (voor ouders)".

### 4.5 Opdrachtscherm (kiezen)

- Links (staand: boven) de **groepen** als grote vinkvakken, in twee blokken met blauw kopje: **Cito 100 TOPO** (Landen 7, Hoofdsteden 6, Steden 9, Wateren 11, Gebieden 5, Gebergten 3) en **Plus TOPO**. Achter elke groep het aantal.
- Plus TOPO klapt open: per item een rond bolletje (zoals op het werkblad) dat je aan of uit tikt: "NI Noord-Ierland" enz. De groep Plus TOPO aanvinken zet alle bolletjes aan.
- Snelkeuzes: "Alles Cito" en "Alles".
- Rechts (staand: onder) vier grote knoppen:
  - **Niveau 1 – Slepen** (met sterren van dat niveau)
  - **Niveau 2 – Aanwijzen**
  - **Niveau 3 – Typen**
  - **Toets** (andere kleur), met eronder drie kleine keuzerondjes: *typen* (standaard), aanwijzen, slepen.
- Onder de knoppen: "Je oefent 41 items". Knoppen zijn grijs als er niets is aangevinkt.
- De keuze wordt onthouden (per opdracht).

### 4.6 Slepen (niveau 1)

- Paneel: **voortgangsbalk** bovenaan ("12 van 41"), **reeksteller** daarnaast, en een bakje met **naamkaartjes** (wit, afgeronde hoeken, schaduw, tekst 18 px, minstens 48 px hoog). Liggend 8 kaartjes tegelijk in één kolom, staand 6 in twee rijen. Een kaartje dat geplaatst is wordt aangevuld met een nieuw uit de stapel (willekeurige volgorde).
- Slepen met Pointer Events (`pointerdown` op het kaartje, `setPointerCapture`):
  - er komt een "zwevende" kopie die meebeweegt;
  - **bij aanraken** zweeft het kaartje **56 px boven de vinger** met een klein driehoekje eronder; het **puntje van het driehoekje** is het mikpunt (anders zie je niet waar je het neerlegt). Bij de muis is het mikpunt de muispunt zelf;
  - terwijl je sleept licht het item onder het mikpunt zacht op (dunne witte rand), zodat je ziet waar het terechtkomt.
- Loslaten:
  - **goed** (raakregel 4.3): kaartje schuift naar de code (180 ms), wordt een pil op de kaart, plop-geluid, vlak/stip licht op, sterretjes, reeks +1;
  - **fout**: laag geluidje, kaartje schudt en veert terug in het bakje, reeks terug naar 0. Na **2 keer fout** met hetzelfde kaartje knippert de juiste plek 2 seconden (hulp);
  - **naast de kaart losgelaten**: kaartje gaat zonder geluid terug, telt niet als fout.
- Een fout kaartje blijft gewoon in het bakje (het komt dus vanzelf terug) maar telt niet meer als "in één keer goed".
- Klaar als alle kaartjes geplaatst zijn → feest (6a) → uitslagscherm (oefenvariant).

### 4.7 Aanwijzen (niveau 2)

- Paneel: grote opdracht "**Wijs aan: Lyon**" (naam 28 px vet), daaronder kleiner de groep ("stad"), voortgangsbalk en reeksteller, en een knop **"Weet ik niet"**.
- De leerling tikt op de kaart. Raakregel 4.3.
  - **goed**: plek licht op, pil met de naam verschijnt, ding-geluid, sterretjes vanaf het tikpunt, volgende naam;
  - **fout**: het aangetikte item kleurt even zacht rood (300 ms), laag geluidje, het panel schudt licht. Na 2 keer fout knippert de juiste plek en gaat de app na 1,5 s door. Het item komt later terug (4.10).
  - **"Weet ik niet"**: juiste plek knippert, telt als fout.
- Pannen en zoomen blijven werken; een tik telt alleen als het geen veeg was.

### 4.8 Typen (niveau 3)

- De code van het item krijgt een **pulserende ring** (oranje `#ff8a00`, 2 px, groeit van 14 naar 22 eenheden en terug, 1,2 s, herhalend). Staat het item ook in de uitsnede, dan pulseert het op beide plekken. Is de kaart smal (< 600 px) en staat het item alleen in de uitsnede, dan zoomt de kaart naar de uitsnede.
- Paneel: "Welke naam hoort bij **h**?" (de code in zijn eigen stijl en kleur), invulveld (20 px, minstens 56 px hoog, `autocapitalize="sentences"`, `autocomplete="off"`, `autocorrect="off"`, `spellcheck="false"`), knop **Controleer**, knop **Weet ik niet**, en een rij **tekenknoppen** `ë ü ô é` (elk 48 × 48 px) die het teken op de plek van de cursor invoegen en de focus in het veld laten.
- **Enter** = controleren.
  - **goed**: ding-geluid, de getypte naam vliegt van het invulveld naar de code (500 ms) en wordt een pil, reeks +1, veld leeg, volgende code;
  - **half goed** (alleen als de instelling aanstaat): telt als half; de pil toont de juiste spelling; geluid = ding zonder reekshoogte; tekst "Bijna! Het is **Pyreneeën**";
  - **fout**: laag geluidje, veld schudt, onder het veld 2 s "Het is: **Rhône**" (juiste naam groot), daarna door. Item komt later terug.
- Tablet: het schermtoetsenbord schuift omhoog. Gebruik `window.visualViewport` om het paneel boven het toetsenbord te houden; staand staat het invulveld bovenaan het paneel, direct onder de kaart.

### 4.9 Toets

- Zelfde schermen als 4.6–4.8, met deze verschillen:
  - geen geluid en geen effect per antwoord, geen reeksteller, geen hulp, geen "Weet ik niet" (wel een knop **Sla over**, telt als fout);
  - elk item komt één keer; een antwoord staat vast;
  - typen: na Enter direct de volgende code; de pil op de kaart toont wat de leerling typte, in neutraal grijs;
  - slepen: een losgelaten kaartje blijft liggen op de plek waar het werd neergelegd (op het item volgens de raakregel, eerste treffer), ook als het fout is; aanwijzen: alleen een neutrale stip waar getikt is;
  - de voortgangsbalk blijft wel.
- Bovenaan een knop **Inleveren**; die vraagt "Weet je het zeker? Er zijn nog 5 open" als niet alles af is (open = fout).

### 4.10 Herhalen bij oefenen

Een fout item wordt teruggezet in de wachtrij op **3 plaatsen verder** (of achteraan als er minder over zijn). Het blijft terugkomen tot het goed is. Bij slepen gebeurt dit vanzelf doordat het kaartje in het bakje blijft.

### 4.11 Uitslag

- **Toets**: groot cijfer dat oploopt van 1,0 naar het eindcijfer (1,5 s), "33 van 41 goed", daaronder de **foutenlijst**: per fout de code (in zijn stijl), de juiste naam, en wat de leerling gaf (doorgestreept). Knoppen: **Alleen de fouten oefenen** (start een oefenronde in dezelfde vorm als de toets met alleen die items), **Opnieuw**, **Naar start**.
- **Oefenen**: geen cijfer, wel "In één keer goed: 35 van 41", de verdiende **sterren** (vallen één voor één in, 300 ms per ster) en dezelfde knoppen.
- Bij de foutenlijst kan de leerling op een regel tikken: de kaart ernaast toont die plek.

### 4.12 Correctiescherm (voor Pieter)

- Bereikbaar via instellingen op het startscherm (of `#/correctie/west-europa`).
- Kaart groot, links of boven; rechts een lijst van alle 48 items gegroepeerd.
- Tik een item in de lijst: alle onderdelen ervan krijgen een felle rand, kaart zoomt erheen.
- **Verslepen**: code-tekst en stip zijn met vinger of muis te verslepen (per deelkaart). Bij een stad beweegt de code mee als je de stip sleept; de code apart slepen kan ook.
- **Bewerken** per item: code, naam, toegestane schrijfwijzen (één per regel), groep, op welke kaarten. Toevoegen van een nieuw item (voor de twee lege Plus TOPO-regels): kies een stip en tik de plek op de kaart.
- Knop **"Raakvlakken tonen"**: maakt de onzichtbare raakvlakken (Normandië, Bretagne, rivier-raaklijnen) half doorzichtig rood, en toont de 24 px-cirkels.
- Wijzigingen worden direct lokaal bewaard (opslag `correcties`) en meteen in de app gebruikt. Bovenaan een gele balk: "Er zijn lokale correcties".
- Knoppen: **Download opdracht.json** (met het `correctie`-veld per item ingevuld, verschuivingen in SVG-eenheden), **Download kaart.svg** (de aangepaste SVG), **Correcties wissen**. Pieter zet die bestanden daarna zelf in de projectmap.

---

## 5. Speelgevoel: geluiden en effecten

### 5.1 Geluiden (Web Audio, geen bestanden)

- Eén `AudioContext`, pas aangemaakt bij de eerste tik of toets (browsers blokkeren geluid vóór een gebruikersactie). Hoofdvolume (`GainNode`) 0,6. Knop geluid uit = hoofdvolume 0 en de keuze bewaren.
- Elk geluid: oscillator → eigen gain (envelop) → hoofdvolume. Een envelop is: volume in een paar milliseconden omhoog, dan met `exponentialRampToValueAtTime` naar 0,001 (nooit naar 0, dat mag niet bij exponentieel).
- **Reekshoogte**: bij plop en ding gaan alle frequenties omhoog met factor `2^(n/12)`, waarbij `n = min(reeks − 1, 12)`. Elke goede achter elkaar is dus een halve toon hoger, tot een octaaf.

| Geluid | Wanneer | Golfvorm | Toonhoogte | Duur en envelop | Volume |
|---|---|---|---|---|---|
| **plop** | goed gesleept | sine | glijdt van 880 Hz naar 260 Hz in 90 ms (`exponentialRamp` op de frequentie) | aanzet 4 ms, uitsterven tot 140 ms | 0,45 |
| **ding** | goed getypt / goed aangewezen | twee sines tegelijk: 1318,5 Hz (E6) en 2637 Hz (een octaaf hoger) | vast | aanzet 3 ms, uitsterven over 700 ms | 0,30 en 0,10 |
| **fout** | fout antwoord | triangle, door een lowpass-filter op 900 Hz | glijdt van 220 Hz naar 165 Hz in 220 ms | aanzet 10 ms, uitsterven tot 260 ms | 0,20 (zacht, niet straffend) |
| **mijlpaal** | reeks bereikt 5, 10, 15 … | triangle | drie tonen snel na elkaar: 784, 988, 1175 Hz (G5, B5, D6), elk 70 ms, 60 ms uit elkaar | elke toon 4 ms aanzet, 120 ms uitsterven | 0,25 |
| **jingle** | ronde klaar / uitslag | triangle + sine een octaaf lager op halve sterkte | C5 523,25 – E5 659,25 – G5 783,99 – C6 1046,5 Hz, om de 130 ms; daarna het akkoord C5+E5+G5+C6 samen | losse tonen 180 ms; slotakkoord 900 ms uitsterven | 0,25 per toon, akkoord 0,12 per toon |
| **tik** | cijfer telt op (per stap van 0,1) | sine | 2000 Hz | 2 ms aanzet, 25 ms uitsterven | 0,05 |
| **ster** | ster valt in bij uitslag | sine | 1568 Hz (G6), tweede ster 1760, derde 2093 | 3 ms aanzet, 250 ms uitsterven | 0,2 |

Tijdens een **toets**: geen enkel geluid tot het uitslagscherm.

### 5.2 Effecten

| Effect | Hoe |
|---|---|
| **Vastklikken** (slepen goed) | zwevend kaartje beweegt in 180 ms naar de codeplek, `cubic-bezier(.34,1.56,.64,1)` (schiet een klein beetje door), wordt dan de pil; pil schaalt van 1,25 naar 1 in 150 ms |
| **Oplichten** | bij een vlak: een kopie van de vorm met witte vulling die van doorzichtigheid 0 → 0,55 → 0 gaat in 600 ms; bij een stip: een ring die groeit van straal 4 naar 26 eenheden en vervaagt in 500 ms; bij een rivier: lijn even 3× zo dik in wit-blauw `#e8f4ff`, 500 ms |
| **Sterretjes** | 8 kleine vijfpuntige sterren (12 px, goud `#ffc93c`, donkere rand) vanuit het punt, elk in een willekeurige richting 40–90 px ver, draaiend (0–180°), vervagend, 650 ms, `ease-out`; daarna weg uit de pagina |
| **Schudden** | `translateX`: 0, −8, 8, −6, 6, −3, 0 px in 350 ms; daarna (bij slepen) terug naar het bakje in 250 ms |
| **Rood flitsen** (fout aanwijzen) | aangetikt vlak kort `#e5484d` met doorzichtigheid 0,35, 300 ms |
| **Vliegen** (goed getypt) | kopie van de tekst, `position: fixed`, van het invulveld naar de codeplek (`getBoundingClientRect`), 500 ms `ease-in-out`, met een kleine boog (eerst 30 px omhoog), daarna de pil |
| **Reeksteller** | "Reeks 4" in een rond label; bij elke +1 springt het (schaal 1 → 1,3 → 1, 200 ms); vanaf 5 kleurt het oranje, vanaf 10 rood-oranje; bij een fout schuift het terug naar 0 zonder drama |
| **Voortgangsbalk** | dun (10 px) blauw op lichtgrijs, breedte = gedaan/totaal, overgang 300 ms; tekst "12 van 41" ernaast |
| **Hulp-knipperen** | de juiste plek: oranje rand `#ff8a00`, 3 keer aan/uit in 2 s |
| **Confetti** | `<canvas>` over het hele scherm, 120 snippers (rechthoekjes 6×10 px) in de kaartkleuren (`#f2973e #f7e43c #9fbe7e #a3a3d8 #2b86c5 #d6204e`), starten bovenaan in het midden, vallen met zwaartekracht en wapperen (draaien), 2,5 s, daarna canvas weg |
| **Cijfer optellen** | getal loopt in stappen van 0,1 van 1,0 naar het cijfer in 1,5 s (met tik-geluid per stap, maximaal 1 tik per 30 ms), schrijfwijze met komma ("8,2"); bij 5,5 of hoger daarna confetti + jingle, lager: alleen jingle en een vriendelijke tekst "Oefen de fouten nog even, dan lukt het!" |

---

## 6. Nakijken, cijfer en opslag

### 6.1 Typen nakijken (`nakijken.js`)

Stappen bij het vergelijken van wat de leerling typte met elk van de `antwoorden`:

1. **Opschonen** van de invoer: spaties aan begin en eind weg, dubbele spaties worden één spatie, Unicode normaliseren naar NFC (`ë` getypt als e + trema-teken wordt hetzelfde als `ë`), rechte en kromme aanhalingstekens/apostrofs gelijk maken.
2. **Exact gelijk** aan één van de `antwoorden` → **goed (1)**. Hoofdletters en trema's/accenten tellen dus mee: `belgie`, `Belgie` en `belgië` zijn fout; `België` is goed.
3. **"Het Kanaal"**: goed met en zonder "Het": `Het Kanaal`, `het Kanaal` en `Kanaal` staan als antwoorden in het bestand. Het nakijken weet daar niets speciaals van; het bestand regelt het.
4. **Halve punt** (alleen als de instelling aanstaat, standaard uit): als de invoer precies **één bewerking** verschilt van een antwoord (één letter te veel, te weinig, anders, of twee buurletters omgewisseld; "Damerau-Levenshtein-afstand 1") en het antwoord minstens 4 tekens heeft → **half goed (0,5)**. Een verkeerde hoofdletter of een vergeten trema is ook één bewerking en telt dus ook als half.
5. Anders **fout (0)**.

Bij slepen en aanwijzen is het goed of fout; halve punten bestaan daar niet.

### 6.2 Cijfer

`cijfer = 1 + 9 × (goed ÷ totaal)`, afgerond op één decimaal (`Math.round(x * 10) / 10`). `goed` mag halve punten bevatten. Tonen met komma: 33 van 41 → 1 + 9 × 0,8049 = 8,24 → **8,2**. Totaal = alle items in de toets, ook overgeslagen/open items.

### 6.3 Sterren

`score = items in één keer goed ÷ totaal` van de oefenronde. 0 sterren onder 60%, 1 ster vanaf 60%, 2 vanaf 80%, 3 bij 100%. Alleen als alle zes Cito-groepen in de ronde zaten; anders toont de uitslag "Sterren verdien je met alle Cito-groepen". Halve punten tellen bij sterren als fout.

### 6.4 Wat lokaal bewaard wordt

Eén sleutel in `localStorage`: `topo.v1`, met JSON. Alleen `opslag.js` leest en schrijft hem (met try/catch: als opslag niet werkt, werkt de app gewoon zonder te onthouden).

```json
{
  "instellingen": { "geluid": true, "halvePunten": false },
  "opdrachten": {
    "west-europa": {
      "sterren": { "1": 2, "2": 0, "3": 1 },
      "keuze": { "groepen": ["landen","hoofdsteden","steden","wateren","gebieden","gebergten"], "plus": ["noord-ierland","calais"], "toetsvorm": "typen" },
      "toetsen": [
        { "datum": "2026-11-28T14:05:00", "vorm": "typen", "cijfer": 8.2, "goed": 33, "totaal": 41,
          "fouten": [ { "id": "rhone", "gegeven": "Rhone" } ] }
      ]
    }
  },
  "correcties": {
    "west-europa": { "opdracht": { "...": "volledige gecorrigeerde opdracht.json" }, "svg": "<svg ...>...</svg>" }
  }
}
```

De lijst `toetsen` houdt de laatste 20 bij. Het startscherm toont de laatste.

---

## 7. Bouwtaken

Vijf taken die **tegelijk** kunnen lopen. Elke taak raakt alleen haar eigen bestanden. Wie een module van een andere taak nodig heeft, programmeert tegen de afspraken hieronder en maakt voor het testen zo nodig een tijdelijk nep-bestand **in `tests/`** (niet in `js/`).

### 7.0 Gedeelde afspraken (contract)

**Schermmodules** (`js/schermen/*.js`) exporteren:

```
export function open(container, params, app)   // bouwt het scherm in container (een <main>)
export function sluit()                         // ruimt op: luisteraars, timers, kaart.vernietig()
```

**`params`** voor oefen- en toetsschermen:

```
{ opdrachtId, opdracht, svgTekst, itemIds: [...], modus: "oefen" | "toets", vorm: "slepen" | "aanwijzen" | "typen", niveau: 1 | 2 | 3 | null }
```

**`app`** (gemaakt in `main.js`):

```
app.ga(scherm, params)      // scherm: "start" | "kiezen" | "slepen" | "aanwijzen" | "typen" | "uitslag" | "correctie"
app.opslag                  // de module opslag.js
app.geluid                  // de module geluid.js
app.effecten                // de module effecten.js
app.ui                      // de module ui.js
app.laadOpdracht(id)        // → Promise<{ opdracht, svgTekst }> (met lokale correcties toegepast)
```

Een oefen-/toetsscherm eindigt met `app.ga("uitslag", { opdrachtId, opdracht, svgTekst, modus, vorm, niveau, itemIds, resultaat })` waarbij `resultaat` komt uit `sessie.resultaat()`.

**`kaart.js`** (taak 3):

```
maakKaart(container, svgTekst, { opdracht }) → kaart
kaart.svg                                   // het <svg>-element
kaart.itemsOnder(clientX, clientY) → string[]   // raakregel 4.3, item-id's
kaart.markeer(itemId, soort)               // soort: "focus" (pulserend, blijft) | "goed" | "fout" | "hint" | "zweef" | "neutraal"
kaart.wisMarkering(itemId?)                // zonder id: alles
kaart.zetNaam(itemId, tekst, { neutraal })  // pil op alle deelkaarten waar het item staat
kaart.wisNamen()
kaart.codePlekken(itemId) → [{ kaart, x, y }]   // schermcoördinaten (client) van het midden van de code
kaart.toon(itemId)                         // zoomt/schuift zodat het item goed zichtbaar is
kaart.zoom(factor), kaart.passend(), kaart.naarUitsnede("belgie")
kaart.toonRaakvlakken(aan)                 // voor het correctiescherm
kaart.vernietig()
// gebeurtenis op kaart.svg:
"kaart-tik"  detail: { items: string[], clientX, clientY }   (alleen echte tikken, geen vegen)
```

**`sessie.js`** (taak 4):

```
maakSessie({ items, modus, vorm }) → sessie      // items = item-objecten uit opdracht.json
sessie.volgende() → item | null                 // null = klaar
sessie.antwoord(itemId, punten, gegeven)        // punten 1 | 0.5 | 0; gegeven = tekst of item-id
sessie.reeks → number
sessie.voortgang() → { gedaan, totaal }
sessie.resultaat() → { goed, totaal, cijfer, eersteKeerGoed, sterren, fouten: [{ id, gegeven }] }
```

**`nakijken.js`** (taak 4):

```
controleer(invoer, item, { halvePunten }) → 1 | 0.5 | 0
cijfer(goed, totaal) → number          // 8.2
cijferTekst(cijfer) → "8,2"
sterren(score, alleCitoGroepen) → 0..3
```

**`geluid.js`** (taak 4): `ontgrendel()`, `zetAan(bool)`, `isAan()`, `plop(reeks)`, `ding(reeks)`, `fout()`, `mijlpaal()`, `jingle()`, `tik()`, `ster(nummer)`.

**`effecten.js`** (taak 4): `sterretjes(clientX, clientY)`, `schud(element)`, `vlieg(tekst, vanRect, naarX, naarY) → Promise`, `zweefNaar(element, naarX, naarY) → Promise`, `confetti() → Promise`, `telOp(element, totCijfer, ms) → Promise`, `ui.reeks`-animatie zit in ui.js.

**`ui.js`** (taak 2): `maakVoortgang(container) → { zet(gedaan, totaal) }`, `maakReeks(container) → { zet(n) }`, `maakKop(container, titel, { terug })` (blauwe balk met terugknop en geluidsknop), `maakKaartKnoppen(container, kaart)` (+, −, passend, België).

**`opslag.js`** (taak 2): `instellingen()`, `zetInstelling(sleutel, waarde)`, `opdrachtStand(id)`, `bewaarKeuze(id, keuze)`, `bewaarSterren(id, niveau, sterren)` (houdt de hoogste), `bewaarToets(id, toets)`, `correcties(id)`, `bewaarCorrecties(id, { opdracht, svg })`, `wisCorrecties(id)`.

**CSS-klassen in de SVG** (taak 1 maakt ze, taak 3 stijlt de markeringen): `zee`, `land`, `land-overig`, `kust`, `grens`, `regiogrens`, `rivier`, `gebergte`, `vk-lijn`, `ruhr-rand`, `stip`, `code`, `code-<stijl>`, `raak`. Markeringen zet `kaart.js` als klassen op de elementen: `is-focus`, `is-goed`, `is-fout`, `is-hint`, `is-zweef`.

### Taak 1 – Kaart en opdracht (Sonnet)

- **Bestanden**: `tools/kaart/*`, `opdrachten/west-europa/opdracht.json`, `opdrachten/west-europa/kaart.svg`, `.gitignore`.
- **Doen**: `opdracht.json` letterlijk uit 2.4 overnemen; hulpscript volgens hoofdstuk 3 schrijven en draaien; SVG naast de foto's leggen (de detailfoto's eerst draaien) en de vier punten van de uitsnede, de VK-lijn, de gebergtebanden en de codeplekken bijstellen tot het op de foto lijkt. Maak een PNG van de SVG om zelf te bekijken (bijvoorbeeld met Chrome headless of `npx svgexport`, in de scratchmap, niet in het project).
- **Klaar als**: script draait foutloos van nul (lege `data/`); `kaart.svg` < 700 kB; voor elk van de 48 items bestaan de verwachte elementen met de juiste id's (het script controleert dit en meldt "48/48 items gevonden", plus voor Brussel en Maas ook in de uitsnede); kaart lijkt in kleur en indeling op de foto; `tools/kaart/LEESMIJ.md` legt in 10 regels uit hoe je het script draait.

### Taak 2 – App-geraamte, start, kiezen, uitslag, PWA (Sonnet)

- **Bestanden**: `index.html`, `manifest.webmanifest`, `sw.js`, `css/app.css`, `js/main.js`, `js/opslag.js`, `js/opdracht.js`, `js/ui.js`, `js/schermen/start.js`, `js/schermen/kiezen.js`, `js/schermen/uitslag.js`, `fonts/*`, `icons/*`, `opdrachten/index.json`.
- **Doen**: router (4.1), schermen 4.4, 4.5 en 4.11, opslag (6.4), lettertype inladen, iconen maken (blauw vlak `#2c74b3` met wit "TOPO", bijvoorbeeld met Python/PIL), manifest (`display: standalone`, `theme_color: #2c74b3`, `background_color: #f6f4ee`, beide oriëntaties toegestaan: geen `orientation`-veld). `index.html` linkt alle vijf CSS-bestanden (ze mogen leeg zijn tot de andere taken klaar zijn).
- **Service worker**: cache `topo-v1`; bij installeren alle app-bestanden vooraf in de cache; app-bestanden "cache eerst"; alles onder `opdrachten/` "eerst uit cache tonen, op de achtergrond verversen". Versienummer ophogen = nieuwe cache, oude wissen.
- **Klaar als**: op `localhost` kun je van start naar opdracht en terug, groepen en Plus-bolletjes worden onthouden, uitslag toont een nep-resultaat (maak een testknop alleen zichtbaar met `#/uitslag/test`), Chrome DevTools > Application toont manifest zonder fouten en een actieve service worker, app werkt offline na één keer laden.

### Taak 3 – Kaartviewer, slepen, aanwijzen (Sonnet)

- **Bestanden**: `js/kaart.js`, `css/kaart.css`, `js/schermen/slepen.js`, `js/schermen/aanwijzen.js`, `css/oefenen.css` (alleen de delen onder het kopje `/* slepen + aanwijzen */`; taak 4 schrijft onder `/* typen */`; spreek af: taak 3 maakt het bestand met beide kopjes, taak 4 voegt alleen onder het eigen kopje toe), `tests/fixtures/mini-kaart.svg` (klein proefbestand met een paar items volgens 3.3, voor zolang taak 1 niet klaar is).
- **Doen**: 4.2, 4.3, 4.6, 4.7, 4.9 voor slepen en aanwijzen; zoomen en pannen met muis, wiel, vinger en knijpen; het zwevende kaartje met mikpunt boven de vinger.
- **Klaar als**: met muis én met touch-emulatie in Chrome DevTools (tablet liggend 1280×800 en staand 800×1280) kun je alle 48 items goed slepen en aanwijzen, ook Luxemburg (F, 4) en alles in de uitsnede; inzoomen en weer passend maken werkt; geen scrollen of terugveren van de pagina tijdens slepen; toetsmodus geeft geen geluid of effect.

### Taak 4 – Typen, sessie, nakijken, geluid, effecten (Sonnet)

- **Bestanden**: `js/schermen/typen.js`, `js/sessie.js`, `js/nakijken.js`, `js/geluid.js`, `js/effecten.js`, `css/effecten.css`, deel `/* typen */` in `css/oefenen.css`, `tests/nakijken.test.mjs`, `tests/sessie.test.mjs`.
- **Doen**: 4.8, 4.9 (typen), 4.10, hoofdstuk 5 en 6.1–6.3. Een kleine demopagina `tests/geluid-demo.html` met een knop per geluid en effect, om alles te kunnen horen en zien.
- **Klaar als**: `node --test tests/` slaagt, met minstens deze gevallen: `België` goed, `Belgie` fout (en half met instelling), `belgië` fout, `Het Kanaal`/`het Kanaal`/`Kanaal` goed, `  Parijs ` goed, `Pyreneeen` fout, `Pyreneeën` met losse trema (NFD) goed, `Frnakrijk` half met instelling; cijfer(33, 41) = 8.2, cijfer(0, 41) = 1, cijfer(41, 41) = 10; sterren 59% = 0, 60% = 1, 80% = 2, 100% = 3; een fout item komt in de sessie 3 plaatsen later terug. Alle geluiden klinken in de demopagina en zwijgen met geluid uit.

### Taak 5 – Correctiescherm (Sonnet)

- **Bestanden**: `js/schermen/correctie.js`, `css/correctie.css`.
- **Doen**: 4.12. Gebruikt `kaart.js` (maak, markeer, toonRaakvlakken, toon) en verder rechtstreeks de SVG-elementen (attributen `x`, `y`, `cx`, `cy` aanpassen). Exporteren met een `Blob` en een tijdelijke downloadlink.
- **Klaar als**: een code en een stip verslepen, pagina herladen: de verschuiving is er nog; de gedownloade `opdracht.json` heeft het `correctie`-veld gevuld en is geldige JSON; de gedownloade `kaart.svg` opent in de browser; "Correcties wissen" zet alles terug; een nieuw item toevoegen werkt en verschijnt in het opdrachtscherm onder Plus TOPO.

### Volgorde van samenvoegen

De taken lopen tegelijk. Daarna doet de hoofdagent (of Pieter) de integratie: nep-bestanden in `tests/` vervangen door de echte modules, één keer alles doorlopen, dan de Haiku-testronde.

### 7.6 Testlijst voor de Haiku-agent

Draai: `python3 -m http.server 8000` in de projectmap; test in Chrome met DevTools (apparaatemulatie aan voor de tabletformaten). Meld per regel: gelukt / niet gelukt + wat er gebeurde.

**Automatisch**
1. `node --test tests/` → alles groen.
2. `opdrachten/west-europa/opdracht.json` is geldige JSON (`node -e "JSON.parse(require('fs').readFileSync(...))"`), heeft 48 items, alle `id`'s uniek, elke `groep` bestaat.
3. In `kaart.svg` bestaat voor elk item en elke kaart in `kaarten` een element `<kaart>-<id>-code`; voor stippen ook `-stip`; voor lijnen `-lijn` en `-raak`.
4. `kaart.svg` kleiner dan 700 kB.
5. Console zonder rode fouten bij het doorlopen van alle schermen.

**Laptop (1366×768, muis)**
6. Start toont West-Europa met lege sterren en "nog geen toets".
7. Opdrachtscherm: Cito-groepen staan aan, Plus uit; teller zegt 41; Plus-bolletje NI aanzetten → 42; herladen → keuze onthouden.
8. Slepen: 5 goed achter elkaar → plop gaat steeds hoger, reeksteller 5, mijlpaalgeluid; 1 fout → schudt, terug, reeks 0.
9. Slepen "Brussel" op de 3 in de uitsnede → goed, naam verschijnt op beide kaarten.
10. Aanwijzen "Alpen" in de band → goed; "Noordzee" ergens in de Noordzee → goed; "Maas" op de rivier in Frankrijk → goed.
11. Typen: `Belgie` → fout met "Het is: België"; teken-knop ë voegt in op de cursor; `Kanaal` bij b → goed; Enter controleert.
12. Fout item komt na ongeveer 3 vragen terug.
13. Toets (typen) met 41 items: geen geluid, geen effect per antwoord; 33 goed → uitslag 8,2, telt op, confetti; foutenlijst klopt; "Alleen de fouten oefenen" start met precies de 8 fouten.
14. Terug naar start: laatste toetscijfer 8,2 zichtbaar; sterren na een oefenronde zichtbaar.
15. Geluid uit → nergens geluid, ook na herladen.
16. Muiswiel zoomt rond de muis; knop "België" zoomt naar de uitsnede; "passend" terug.

**Tablet liggend (1280×800, touch-emulatie)**
17. Kaartje slepen: zweeft boven de vinger, mikpunt zichtbaar, pagina scrolt niet mee.
18. Luxemburg (F) en Luxemburg-stad (4) apart te raken na inzoomen.
19. Knijpen zoomt, één vinger schuift (als ingezoomd), korte tik telt als tik.
20. Alle knoppen minstens 48 px (meten in DevTools).

**Tablet staand (800×1280)**
21. Kaart boven, paneel onder, niets valt buiten beeld.
22. Typen: invulveld blijft zichtbaar met het schermtoetsenbord (in emulatie: controleer dat het veld bovenaan het paneel staat).
23. Draaien van staand naar liggend midden in een ronde: voortgang blijft, kaart past zich aan.

**PWA en offline**
24. DevTools > Application: manifest zonder waarschuwingen, iconen 192 en 512 zichtbaar, service worker actief.
25. Netwerk op "Offline", herladen: app en kaart werken.

**Correctiescherm**
26. Stip van Lyon verslepen, herladen → blijft verschoven; downloaden geeft geldige JSON met `correctie`; wissen zet terug.

**Uiterlijk**
27. Kaart naast `bronnen/west-europa-kaart.jpg` leggen: zelfde kleuren per land, codes op ongeveer dezelfde plek, stippellijn rond het VK, gestippeld Ruhrgebied, uitsnede linksonder met K, L, 3, 9, g, h, l. Noem afwijkingen per code.

---

## 8. Twijfelpunten (om met Pieter te bespreken)

1. **Noord-Ierland** oogt op de foto iets grauwer groen dan Groot-Brittannië. Nu gekozen: dezelfde kleur. Eventueel `#8fa878` voor NI.
2. **Projectie en uitsnede** zijn geschat van een scheef gefotografeerd blad. De bouwer stelt bij met de controlepunten in 3.2; precisie komt via het correctiescherm.
3. **Stippellijn rond het VK**: op de foto is niet helemaal te zien of de lijn tussen Ierland en Noord-Ierland langs loopt; de punten in 3.5 volgen de grens net aan de Ierse kant. Nakijken met de detailfoto noord.
4. **Toetsvorm**: standaard typen. Als de school met slepen toetst, is dat één klik op het opdrachtscherm.
5. **Halve punten** staan standaard uit (strengst, zoals op school).
