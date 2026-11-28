// NEP-versie van js/sessie.js (taak 4), alleen voor tests van taak 3. Volgt het contract in ONTWERP.md 7.0.
function schud(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function maakSessie({ items, modus, vorm }) {
  const wachtrij = schud(items);
  const eerste = new Map();
  const goed = new Set();
  const gegeven = new Map();
  const s = {
    reeks: 0,
    volgende() {
      return wachtrij.shift() ?? null;
    },
    antwoord(id, punten, g) {
      (window.__log = window.__log || []).push(["sessie.antwoord", id, punten, g]);
      if (!eerste.has(id)) eerste.set(id, punten);
      if (punten >= 1) {
        goed.add(id);
        s.reeks++;
      } else {
        s.reeks = 0;
        if (!gegeven.has(id)) gegeven.set(id, g);
        if (modus !== "toets") wachtrij.splice(Math.min(3, wachtrij.length), 0, items.find((i) => i.id === id));
      }
    },
    voortgang() {
      return { gedaan: modus === "toets" ? eerste.size : goed.size, totaal: items.length };
    },
    resultaat() {
      const fouten = [...eerste].filter(([, p]) => p < 1).map(([id]) => ({ id, gegeven: gegeven.get(id) ?? "" }));
      const eersteKeerGoed = [...eerste].filter(([, p]) => p >= 1).length;
      return { goed: modus === "toets" ? eersteKeerGoed : goed.size, totaal: items.length, cijfer: 1 + (9 * eersteKeerGoed) / items.length, eersteKeerGoed, sterren: 0, fouten };
    },
  };
  return s;
}
