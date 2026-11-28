# Kaartscript (tools/kaart)

Maakt `opdrachten/west-europa/kaart.svg` uit `opdracht.json` en Natural Earth-geodata.

1. Eenmalig, in deze map: `npm install` (haalt mapshaper, d3-geo, d3-shape; Node 20+ nodig).
2. Kaart maken: `node maak-kaart.mjs west-europa`. De eerste keer downloadt het script de vier
   Natural Earth-bestanden (ruim 24 MB) naar `data/`; daarna werkt het offline.
3. Controle staat onderaan de uitvoer: "48/48 items gevonden" (Brussel en Maas ook in de uitsnede).
   Een waarschuwing betekent dat een item geen vorm of geen code heeft gekregen.
4. Posities komen uit `opdracht.json` (lengte/breedtegraad). Verschuivingen uit het correctiescherm staan
   daar in `correctie` (SVG-eenheden) en worden bij elke run overgenomen.
5. Bijstellen: projectie, kader van de uitsnede en de stippellijn om het VK staan bovenin
   `maak-kaart.mjs` (HOOFD, BELGIE, VK_LIJN); kleuren en diktes in `stijl.json`, lettergroottes in
   `codestijlen` van `opdracht.json`.
6. `data/` en `node_modules/` staan in `.gitignore`, `bronnen/` ook.
