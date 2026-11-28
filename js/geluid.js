// geluid.js - Web Audio-geluiden zonder bestanden (ONTWERP 5.1)
// Pas een AudioContext maken bij de eerste gebruikersactie (ontgrendel of eerste geluid).
// Geluid uit = hoofdvolume 0 en er worden helemaal geen nodes gemaakt.
// Het bewaren van de keuze doet opslag.js (via de aanroeper); hier alleen de stand in het geheugen.

let ctx = null;
let master = null;
let aan = true;

const HOOFDVOLUME = 0.6;

function context() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = aan ? HOOFDVOLUME : 0;
    // Zachte bovenkant: haalt de scherpste hoge tonen eraf, zodat niets schel klinkt.
    const zacht = ctx.createBiquadFilter();
    zacht.type = "lowpass";
    zacht.frequency.value = 6000;
    zacht.Q.value = 0.5;
    master.connect(zacht);
    zacht.connect(ctx.destination);
  } catch (e) {
    ctx = null;
    master = null;
  }
  return ctx;
}

/** Aanroepen bij een tik of toets: maakt de context en zet hem aan. */
export function ontgrendel() {
  const c = context();
  if (c && c.state === "suspended" && typeof c.resume === "function") {
    const p = c.resume();
    if (p && p.catch) p.catch(() => {});
  }
}

export function zetAan(waarde) {
  aan = !!waarde;
  if (master && ctx) master.gain.setValueAtTime(aan ? HOOFDVOLUME : 0, ctx.currentTime);
}

export function isAan() {
  return aan;
}

/** Een toon met envelop: aanzet naar volume, daarna exponentieel naar 0,001 (nooit 0). */
function toon(c, { type = "sine", f, fNaar, glijMs, start = 0, aanzetMs, uitMs, vol, uitgang }) {
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (fNaar) osc.frequency.exponentialRampToValueAtTime(fNaar, t0 + glijMs / 1000);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + aanzetMs / 1000);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + uitMs / 1000);
  osc.connect(g);
  g.connect(uitgang || master);
  osc.start(t0);
  osc.stop(t0 + uitMs / 1000 + 0.03);
}

/** Alleen spelen als aan en als er een context is. */
function klaar() {
  if (!aan) return null;
  return context();
}

/** Reekshoogte: factor 2^(n/12), n = min(reeks - 1, 12). */
function factor(reeks) {
  const n = Math.max(0, Math.min((reeks || 1) - 1, 12));
  return { k: Math.pow(2, n / 12), n };
}

export function plop(reeks = 1) {
  const c = klaar();
  if (!c) return;
  const { k } = factor(reeks);
  toon(c, { f: 880 * k, fNaar: 260 * k, glijMs: 90, aanzetMs: 4, uitMs: 140, vol: 0.45 });
}

export function ding(reeks = 1) {
  const c = klaar();
  if (!c) return;
  const { k, n } = factor(reeks);
  toon(c, { f: 1318.5 * k, aanzetMs: 3, uitMs: 700, vol: 0.3 });
  // De hoge boventoon wordt zachter naarmate de reeks hoger gaat (anders wordt het schel).
  toon(c, { f: 2637 * k, aanzetMs: 3, uitMs: 700, vol: 0.1 * (1 - (0.6 * n) / 12) });
}

export function fout() {
  const c = klaar();
  if (!c) return;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.connect(master);
  toon(c, { type: "triangle", f: 220, fNaar: 165, glijMs: 220, aanzetMs: 10, uitMs: 260, vol: 0.2, uitgang: filter });
}

export function mijlpaal() {
  const c = klaar();
  if (!c) return;
  [784, 988, 1175].forEach((f, i) => {
    toon(c, { type: "triangle", f, start: (i * 60) / 1000, aanzetMs: 4, uitMs: 120, vol: 0.25 });
  });
}

export function jingle() {
  const c = klaar();
  if (!c) return;
  const noten = [523.25, 659.25, 783.99, 1046.5];
  noten.forEach((f, i) => {
    const start = (i * 130) / 1000;
    toon(c, { type: "triangle", f, start, aanzetMs: 5, uitMs: 180, vol: 0.25 });
    toon(c, { type: "sine", f: f / 2, start, aanzetMs: 5, uitMs: 180, vol: 0.125 });
  });
  const akkoord = noten.length * 0.13;
  noten.forEach((f) => {
    toon(c, { type: "triangle", f, start: akkoord, aanzetMs: 8, uitMs: 900, vol: 0.12 });
    toon(c, { type: "sine", f: f / 2, start: akkoord, aanzetMs: 8, uitMs: 900, vol: 0.06 });
  });
}

export function tik() {
  const c = klaar();
  if (!c) return;
  toon(c, { f: 2000, aanzetMs: 2, uitMs: 25, vol: 0.05 });
}

/** nummer 1, 2, 3 (elke volgende ster hoger). */
export function ster(nummer = 1) {
  const c = klaar();
  if (!c) return;
  const f = [1568, 1760, 2093][Math.max(0, Math.min((nummer || 1) - 1, 2))];
  toon(c, { f, aanzetMs: 3, uitMs: 250, vol: 0.2 });
}
