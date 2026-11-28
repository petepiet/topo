import test from "node:test";
import assert from "node:assert/strict";

// Kleine nep-localStorage
const winkel = new Map();
globalThis.localStorage = {
  getItem: (k) => (winkel.has(k) ? winkel.get(k) : null),
  setItem: (k, v) => winkel.set(k, String(v)),
  removeItem: (k) => winkel.delete(k),
};
const opslag = await import("../js/opslag.js");
const schoon = () => { winkel.clear(); opslag.herlaad(); };

test("bestaande voortgang gaat naar het eerste profiel", () => {
  schoon();
  opslag.bewaarSterren("west", 1, 2);
  assert.equal(opslag.opdrachtStand("west").sterren[1], 2);
  const a = opslag.maakProfiel("Naam1", { actief: true });
  const b = opslag.maakProfiel("Naam2");
  assert.equal(opslag.opdrachtStand("west").sterren[1], 2);
  opslag.zetActiefProfiel(b.id);
  assert.equal(opslag.opdrachtStand("west").sterren[1], 0);
  opslag.zetActiefProfiel(a.id);
  assert.equal(opslag.opdrachtStand("west").sterren[1], 2);
});

test("voortgang is gescheiden per profiel (sterren, toetsen, keuze)", () => {
  schoon();
  const a = opslag.maakProfiel("Naam1", { actief: true });
  const b = opslag.maakProfiel("Naam2");
  opslag.bewaarSterren("x", 2, 3);
  opslag.bewaarToets("x", { cijfer: 7.5 });
  opslag.bewaarKeuze("x", { groepen: ["landen"] });
  opslag.zetActiefProfiel(b.id);
  const s = opslag.opdrachtStand("x");
  assert.equal(s.sterren[2], 0);
  assert.equal(s.toetsen.length, 0);
  assert.equal(s.keuze, null);
  opslag.bewaarSterren("x", 2, 1);
  opslag.zetActiefProfiel(a.id);
  assert.equal(opslag.opdrachtStand("x").sterren[2], 3);
  assert.equal(opslag.opdrachtStand("x").toetsen[0].cijfer, 7.5);
});

test("instellingen en correcties blijven gedeeld", () => {
  schoon();
  const a = opslag.maakProfiel("Naam1", { actief: true });
  const b = opslag.maakProfiel("Naam2");
  opslag.zetInstelling("geluid", false);
  opslag.bewaarCorrecties("x", { opdracht: { a: 1 }, svg: "<svg/>" });
  opslag.zetActiefProfiel(b.id);
  assert.equal(opslag.instellingen().geluid, false);
  assert.deepEqual(opslag.correcties("x"), { opdracht: { a: 1 }, svg: "<svg/>" });
  assert.ok(a.id !== b.id);
});

test("actief profiel blijft na herladen; onbekend id wordt genegeerd", () => {
  schoon();
  const a = opslag.maakProfiel("Naam1", { actief: true });
  opslag.herlaad();
  assert.equal(opslag.actiefProfiel().id, a.id);
  assert.equal(opslag.zetActiefProfiel("bestaat-niet"), null);
  assert.equal(opslag.actiefProfiel(), null);
});

test("namen: bijknippen, max 20 tekens, geen dubbele (hoofdletterongevoelig)", () => {
  schoon();
  assert.equal(opslag.maakProfiel("   "), null);
  const lang = opslag.maakProfiel("  " + "a".repeat(30) + "  ");
  assert.equal(lang.naam.length, 20);
  assert.equal(opslag.maakProfiel("NAAM1") && opslag.maakProfiel("naam1"), null);
  assert.equal(opslag.profielen().length, 2);
});

test("maakProfielen (instel-link) slaat bestaande en dubbele over", () => {
  schoon();
  opslag.maakProfiel("Naam1");
  const nieuw = opslag.maakProfielen(["naam1", " Naam2 ", "NAAM2", "", "Naam3"]);
  assert.deepEqual(nieuw.map((p) => p.naam), ["Naam2", "Naam3"]);
  assert.deepEqual(opslag.profielen().map((p) => p.naam), ["Naam1", "Naam2", "Naam3"]);
});

test("hernoemen en verwijderen", () => {
  schoon();
  const a = opslag.maakProfiel("Naam1", { actief: true });
  const b = opslag.maakProfiel("Naam2");
  assert.equal(opslag.hernoemProfiel(a.id, "naam2"), false);
  assert.equal(opslag.hernoemProfiel(a.id, "Naam1b"), true);
  assert.equal(opslag.hernoemProfiel(a.id, "NAAM1B"), true);
  opslag.bewaarSterren("x", 1, 3);
  assert.equal(opslag.verwijderProfiel(a.id), true);
  assert.equal(opslag.actiefProfiel(), null);
  assert.deepEqual(opslag.profielen().map((p) => p.id), [b.id]);
  // Voortgang van het verwijderde profiel is weg en lekt niet naar anderen
  opslag.zetActiefProfiel(b.id);
  assert.equal(opslag.opdrachtStand("x").sterren[1], 0);
});

test("zonder localStorage werkt het in het geheugen", () => {
  const oud = globalThis.localStorage;
  globalThis.localStorage = { getItem() { throw new Error("uit"); }, setItem() { throw new Error("uit"); } };
  opslag.herlaad();
  const p = opslag.maakProfiel("Naam1", { actief: true });
  opslag.bewaarSterren("x", 1, 2);
  assert.equal(opslag.actiefProfiel().id, p.id);
  assert.equal(opslag.opdrachtStand("x").sterren[1], 2);
  globalThis.localStorage = oud;
  opslag.herlaad();
});

test("reeksrecord: alleen hoger bewaren, per opdracht en per profiel", () => {
  schoon();
  const a = opslag.maakProfiel("Naam1", { actief: true });
  const b = opslag.maakProfiel("Naam2");
  assert.equal(opslag.record("x"), 0);
  assert.equal(opslag.bewaarRecord("x", 7), true);
  assert.equal(opslag.bewaarRecord("x", 5), false);
  assert.equal(opslag.record("x"), 7);
  assert.equal(opslag.record("y"), 0);
  opslag.zetActiefProfiel(b.id);
  assert.equal(opslag.record("x"), 0);
  opslag.bewaarRecord("x", 3);
  opslag.zetActiefProfiel(a.id);
  assert.equal(opslag.record("x"), 7);
  opslag.herlaad();
  assert.equal(opslag.record("x"), 7);
});
