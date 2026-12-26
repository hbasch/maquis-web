// L'arrivée au camp, à l'écran : on monte le sentier dans la neige derrière Paulo, Baptiste épaule le Lebel, on répond, puis on va dire son nom
// au bout de la table, où il l'écrit dans le carnet. Les règles sont dans arrivee.js (l'hôte) ; ici, chaque machine mène son joueur et les hommes du camp.
import * as THREE from 'three';
import * as L from './lieux.js';
import * as A from './arrivee.js';
import { lieu, AXE } from './sentier.js';
import { Choix } from './choix.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const MONTE = Math.atan2(-AXE[0], -AXE[1]), LOIN = 5.8, PAS = 1.32, FILM = 6.4, CRI = 3.4, TEMPS = 15; // le cap de qui monte ; d'où l'on part, à quel pas ; le plan dure tant ; quand il crie ; le temps pour répondre
const GUETTE = ['Marcel', 'Leon', 'Boby']; // ceux qui lèvent la tête
// On monte l'un derrière l'autre, dans la trace creusée par l'hiver, le second joueur en dernier ; chacun ne gagne sa place qu'aux derniers pas. d : ce qu'il reste de chemin, en mètres
const enFile = (q, d) => { const u = Math.min(1, d / 2.8), k = u * u * (3 - 2 * u); return lieu(q[0] + d + (q === A.PLACES.deux[1] ? k : 0), q[1] * (1 - k)); };

export class Arrivee {
  /** Derrière le noir : chacun à sa place, au bas du sentier. suite : on revient dans la partie, les nouveaux sont déjà à la table. */
  constructor(h, suite) {
    const j = h.j, C = j.C, duo = !!j.autre(), i = j.perso === 'Weygand' ? 0 : 1; Object.assign(this, { h, j, t:0, tm:0, e:suite ? 'libre' : 'noir', bas:!!suite });
    this.moi = duo ? A.PLACES.deux[i] : A.PLACES.seul[0]; const B = C.Robert, P = C.Susz; for (const c of [B, P]) { c.geste = null; c.v = 0; c.ch = null; c.but = null; } B.sorti = 1; // la journée venue, il retournera à sa marmite (histoire_vue.js, alerte)
    if (suite) { B.poser(...A.TABLE, 2.4); return; } B.poser(...A.GARDE, Math.atan2(lieu(4, 0)[0] - A.GARDE[0], lieu(4, 0)[1] - A.GARDE[1])); this.monte(LOIN); j.cy = MONTE; j.cp = .04;
    if (duo) { const o = C[j.lui]; this.sien = A.PLACES.deux[1 - i]; o.poser(...enFile(this.sien, LOIN), MONTE); }
  }
  /** À deux, chacun voit cette montée à son heure, et l'autre ordinateur peut avoir une seconde de retard : sa place à lui, venue du réseau, tomberait dans nos pieds. Tant qu'il n'est pas arrivé en haut, c'est donc notre montée qui le mène, un pas derrière ou un pas devant. */
  mene(c, p, dt) {
    if (!this.sien || !['noir', 'marche', 'halte'].includes(this.e)) return false; const [X, Z] = enFile(this.sien, 0); if (this.e === 'halte' && p && Math.hypot(p[0] - X, p[1] - Z) < .3) { this.sien = null; return false; }
    const d = this.e === 'noir' ? LOIN : this.e === 'marche' ? this.d ?? LOIN : 0, [x, z] = enFile(this.sien, d), [x1, z1] = enFile(this.sien, Math.max(0, d - .05)); c.x = x; c.z = z; c.tourne(d > .06 ? Math.atan2(x1 - x, z1 - z) : MONTE, dt, 11); c.v = this.e === 'marche' ? this.j.C.Susz.v : 0; return true;
  }
  monte(d) { const j = this.j; for (const [q, p] of [[j.c, this.moi], [j.C.Susz, A.PLACES.Paulo]]) { [q.x, q.z] = enFile(p, d); const [x, z] = enFile(p, Math.max(0, d - .05)); q.ry = d > .06 ? Math.atan2(x - q.x, z - q.z) : MONTE; } }
  arrete() { const j = this.j; this.monte(0); j.c.v = j.C.Susz.v = 0; j.cy = MONTE; j.cp = .04; this.e = 'halte'; this.t = 0; if (!this.dit) { this.dit = 1; j.envoie({ a:'arrive' }); } }
  /** On ne fait pas un pas tant que le fusil est levé, ni pendant qu'on écrit son nom. */
  get halte() { return !this.finie && !this.bas || !!this.pg && !this.ecrit; }
  get fusil() { return !this.j.G.o.some(o => o.k === 'L'); } // Baptiste l'a encore en main
  pas(dt) {
    const j = this.j, H = this.h.Hs, S = this.h.jr.seq; this.t += dt; if (this.finie) { this.page(dt); return; } if (S && !this.vx && S.t > S.d - 3.1) { this.vx = 1; j.dits.push({ q:'Paulo', s:`${j.autre() ? 'Marchez' : 'Marche'} dans mes pas. Vu d’en haut, un seul homme est passé.`, dt:0, at:j.t || 0, noir:1 }); } /* dans le noir, juste avant qu'on les voie */ if (S && S.t < S.d - 1) return;
    if (this.e === 'noir') { this.e = 'marche'; this.tm = 0; this.h.fo.geai('arrivee', .7); const a = lieu(-3.1, -.55), b = lieu(-2.9, -.70), r = lieu(9, .1), s = lieu(4.2, .15), y = j.haut(...lieu(4, 0)) + 1.15; j.filme(FILM, u => [[a[0], 1.72, a[1], r[0], y - .10, r[1]], [b[0], 1.66, b[1], s[0], y, s[1]], u, 44]); }
    if (this.e === 'marche') { // on les voit venir par-dessus l'épaule de Baptiste
      this.tm += dt; const T = LOIN / PAS, u = this.tm / T, d = Math.max(0, LOIN - PAS * Math.min(this.tm, T - .45) - (u > 1 - .45 / T ? PAS * .5 * (1 - (1 - Math.min(1, (this.tm - T + .45) / .9)) ** 2) * .9 : 0)); const v = Math.max(0, (this.d ?? LOIN) - d) / Math.max(dt, .001); this.d = d; this.monte(d);
      for (const c of [j.c, j.C.Susz]) c.v = Math.min(PAS, v); j.c.mene = true; if (this.tm > CRI && !this.dit) { this.dit = 1; j.envoie({ a:'arrive' }); } if (!j.film) this.arrete(); }
    // la question posée et entendue, on choisit ce qu'on répond
    if (this.e === 'halte' && H.acc === 1 && H.halte && !this.ch && this.t > 1 && !j.dit_ && !j.dits.some(d => d.dt < 1)) this.ch = new Choix(A.REPONSES((H.cu?.[this.h.moi]?.lu || 0) & 2), TEMPS, v => { if (this.h.Hs.acc === 1) j.envoie({ a:'mot', v:v < 0 ? 3 : v }); }, 'Baptiste', 'Le Vercors est loin ?');
    if (H.acc > 1) { this.ch?.fin(); if (!this.bas) { this.tb = (this.tb || 0) + dt; if ([A.ENTRE, A.JUGE].includes(j.dit_?.s) || this.tb > 14) { this.bas = true; this.e = 'libre'; } } } else this.ch?.pas(dt);
    this.regards(dt); this.page(dt);
  }
  /** Le fusil passe de ses mains à la table : l'objet part de là où il le tient (jours_vue.js, arme). */
  pose(v) { const b = this.h.bras?.LBaptiste; if (this.pose_ || !b) return; const [x, z] = A.LEBEL; v.position.copy(b.position); v.quaternion.copy(b.quaternion); v.userData.par = this.j.C.Robert; v.userData.repos = { p:V(x, this.j.haut(x, z) + .795, z), q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.5, Math.PI - .12, 0, 'YXZ')) }; }
  /** Ce qu'un joueur a répondu ; 3 : il s'est tu. */
  reponse(m) { const s = A.REPONSES((this.h.Hs.cu?.[m.id]?.lu || 0) & 2)[m.v]; this.ch?.fin(); if (s) this.h.replique(m.id, s); }
  /** Du monde sur le sentier : les autres lèvent la tête. */
  regards(dt) { const j = this.j, k = this.bas ? 0 : .8; for (const n of GUETTE) { const c = j.C[n]; if (c.h.joueur) continue; const g = c.guette ||= { p:V(), k:0 }; g.p.set(j.c.x, j.haut(j.c.x, j.c.z) + 1.5, j.c.z); g.k += (k - g.k) * Math.min(1, dt * 2); } }
  pnj(dt) {
    const j = this.j, C = j.C, B = C.Robert, P = C.Susz; for (const n of GUETTE) if (!C[n].h.joueur) C[n].v = 0;
    if (!this.bas) { if (this.e !== 'marche') P.v = 0; B.v = 0; return; }
    j.marche(P, [L.SCIE.x + .95, 4.55], dt, -2.2); if (!this.pose_) { if (this.fusil) { if (j.marche(B, A.BORD, dt, Math.atan2(A.LEBEL[0] - A.BORD[0], A.LEBEL[1] - A.BORD[1]))) B.v = 0; return; } /* le fusil d'abord, en travers de la table */ B.v = 0; if (B.geste !== 'rend') { B.geste = 'rend'; B.f = 0; } B.f = Math.min(1, B.f + dt / 1.5); if (B.f < 1) return; B.geste = null; B.f = 0; this.pose_ = 1; }
    const q = [j.c, j.autre() && C[j.lui]].filter(Boolean).sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z))[0], pres = Math.hypot(q.x - B.x, q.z - B.z) < 3.4;
    j.marche(B, A.TABLE, dt, pres && !this.pg ? Math.atan2(q.x - B.x, q.z - B.z) : Math.atan2(A.LEBEL[0] - A.TABLE[0], A.LEBEL[1] - A.TABLE[1]));
  }
  // ---------- ce qu'on lit et ce qu'on fait
  but() {
    const H = this.h.Hs, id = this.h.moi, [x, z] = A.TABLE; if (H.acc === 1) { const a = this.j.autre(), lu = q => (H.cu?.[q]?.lu || 0) & 2, moi = lu(id), ami = a && lu(a.id); /* à deux, celui qui a lu le papier répond pour l'autre */
      return this.ch ? { t:'Le mot de passe', s:moi ? 'Il était sur le papier glissé sous la porte.' + (a && !ami ? ` ${a.name} ne l’a pas lu : à toi de répondre.` : '') : 'Il était sur un papier, à la maison. ' + (ami ? `${a.name} l’a lu, pas toi : laisse-le répondre.` : a ? 'Vous ne l’avez lu ni l’un ni l’autre.' : 'Tu ne l’as pas lu.'), urgent:1 } : null; }
    if (!this.bas || this.pg) return null; return H.noms[id] ? { t:'Attends l’autre', s:'Il donne son nom, lui aussi.' } : { t:'Donne ton nom de maquis', s:'Baptiste t’attend au bout de la table, avec le carnet.', l:[{ x:x + .1, z:z - .1, n:'Baptiste', h:1.9, e:'' }] };
  }
  // si l'on se tient déjà à sa place, il s'arrête juste devant : on lui parle là
  cibles(add) { const H = this.h.Hs, B = this.j.C.Robert; if (H.acc === 2 && this.bas && !H.noms[this.h.moi] && !this.pg && Math.hypot(B.x - A.TABLE[0], B.z - A.TABLE[1]) < (this.pose_ && B.v < .1 ? 1.6 : .5)) add([B.x, B.z], 2.3, 'Dire ton nom de maquis', () => this.ouvre()); }
  touche(code) { if (this.ch && !this.ch.clos) return this.ch.touche(code); return !!this.pg && !this.ecrit; }
  /** La page du carnet : ceux du camp, et la ligne où l'on écrit. */
  ouvre() {
    const j = this.j, H = this.h.Hs, e = this.pg = el('div', 'noms'), p = el('div', 'papier'), u = el('ul'), c = this.li = el('li', 'moi'), n = this.champ = el('input'); e.id = 'appel'; j.key = {}; j.quitte(); this.tp = 0; this.la = Object.keys(H.noms);
    for (const s of ['Baptiste', 'Marcel', 'Paulo', 'Gaspard', ...(j.autre() ? [] : ['Émile']), ...Object.values(H.noms)]) u.append(el('li', '', s)); const m = j.net.self.name; Object.assign(n, { maxLength:16, spellcheck:false, autocomplete:'off', placeholder:'ton nom de maquis', value:/^(Maquisard|Joueur|Le (cinqu|six)ième)?$/.test(m || '') ? '' : m }); n.setAttribute('aria-label', 'Ton nom de maquis');
    n.onkeydown = k => { k.stopPropagation(); if (k.key === 'Enter') { k.preventDefault(); this.valide(); } }; c.append(n); u.append(c); this.inv = el('p', 'inv'); this.inv.append(el('kbd', '', 'Entrée'), ' Écrire'); p.append(el('h2', '', 'Ceux du camp'), el('p', 'lieu', 'Février 1943.'), u, el('p', 'tot', 'À brûler s’ils montent.'), this.inv); e.append(p); document.getElementById('dit').before(e); j.son.page?.(); n.focus({ preventScroll:true }); n.select();
  }
  valide() { const j = this.j, s = this.champ.value.replace(/[<>&"]/g, '').trim(); if (this.ecrit) return; this.ecrit = .001; this.champ.blur(); this.champ.disabled = true; this.inv.style.opacity = 0; j.son.page?.(); j.envoie({ a:'nom', n:s }); if (s) { j.nom = j.net.self.name = s; try { localStorage.setItem('maquis-nom', s); } catch { /* navigation privée */ } } }
  page(dt) {
    if (!this.pg) return; const j = this.j, n = this.h.Hs.noms?.[this.h.moi]; this.tp += dt;
    for (const [id, nom] of Object.entries(this.h.Hs.noms || {})) if (id !== this.h.moi && !this.la.includes(id)) { this.la.push(id); this.li.after(el('li', '', nom)); j.son.page?.(); } // l'ami écrit le sien pendant que la page est ouverte : on le lit sous le nôtre
    if (!this.ecrit) { if (n) this.valide(); else if (document.activeElement !== this.champ && !j.m.enPause && !j.li.fige) this.champ.focus({ preventScroll:true }); return; }
    if (n && this.li.firstChild === this.champ) { this.li.replaceChildren(el('span', 'ecrit', n)); j.nom = j.net.self.name = n; } this.ecrit += dt; this.pg.style.opacity = Math.max(0, Math.min(1, (3.6 - this.ecrit) / .6)); if (this.ecrit > 3.6) this.ferme();
  }
  ferme() { this.pg?.remove(); this.pg = null; }
  /** La journée commence : Baptiste retourne à sa marmite, chacun baisse la tête. */
  fin() { if (this.finie) return; this.ch?.fin(); for (const n of GUETTE) this.j.C[n].guette = null; const B = this.j.C.Robert; if (B.geste === 'rend') { B.geste = null; B.f = 0; } this.bas = true; this.finie = 1; }
  get vide() { return !!this.finie && !this.pg; }
}
