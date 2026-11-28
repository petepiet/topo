// "Wie ben jij?": kies een profiel, voeg een naam toe; onder Beheer: naam wijzigen en verwijderen.
import { el, maakKop } from '../ui.js';

let gesloten = true;

export async function open(container, params, app) {
  gesloten = false;
  const { opslag } = app;
  const heeftActief = !!opslag.actiefProfiel();
  maakKop(container, 'Topo', heeftActief ? { terug: () => app.ga('start') } : {});

  const inhoud = el('div', 'scroll profielen-inhoud');
  container.append(inhoud);
  let beheer = false;

  // Kleine dialoog met een tekstveld (naam toevoegen of wijzigen)
  function vraagNaam(titel, beginwaarde, bevestig, klaar) {
    const achter = el('div', 'dialoog-achter');
    const dlg = el('form', 'dialoog');
    dlg.append(el('h2', '', titel));
    const veld = document.createElement('input');
    veld.type = 'text';
    veld.maxLength = opslag.MAX_NAAM;
    veld.value = beginwaarde;
    veld.autocomplete = 'off';
    veld.setAttribute('aria-label', 'Naam');
    const fout = el('p', 'dialoog-fout');
    const knoppen = el('div', 'dialoog-knoppen');
    const annuleer = el('button', 'knop', 'Annuleren');
    annuleer.type = 'button';
    const ok = el('button', 'knop knop-hoofd', bevestig);
    ok.type = 'submit';
    knoppen.append(annuleer, ok);
    dlg.append(veld, fout, knoppen);
    achter.append(dlg);
    container.append(achter);
    veld.focus();
    veld.select();
    annuleer.addEventListener('click', () => achter.remove());
    dlg.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = opslag.schoonNaam(veld.value);
      if (!n) { fout.textContent = 'Vul een naam in.'; return; }
      if (!klaar(n)) { fout.textContent = 'Deze naam bestaat al.'; return; }
      achter.remove();
    });
  }

  function vraagBevestiging(p) {
    const achter = el('div', 'dialoog-achter');
    const dlg = el('div', 'dialoog');
    dlg.setAttribute('role', 'alertdialog');
    dlg.append(el('h2', '', `${p.naam} verwijderen?`),
      el('p', '', 'De sterren en toetscijfers van dit profiel gaan dan weg. Dit kan niet ongedaan worden gemaakt.'));
    const knoppen = el('div', 'dialoog-knoppen');
    const nee = el('button', 'knop', 'Nee, bewaren');
    nee.type = 'button';
    const ja = el('button', 'knop knop-gevaar', 'Ja, verwijderen');
    ja.type = 'button';
    knoppen.append(nee, ja);
    dlg.append(knoppen);
    achter.append(dlg);
    container.append(achter);
    nee.addEventListener('click', () => achter.remove());
    ja.addEventListener('click', () => { opslag.verwijderProfiel(p.id); achter.remove(); teken(); });
  }

  function voegToe() {
    vraagNaam('Hoe heet je?', '', 'Toevoegen', (n) => {
      const p = opslag.maakProfiel(n);
      if (!p) return false;
      if (opslag.profielen().length === 1) { opslag.zetActiefProfiel(p.id); app.ga('start'); }
      else teken();
      return true;
    });
  }

  function teken() {
    if (gesloten) return;
    const lijst = opslag.profielen();
    inhoud.replaceChildren();
    inhoud.append(el('h2', 'profielen-titel', 'Wie ben jij?'));

    if (!lijst.length) {
      inhoud.append(el('p', 'profielen-uitleg', 'Tik hieronder om je naam in te vullen.'));
      const eerste = el('button', 'profiel-tegel profiel-tegel-nieuw');
      eerste.type = 'button';
      eerste.append(el('span', 'profiel-letter kleur-3', '+'), el('span', 'profiel-naam', 'Naam toevoegen'));
      eerste.addEventListener('click', voegToe);
      const rij = el('div', 'profiel-tegels');
      rij.append(eerste);
      inhoud.append(rij);
      // meteen vragen om een eerste naam
      if (!container.querySelector('.dialoog-achter')) voegToe();
      return;
    }

    const tegels = el('div', 'profiel-tegels');
    for (const p of lijst) {
      const tegel = el(beheer ? 'div' : 'button', 'profiel-tegel' + (beheer ? ' profiel-tegel-beheer' : ''));
      if (!beheer) tegel.type = 'button';
      tegel.append(el('span', `profiel-letter kleur-${p.kleur}`, p.naam.charAt(0).toUpperCase()), el('span', 'profiel-naam', p.naam));
      if (beheer) {
        const acties = el('div', 'profiel-acties');
        const wijzig = el('button', 'knop-klein', 'Naam wijzigen');
        wijzig.type = 'button';
        wijzig.addEventListener('click', () => vraagNaam('Nieuwe naam', p.naam, 'Opslaan', (n) => {
          if (!opslag.hernoemProfiel(p.id, n)) return false;
          teken();
          return true;
        }));
        const weg = el('button', 'knop-klein knop-gevaar', 'Verwijderen');
        weg.type = 'button';
        weg.addEventListener('click', () => vraagBevestiging(p));
        acties.append(wijzig, weg);
        tegel.append(acties);
      } else {
        tegel.addEventListener('click', () => { opslag.zetActiefProfiel(p.id); app.ga('start'); });
      }
      tegels.append(tegel);
    }
    if (!beheer) {
      const nieuw = el('button', 'profiel-tegel profiel-tegel-nieuw');
      nieuw.type = 'button';
      nieuw.append(el('span', 'profiel-letter', '+'), el('span', 'profiel-naam', 'Naam toevoegen'));
      nieuw.addEventListener('click', voegToe);
      tegels.append(nieuw);
    }
    inhoud.append(tegels);

    const knop = el('button', 'knop-klein profielen-beheer', beheer ? 'Klaar met beheren' : 'Beheer');
    knop.type = 'button';
    knop.addEventListener('click', () => { beheer = !beheer; teken(); });
    inhoud.append(knop);
  }

  teken();
}

export function sluit() {
  gesloten = true;
}
