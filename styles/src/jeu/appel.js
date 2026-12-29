// L'appel des noms (PRD v3, la fin) : la halte au-dessus du ruisseau, un visage à la fois (halte.js), et la page du carnet où l'on écrit chaque nom ; un silence pour celui
// qui manque ; et Marcel, resté le dernier au sentier, qu'on attend. Le joueur répond lui-même (E ou clic). Rien ne bloque : sans réponse, l'appel continue. Le bilan vient après.
import { CAMARADES } from './histoire.js';
import { Halte } from './halte.js';
const VOIX = { Émile:'Émile. Je suis là.', Baptiste:'Baptiste, je suis là.', Paulo:'Je suis là. C’est Paulo.', Gaspard:'Gaspard, je suis là.', Marcel:'Je suis là. Marcel.' };
const EN_LETTRES = ['personne', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'], el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };

/** Combien répondent à l'appel, sur combien : les joueurs, Marcel, les camarades et Léon. */
export const compte = F => { const N = Math.max(2, F.joueurs.length) + 1 + CAMARADES.length + 1; /* seul, le petit Émile est là aussi : à deux, c'est le second joueur */ return [N - F.pris.length - (F.blesse ? 0 : 1), N]; };
const OU = 'Et Marcel ? Quelqu’un a vu Marcel ?', SILENCE = 1.5, ARRIVE = 2.9; // on le cherche des yeux ; il arrive, et reprend son souffle

export class Appel {
  constructor(j, F, suite) {
    this.j = j; this.F = F; this.suite = suite; this.t = 0; this.i = -1; this.f = []; const moi = j.net.self.name, present = n => !F.pris.includes(n), chef = this.chef = present('Baptiste') ? 'Baptiste' : 'Marcel', tard = chef === 'Baptiste'; // Marcel est parti le dernier : quand Baptiste compte, il n'est pas encore là
    // d'abord ceux qui répondent, puis les joueurs, Léon, ceux qui manquent, et Marcel qu'on attendait
    this.l = [...['Paulo', 'Gaspard', ...(F.joueurs.length > 1 ? [] : ['Émile'])].filter(present), chef].map(n => ({ n, voix:VOIX[n], etat:'là' }));
    for (const n of F.joueurs) this.l.push(n === moi || F.joueurs.length === 1 ? { n:F.joueurs.length === 1 && /^(Maquisard|Joueur)?$/.test(n || '') ? 'Toi' : n, moi:1, etat:'là' } : { n, lui:1, etat:'là' });
    if (F.blesse) this.l.push({ n:'Léon', voix:'Léon. Pas debout, mais là.', etat:'là' });
    for (const n of CAMARADES) if (!present(n)) this.l.push({ n, etat:'pris' }); if (!F.blesse) this.l.push({ n:'Léon', etat:'resté au camp' }); if (tard) this.l.push({ n:'Marcel', voix:VOIX.Marcel, etat:'là', tard:1 });
    this.phrase = chef === 'Baptiste' ? 'On se compte. Chacun dit son nom.' : 'On se compte. Dites votre nom, l’un après l’autre.'; this.ha = new Halte(j, F, tard);
    const e = this.e = el('div', 'halte'); e.id = 'appel'; const p = el('div', 'papier'); p.append(el('h2', '', '14 novembre 1943'), el('p', 'lieu', 'Au-dessus du ruisseau, au petit jour. Des prénoms, pas plus : demain, cette page ira au feu.'), el('p', 'dit', `${chef} : « ${this.phrase} »`), this.ul = el('ul'), this.tot = el('p', 'tot')); this.ul.style.setProperty('--n', this.l.length);
    this.inv = el('span', 'inv'); this.inv.innerHTML = '<kbd>E</kbd> Répondre'; this.inv.hidden = true; e.append(this.nuit = el('div', 'nuit'), p); this.nuit.style.opacity = p.style.opacity = 0; document.getElementById('dit').before(e); this.pa = p;
  }
  /** Répondre à son tour, ou presser l'appel. */
  repond() { const q = this.en; if (q?.moi && !q.ecrit) { this.ecrit(q); this.reste = .9; } else if (this.t > 2) { this.presse(); this.reste = Math.min(this.reste ?? 9, .15); } }
  ecrit(q) { if (q.ecrit) return; q.ecrit = 1; if (q.moi) { this.inv.hidden = true; this.inv.remove(); } q.li.append(el('i', q.etat === 'pris' || /^resté/.test(q.etat) ? 'mal' : '', q.etat)); this.j.son.page?.(); }
  /** Dans tant de secondes ; presse : tout de suite, tout ce qui attend. */
  dans(s, f) { this.f.push([this.t + s, f]); }
  presse() { while (this.f.length) this.f.shift()[1](); }
  dit(n, s) { const v = this.j.son.dit(s, null); this.ha.parle(n, v); return v?.duree || 1.6; }
  fin() { this.ha.fin(); this.e.remove(); }
  pas(dt) {
    const j = this.j, ha = this.ha; this.t += dt; ha.pas(dt); if (this.l0 != null) this.l0 += dt; const l0 = this.l0; // l0 : depuis que la nuit se lève sur la halte
    this.nuit.style.opacity = l0 == null ? Math.min(1, this.t / 1.4) : Math.max(0, 1 - l0 / 1.3); this.pa.style.opacity = this.fini != null ? Math.max(0, 1 - this.fini / .8) : l0 == null ? 0 : Math.max(0, Math.min(1, (l0 - 1.0) / 1.0));
    if (this.fini != null) { this.fini += dt; return; } // la page s'efface, le noir de la suite descend sur eux (noel.js, qui nous ferme)
    // la dernière réplique du moment d'avant se finit, puis on se compte
    if (this.i < 0) { if (l0 == null) { if (this.t < 2.6 || (j.dit_ || j.dits.some(d => d.dt < 1)) && this.t < 9) return; ha.place(); this.l0 = 0; } else if (l0 > 1.9) { this.i = 0; this.reste = this.dit(this.chef, this.phrase) + .8; } return; }
    while (this.f[0]?.[0] <= this.t) this.f.shift()[1](); this.reste -= dt; if (this.reste > 0) return;
    if (this.en) { if (this.en.moi && !this.en.ecrit) { this.ecrit(this.en); this.reste = .8; return; } this.en = null; this.i++; }
    const n = this.l[this.i], N = this.l.length;
    if (!n) { if (this.clos) { this.fini = 0; this.suite(); return; } this.total(N); return; }
    this.en = n; n.li = el('li', '', n.n); this.ul.append(n.li);
    if (n.tard) { // on ne l'entend pas : ils se retournent tous vers le bois
      ha.montre('arrive'); ha.regarde('loin'); const d = this.dit(this.chef, OU) + SILENCE; this.dans(d, () => ha.arrive()); this.dans(d + ARRIVE, () => { ha.montre('Marcel'); ha.regarde(this.chef); this.dans(.7, () => { const v = this.dit('Marcel', n.voix); this.dans(v * .7, () => this.ecrit(n)); this.reste = v + 1.1; }); }); this.reste = d + ARRIVE + 9; return; }
    if (n.voix) { ha.montre(n.n); ha.regarde(n.n); this.reste = 9; this.dans(.35, () => { const d = this.dit(n.n, n.voix); this.dans(Math.min(1.2, d * .7), () => this.ecrit(n)); this.reste = d + .55; }); }
    else if (n.moi) { ha.montre('moi'); ha.regarde('moi'); n.li.append(this.inv); this.inv.hidden = false; this.reste = 7; }
    else if (n.lui) { ha.montre('ami'); ha.regarde('ami'); this.reste = 1.9; this.dans(.9, () => this.ecrit(n)); }
    else { ha.montre(n.n === 'Léon' ? 'tous' : n.n); ha.regarde(n.n); this.reste = 3.9; this.dans(2.5, () => this.ecrit(n)); } // sa place est vide : le silence, puis le mot
  }
  /** Combien ils sont ; et la boîte de Paulo, avec eux ou restée là-bas. */
  total(N) {
    const F = this.F, [la] = compte(F), tous = la === N, s = tous ? `On est ${EN_LETTRES[N] || N}. Personne ne manque.` : `On était ${EN_LETTRES[N] || N}. On est ${EN_LETTRES[la] || la}.`; this.clos = 1; this.ha.montre('ensemble'); this.ha.regarde(this.chef);
    this.tot.textContent = s; this.reste = tous && this.chef === 'Baptiste' ? .5 + this.dit('Baptiste', s) : 2.6; if (F.pris.includes('Paulo')) { this.reste += 1.4; return; } this.dans(this.reste - .4, () => this.tot.append(el('span', '', F.film ? ' Paulo tient sa boîte à deux mains.' : ' La boîte de Paulo est restée là-bas. Il n’en parle pas.'))); this.reste += 3.4;
  }
}
