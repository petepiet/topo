// Test met een nep-AudioContext: geluid uit = geen enkele node; geluid aan = tonen met veilige envelop.
import test from "node:test";
import assert from "node:assert/strict";

const log = { oscillators: 0, contexten: 0, nulRamp: 0, gains: [] };
function param(naam) {
  return {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime(waarde) {
      if (waarde <= 0) log.nulRamp++;
    },
  };
}
class NepContext {
  constructor() {
    log.contexten++;
    this.currentTime = 0;
    this.state = "suspended";
    this.destination = {};
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  createGain() {
    const g = { gain: param("gain"), connect() {} };
    log.gains.push(g);
    return g;
  }
  createBiquadFilter() {
    return { frequency: { value: 0 }, Q: { value: 0 }, connect() {} };
  }
  createOscillator() {
    log.oscillators++;
    return { frequency: param("f"), connect() {}, start() {}, stop() {} };
  }
}
globalThis.AudioContext = NepContext;

const g = await import("../js/geluid.js");
const alles = () => {
  g.plop(1);
  g.plop(20);
  g.ding(3);
  g.fout();
  g.mijlpaal();
  g.jingle();
  g.tik();
  g.ster(1);
  g.ster(3);
};

test("geluid uit: geen context, geen oscillators", () => {
  g.zetAan(false);
  assert.equal(g.isAan(), false);
  alles();
  assert.equal(log.oscillators, 0);
  assert.equal(log.contexten, 0);
});

test("geluid aan: elk geluid maakt tonen, envelop gaat nooit naar 0", () => {
  g.zetAan(true);
  assert.equal(g.isAan(), true);
  g.ontgrendel();
  assert.equal(log.contexten, 1);
  const voor = log.oscillators;
  for (const f of [() => g.plop(1), () => g.ding(1), () => g.fout(), () => g.mijlpaal(), () => g.jingle(), () => g.tik(), () => g.ster(2)]) {
    const n = log.oscillators;
    f();
    assert.ok(log.oscillators > n);
  }
  assert.ok(log.oscillators > voor);
  assert.equal(log.nulRamp, 0);
});

test("weer uit zetten na gebruik: zwijgt weer", () => {
  g.zetAan(false);
  const n = log.oscillators;
  alles();
  assert.equal(log.oscillators, n);
});
