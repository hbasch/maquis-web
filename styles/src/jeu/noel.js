// Noël 1943 : une page de carnet glissée sous la porte de la maison. La mère la lit sous la lampe, et l'on voit ce qu'on lui a écrit : la musette
// qu'elle a remplie, ceux qui sont là, ceux qui n'y sont plus. Au camp C3, les hommes n'ont pu donner de leurs nouvelles qu'à Noël, et pas par la poste.
// Chaque machine montre la maison de son joueur. Vient après l'appel des noms, avant le bilan ; E passe.
import * as THREE from 'three';
import * as K from './cuisine/decor.js';
import { main, serre } from './corps.js';
import { compte } from './appel.js';
import { MERE } from './foyer.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, cl = v => Math.max(0, Math.min(1, v)), doux = v => { v = cl(v); return v * v * (3 - 2 * v); };
const GLISSE = .9, TOURNE = 2.5, LIT = 5.4, PAGE = 8.4, LISANT = [-.18, -.46]; // le papier passe sous la porte ; elle se retourne ; elle lit, debout près de la table ; la page s'ouvre
// les mots de chaque famille, à la ferme et chez l'ouvrier : ils répondent à ce que la mère a dit le matin du départ (foyer.js)
const CHEZ = [
  { couteau:'Le couteau coupe encore.', souliers:'Les souliers tiennent, avec du papier au fond.', brule:'J’ai brûlé la photo, comme tu l’avais dit. Je te vois quand même.', dit:'C’est son écriture.', fin:'Ce n’est pas loin, pour qui marche.' },
  { couteau:'Le couteau sert à tout, comme tu disais.', souliers:'Les semelles de cuir tiennent. Tout le monde me les envie.', brule:'J’ai dû brûler la photo. Je te vois quand même.', dit:'C’est son écriture. C’est bien lui.', fin:'Pas loin, pour qui marche.' },
];
/** Ce que le joueur écrit chez lui. F : l'état de la fin (histoire.js) ; c : sa cuisine (la musette, l'adieu) ; i : sa maison ; mus : sa musette, 1 restée à son clou, 2 reprise ; moi : son nom dans les règles. */
export function lettre(F, c, i, mus, moi) {
  const m = c?.m || [], [la, tous] = compte(F), autres = F.pris.length, l = ['Maman,', 'Tu m’avais dit de ne pas écrire. Celle-ci ne passe pas par la poste.'];
  if (c?.bal) l.push(F.balai && F.balai === moi ? 'Je t’ai entendue balayer la neige, derrière moi. Ici, j’ai fait pareil pour les autres.' : 'Je t’ai entendue balayer la neige, derrière moi.');
  if (m.includes('pain')) l.push(F.pain === 1 ? 'Ton pain, on l’a partagé le premier soir, un bout chacun.' : 'Ton pain a durci dans la musette. J’aurais dû le partager.');
  if (m.includes('chandail')) l.push('Ton chandail a fait le tour du camp, la nuit où il a gelé.');
  for (const k of ['couteau', 'souliers']) if (m.includes(k)) l.push(k === 'souliers' && F.offre === moi ? 'J’ai prêté tes souliers à Marcel : il marchait sur du carton.' : CHEZ[i][k]);
  if (m.includes('photo')) l.push(F.papiers ? CHEZ[i].brule : 'La photo est restée là-bas, avec l’adresse au dos. Ne dors plus à la maison.');
  if (mus) l.push(mus === 2 ? 'J’ai encore ma musette. Ici aussi, elle a son clou.' : 'Ma musette est restée là-bas, à son clou.');
  l.push(la === tous ? 'On a changé de forêt, et personne ne manque. Léon, le boulanger, remarchera.' : !autres ? 'On a changé de forêt sans Léon, le boulanger. J’y pense la nuit.' : F.blesse ? 'On a changé de forêt. Il en manque. Léon, le boulanger, remarchera.' : 'On a changé de forêt. Il en manque, et Léon, le boulanger, n’a pas pu suivre.');
  if (F.film) l.push('On a une photo de nous tous, pas encore tirée. Tu verras, j’ai maigri.');
  l.push('Il neige. Un camarade joue de l’harmonica.', c && !c.mere ? 'Je suis parti sans t’embrasser. Je le fais ici.' : 'Je t’embrasse comme le matin où je suis parti.', 'Je ne peux pas te dire où je suis.'); return l;
}
const AIR = /harmonica/;

export class Noel {
  /** cartes : ce qu'on lit sur le noir qui la referme (jeu/photo.js). */
  constructor(h, F, suite, cartes = []) {
    Object.assign(this, { h, j:h.j, F, suite, cartes, t:-1, n:0 }); this.i = h.maison(); h.jr.noir(['Noël 1943.'], () => this.entre());
  }
  /** Derrière le noir : la maison, dix mois plus tard. Ce qu'on a emporté n'y est plus. */
  entre() {
    const h = this.h, j = this.j, i = this.i; h.ap?.fin(); h.ap = null; j.chez = 'maison'; h.installe(); j.c.poser(0, 4, 0); const p = this.p = h.cu[i], pris = h.Hs.cu?.[h.moi]?.m || []; for (const [k, o] of Object.entries(p.obj)) o.visible = /photo|souliers/.test(k) && !pris.includes(k); p.tract.visible = false; if (p.cv) p.cv.visible = false; h.cu.forEach(q => { q.g.visible = q === p; });
    this.f = K.objet(j.S, 'lettre') || K.objet(j.S, 'papier'); p.g.add(this.f); this.f.visible = false; this.l = lettre(this.F, h.Hs.cu?.[h.moi], i, this.F.mus?.[h.moi], h.moi);
    const r = this.r_ = j.S.recolte?.ramee?.(); if (r) { r.userData.n?.(2); r.scale.setScalar(.62); r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0))); r.position.set(K.PTS.derriere[0], 1.66, K.PTS.derriere[1] + .12); p.g.add(r); } // un rameau de sapin pendu à la porte du jardin : c'est tout le Noël de cette année-là
    j.S.chauffe?.([p.g]); // la feuille est encore cachée
    const e = this.e = el('div', 'noms lettre'), q = el('div', 'papier'); e.id = 'appel'; q.append(this.u = el('div')); e.append(q); e.style.opacity = 0; document.getElementById('dit').before(e);
  }
  /** Où est sa tête, et la feuille qu'elle tient, dans la pièce. */
  tient(dt) {
    const p = this.p, m = p.mere, h = m.userData.h; if (!h) return; const ry = h.g.rotation.y, d = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), ry), T = h.os[4].getWorldPosition(V()), bas = this.leve || 0, C = T.clone().add(d(0, -.25 - .17 * bas, .30 - .04 * bas)); // les coudes au corps, la page à hauteur de poitrine
    const g = d(1, 0, 0), Z = d(0, .62 + .5 * bas, -1).normalize(), Y = V().crossVectors(g, Z).normalize(), X = V().crossVectors(Y, Z); // g : sa gauche ; la feuille la regarde, le haut penché vers l'avant
    for (const [q, s] of [['L', 1], ['R', -1]]) { main(h, q, C.clone().addScaledVector(g, .078 * s).addScaledVector(Y, -.075).addScaledVector(Z, -.016), d(.55 * s, -1, -.30), V().addScaledVector(Z, .8).addScaledVector(g, .45 * s).addScaledVector(Y, .25).normalize(), 1, V().addScaledVector(g, -.50 * s).addScaledVector(Y, .86).normalize()); serre(h, q, .30, .25, .55); }
    const f = this.f; f.visible = true; f.position.copy(C).sub(p.g.position); f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); h.g.updateMatrixWorld(true);
  }
  passe() { if (this.t < 0) return; if (this.t < LIT) this.t = LIT; else if (!this.lu) this.vite = 1; else this.fin(); }
  fin() { if (this.fini) return; this.fini = .001; this.h.jr.noir(this.cartes, () => { const m = this.p?.mere.userData.h; if (m) m.lit = 0; this.air?.stop?.(); this.e.remove(); this.f.removeFromParent(); this.r_?.removeFromParent(); this.j.film = null; this.j.chez = 'labo'; this.h.desinstalle(); this.j.regler('aube'); this.suite(); }); }
  pas(dt) {
    const j = this.j, h = this.h, S = h.jr.seq, p = this.p; if (!p) return; const O = p.g.position, m = p.mere, u = m.userData, [ex, ez] = K.PTS.entree, W = (x, y, z) => V(O.x + x, y, O.z + z);
    if (this.t < 0) { if (S && S.t < S.d - 1) { u.maj?.(dt, j.t, W(ex, 1.45, ez), false, null); j.rd.shadowMap.needsUpdate = true; return; } this.t = 0; j.filme(999, () => this.plan()); }
    const t0 = this.t, t = this.t += dt; j.rd.shadowMap.needsUpdate = true; if (this.fini) return; if (j.film) j.film.t = Math.min(j.film.t, 900);
    if (t0 < GLISSE && t >= GLISSE) j.son.page?.();
    if (t < LIT) { const f = this.f, q = doux((t - GLISSE) / .75); f.visible = t > GLISSE; f.rotation.set(-Math.PI / 2, 0, .22 - .10 * q); f.position.set(ex - .12 + .06 * q, .012, ez + .16 - .52 * q); u.maj?.(dt, j.t, W(ex, 1.1, ez), t > GLISSE + 1.7, t > GLISSE + .4 ? [O.x + ex, 0, O.z + ez] : null); return; } // elle a entendu : elle se retourne vers la porte, et ne la quitte plus des yeux
    if (t0 < LIT || !this.la) { this.la = 1; m.position.set(LISANT[0], 0, LISANT[1]); u.tv = 9; u.ry = .30; m.updateMatrixWorld(true); }
    // elle lit ; à la dernière ligne, elle lève les yeux vers la fenêtre
    const w = this.leve = doux((this.lu || 0) - .3); if (u.h) u.h.lit = 1 - w; const a = .30, but = this.lu > .3 ? W(K.W / 2, 1.62, -.9) : W(LISANT[0] + Math.sin(a) * .5, 1.02, LISANT[1] + Math.cos(a) * .5); u.maj?.(dt, j.t, but, true, null); this.tient(dt);
    if (t0 < LIT + .7 && t >= LIT + .7) h.foyer?.dit(MERE, CHEZ[this.i].dit, 0, { u:1 });
    this.e.style.opacity = this.lu ? 1 - cl((this.lu - 1.5) / .9) /* la dernière ligne reste, elle a déjà levé les yeux */ : cl((t - PAGE) / .8);
    if (t > PAGE + .5 && !this.lu) { this.r = (this.r || 0) - dt * (this.vite ? 9 : 1); if (this.r <= 0) { const s = this.l[this.n++]; if (s) { const q = el('p', 'ecrit', s); this.u.append(q); this.r += .7 + s.length * .048; /* le temps de la lire : l'œil suit la plume */ if (AIR.test(s)) this.air = j.son.harmonica?.([m.position.x + O.x, 1.4, m.position.z + O.z], .34); } else { this.lu = .001; } } }
    if (this.lu) { const b = this.lu; this.lu += dt; if (b < 1.7 && this.lu >= 1.7) h.foyer?.dit(MERE, CHEZ[this.i].fin, 0, { u:1 }); if (this.lu > 6.6) this.fin(); }
  }
  /** Trois plans : le bas de la porte, elle qui se retourne, puis elle qui lit, avec la page à côté. */
  plan() {
    const t = this.t, O = this.p.g.position, [ex, ez] = K.PTS.entree, [mx, mz] = K.PTS.mere, P = (a, b, k, f) => [a, b].map(([x, y, z, X, Y, Z]) => [O.x + x, y, O.z + z, O.x + X, Y, O.z + Z]).concat(k, f);
    if (t < TOURNE) return P([ex - .78, .46, ez - 1.10, ex - .02, .05, ez - .16], [ex - .76, .43, ez - 1.06, ex - .02, .05, ez - .18], t / TOURNE, 42);
    if (t < LIT) return P([-.78, 1.42, -.52, mx + .02, 1.34, mz], [-.86, 1.42, -.60, mx + .02, 1.36, mz], (t - TOURNE) / (LIT - TOURNE), 40);
    return P([1.02, 1.40, 1.42, .30, 1.24, -.40], [.86, 1.38, 1.16, .26, 1.25, -.42], doux((t - LIT) / 32), 38);
  }
}
