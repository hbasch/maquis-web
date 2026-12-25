// L'appel des noms (PRD v3, la fin) : sur le noir, une page du carnet. Chacun dit son nom, on l'écrit ; un silence pour celui qui manque.
// Le joueur répond lui-même (E ou clic). Rien ne bloque : sans réponse, l'appel continue. Le bilan vient après.
import { CAMARADES } from './histoire.js';
const VOIX = { Émile:'Émile. Je suis là.', Baptiste:'Baptiste, je suis là.', Paulo:'Je suis là. C’est Paulo.', Gaspard:'Gaspard, je suis là.', Marcel:'Je suis là. Marcel.' };
const EN_LETTRES = ['personne', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'], el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };

/** Combien répondent à l'appel, sur combien : les joueurs, Marcel, les camarades et Léon. */
export const compte = F => { const N = Math.max(2, F.joueurs.length) + 1 + CAMARADES.length + 1; /* seul, le petit Émile est là aussi : à deux, c'est le second joueur */ return [N - F.pris.length - (F.blesse ? 0 : 1), N]; };

export class Appel {
  constructor(j, F, suite) {
    this.j = j; this.F = F; this.suite = suite; this.t = 0; this.i = -1; const moi = j.net.self.name, present = n => !F.pris.includes(n), chef = present('Baptiste') ? 'Baptiste' : 'Marcel';
    // d'abord ceux qui répondent, puis les joueurs, Léon, et à la fin ceux qui manquent
    this.l = [...['Marcel', ...CAMARADES, ...(F.joueurs.length > 1 ? [] : ['Émile'])].filter(n => n !== chef && present(n)), chef].map(n => ({ n, voix:VOIX[n], etat:'là' }));
    for (const n of F.joueurs) this.l.push(n === moi || F.joueurs.length === 1 ? { n:F.joueurs.length === 1 && /^(Maquisard|Joueur)?$/.test(n || '') ? 'Toi' : n, moi:1, etat:'là' } : { n, lui:1, etat:'là' });
    if (F.blesse) this.l.push({ n:'Léon', voix:'Léon. Pas debout, mais là.', etat:'là' });
    for (const n of CAMARADES) if (!present(n)) this.l.push({ n, etat:'pris' }); if (!F.blesse) this.l.push({ n:'Léon', etat:'resté au camp' });
    this.phrase = chef === 'Baptiste' ? 'On se compte. Chacun dit son nom.' : 'On se compte. Dites votre nom, l’un après l’autre.';
    const e = this.e = el('div'); e.id = 'appel'; const p = el('div', 'papier'); p.append(el('h2', '', '14 novembre 1943'), el('p', 'lieu', 'Au-dessus du ruisseau, au petit jour.'), el('p', 'dit', `${chef} : « ${this.phrase} »`), this.ul = el('ul'), this.tot = el('p', 'tot')); this.inv = el('span', 'inv'); this.inv.innerHTML = '<kbd>E</kbd> Répondre'; this.inv.hidden = true; e.append(p); document.getElementById('dit').before(e); this.pa = p;
  }
  /** Répondre à son tour, ou presser l'appel. */
  repond() { const q = this.en; if (q?.moi && !q.ecrit) { this.ecrit(q); this.reste = .9; } else if (this.t > 2) this.reste = Math.min(this.reste ?? 9, .15); }
  ecrit(q) { if (q.ecrit) return; q.ecrit = 1; if (q.moi) { this.inv.hidden = true; this.inv.remove(); } q.li.append(el('i', q.etat === 'pris' || /^resté/.test(q.etat) ? 'mal' : '', q.etat)); this.j.son.page?.(); }
  pas(dt) {
    const j = this.j; this.t += dt; this.e.style.opacity = Math.min(1, this.t / 1.4); this.pa.style.opacity = this.fini != null ? Math.max(0, 1 - this.fini / .8) : Math.max(0, Math.min(1, (this.t - 1.6) / 1.2));
    if (this.fini != null) { this.fini += dt; if (this.fini > 1) this.e.remove(); return; } // la page s'efface sur son noir, où la suite est déjà posée
    // la dernière réplique du moment d'avant se finit, puis on se compte
    if (this.i < 0) { if (this.t < 2.6 || (j.dit_ || j.dits.some(d => d.dt < 1)) && this.t < 9) return; const v = j.son.dit(this.phrase, null); this.i = 0; this.reste = (v?.duree || 2.4) + .9; return; }
    for (const q of this.l) if (q.a && this.t > q.a) this.ecrit(q); this.reste -= dt; if (this.reste > 0) return;
    if (this.en) { if (this.en.moi && !this.en.ecrit) { this.ecrit(this.en); this.reste = .8; return; } this.en = null; this.i++; }
    const n = this.l[this.i], N = this.l.length;
    if (!n) { if (this.clos) { this.fini = 0; this.suite(); return; } this.clos = 1; this.reste = 3.6; const [la] = compte(this.F); this.tot.textContent = la === N ? `On est ${EN_LETTRES[N] || N}. Personne ne manque.` : `On était ${EN_LETTRES[N] || N}. On est ${EN_LETTRES[la] || la}.`; return; }
    this.en = n; n.li = el('li', '', n.n); this.ul.append(n.li);
    if (n.voix) { const v = j.son.dit(n.voix, null), d = v?.duree || 1.5; this.reste = d + .55; n.a = this.t + Math.min(1.2, d * .7); } else if (n.moi) { n.li.append(this.inv); this.inv.hidden = false; this.reste = 7; } else if (n.lui) { this.reste = 1.5; n.a = this.t + .7; } else { this.reste = 3.8; n.a = this.t + 2.5; } // le silence, puis le mot
  }
}
