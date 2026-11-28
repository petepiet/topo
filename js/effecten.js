// effecten.js - sterretjes, schudden, vliegen, confetti, optellen (ONTWERP 5.2)
// Alles met de Web Animations API of een canvas; niets blijft in de pagina achter.
import { cijferTekst } from "./nakijken.js";
import * as geluid from "./geluid.js";

/** Zorgt dat effecten.css er is, ook als index.html hem (nog) niet linkt. */
function zorgCss() {
  if (typeof document === "undefined") return;
  if (document.querySelector('link[href*="effecten.css"]')) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = new URL("../css/effecten.css", import.meta.url).href;
  document.head.appendChild(l);
}

function bewegingBeperkt() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function klaarMet(anim) {
  return anim.finished.then(() => {}, () => {});
}

const STER_SVG =
  '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 1.8l3 6.8 7.4.8-5.5 5 1.6 7.3L12 17.9 5.5 21.7l1.6-7.3-5.5-5 7.4-.8z" fill="#ffc93c" stroke="#7a4f00" stroke-width="1.6" stroke-linejoin="round"/></svg>';

/** 8 kleine sterren vanuit een punt (schermcoordinaten), 650 ms. */
export function sterretjes(clientX, clientY) {
  if (bewegingBeperkt()) return Promise.resolve();
  zorgCss();
  const alle = [];
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("span");
    s.className = "ef-ster";
    s.innerHTML = STER_SVG;
    s.style.left = clientX + "px";
    s.style.top = clientY + "px";
    document.body.appendChild(s);
    const hoek = Math.random() * Math.PI * 2;
    const afstand = 40 + Math.random() * 50;
    const dx = Math.cos(hoek) * afstand;
    const dy = Math.sin(hoek) * afstand;
    const draai = Math.round(Math.random() * 180) * (Math.random() < 0.5 ? -1 : 1);
    const anim = s.animate(
      [
        { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${draai}deg) scale(0.8)`, opacity: 0 },
      ],
      { duration: 650, easing: "ease-out", fill: "forwards" }
    );
    alle.push(klaarMet(anim).then(() => s.remove()));
  }
  return Promise.all(alle).then(() => {});
}

/** Schudden: 0, -8, 8, -6, 6, -3, 0 px in 350 ms. Gebruikt `translate`, dus botst niet met `transform`. */
export function schud(element) {
  if (!element || bewegingBeperkt()) return Promise.resolve();
  const anim = element.animate(
    [0, -8, 8, -6, 6, -3, 0].map((x) => ({ translate: `${x}px 0` })),
    { duration: 350, easing: "ease-in-out" }
  );
  return klaarMet(anim);
}

/** Tekst vliegt van een rechthoek (invulveld) naar een punt (code) in 500 ms, met een boogje omhoog. */
export function vlieg(tekst, vanRect, naarX, naarY) {
  if (bewegingBeperkt()) return Promise.resolve();
  zorgCss();
  const el = document.createElement("span");
  el.className = "ef-vlieg";
  el.textContent = tekst;
  el.style.left = vanRect.left + 12 + "px";
  el.style.top = vanRect.top + vanRect.height / 2 + "px";
  document.body.appendChild(el);
  const w = el.offsetWidth;
  const startX = vanRect.left + 12 + w / 2;
  const startY = vanRect.top + vanRect.height / 2;
  const dx = naarX - startX;
  const dy = naarY - startY;
  const anim = el.animate(
    [
      { transform: "translate(-50%, -50%) translate(0px, 0px) scale(1)", offset: 0 },
      { transform: `translate(-50%, -50%) translate(${dx * 0.35}px, ${dy * 0.35 - 30}px) scale(1.05)`, offset: 0.35 },
      { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.85)`, offset: 1 },
    ],
    { duration: 500, easing: "ease-in-out", fill: "forwards" }
  );
  return klaarMet(anim).then(() => el.remove());
}

/** Een element (kaartje, position: fixed of absolute) schuift met een klein doorschietertje naar een punt. */
export function zweefNaar(element, naarX, naarY) {
  const r = element.getBoundingClientRect();
  const dx = naarX - (r.left + r.width / 2);
  const dy = naarY - (r.top + r.height / 2);
  const anim = element.animate(
    [{ translate: "0px 0px" }, { translate: `${dx}px ${dy}px` }],
    { duration: 180, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "forwards" }
  );
  return klaarMet(anim);
}

const KLEUREN = ["#f2973e", "#f7e43c", "#9fbe7e", "#a3a3d8", "#2b86c5", "#d6204e"];

/** Confetti over het hele scherm: 120 snippers, 2,5 s. */
export function confetti() {
  if (bewegingBeperkt()) return Promise.resolve();
  zorgCss();
  return new Promise((klaar) => {
    const canvas = document.createElement("canvas");
    canvas.className = "ef-confetti";
    const dpr = window.devicePixelRatio || 1;
    const B = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.round(B * dpr);
    canvas.height = Math.round(H * dpr);
    document.body.appendChild(canvas);
    const c2 = canvas.getContext("2d");
    c2.scale(dpr, dpr);
    const snippers = Array.from({ length: 120 }, () => ({
      x: B / 2 + (Math.random() - 0.5) * 80,
      y: -10 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * 4 + 1,
      draai: Math.random() * Math.PI * 2,
      draaiSnelheid: (Math.random() - 0.5) * 0.4,
      wapper: Math.random() * Math.PI * 2,
      kleur: KLEUREN[Math.floor(Math.random() * KLEUREN.length)],
    }));
    const DUUR = 2500;
    const start = performance.now();
    let vorige = start;
    function frame(nu) {
      const t = nu - start;
      const dt = Math.min(2.5, (nu - vorige) / 16.67);
      vorige = nu;
      c2.clearRect(0, 0, B, H);
      c2.globalAlpha = t > DUUR - 400 ? Math.max(0, (DUUR - t) / 400) : 1;
      for (const s of snippers) {
        s.vy += 0.22 * dt;
        s.vx *= 0.992;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.draai += s.draaiSnelheid * dt;
        s.wapper += 0.2 * dt;
        c2.save();
        c2.translate(s.x, s.y);
        c2.rotate(s.draai);
        c2.scale(1, Math.cos(s.wapper)); // wapperen
        c2.fillStyle = s.kleur;
        c2.fillRect(-3, -5, 6, 10);
        c2.restore();
      }
      if (t < DUUR) requestAnimationFrame(frame);
      else {
        canvas.remove();
        klaar();
      }
    }
    requestAnimationFrame(frame);
  });
}

/** Cijfer telt in stappen van 0,1 op van 1,0 naar totCijfer (met tik per stap, max 1 per 30 ms). */
export function telOp(element, totCijfer, ms = 1500) {
  const stappen = Math.max(0, Math.round((totCijfer - 1) * 10));
  element.textContent = cijferTekst(1);
  if (!stappen || bewegingBeperkt()) {
    element.textContent = cijferTekst(totCijfer);
    return Promise.resolve();
  }
  return new Promise((klaar) => {
    const start = performance.now();
    let laatsteStap = 0;
    let laatsteTik = -1000;
    function frame(nu) {
      const p = Math.min(1, (nu - start) / ms);
      const stap = Math.min(stappen, Math.floor(p * (stappen + 1)));
      if (stap !== laatsteStap) {
        laatsteStap = stap;
        element.textContent = cijferTekst(stap >= stappen ? totCijfer : 1 + stap / 10);
        if (nu - laatsteTik >= 30) {
          laatsteTik = nu;
          geluid.tik();
        }
      }
      if (p < 1) requestAnimationFrame(frame);
      else {
        element.textContent = cijferTekst(totCijfer);
        klaar();
      }
    }
    requestAnimationFrame(frame);
  });
}
