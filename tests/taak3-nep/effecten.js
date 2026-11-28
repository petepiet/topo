// NEP effecten (korte versies van wat taak 4 maakt), alleen voor tests van taak 3
const log = (...a) => (window.__log = window.__log || []).push(a);
export function sterretjes(x, y) {
  log("effecten.sterretjes", x, y);
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("div");
    s.textContent = "★";
    s.style.cssText = `position:fixed;left:${x}px;top:${y}px;color:#ffc93c;pointer-events:none;z-index:3000;font-size:14px`;
    document.body.appendChild(s);
    const a = Math.random() * 6.28, d = 40 + Math.random() * 50;
    s.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 650, easing: "ease-out" }).finished.then(() => s.remove());
  }
}
export function schud(el) {
  log("effecten.schud");
  return el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 350 }).finished;
}
export function zweefNaar(el, x, y) {
  log("effecten.zweefNaar", x, y);
  const r = el.getBoundingClientRect();
  const dl = x - (r.left + r.width / 2), dt = y - (r.top + r.height / 2);
  const l0 = parseFloat(el.style.left) || 0, t0 = parseFloat(el.style.top) || 0;
  const a = el.animate([{ left: l0 + "px", top: t0 + "px" }, { left: l0 + dl + "px", top: t0 + dt + "px" }], { duration: 180, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "forwards" });
  return a.finished;
}
export function confetti() { log("effecten.confetti"); return Promise.resolve(); }
export function telOp() { return Promise.resolve(); }
export function vlieg() { return Promise.resolve(); }
