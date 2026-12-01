# Een nieuw topoblad toevoegen

Werkwijze voor Pieter (en voor Claude) als er een nieuw topoblad van school komt.
Voorbeeld om na te doen: `opdrachten/west-europa/`.

## In het kort
1. **Foto's maken**: één foto van de kaart en één van de namenlijst. Scherp, recht van boven, met de hele kaart erop.
   Zet ze in `bronnen/<naam-van-het-blad>/` (die map gaat niet naar GitHub).
2. **Claude vragen**: "Maak een nieuw topoblad van deze foto's, volg NIEUW-TOPOBLAD.md."
3. **Nakijken op de laptop**: open het blad, controleer de namen en of de rondjes op de goede plek staan.
   Kleine verschuivingen doe je met het correctiescherm (tandwiel → Correctiescherm, kies het blad).
4. **Online zetten**: commit en `git push`. Dat gaat vanzelf naar GitHub (de app) en Forgejo (reservekopie).

## Wat Claude moet maken
Per blad een eigen map: `opdrachten/<id>/` met daarin
- `opdracht.json`: titel, groepen (landen, steden, wateren, …), en alle items: code (A, 1, a …), naam,
  groep, soort (`vlak`, `punt` of `label`), stijl, goede antwoorden (`antwoorden`, ook andere schrijfwijzen)
  en de plek als lengte- en breedtegraad (`geo.code`). Kijk naar `west-europa/opdracht.json` als voorbeeld.
- `kaart.svg`: de kaart, gemaakt met `tools/kaart/maak-kaart.mjs` (zie `tools/kaart/LEESMIJ.md`).
  Dat script is nu ingericht op West-Europa (projectie, uitsnede België, stippellijn VK staan bovenin).
  Voor een ander gebied zet Claude die instellingen per blad apart. Zo blijft West-Europa werken.

En één regel erbij in `opdrachten/index.json`:

```json
[
  { "id": "west-europa", "titel": "Topo West-Europa", "sectie": "Europa" },
  { "id": "zuid-europa", "titel": "Topo Zuid-Europa", "sectie": "Europa", "nieuw": true }
]
```

| Veld | Betekenis |
|---|---|
| `id` | mapnaam onder `opdrachten/`, kleine letters met streepjes |
| `titel` | wat de kinderen op het startscherm zien |
| `sectie` | (mag weg) tussenkop op het startscherm, bijv. Europa, Nederland, Wereld |
| `nieuw` | (mag weg) `true` geeft een oranje label "Nieuw" |
| `verborgen` | (mag weg) `true` = blad staat klaar maar is nog niet zichtbaar, handig tijdens het nakijken |

## Wat vanzelf goed gaat
- Startscherm: bij meer dan één blad staat er "Kies een topoblad" met de bladen naast elkaar (tablet,
  laptop) of onder elkaar (telefoon).
- Sterren, toetscijfers en reeksrecord worden **per blad en per kind** bewaard.
- Offline: de app neemt alle bladen uit `index.json` mee in het geheugen van de tablet.
- Correctiescherm: kies onder het tandwiel welk blad je wilt bijstellen.

## Niet vergeten bij online zetten
- `VERSIE` in `sw.js` één hoger (bijv. `topo-v11` → `topo-v12`), anders blijft de tablet de oude lijst tonen.
- Op de tablet de app één keer helemaal sluiten en opnieuw openen.
