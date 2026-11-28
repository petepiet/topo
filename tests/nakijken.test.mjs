import test from "node:test";
import assert from "node:assert/strict";
import { controleer, cijfer, cijferTekst, sterren, afstand } from "../js/nakijken.js";

const item = (naam, antwoorden = [naam]) => ({ naam, antwoorden });
const belgie = item("België");
const kanaal = item("Het Kanaal", ["Het Kanaal", "het Kanaal", "Kanaal"]);
const half = { halvePunten: true };

test("België goed; Belgie en belgië fout", () => {
  assert.equal(controleer("België", belgie), 1);
  assert.equal(controleer("Belgie", belgie), 0);
  assert.equal(controleer("belgië", belgie), 0);
});

test("met halve punten: Belgie en belgië half", () => {
  assert.equal(controleer("Belgie", belgie, half), 0.5);
  assert.equal(controleer("belgië", belgie, half), 0.5);
  assert.equal(controleer("België", belgie, half), 1);
});

test("Het Kanaal in drie schrijfwijzen", () => {
  for (const s of ["Het Kanaal", "het Kanaal", "Kanaal"]) assert.equal(controleer(s, kanaal), 1);
});

test("spaties om de invoer en dubbele spaties", () => {
  assert.equal(controleer("  Parijs ", item("Parijs")), 1);
  assert.equal(controleer("Het   Kanaal", kanaal), 1);
});

test("Pyreneeën: zonder trema fout, losse trema (NFD) goed", () => {
  const p = item("Pyreneeën");
  assert.equal(controleer("Pyreneeen", p), 0);
  assert.equal(controleer("Pyreneee\u0308n", p), 1); // e + los trema-teken
  assert.equal(controleer("Pyreneeën".normalize("NFD"), p), 1);
});

test("Frnakrijk half met instelling, fout zonder", () => {
  const f = item("Frankrijk");
  assert.equal(controleer("Frnakrijk", f), 0);
  assert.equal(controleer("Frnakrijk", f, half), 0.5);
});

test("twee fouten is altijd fout, ook met instelling", () => {
  assert.equal(controleer("Frnkrijkk", item("Frankrijk"), half), 0);
});

test("korte antwoorden (minder dan 4 tekens) geen halve punten; leeg is fout", () => {
  assert.equal(controleer("Ro", item("Rijn"), half), 0);
  assert.equal(controleer("Rij", item("Rin"), half), 0); // antwoord van 3 tekens
  assert.equal(controleer("   ", belgie), 0);
  assert.equal(controleer("Rijnn", item("Rijn"), half), 0.5); // antwoord van 4 tekens mag wel
});

test("kromme apostrof telt gelijk aan rechte", () => {
  assert.equal(controleer("Land’s", item("Land's")), 1);
});

test("afstand: wissel van buurletters is 1", () => {
  assert.equal(afstand("ab", "ba"), 1);
  assert.equal(afstand("abc", "abc"), 0);
});

test("cijfer", () => {
  assert.equal(cijfer(33, 41), 8.2);
  assert.equal(cijfer(0, 41), 1);
  assert.equal(cijfer(41, 41), 10);
  assert.equal(cijfer(32.5, 41), 8.1);
});

test("cijferTekst met komma", () => {
  assert.equal(cijferTekst(8.2), "8,2");
  assert.equal(cijferTekst(1), "1,0");
  assert.equal(cijferTekst(10), "10,0");
});

test("sterren: 59% = 0, 60% = 1, 80% = 2, 100% = 3", () => {
  assert.equal(sterren(0.59, true), 0);
  assert.equal(sterren(0.6, true), 1);
  assert.equal(sterren(0.79, true), 1);
  assert.equal(sterren(0.8, true), 2);
  assert.equal(sterren(1, true), 3);
  assert.equal(sterren(25 / 41, true), 1);
  assert.equal(sterren(3 / 5, true), 1);
  assert.equal(sterren(4 / 5, true), 2);
});

test("sterren tellen alleen met alle Cito-groepen", () => {
  assert.equal(sterren(1, false), 0);
});
