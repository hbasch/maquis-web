// Le camp qu'on vide, à l'écran : où chacun se met, ce qu'il fait de ses mains, et ce qu'on lit. Les règles sont dans vider.js (l'hôte) ; chaque machine mène les hommes
// du camp d'après l'état reçu. Marcel et le sentier : sentier_vue.js. Émile, le brancard et ceux qui le reprennent en haut : histoire_vue.js.
import * as L from './lieux.js';
import * as H from './histoire.js';
import * as Sentier from './sentier.js';
import * as Vi from './vider.js';

const vers = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), au = c => [c.x, c.z];
const NOM = { Baptiste:'Robert', Paulo:'Susz', Gaspard:'Leon' }, FEU = [L.FEU.x, L.FEU.z], PAPIERS = 980;
// le premier regard : tout le camp devant soi, la table au milieu, Léon à gauche, le chemin qui monte derrière
const DEPART = [[-1.6, 3.9], [-2.75, 3.3]], REGARD = [-.25, -1.0];
// Baptiste donne ses ordres devant la table, puis il se tient près de Léon, puis il attend au départ du chemin ; HAUT : il l'a ouvert, il laisse la place à ceux qui prennent le brancard
const PARLE = [-.95, 2.35], PRES_LEON = [-1.40, -.75], DEVANT = [-.35, -4.35], HAUT = [1.4, -16.6];
const GARNIT = [-2.25, -3.15], SORT = [-6.55, -2.1], [DX, DZ, DR] = Vi.DEHORS, PREND = [DX - .47 * Math.sin(DR), DZ - .47 * Math.cos(DR)], POSE = [Vi.TAS[0], Vi.TAS[1] - .60]; // Paulo remplit ses chargeurs à côté du tas ; Gaspard sort de l'abri, reprend l'autre paquet, et les pose en venant du nord
export const RECOIT = [-1.42, -2.62], PASSE = [-.50, -2.58]; // celui qui reçoit son paquet ; le joueur qui les passe, le tas à ses pieds
const EPAULE = .7, TIENT = 1.5; // secondes : avant de monter le paquet à l'épaule ; avant de partir avec

export class VideCamp {
  constructor(h) { this.h = h; this.j = h.j; this.recu = {}; this.tA = {}; this.tf = 0; }
  get G() { return this.j.G; }
  get Hs() { return this.j.G.h; }
  get brancard() { return this.G.o.find(o => o.k === 'B'); }
  homme(n) { return this.j.C[NOM[n]]; }

  // ---------- mener les camarades
  /** Derrière le noir : le jour se lève, tout le monde est déjà au travail. */
  place() {
    const j = this.j, i = j.perso === 'Weygand' ? 0 : 1, q = this.h.q4, D = DEPART.map(p => L.pousse(j.obs, ...p)); q.f = {}; q.fini = {}; q.ou = {}; this.recu = {}; this.tA = {}; this.tf = 0; for (const n in NOM) this.homme(n).redescend = 0;
    const M = this.Hs.postes?.Marcel === 'sentier' ? [...Sentier.MARCEL, Sentier.RY] : [...Sentier.REMPLIT, Sentier.RY + 2.2];
    this.h.place({ Marcel:M, Robert:[...PARLE, vers(PARLE, D[0])], Susz:[...GARNIT, vers(GARNIT, PASSE)], Leon:[...SORT, .1], Boby:[-2.72, -.30, Math.PI / 2 + .25] });
    j.c.poser(...D[i], vers(D[i], REGARD)); j.cy = j.c.ry; j.cp = .08; if (j.autre()) j.C[j.lui].poser(...D[1 - i], vers(D[1 - i], REGARD));
  }
  pnj(dt) {
    const j = this.j, h = this.h, N = this.Hs, q = h.q4, B = this.brancard, R = h.releve(B); q.dt = dt; if (!h.jr.seq) this.tf += dt;
    for (const n of H.CAMARADES) {
      const c = this.homme(n), p = N.partis.find(q => q.n === n);
      if (N.postes[n] === 'couvre') h.couvre(n, c, dt); else if (R.includes(c.h.nom)) h.prend(c, B, R.indexOf(c.h.nom), dt); else if (p) this.part(n, c, B, dt); else if (N.sv === n) this.vient(n, c); else this[n](c); }
  }
  Gaspard(c) {
    const q = this.h.q4, o = Vi.aSortir(this.G); if (o?.ab) { if (!q.tache('Leon', { cle:'sort' + o.id, g:'prend', d:1.5, p:PREND, vers:[o.x, o.z], vite:1 })) q.va('Leon', PREND, vers(PREND, [o.x, o.z])); return; }
    if (o) { const i = this.placeLibre(o), [x, z, , h] = Vi.LOT[i]; if (!q.tache('Leon', { cle:'pose' + o.id, g:'range', d:1.6, p:POSE, vers:Vi.TAS, sur:[[x, z, h + .10]], vite:1 })) q.va('Leon', POSE, vers(POSE, Vi.TAS)); return; }
    if (!q.tache('Leon', null)) q.va('Leon', RECOIT, vers(RECOIT, this.Hs.papiers ? PASSE : Sentier.POSTE)); // il a tout sorti : il attend le sien
  }
  placeLibre(o) { const G = this.G; return [0, 1].find(i => !G.o.some(q => q !== o && q.k === 'A' && q.e === 'sol' && q.rg === i)) ?? 2; }
  Paulo() { this.h.q4.va('Susz', GARNIT, vers(GARNIT, PASSE), { genou:1, garnit:1 }); }
  Baptiste(c) {
    const q = this.h.q4, P = this.G.o.find(o => o.id === PAPIERS), dit = this.tf < 13 && !this.Hs.papiers && (!P || P.e === 'table'); if (dit) { q.va('Robert', PARLE, vers(PARLE, au(this.plusPres(c)))); return; }
    q.va('Robert', PRES_LEON, -Math.PI / 2 - .2, { genou:1, vite:1 });
  }
  /** Il se sert : à côté du tas là où il n'y a personne, ou près du paquet qu'on a laissé plus loin. Il n'en change plus en chemin. */
  ouSeSert(o, c) {
    if (this.sert?.id === o.id) return this.sert.p; const j = this.j, a = vers([o.x, o.z], au(c)), gens = [j.c, j.autre() && j.C[j.lui]].filter(Boolean);
    const l = o.rg != null ? [PASSE, POSE] : [[o.x + Math.sin(a) * .5, o.z + Math.cos(a) * .5]]; this.sert = { id:o.id, p:l.find(p => gens.every(q => loin(au(q), p) > .8)) || l[0] }; return this.sert.p;
  }
  /** Son tour : il vient prendre son paquet, au tas ou des mains de celui qui l'a emporté plus loin. */
  vient(n, c) {
    const q = this.h.q4, K = this.porteur(), p = K && loin(au(K), RECOIT) > 1.7 ? (a => [K.x + Math.sin(a) * .95, K.z + Math.cos(a) * .95])(vers(au(K), au(c))) : RECOIT; if (q.tache(NOM[n], null)) return; // il finit son geste
    const S = this.Hs.sert && this.G.o.find(o => o.id === this.Hs.sert); if (S) { const s = this.ouSeSert(S, c), T = [S.x, S.z]; if (!q.tache(NOM[n], { cle:'sert' + S.id, g:'prend', d:1.5, p:s, vers:T })) q.va(NOM[n], s, vers(s, T)); return; } this.sert = null;
    q.va(NOM[n], p, vers(p, K ? au(K) : PASSE), { vite:1 });
  }
  /** Il l'a : il le cale, puis il monte. Baptiste attend Léon au départ du chemin, puis ouvre la marche. */
  part(n, c, B, dt) {
    const j = this.j, N = this.Hs, t = this.recu[n] ??= j.t; c.genou = c.garnit = false; c.attitude = null; if (this.h.q4.tache(NOM[n], null)) return; // il se relève, le paquet dans les bras
    if (j.t - t < (n === 'Paulo' && !N.film && !N.perdu ? 3.4 /* sa pellicule : il le dit avant de partir */ : TIENT) || N.don?.n === n) { const g = N.don?.n === n && this.h.porteur(N.don.de); c.v = 0; c.geste = null; if (g) c.tourne(vers(au(c), au(g)), dt, 6); return; }
    if (n === 'Baptiste' && this.ouvre(c, B, dt)) return;
    c.presse = n === 'Baptiste' && B?.va ? false /* il ferme la marche */ : loin(au(c), H.SORTIE) > 2; const X = { Gaspard:.9, Paulo:-.9, Baptiste:0 }[n]; j.marche(c, c.z > H.SORTIE[1] + 1 ? H.SORTIE : [H.LOIN[0] + X, H.LOIN[1] - Math.abs(X)], dt); this.h.contourne(c, B, dt);
  }
  /** Quelques pas devant le brancard, il se retourne quand il a pris trop d'avance. Faux : il n'attend plus personne. */
  ouvre(c, B, dt) {
    const j = this.j, h = this.h, N = this.Hs; if (B?.va > 19 && !N.perdu && !N.fuite && this.haut) { h.q4.va('Robert', HAUT, vers(HAUT, au(this.plusPres(c)))); return true; } /* on lui prend Léon : un mot à celui qui redescend, puis il suit */ if (!Vi.attendLeon(this.G)) return false;
    const a = B.e === 'deux' && !h.lv.tient(B) && [h.porteur(B.p), h.porteur(B.p2)].filter(Boolean).sort((a, b) => a.z - b.z)[0]; if (!a) { h.q4.va('Robert', DEVANT, vers(DEVANT, [B.x, B.z]), { vite:1 }); return true; }
    const D = loin(au(a), au(c)); this.halte = D > (this.halte ? 3.4 : 4.8); c.presse = false; if (this.halte && c.z < a.z) { c.v = 0; c.geste = null; c.tourne(vers(au(c), au(a)), dt, 4); return true; }
    j.marche(c, c.z > H.SORTIE[1] + .8 && !this.haut ? H.SORTIE : HAUT, dt, vers(HAUT, H.SORTIE)); if (c.z < H.SORTIE[1] + .8) this.haut = true; return true;
  }
  plusPres(c) { const j = this.j, l = [j.c, j.autre() && j.C[j.lui]].filter(Boolean); return l.sort((a, b) => loin(au(a), au(c)) - loin(au(b), au(c)))[0]; }
  /** Le joueur qui a un paquet dans les bras. */
  porteur() { const j = this.j, a = j.autre(), o = this.G.o.find(o => o.k === 'A' && o.e === 'main' && (o.p === this.h.moi || a && o.p === a.id)); return o ? this.h.porteur(o.p) : null; }
  /** Le paquet monte-t-il à l'épaule de cet homme ? Le temps de le prendre d'abord à pleins bras ; il l'en descend pour le poser. */
  epaule(q) {
    if (this.G.ph !== 'fin7' || q.h.joueur) return false; const n = q.h.nom, a = this.h.paquets(q).length > 0; if (!a) { this.tA[n] = null; return false; }
    this.tA[n] ??= this.tf < .5 ? -9 : this.j.t; return !['range', 'prend'].includes(q.geste) && this.j.t - this.tA[n] > EPAULE;
  }

  // ---------- ce qu'on peut faire, à portée
  cibles(add, tient, vide) {
    const j = this.j, N = this.Hs, l = Vi.auTas(this.G), n = N.sv, c = n && this.homme(n), la = c && !N.sert && (loin(au(c), RECOIT) < .8 || loin(au(c), au(j.c)) < 1.7), appelle = () => j.envoie({ a:'appelle', n });
    if (tient('P') || N.don) return;
    if (tient('A')) { if (c) add(au(c), 2.3, `Donner le paquet à ${n}`, appelle); else if (N.perdu) this.adieux(add, 'Donner le paquet à '); return; }
    if (!vide) return; if (N.perdu) { this.adieux(add, 'Dire de partir à '); return; }
    for (const o of l) { if (o.rg == null) { add([o.x, o.z], 1.9, 'Reprendre le paquet', () => j.fais('prend', [o.x, o.z], .45, { a:'saisir', id:o.id })); break; } if (la) add([o.x, o.z], 2.4, `Passer un paquet à ${n}`, () => this.passe(o, appelle)); break; }
    if (la && !l.length && !Vi.aSortir(this.G)) add(au(c), 2.3, `Dire à ${n} de partir`, appelle);
  }
  /** Le sentier perdu : un mot à chacun de ceux qui les retiennent encore. */
  adieux(add, s) { for (const n of H.CAMARADES) if (!Vi.servi(this.Hs, n)) add(au(this.homme(n)), 1.9, s + n, () => this.j.envoie({ a:'appelle', n })); }
  /** Il se baisse au-dessus du tas, prend un paquet à pleins bras, et le tend. */
  passe(o, suite) { this.j.fais('prend', [o.x, o.z + .47], 0, { a:'saisir', id:o.id }, suite, [o.x, o.z]); }

  /** Le temps d'aller la chercher, avant que Marcel n'appelle : plus long quand on en est tout près (vider.js, boiteFaite). */
  get boite() { const N = this.Hs, c = this.j.c; return !N.film && !N.perdu && !(N.ech && !this.j.autre()) && (N.tb < Vi.BOITE || N.tb < Vi.PATIENCE && loin(au(c), L.BOITE.p) < Vi.PROCHE); }
  // ---------- ce qu'on lit
  but(lieu, tient) {
    const j = this.j, N = this.Hs, l = Vi.auTas(this.G), n = N.sv, c = n && this.homme(n), reste = H.CAMARADES.filter(n => !Vi.servi(N, n)); if (!reste.length) return !this.boite ? undefined : { t:'La boîte de Paulo', s:'Sa pellicule, avec vos visages dessus. Au fond de l’abri, sur la planchette.', l:[lieu(...L.BOITE.p, 'La boîte de Paulo', 1.1)] };
    const p = [3 - reste.length, 3]; if (N.perdu) { const q = reste.map(n => [...au(this.homme(n)), n]).sort((a, b) => loin(a, au(j.c)) - loin(b, au(j.c)))[0]; return { t:'Fais partir les camarades', s:`${l.length ? 'Laisse les armes. ' : ''}Un mot à chacun : ${reste.join(', ')}.`, urgent:1, p, l:[lieu(q[0], q[1], q[2], 1.9)] }; }
    if (tient('A') && !N.don && c) return { t:'Donne le paquet', s:`Il est pour ${n}.`, p, l:[lieu(c.x, c.z, n, 1.9)] };
    if (!l.length && !Vi.aSortir(this.G) && c && !N.don) return { t:'Fais partir les camarades', s:`Il n’y a plus de paquet. Un mot à ${n}, et il monte.`, p, l:[lieu(c.x, c.z, n, 1.9)] };
    const o = l[0]; return { t:'Passe les Sten aux camarades', s:`Un paquet chacun, au bord du chemin. ${n ? `Au tour de ${n}.` : 'Gaspard apporte le dernier.'}`, p, l:[o && o.rg == null ? lieu(o.x, o.z, 'Un paquet', .5) : lieu(...Vi.TAS, 'Les Sten', .5)] };
  }

  // ---------- chaque image
  pas(dt) {
    const j = this.j, S = j.S, G = this.G, N = this.Hs, on = G.ph === 'fin7', P = on && G.o.find(o => o.id === PAPIERS);
    this.carte ??= S.sc.children.find(o => o.isMesh && o.name === 'papier') || false; if (this.carte) this.carte.visible = !(on && P?.e !== 'table' || G.ph === 'noms'); // la grande carte part au feu avec le reste
    // le tas, et deux jeunes sapins au bord du chemin : on passe à côté
    this.sapins ??= (S.recolte?.sapins || []).filter(q => q.x > -2 && q.x < 5 && q.z < -7).map(q => ({ ax:q.x, az:q.z, bx:q.x, bz:q.z, r:q.r * .8 })); this.tas ??= { ax:Vi.TAS[0] - .30, az:Vi.TAS[1], bx:Vi.TAS[0] + .30, bz:Vi.TAS[1], r:.17 };
    for (const [o, la] of [...this.sapins.map(o => [o, on]), [this.tas, on && G.o.some(o => o.k === 'A' && o.rg != null && o.e === 'sol')]]) if (j.obs.includes(o) !== !!la) { L.pose(j.obs, o, la); j.obs.dur = null; }
    if (!on) { this.haut = this.halte = false; return; }
    // les mains pleines, il se tourne vers celui qui vient le prendre
    if (N.don?.de === this.h.moi && !j.bouge && !j.c.geste) { const c = this.homme(N.don.n); if (c) j.c.tourne(vers(au(j.c), au(c)), dt, 7); }
  }
}
