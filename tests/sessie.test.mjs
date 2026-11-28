import test from "node:test";
import assert from "node:assert/strict";
import { maakSessie } from "../js/sessie.js";

const GROEPEN = ["landen", "hoofdsteden", "steden", "wateren", "gebieden", "gebergten"];
const maakItems = (n, groepen = GROEPEN) =>
  Array.from({ length: n }, (_, i) => ({ id: "i" + i, naam: "Naam" + i, groep: groepen[i % groepen.length], antwoorden: ["Naam" + i] }));
const vast = (items, extra = {}) => maakSessie({ items, modus: "oefen", vorm: "typen", schud: false, ...extra });

test("een fout item komt 3 plaatsen later terug", () => {
  const s = vast(maakItems(8));
  const eerste = s.volgende();
  s.antwoord(eerste.id, 0, "x");
  const volgende = [s.volgende(), s.volgende(), s.volgende(), s.volgende()].map((i) => i.id);
  assert.deepEqual(volgende, ["i1", "i2", "i3", "i0"]);
});

test("bij minder dan 3 items over komt het achteraan", () => {
  const s = vast(maakItems(3));
  const a = s.volgende();
  s.antwoord(a.id, 0, "x");
  assert.equal(s.volgende().id, "i1");
  assert.equal(s.volgende().id, "i2");
  assert.equal(s.volgende().id, "i0");
});

test("laatste item fout: komt meteen terug", () => {
  const s = vast(maakItems(1));
  const a = s.volgende();
  s.antwoord(a.id, 0, "x");
  assert.equal(s.volgende().id, "i0");
});

test("fout item blijft terugkomen tot het goed is; daarna is de sessie klaar", () => {
  const s = vast(maakItems(2));
  let it = s.volgende();
  s.antwoord(it.id, 0, "x");
  it = s.volgende(); // i1
  s.antwoord(it.id, 1, "ok");
  it = s.volgende(); // i0 weer
  assert.equal(it.id, "i0");
  s.antwoord(it.id, 0, "nog fout");
  it = s.volgende();
  assert.equal(it.id, "i0");
  s.antwoord(it.id, 1, "ok");
  assert.equal(s.volgende(), null);
});

test("reeks: +1 bij goed, -2 bij fout, blijft bij half, nooit onder 0", () => {
  const s = vast(maakItems(8));
  for (let i = 0; i < 5; i++) s.antwoord(s.volgende().id, 1, "");
  assert.equal(s.reeks, 5);
  s.antwoord(s.volgende().id, 0.5, "");
  assert.equal(s.reeks, 5);
  s.antwoord(s.volgende().id, 0, "");
  assert.equal(s.reeks, 3);
  s.straf(2); // tweede fout of "Weet ik niet"
  assert.equal(s.reeks, 1);
  s.straf(2);
  assert.equal(s.reeks, 0);
});

test("voortgang telt goede items, niet de fouten", () => {
  const s = vast(maakItems(4));
  s.antwoord(s.volgende().id, 1, "");
  s.antwoord(s.volgende().id, 0, "");
  assert.deepEqual(s.voortgang(), { gedaan: 1, totaal: 4 });
});

test("resultaat oefenen: eerste keer goed, sterren, fouten", () => {
  const items = maakItems(6);
  const s = vast(items);
  for (let k = 0; k < 6; k++) {
    const it = s.volgende();
    s.antwoord(it.id, it.id === "i2" ? 0 : 1, it.id === "i2" ? "fout" : "ok");
  }
  const it = s.volgende(); // i2 komt terug
  assert.equal(it.id, "i2");
  s.antwoord(it.id, 1, "ok");
  assert.equal(s.volgende(), null);
  const r = s.resultaat();
  assert.equal(r.totaal, 6);
  assert.equal(r.eersteKeerGoed, 5);
  assert.equal(r.goed, 5);
  assert.equal(r.sterren, 2); // 5/6 = 83%
  assert.deepEqual(r.fouten, [{ id: "i2", gegeven: "fout" }]);
});

test("sterren alleen met alle Cito-groepen in de ronde", () => {
  const s = vast(maakItems(4, ["landen"]));
  for (let k = 0; k < 4; k++) s.antwoord(s.volgende().id, 1, "");
  const r = s.resultaat();
  assert.equal(r.eersteKeerGoed, 4);
  assert.equal(r.alleCito, false);
  assert.equal(r.sterren, 0);
});

test("toets: elk item een keer, antwoord staat vast, geen reeks", () => {
  const s = maakSessie({ items: maakItems(3), modus: "toets", vorm: "typen", schud: false });
  const a = s.volgende();
  s.antwoord(a.id, 0, "fout");
  s.antwoord(a.id, 1, "nu goed"); // telt niet meer
  assert.equal(s.reeks, 0);
  assert.equal(s.volgende().id, "i1");
  assert.equal(s.volgende().id, "i2");
  assert.equal(s.volgende(), null); // fout komt niet terug
  assert.equal(s.resultaat().fouten[0].gegeven, "fout");
});

test("toets: open items tellen als fout; cijfer 33 van 41", () => {
  const items = maakItems(41);
  const s = maakSessie({ items, modus: "toets", vorm: "typen", schud: false });
  for (let k = 0; k < 36; k++) {
    const it = s.volgende();
    s.antwoord(it.id, k < 33 ? 1 : 0, k < 33 ? "ok" : "mis");
  }
  const r = s.resultaat(); // 5 blijven open
  assert.equal(r.goed, 33);
  assert.equal(r.cijfer, 8.2);
  assert.equal(r.fouten.length, 8);
  assert.equal(r.sterren, 0);
  assert.equal(r.fouten.filter((f) => f.gegeven === "").length, 5);
});

test("toets: halve punten tellen mee in het cijfer", () => {
  const s = maakSessie({ items: maakItems(2), modus: "toets", schud: false });
  s.antwoord("i0", 1, "");
  s.antwoord("i1", 0.5, "x");
  const r = s.resultaat();
  assert.equal(r.goed, 1.5);
  assert.equal(r.cijfer, 7.8); // 1 + 9 * 0.75 = 7.75
});

test("slepen: fout kaartje later goed, geen dubbele plaats in de wachtrij", () => {
  const s = vast(maakItems(5), { vorm: "slepen" });
  s.antwoord("i3", 0, "x");
  s.antwoord("i3", 0, "x");
  s.antwoord("i3", 1, "ok");
  const ids = [];
  let it;
  while ((it = s.volgende())) ids.push(it.id);
  assert.equal(ids.filter((i) => i === "i3").length, 0);
});

test("schudden gebruikt de meegegeven willekeur en verliest geen items", () => {
  const s = maakSessie({ items: maakItems(10), modus: "oefen", willekeur: () => 0.3 });
  const ids = [];
  let it;
  while ((it = s.volgende())) ids.push(it.id);
  assert.equal(new Set(ids).size, 10);
});
