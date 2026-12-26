// Sorti le premier, on ne revient pas dans sa cuisine : on voit l'ami quitter la sienne. Un autre logement, une autre mère, les mêmes adieux,
// et les gendarmes s'il tarde. On ne fait que regarder, d'un coin de la pièce : lui ne voit personne.
import * as K from './cuisine/decor.js';
import { Adieu } from './adieu.js';
import { Foyer } from './foyer.js';
// d'où l'on regarde, dans le repère de la pièce : départ, arrivée (la place, puis le point regardé), ouverture
const VUES = [[[-2.95, 1.95, 2.35, .1, .95, -1.0], [-2.75, 1.80, 2.05, .1, .98, -1.0], 50], [[-2.95, 1.95, 2.35, .1, .95, -1.0], [-2.75, 1.80, 2.05, .1, .98, -1.0], 50]];
const LENT = 90, SOUFFLE = 7; // secondes : la caméra n'avance que de quelques centimètres ; entre deux cris de chouette

export class Ailleurs {
  /** h : histoire_vue.js ; i : sa cuisine à lui, O : sa place dans le monde ; CUI : quand on frappe, et le temps qu'il reste alors. */
  constructor(h, i, O, CUI) {
    const j = h.j, p = h.cu[i], c = () => j.C[j.lui]; Object.assign(this, { h, j, i, O, p, t:0, n:0, der:-9 });
    // ses gestes arrivent par le réseau ; les adieux les suivent comme s'il jouait ici, sans toucher à notre caméra ni à notre place
    this.ad = new Adieu({ j:Object.create(j, { c:{ get:c }, ou:{ value:[0, 0, 0] }, filme:{ value() {} } }) }, O, p.mere, K.PTS.mere);
    h.foyer?.sort(); this.foyer = new Foyer(j, p, i, O, K, CUI, { nom:'Sa mère', c }); this.foyer.deja(j.tph || 0, this.lui, h.Hs);
    j.S.chauffe?.([p.g]); // cette pièce n'a encore jamais été dessinée ici : elle se prépare derrière le noir
  }
  /** Ce qu'il a déjà fait dans sa cuisine. */
  get lui() { return this.h.Hs.cu[this.j.autre()?.id]; }
  /** Écrit au bas de l'image, le temps de comprendre où l'on est. */
  get carton() { return this.t > .2 && this.t < 4.4 ? `Au même moment, chez ${this.j.autre()?.name || 'l’autre'}.` : ''; }
  /** Les mains jointes, on fait la chouette pour l'appeler : le signal des chouans, celui qui servira au bord de la route. */
  get peut() { return !this.h.jr.seq && this.t - this.der > SOUFFLE; }
  get aide() { return this.peut && this.t > 5 && this.n < 2 ? ['T', 'faire la chouette, pour l’appeler'] : null; }
  crie() { if (!this.peut) return; this.der = this.t; this.n++; this.j.envoie({ a:'chouette' }); }
  pas(dt) {
    const { h, j, p, ad } = this, c = this.lui, H = h.Hs; if (!c) return; const vu = !h.jr.seq; if (vu) this.t += dt;
    p.tract.visible = !!H.glisse; for (const [k, o] of Object.entries(p.obj)) o.visible = !c.m.includes(k);
    ad.avant(); p.mere.userData.maj?.(dt, j.t, j.C[j.lui], !!c.mere, H.frappe && this.foyer.porte); ad.elle(); if (vu) this.foyer.pas(dt, c, p.tract.visible, H.frappe);
    for (const q of h.cu) q.g.visible = q === p; j.c.h.g.visible = false; if (K.HEURE) j.rd.shadowMap.needsUpdate = true;
    if (!j.film) { j.filme(900, () => this.plan(), true); j.film.tenu = 1; }
  }
  plan() { const [a, b, f] = VUES[this.i], { x, z } = this.O, u = .5 - .5 * Math.cos(Math.PI * Math.min(1, this.t / LENT)), P = q => [x + q[0], q[1], z + q[2], x + q[3], q[4], z + q[5]]; return [P(a), P(b), u, f]; }
  /** Il est sorti à son tour, ou il est parti : l'écran est déjà noir. */
  fin() { const j = this.j; this.foyer.sort(); if (j.film?.tenu) j.film = null; j.c.h.g.visible = true; const a = j.autre(); if (a) j.C[j.lui].h.g.visible = false; }
}
