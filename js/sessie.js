// sessie.js - wachtrij, reeks en uitslag (ONTWERP 4.10, 6.2, 6.3, contract 7.0)
// Geen DOM nodig: werkt ook in Node (tests).
import { cijfer, sterren } from "./nakijken.js";

const CITO_GROEPEN = ["landen", "hoofdsteden", "steden", "wateren", "gebieden", "gebergten"];

function schudden(lijst, willekeur) {
  const a = lijst.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(willekeur() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * items: item-objecten uit opdracht.json. modus: "oefen" | "toets". vorm: "slepen" | "aanwijzen" | "typen".
 * Extra (voor tests): schud (false = vaste volgorde), willekeur, terugkeerAfstand, citoGroepen.
 */
/** Reeksstraf: een fout -2, een tweede fout op hetzelfde item nog -2, "Weet ik niet" in totaal -4. */
export const STRAF_FOUT = 2;
export const STRAF_WEET_NIET = 4;

export function maakSessie({
  items,
  modus = "oefen",
  vorm = "typen",
  schud = true,
  willekeur = Math.random,
  terugkeerAfstand = 3,
  citoGroepen = CITO_GROEPEN,
}) {
  const toets = modus === "toets";
  const records = new Map(); // id -> { eerste: {punten, gegeven} | null, laatste: punten | null }
  for (const it of items) records.set(it.id, { eerste: null, laatste: null });
  let wachtrij = (schud ? schudden(items, willekeur) : items.slice()).map((i) => i);
  let reeks = 0;

  function uitWachtrij(id) {
    const k = wachtrij.findIndex((i) => i.id === id);
    if (k >= 0) wachtrij.splice(k, 1);
  }

  const sessie = {
    /** Extra punten van de reeks af (tweede fout, "Weet ik niet"). Nooit onder 0. */
    straf(n) {
      if (toets) return;
      reeks = Math.max(0, reeks - n);
    },

    get reeks() {
      return reeks;
    },
    get modus() {
      return modus;
    },
    get vorm() {
      return vorm;
    },

    /** Volgende item, of null als alles klaar is. */
    volgende() {
      return wachtrij.length ? wachtrij.shift() : null;
    },

    /** punten: 1 | 0.5 | 0. gegeven: getypte tekst of item-id. */
    antwoord(itemId, punten, gegeven = "") {
      const rec = records.get(itemId);
      if (!rec) throw new Error("Onbekend item: " + itemId);
      if (toets && rec.eerste) return; // een antwoord staat vast
      if (!rec.eerste) rec.eerste = { punten, gegeven };
      rec.laatste = punten;
      if (toets) return;
      if (punten >= 1) {
        reeks += 1;
        uitWachtrij(itemId);
      } else if (punten > 0) {
        uitWachtrij(itemId); // half goed: klaar, reeks blijft staan
      } else {
        reeks = Math.max(0, reeks - STRAF_FOUT); // een foutje kost 2 punten van de reeks
        uitWachtrij(itemId); // fout: terug op 3 plaatsen verder (of achteraan)
        wachtrij.splice(Math.min(terugkeerAfstand, wachtrij.length), 0, items.find((i) => i.id === itemId));
      }
    },

    voortgang() {
      let gedaan = 0;
      for (const rec of records.values()) {
        if (toets ? rec.eerste : rec.laatste > 0) gedaan += 1;
      }
      return { gedaan, totaal: items.length };
    },

    resultaat() {
      const totaal = items.length;
      let goed = 0;
      let eersteKeerGoed = 0;
      const fouten = [];
      for (const it of items) {
        const rec = records.get(it.id);
        if (!rec.eerste) {
          fouten.push({ id: it.id, gegeven: "" }); // open = fout
          continue;
        }
        goed += rec.eerste.punten;
        if (rec.eerste.punten === 1) eersteKeerGoed += 1;
        else fouten.push({ id: it.id, gegeven: rec.eerste.gegeven });
      }
      const groepen = new Set(items.map((i) => i.groep));
      const alleCito = citoGroepen.every((g) => groepen.has(g));
      return {
        goed,
        totaal,
        cijfer: cijfer(goed, totaal),
        eersteKeerGoed,
        sterren: toets ? 0 : sterren(totaal ? eersteKeerGoed / totaal : 0, alleCito),
        alleCito,
        fouten,
      };
    },
  };
  return sessie;
}
