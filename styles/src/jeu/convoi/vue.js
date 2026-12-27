// Le convoi à l'écran : la route en forêt, le camion, la charge, le sifflet, l'explosion et les caisses.
// Le décor du camp est caché le temps de la mission ; tout ce qui est construit ici passe par decor.js (remplaçable).
import * as THREE from 'three';
import * as R from './regles.js';
import { Balai, PRISE } from './balai.js';
import * as D from './decor.js';
import * as L from '../lieux.js'; import { cede } from '../cede.js';
import { sons } from './sons.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const VERS = .5, VUE_M = -.55; // d'en haut, on regarde vers la route ; à la manette, un peu de côté
const V3 = V;
const nom = r => r.split('+').map(q => R.ROLES[q].toLowerCase()).join(' et ');
// les caisses sur le plateau avant le coup, dans l'ordre des règles : [x, y, z] dans le repère du camion, grosse, de travers
const CHARGE = [[-2.42, 1.235, -.52, 1, .04], [-1.36, 1.235, -.50, 1, -.06], [-2.30, 1.235, .46, 1, -.03], [-1.25, 1.16, .44, 0, .20], [-2.40, 1.655, .42, 0, .12]];
// d'où partent les flammes : le moteur, le réservoir et la bâche du camion couché (l'avant vers les x croissants, le dessous vers la route) ; une caisse
const FOYERS = [[2.5, .40, .85, 3], [3.1, .10, .90, 1.2], [1.25, 1.30, 1.60, 3], [1.7, .80, 1.20, 1.6], [1.4, -.45, .0, .8], [.1, 1.50, 1.95, 1]] /* le camion est sur le flanc, le dessous vers la route : le moteur, la calandre, la cabine, l'essence qui coule dessous, le bord de la bâche */, CAISSE = [[-.25, -.15, 0, 1], [.25, -.15, .03, 1], [0, -.10, -.05, 1.2], [.12, -.28, -.33, .5], [-.30, -.28, .31, .5]];

// le départ avec le traîneau : par où Baptiste le tire, et où l'on se tient pour pousser (dans le repère du traîneau, l'avant vers les x croissants)
// où Marcel se tient au rocher : debout du côté d'où l'on voit venir ; si quelqu'un arrive, à genou derrière, de l'autre côté. x : où en est celui qui arrive
const auGuet = x => x == null ? R.ROCHER : x < -19 ? [-16.7, 4.2] : [-19.7, 4.3];
const DIT = [-9.75, -7.75]; // seul : d'où il explique le plan, devant nous, avant d'aller à son rocher
const PENCHE = { 3:[.05, .34, .045], 4:[.36, -.06, .05] }; // les petites caisses ne retombent pas droites
const CHEMIN = [[-8.4, -6.3], [-8.5, -8.6], [-9.0, -14.6], [-8.5, -18.4]], POUSSE = [[-1.90, -.30], [-1.90, .30], [-.55, .74]], CORDE = 1.95;

export class Convoi {
  constructor(j, jours) { this.j = j; this.jr = jours; this.on = false; this.cx = R.DEPART; this.fx = []; this.s = sons(j.son); this.ba = new Balai(this); }
  get G() { return this.j.G; }
  /** L'état de l'embuscade. Au départ, l'hôte l'efface et l'écran se noircit : on garde le dernier connu, on tire et on pousse jusqu'au noir. */
  get V() { const G = this.j.G; return G.ph === 'convoi' ? this.V0 = G.cv : this.on ? this.V0 : null; }
  // ---------- entrer dans la mission, en sortir
  installe() {
    const j = this.j, S = j.S, plan = j.plan; if (this.on) return; this.on = true;
    if (!this.monde) this.monde = D.monde(S, plan, j.haut);
    this.garde = { h:plan.h, hg:plan.hg }; plan.h = this.monde.h; plan.hg = this.monde.hg;
    const garder = new Set([S.sun, S.sun.target, S.hemi, S.feu, S.lampe, S.ciel, ...Object.values(j.hommes.h).map(h => h.g), j.avion, this.monde.g, ...this.G.o.map(o => this.jr.v[o.id + (o.gros ? 'g' : '')]) /* une partie rouverte a déjà dessiné ses caisses : elles ne sont pas du camp */]);
    this.caches = S.sc.children.filter(o => !garder.has(o) && o.visible && !o.userData.garde); for (const o of this.caches) o.visible = false; if (!this.monde.g.parent) S.sc.add(this.monde.g); this.monde.g.visible = true;
    this.obs0 = [j.obs, j.murs]; j.obs = this.monde.obs; j.murs = this.monde.murs; S.feuK = 0; j.feuK = 0; j.AMP.value = 0; j.TUY.value = 0;
    j.regler('matin'); j.jk = 0; j.G_wet = 0;
    const i = j.perso === 'Weygand' ? 0 : 1; j.c.poser(...R.ARRIVEE[i], VERS); j.cy = j.c.ry; j.cp = .08; if (j.autre()) j.C[j.lui].poser(...R.ARRIVEE[1 - i], VERS);
    for (const [c, p] of [[j.C.Marcel, R.ARRIVEE[2]], [j.C.Robert, [-11.2, -9.6]]]) if (!c.h.joueur) { c.geste = null; c.poser(...p, VERS); } if (!j.C.Marcel.h.joueur && !j.autre() && this.V?.ph === 'place' && !this.V.charge) j.C.Marcel.poser(...DIT, Math.atan2(j.c.x - DIT[0], j.c.z - DIT[1])); this.vuPlan = 0; this.fg = null; this.kf = 0; this.tient = false; this.pm = 0; this.pousse = false; this.cs = 1; this.monde.fanion.visible = true; if (this.monde.traineau) { this.tr = { x:R.REPLI[0], z:R.REPLI[1], a:D.R_TRAINEAU, v:0, i:0, on:0 }; this.pose_(); this.ba.debut(); } this.cx = this.V?.cam.e === 'roule' ? this.V.cam.x /* partie rouverte : il est déjà en route */ : R.DEPART; this.boum = null; this.feu = null; this.tb = 0; this.br = {}; this.fini = false; this.fx.forEach(f => f.fin?.()); this.fx = []; if (!this.camion) { this.camion = D.camion(S); this.camion.traverse(m => { if (!m.isMesh) return; m.onBeforeRender = (r, s, cam) => { if (this.perceEpave(cam.position)) m.geometry.setDrawRange(0, 0); }; m.onAfterRender = () => m.geometry.setDrawRange(0, Infinity); }); } S.sc.add(this.camion); this.camion.visible = false; this.char ||= D.charrette(S); S.sc.add(this.char); this.char.visible = false; this.px = null;
    this.charge ||= CHARGE.map(([x, y, z, gros, ry]) => { const v = this.jr.objet({ k:'c', gros }); v.position.set(x, y, z); v.rotation.y = ry; this.camion.add(v); return v; });
    this.monde.fil(true, j.haut); this.monde.fil(false); S.chauffe?.([this.monde.g, this.camion, this.char]); // le trou, la caisse, le fil, le camion : cachés jusqu'à leur moment
    this.ui(true);
  }
  desinstalle() {
    for (const b of Object.values(this.br || {})) if (b.mur) { const l = this.monde.obs, i = l.indexOf(b.mur); if (i >= 0) l.splice(i, 1); delete l.dur; b.mur = null; }
    if (this.epave) { for (const l of new Set([this.monde.obs, this.monde.murs])) { const i = l.indexOf(this.epave); if (i >= 0) l.splice(i, 1); delete l.dur; } this.epave = null; } if (this.pel) this.pel.visible = false;
    const j = this.j, S = j.S; if (!this.on) return; this.on = false; j.plan.h = this.garde.h; j.plan.hg = this.garde.hg; for (const o of this.caches) o.visible = true; this.monde.g.visible = false; this.camion.visible = this.char.visible = false; [j.obs, j.murs] = this.obs0; S.feuK = 1; this.s.moteur(null); this.s.grince(null); j.C.Inconnu.v = 0; for (const c of Object.values(j.C)) { c.genou = false; c.mn = 0; } this.tient = this.pousse = false; this.ba.fin(); this.fx.forEach(f => f.fin?.()); this.fx = []; this.ui(false);
  }
  // ---------- le choix des rôles : un carton à l'écran, touches 1 à 3
  ui(o) {
    let e = this.e; if (!e) { e = this.e = document.createElement('div'); e.id = 'roles'; e.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);max-width:560px;padding:18px 24px;background:rgba(20,16,14,.72);color:#fff1d2;font:inherit;line-height:1.35;border-radius:6px;pointer-events:none;text-align:left'; document.body.append(e); }
    e.hidden = !o;
  }
  touche(code) {
    const V = this.V; if (!this.on || !V || this.G.ph !== 'convoi') return false;
    if (V.ph === 'plan' && /Digit[123]|Numpad[123]/.test(code)) { this.j.envoie({ a:'role', r:['chef', 'poseur', 'guetteur'][+code.slice(-1) - 1] }); return true; }
    if (code === 'KeyT' && V.ph === 'pillage' && this.role().includes('chef')) { // le chef siffle le départ, du repli et les mains vides : un long coup, le même qu'à la fin
      const j = this.j, id = j.net.self.id; if (this.G.o.some(o => o.p === id || o.p2 === id)) j.info('Pose d’abord ta caisse.'); else if (Math.hypot(j.c.x - R.REPLI[0], j.c.z - R.REPLI[1]) > R.LA) j.info('Au traîneau d’abord : c’est de là qu’on part, tous ensemble.'); else j.envoie({ a:'decroche' }); return true; }
    if (code === 'KeyT' && (V.roles[this.j.net.self.id] || '').includes('guetteur')) { this.j.envoie({ a:'siffle' }); return true; }
    return false;
  }
  role() { return this.V?.roles[this.j.net.self.id] || ''; }
  /** Une petite caisse se prend par ses deux poignées : on se baisse devant son grand côté, celui d'où l'on vient, les genoux hors du bois. */
  prends(o) {
    const j = this.j, c = j.c, n = [Math.sin(o.r || 0), Math.cos(o.r || 0)], s = (c.x - o.x) * n[0] + (c.z - o.z) * n[1] < 0 ? -1 : 1, but = [o.x, o.z];
    const [p] = [s, -s].map(k => { const x = o.x + n[0] * k * .72, z = o.z + n[1] * k * .72; return [x, z, (k === s ? 0 : .8) + j.gene(x, z, Math.atan2(-n[0] * k, -n[1] * k), but)]; }).filter(([x, z]) => L.libre(j.obs, x, z, .18)).sort((a, b) => a[2] - b[2]);
    j.fais('prend', p ? p.slice(0, 2) : but, p ? 0 : .72, { a:'saisir', id:o.id }, null, but);
  }
  // ---------- ce qu'on peut faire, à portée
  cibles(add, main) {
    const j = this.j, V = this.V, r = this.role(); if (!V) return;
    if (r.includes('poseur') && V.charge < 3 && V.ph !== 'pillage' && V.ph !== 'bilan') add([R.CH.x, R.CH.z - 1.1], 2.2, ['Creuser le trou', 'Poser la charge', 'Recouvrir de terre'][V.charge], () => j.fais(V.charge !== 1 && j.S.pelle ? 'pelle' : 'prend', [R.CH.x, R.CH.z], V.charge !== 1 && j.S.pelle ? .82 : .9, { a:'charge' }));
    if (r.includes('poseur') && V.fil && (V.ph === 'place' || V.ph === 'passage') && (this.tient || Math.max(V.sif, V.faux || 0) >= 2) /* à genoux derrière elle, ou la chouette a crié : proposée dès l'arrivée, on l'abaissait aussitôt */) add(R.MANETTE, 1.6, 'Abaisser la manette', () => j.envoie({ a:'manette' }), 0, .55);
    if (V.ph === 'pillage') { if (!main.length) for (const o of this.G.o) if (['camion', 'sol', 'attend'].includes(o.e) && !(o.e === 'attend' && o.p === j.net.self.id)) add([o.x, o.z], 2.2, o.e === 'attend' ? 'Prendre l’autre bout' : o.gros ? 'Prendre la grosse caisse' : 'Prendre la caisse', () => { // on se baisse à la caisse ; une grosse se prend par un bout
        if (o.gros) this.jr.h.prends(o); else this.prends(o); });
      const mien = main.find(o => o.k === 'c' && o.e === 'main'); if (mien) add(R.REPLI, 2.5, 'Poser la caisse sur le traîneau', () => { const n = this.G.o.filter(o => o.e === 'repli' && !o.gros).length, C = j.S.rangs?.petit[n], v = V3(); if (C) { this.surTraineau(C, v); this.jr.vers = [v.x, v.z, v.y - j.haut(v.x, v.z)]; } else this.jr.vers = [...R.REPLI, .5]; j.fais('range', j.autour(R.REPLI, 1.02) || [j.c.x, j.c.z], 0, { a:'depose' }, null, R.REPLI); });
    }
    if (this.emporte && !this.pousse && V.br !== j.net.self.id) { add(this.auTraineau(...this.place()), 2.0, 'Pousser le traîneau', () => { this.pousse = true; if (!V.br) j.envoie({ a:'pousse' }); });
      if (!V.br && this.ba.g) add(PRISE, 1.7, 'Prendre la branche de sapin', () => j.fais('prend', PRISE, .34, { a:'branche' })); }
    if (this.emporte && V.br === j.net.self.id && this.ba.pret) add(this.ba.ou(), 1.7, 'Effacer les traces', () => this.ba.entre());
  }
  // ---------- le but du moment, selon son rôle
  but(main) {
    const j = this.j, V = this.V, r = this.role(), c = j.c, lieu = (x, z, n, h = 1.1, e = '') => ({ x, z, n, h, e }), pres = (p, d) => Math.hypot(c.x - p[0], c.z - p[1]) < d; if (!V || this.jr.seq) return null;
    if (V.conv?.e === 'revient' && this.G.h?.cart > 0) { const l = [lieu(V.conv.x, V.conv.z, 'Le garde', 1.75)]; return r.includes('guetteur') ? { t:'Un garde se relève', s:`Clic gauche : un coup de Lebel pour le faire courir (${this.G.h.cart} cartouches).`, urgent:1, l } : { t:'Un garde se relève', s:V.roles.Marcel === 'guetteur' ? 'Marcel le tient au bout du Lebel.' : `C’est à ${j.autre()?.name || 'l’autre'}, qui a le Lebel, de le faire courir.`, urgent:1, l }; }
    if (V.ph === 'plan') return { t:'Choisis ton rôle', s:'Touches 1, 2 ou 3. Un rôle par personne.' };
    if (this.emporte) { const T = lieu(...this.auTraineau(...this.place()), 'Le traîneau', .9), B = lieu(...PRISE, 'La branche', .5), loin = q => Math.hypot(q.x - c.x, q.z - c.z);
      if (V.br === j.net.self.id) { const p = [Math.min(R.ASSEZ, V.bal || 0), R.ASSEZ], fait = p[0] >= R.ASSEZ; return c.geste === 'balaie' ? { t:'Efface les traces', s:fait ? 'Plus rien ne monte vers le camp.' : 'Clic gauche : un coup de branche, à reculons.', p, l:[] } : { t:'Efface les traces', s:fait ? 'Plus rien ne monte vers le camp.' : this.ba.pret ? 'Derrière le traîneau, tourné vers la route.' : 'Laisse-les monter un peu, puis passe derrière.', p, l:fait ? [] : [lieu(...this.ba.ou(), 'Les sillons', .3)] }; }
      const A = j.autre() && j.C[j.lui]; if (this.pousse && !V.br && A && this.tr && V.pq === j.net.self.id && Math.hypot(A.x - this.tr.x, A.z - this.tr.z) < 2.3) return { t:'Personne n’efface les traces', s:'Recule pour lâcher le traîneau, et prends la branche de sapin.', l:[B] }; /* les deux poussent : le dernier venu y va */
      if (this.pousse) return { t:'Pousse le traîneau', s:V.br || V.solo ? 'Avance : la côte est raide, et la patrouille n’est pas loin.' : 'Avance. Personne n’efface les traces, derrière vous.' };
      return V.br ? { t:'On rentre avec les caisses', s:'Baptiste tire, il faut des bras derrière.', l:[T] } : { t:'On rentre, sans laisser de traces', s:'L’un pousse le traîneau, l’autre efface les sillons.', l:[T, B].sort((a, b) => loin(a) - loin(b)) }; }
    if (V.ph === 'bilan') return { t:'On rentre', s:'Par le haut, et en silence.', l:[lieu(...R.ARRIVEE[0], 'Vers le camp', 1.3)] };
    const F = V.fa, lui = F?.e === 'passe' ? F.x + R.PASSANT.devant : null, n = Math.max(V.sif, V.faux || 0); // lui : où en est l'homme à la charrette
    if (V.ph === 'pillage') {
      if (this.souffle) return null; // le temps de voir
      const att = this.G.o.find(o => o.e === 'attend' && o.p !== j.net.self.id), mien = this.G.o.find(o => o.e === 'attend' && o.p === j.net.self.id);
      if (mien) return { t:V.solo ? 'Marcel arrive' : `Attends ${j.autre()?.name || 'un camarade'}`, s:'Trop lourd seul : il faut quelqu’un à l’autre bout.' + (V.solo ? '' : ' G : la reposer.') };
      if (main.length || this.G.o.some(o => o.e === 'deux' && (o.p === j.net.self.id || o.p2 === j.net.self.id))) return { t:'Porte la caisse au traîneau', s:'En haut de la pente, derrière les rochers.', p:[V.ramene, V.total - V.brule], l:[lieu(...R.REPLI, 'Le traîneau', 1.2)] };
      if (att) return { t:`Aide ${j.autre()?.name || 'ton camarade'}`, s:'Prends l’autre bout de la grosse caisse.', l:[lieu(att.x, att.z, 'L’autre bout', .8)], urgent:1 };
      const pris = !V.solo && this.G.o.some(o => o.e === 'main' && o.p && o.p !== j.net.self.id), loin = o => Math.hypot(o.x - c.x, o.z - c.z) + (o.gros && pris ? 6 : 0); /* l'ami a déjà les bras chargés : une petite caisse d'abord */
      const q = this.G.o.filter(o => o.e === 'camion' || o.e === 'sol').sort((a, b) => loin(a) - loin(b))[0];
      return q ? { t:'Prends les caisses au camion', s:r.includes('chef') && V.ramene ? 'Pour laisser le reste et partir : au traîneau, un long coup de sifflet (T).' : 'Le feu gagne : une caisse brûle toutes les vingt secondes.', p:[V.ramene, V.total - V.brule], l:[lieu(q.x, q.z, q.gros ? 'Grosse caisse (à deux)' : 'Caisse', .7)] } : { t:'On décroche', s:'Tout le monde au traîneau.', l:[lieu(...R.REPLI, 'Le traîneau', 1.2)] };
    }
    if (r.includes('poseur')) {
      const dessus = Math.abs(c.z - R.ROUTE) < R.LARGE + .5; // encore sur la route quand quelqu'un arrive
      if (dessus && V.sif && V.cam.e === 'roule') return { t:'Quitte la route !', s:'Le camion arrive. Dans ses phares, il te verrait.', urgent:1, l:V.charge < 3 ? null : [lieu(...R.MANETTE, 'La manette', .8)] };
      if (dessus && V.charge < 3 && lui != null && lui > c.x - 13 && lui < c.x + 3) return { t:'Quelqu’un vient', s:'Quitte la route un instant : qu’il ne te voie pas creuser.', urgent:1 };
      if (V.charge < 3 && V.faux && lui != null && lui <= c.x - 13) return { t:'Quelqu’un vient, au loin', s:`Il est à ${Math.round((c.x - lui) / 5) * 5} mètres. Finis vite, ou va te cacher.`, p:[V.charge, 3], l:[lieu(R.CH.x, R.CH.z, 'La charge', 1.1)] };
      if (V.charge < 3) return { t:'Pose la charge au fanion rouge', s:'E trois fois : creuser, poser, recouvrir. Laisse la terre se tasser entre deux.', p:[V.charge, 3], l:[lieu(R.CH.x, R.CH.z, 'Le fanion', 1.1)] };
      const P = this.monde?.poste, la = P ? Math.hypot(c.x - P.p[0], c.z - P.p[1]) < (this.tient ? 1.4 : 1.1) : pres(R.MANETTE, 1.3); // jusqu'au bout : à deux pas, « Ne bouge plus » s'affichait et E ne faisait rien
      if (!la) return n >= 2 ? { t:'Cours à la manette !', s:'La chouette a crié.', urgent:1, l:[lieu(...R.MANETTE, 'La manette', .8)] } : { t:'Va à la manette', s:n ? 'Quelque chose vient. Baisse-toi derrière le gros rocher.' : 'Derrière le gros rocher. Déroule le fil jusque-là.', l:[lieu(...R.MANETTE, 'La manette', .8)] };
      if (n >= 2) return { t:'Maintenant ! E', s:'La chouette : abaisse la manette.', urgent:1 };
      return n ? { t:'Quelque chose vient', s:'Ne bouge plus, et attends la chouette : de là-haut, le guetteur juge mieux que toi.' } : { t:'Attends le signal', s:'Deux coups de sifflet : quelqu’un vient. Le cri de la chouette : maintenant.' };
    }
    if (r.includes('guetteur')) {
      if (!pres(R.ROCHER, 2.5)) return { t:'Va au rocher', s:'De là, tu vois venir le camion. Reste hors de la route.', l:[lieu(...R.ROCHER, 'Le rocher du guetteur', 1.4)] };
      if (lui != null && lui < 13 && V.sif === 0) return !V.faux ? { t:'Quelque chose vient', s:'Préviens les autres : T, deux coups courts.' } : { t:'Une charrette à bras', s:'Ce n’est pas le camion. Laisse-la passer : surtout pas la chouette.' };
      return { t:V.sif === 0 ? 'Guette le camion' : V.sif === 1 ? 'Fais la chouette quand son nez arrive sur la charge' : 'C’est au poseur', s:V.sif === 0 ? 'Quand tu le vois au bout de la route : T, deux coups courts.' : V.sif === 1 ? 'T encore, dans tes mains : « maintenant ».' : 'Reste caché.', l:V.sif === 0 ? [lieu(-44, R.ROUTE, 'Il viendra par là', 1.8)] : V.sif === 1 ? [lieu(R.CH.x, R.CH.z, 'La charge', 1.3)] : null }; // du rocher, la route s'en va des deux côtés : on montre lequel regarder
    }
    if (V.charge < 3) return { t:'Garde la route', s:`${V.solo ? 'Pose la charge' : 'Le poseur pose la charge'}. Personne sur la route quand le camion arrive.`, l:[lieu(...R.REPLI, 'Le traîneau', 1.2)] };
    return { t:'Hors de la route', s:lui != null && Math.abs(lui - c.x) < 22 ? 'Un homme passe avec sa charrette. Ne te montre pas.' : 'Après le coup, c’est toi qui siffles le départ, au traîneau.', l:pres(R.REPLI, 4) ? [] : [lieu(...R.REPLI, 'Le traîneau', 1.2)] };
  }
  lignes() { const V = this.V; if (!V) return []; return [[`Ton rôle : ${this.role() ? nom(this.role()) : 'à choisir (1 à 3)'}`, !!this.role()], [`La charge : ${V.charge} sur 3`, V.charge >= 3], ['Le camion : ' + (V.res || (V.ph === 'pillage' ? 'au fossé' : V.cam.e === 'roule' ? 'il arrive' : 'pas encore')), !!V.res && !V.res.startsWith('Raté')], ...(V.ph === 'pillage' || V.ph === 'bilan' ? [[`Caisses au traîneau : ${V.ramene} sur ${V.total - V.brule}`, false]] : []), ...(this.emporte ? [['Effacer les traces du traîneau', V.bal >= R.ASSEZ]] : [])]; }
  // ---------- les hommes : Marcel guette ou aide, Baptiste garde le traîneau, les autres sont restés au camp
  vis() { if (!this.on) return; for (const [n, c] of Object.entries(this.j.C)) if (!c.h.joueur && n !== 'Marcel' && n !== 'Robert' && !(n === 'Inconnu' && this.lui)) c.h.g.visible = false; }
  /** La barre de la charrette, pour les mains de celui qui la pousse. */
  barre(q) { if (!this.on) return null; const P = this.prise(q); if (P) return P; if (!this.lui || q !== this.j.C.Inconnu || this.V?.fa?.e !== 'passe') return null; const K = this.char, a = K.rotation.z, [x, y] = D.BARRE; return V(K.position.x + x * Math.cos(a) - y * Math.sin(a), K.position.y + x * Math.sin(a) + y * Math.cos(a), K.position.z); }
  pnj(dt) {
    const j = this.j, G = this.G, V = this.V, M = j.C.Marcel, B = j.C.Robert, K = V?.conv, fini = V?.ph === 'bilan', vide = V?.ph === 'pillage'; if (!V || !this.on) return;
    const passe = V.fa?.e === 'passe' && V.fa.x < 22, vient = !fini && !vide && (passe || V.ph === 'passage'), menace = !vient ? null : V.ph === 'passage' && V.cam.e === 'roule' ? this.cx : V.fa.x + R.PASSANT.devant, attend = !fini && !vide /* Baptiste ne se montre pas : il attend derrière le tronc, du début à la fin */, bas = (c, p) => Math.hypot(p[0] - c.x, p[1] - c.z) < (c === M ? .9 : .5); // quelqu'un est sur la route : plus personne debout
    if (!B.h.joueur && !this.emporte) { // Baptiste : près du traîneau ; il se met à genou derrière le tronc quand on attend quelque chose, et il y court si quelqu'un vient
      const p = fini ? [-9.0, -11.6] : attend ? D.TRONC : [-12.1, -5.0], q = vide && !j.c.geste && Math.hypot(j.c.x - B.x, j.c.z - B.z) < 5 ? j.c : null;
      this.va(B, p, dt, fini ? 2.9 : q ? Math.atan2(q.x - B.x, q.z - B.z) : .85, vide || fini ? 2.2 : vient ? 2.7 : 1.4); B.genou = (attend || vide && V.ramene > 0) && bas(B, p); /* au traîneau, il arrime ce qu'on lui apporte */ }
    if (M.h.joueur) return; M.genou = false; if (this.explique) { M.v = 0; M.tourne(Math.atan2(j.c.x - M.x, j.c.z - M.z), dt, 4); return; } const tient = K?.e === 'revient' && V.roles.Marcel === 'guetteur'; if (vide && !tient && this.jr.h.vient(M, dt, (c, p, t, a) => this.va(c, p, t, a, 3.1)) || M.mene) return; // il se redresse pendant qu'on lève ; puis, les mains prises, il suit celui qui mène
    if (this.emporte) { // il pousse avec moi : il arrive par son côté, et passe derrière moi si je suis entre lui et sa place
      if (V.br === 'Marcel') { this.ba.marcel(M, dt); return; }
      const T = this.tr, dx = M.x - T.x, dz = M.z - T.z, lx = dx * Math.cos(T.a) - dz * Math.sin(T.a), lz = dx * Math.sin(T.a) + dz * Math.cos(T.a); if (!this.pousse && !j.autre() && Math.abs(lz) > .5) this.cs = Math.sign(lz);
      const P = this.place(M), tour = this.pousse && P[0] < -1 && lx > -2.75 - 1 && lz * P[1] < .02, p = this.auTraineau(...(tour ? lx > -2.6 ? [-2.95, Math.sign(lz) * Math.max(.9, Math.abs(lz))] : [-2.95, P[1] * 1.3] : P)), a = Math.PI / 2 + T.a, pris = this.joueurs().some(q => !this.aide(q) && Math.hypot(q.x - p[0], q.z - p[1]) < .5); /* un joueur se tient à sa place sans pousser : il attend à côté */ if (T.on && !pris && this.aide(M)) { const k = 1 - Math.exp(-dt * 9); M.x += (p[0] - M.x) * k; M.z += (p[1] - M.z) * k; M.v = T.v; M.tourne(a, dt, 7); } else this.va(M, p, dt, a, 3.1, T.v > .05 && !pris ? T.v : null); return; }
    const guet = V.roles.Marcel === 'guetteur', but = fini ? R.ARRIVEE[2] : guet ? vide ? R.COUVRE : auGuet(menace) : attend ? D.TRONC2 : R.GARDE, ry = fini ? 2.9 : guet ? K?.e === 'revient' ? Math.atan2(K.x - M.x, K.z - M.z) : menace != null ? Math.atan2(menace - M.x, R.ROUTE - M.z) : vide ? -1.1 : -1.45 : attend ? .85 : .7;
    this.va(M, but, dt, ry, vide ? 3.1 : vient ? 2.7 : 2.2); M.genou = (guet ? vient : attend) && bas(M, but);
  }
  /** Ceux qui sont tenus par quelqu'un : moi, et l'ami s'il est là. */
  joueurs() { const j = this.j; return j.autre() ? [j.c, j.C[j.lui]] : [j.c]; }
  /** Tout droit, en glissant le long de ce qui gêne ; vrai une fois arrivé. suit : la vitesse de ce qu'il rejoint, où une place l'attend tout contre quelqu'un. */
  va(c, but, dt, ry, vm = 1.4, suit = null) {
    if (suit == null) but = cede(this.j.C, this.j.obs, c, but); let dx = but[0] - c.x, dz = but[1] - c.z; const d = Math.hypot(dx, dz); if (d < .15 || c.cale && d < .8) { c.v *= .8; c.tourne(ry, dt, 5); return true; }
    let tour = 0; if (suit == null && !((c.serre || 0) > 2.5)) for (const q of this.joueurs()) { // un joueur sur son passage : il en fait le tour, du côté où il est déjà, au lieu de passer à travers
      if (q === c) continue; const X = q.x - c.x, Z = q.z - c.z, nx = dz / d, nz = -dx / d, u = (X * dx + Z * dz) / d, w = X * nx + Z * nz; if (u < -.1 || u > Math.min(d, 1.4) || Math.abs(w) > .6) continue; const s = w > 0 ? .7 : -.7; dx = X - nx * s; dz = Z - nz * s; tour = 1; break; }
    c.serre = tour ? (c.serre || 0) + dt : Math.max(0, (c.serre || 0) - dt * .5); /* coincé entre un joueur qui ne bouge pas et un rocher : il finit par passer */
    c.tourne(Math.atan2(dx, dz), dt, 6); c.v += (Math.min(vm, d * 1.8 + .2 + (suit || 0)) - c.v) * Math.min(1, dt * 5); const m = Math.min(d, c.v * dt), X = c.x + Math.sin(c.ry) * m, Z = c.z + Math.cos(c.ry) * m, O = L.pousse(this.j.obs, X, Z, .2); let [x, z] = O; c.cale = d < .8 && Math.hypot(x - X, z - Z) > .004;
    if (suit == null && !(c.serre > 2.5)) for (const q of this.joueurs()) { if (q === c) continue; const ex = x - q.x, ez = z - q.z, e = Math.hypot(ex, ez); if (e < .5 && e > .01) [x, z] = L.pousse(this.j.obs, q.x + ex / e * .5, q.z + ez / e * .5, .2); } /* rattrapé par un joueur qui court au même endroit : il se laisse pousser de côté */
    c.x = x; c.z = z; return false;
  }
  /** Quelqu'un pellette : la terre part du côté du tas ; à chaque coup le fer crisse, puis les mottes retombent. */
  pelle(q, o) {
    const j = this.j; if (!this.pel) { this.pel = j.S.pelle?.(); if (!this.pel) return; this.pel.visible = false; j.S.sc.add(this.pel); } o.pelle = this.pel; this.pq = j.t; if (q.f < .04 || !q.ps) { q.ps = (R.CH.x + .66 - q.x) * Math.cos(q.ry) - (R.CH.z - .34 - q.z) * Math.sin(q.ry) > 0 ? 1 : -1; q.pc = (this.V?.charge || 0) >= 2; }
    const u = q.f * 2, i = u | 0, k = u - i > .74 ? i * 2 + 2 : u - i > .24 ? i * 2 + 1 : 0; if (k && k !== q.pk) { q.pk = k; const p = [this.pel.position.x, this.pel.position.y, this.pel.position.z]; this.s.pelle(p, k % 2 ? 1 : 2); if (k % 2 === 0) j.S.recolte?.grains.terre?.(p, 26, q.dir((q.pc ? -.4 : .9) * q.ps, .25, q.pc ? .3 : 0)); } if (q.f < .1) q.pk = 0;
  }
  /** Celui qui tient la manette : à genou derrière le rocher, les deux mains sur la barre. On lâche en marchant. */
  poseur(dt) {
    const j = this.j, V = this.V, P = this.monde.poste, saute = V.boum || V.res && V.ph !== 'bilan'; this.pm = (this.pm || 0) + ((saute ? 1 : 0) - (this.pm || 0)) * (1 - Math.exp(-dt * 24)); this.ap = saute ? (this.ap || 0) + dt : 0; if (!P) return;
    const tourne = (cy, cp, v) => { const a = cy - j.cy, q = 1 - Math.exp(-dt * v); j.cy += Math.atan2(Math.sin(a), Math.cos(a)) * q; j.cp += (cp - j.cp) * q; }; // d'un peu plus haut : le rocher, la route derrière, puis l'explosion par-dessus
    for (const [id, c] of [[j.net.self.id, j.c], [j.autre()?.id, j.C[j.lui]]]) {
      if (!id || !c) continue; const moi = c === j.c, d = Math.hypot(c.x - P.p[0], c.z - P.p[1]), on = !!V.fil && (V.ph === 'place' || V.ph === 'passage' || saute && this.ap < 1.4) && (V.roles[id] || '').includes('poseur') && !c.geste && (moi ? !j.va && !j.bouge && d < 1.2 : d < .3 && c.v < .3);
      if (moi) { if (on && !this.tient) this.tv = 0; this.tient = on; if (on) { if (d > .14) { c.v = Math.max(c.v, Math.min(1.35, d * 3 + .3)); c.tourne(Math.atan2(P.p[0] - c.x, P.p[1] - c.z), dt, 12); } else { const k = 1 - Math.exp(-dt * 6); c.v = 0; c.x += (P.p[0] - c.x) * k; c.z += (P.p[1] - c.z) * k; c.tourne(P.ry, dt, 8); } if ((this.tv += dt) < 1.1) tourne(P.ry + VUE_M, .28, 4); }
        this.souffle = saute && this.ap < 3.2 && d < 1.2 && !j.bouge && !j.key.KeyS && (this.souffle || this.ap < .2); if (this.souffle && this.ap < 1.5) tourne(P.ry + VUE_M + .24, .10, 5); }
      if (on || c.mn) { const m = (c.mn || 0) + ((on && d < .2 ? 1 : 0) - (c.mn || 0)) * (1 - Math.exp(-dt * 7)); c.mn = !on && m < .01 ? 0 : m; c.genou = on && d < .2; c.mp = this.pm; c.mb = P.barre(); }
    }
  }
  // ---------- à chaque image : le camion, la charge, le fil, l'explosion, le carton des rôles
  pas(dt) {
    const j = this.j, V = this.V, G = this.G; if (!this.on || !V) return; const m = this.monde, h = j.haut;
    // le carton des rôles
    if (V.ph === 'plan') { const pris = V.roles, ids = Object.fromEntries(Object.entries(pris).map(([k, r]) => [r, k])), moi = j.net.self.id, a = j.autre();
      const k = JSON.stringify(pris); if (k !== this.kr) { this.kr = k; this.e.innerHTML = '<b style="font-size:1.25em">Le plan</b><br>On pose la charge sur la route, on s’abrite, on fait sauter le camion, on pille et on rentre.<br><br>' + ['chef', 'poseur', 'guetteur'].map((r, i) => `<div style="margin:.35em 0;opacity:${ids[r] && ids[r] !== moi ? .45 : 1}"><kbd>${i + 1}</kbd> <b>${R.ROLES[r]}</b> ${R.EXPLIQUE[r]}${ids[r] ? ` <i>(${ids[r] === moi ? 'toi' : a?.name || 'pris'})</i>` : ''}</div>`).join('') + `<br><small>${ids.guetteur ? 'Le rôle laissé libre revient à l’un de vous deux.' : 'Si personne ne guette, Marcel s’en charge.'}</small>`; } this.e.hidden = false; } else this.e.hidden = true;
    // la charge et le fil
    { const on = !!this.pel && j.t - this.pq < .12; if (this.pel && !on) this.pel.visible = false; m.pelle(on); } { const f = [j.c, j.autre() && j.C[j.lui]].find(c => c && c.geste === 'pelle')?.f; m.charge(V.boum && j.S.boum ? -1 : V.charge, h, f == null ? 1 : V.charge % 2 ? .55 + .45 * lis(.66, .82, f) : Math.max(.001, V.charge ? .55 * lis(.34, .42, f) : .55 * lis(.14, .32, f))); } this.deroule(dt); m.fanion.visible = V.charge < 3 && !V.boum; if (m.sacoche) { const q = [j.c, j.autre() && j.C[j.lui]].find(c => c && c.geste === 'prend'); m.sacoche.visible = V.charge < 1 || V.charge === 1 && !(q && q.f > .34 && Math.hypot(q.x - R.CH.x, q.z - R.CH.z) < 1.6); } this.poseur(dt); this.plan_(); m.manette(this.pm);
    // une partie rouverte après le coup : on n'a rien entendu sauter, la terre est retombée, le camion et les caisses sont déjà à terre
    if (V.boum && !this.boum && (V.tp > 1.5 || V.ph === 'bilan')) { this.boum = 1; this.tb = 9; CHARGE.forEach((_, i) => { this.br[i] = { t:this.G.o.some(o => o.id === 600 + i && o.e === 'feu') ? 20 : 0, sol:1 }; }); const e = j.S.boum?.reste?.([R.CH.x, h(R.CH.x, R.CH.z), R.CH.z], V.cam.e === 'couche' ? V.cam.x : null); if (e) this.fx.push(e); }
    // le camion : on avance à la vitesse reçue, on se recale doucement sur l'hôte
    const C = V.cam, T = this.camion; if (C.e === 'loin' || C.e === 'parti' && Math.abs(this.cx - R.DEPART) > 200) T.visible = false; else T.visible = true;
    if (C.e === 'roule' || C.e === 'recule') { this.cx += C.v * dt; this.cx += (C.x - this.cx) * Math.min(1, dt * 1.5); } else if (C.e === 'parti') this.cx += (C.v || R.VCAM) * dt; else this.cx = C.x;
    if (C.e === 'couche' && !this.epave) { this.epave = { ax:C.x - 2.7, az:R.ROUTE + 3.1, bx:C.x + 2.7, bz:R.ROUTE + 3.1, r:1.2, haut:1 }; for (const l of new Set([m.obs, m.murs])) { l.push(this.epave); delete l.dur; } }
    for (const v of this.charge) v.visible = C.e !== 'couche'; if (C.e === 'couche') this.bascule(T, dt, V.demi);
    else { const y = h(this.cx, R.ROUTE), a = Math.atan2(h(this.cx + 2, R.ROUTE) - h(this.cx - 2, R.ROUTE), 4); T.position.set(this.cx, y, R.ROUTE - .3); T.rotation.set(0, 0, a); T.userData.roues?.forEach(r => { r.rotation.z -= C.v * dt / .45; }); }
    this.traine(dt); if (V.conv?.e === 'revient' && !this.fg) this.enJoue(V.conv);
    this.s.moteur(T.visible && C.e !== 'couche' ? [T.position.x, T.position.y + 1, T.position.z] : null, C.v, j);
    this.passant(dt, V.fa, h);
    if (this.fg && j.film === this.fg && V.conv?.e === 'revient') this.fg.d = Math.max(this.fg.d, Math.min(9, this.fg.t + 1.1)); // le fusil encrassé : on reste jusqu'au coup
    // les caisses qui brûlent, les feux
    if (C.e === 'couche' && !this.feu) { this.feu = D.feu(j.S, [this.cx, h(this.cx, R.ROUTE + 2) + .6, R.ROUTE + 2], 1, FOYERS); this.fx.push(this.feu); }
    for (const f of this.fx) f.pas?.(dt, j.t); this.fx = this.fx.filter(f => !f.mort);
    if (V.ph === 'bilan' && V.tb > 15 && !this.fini) { this.fini = true; }
  }
  /** Le fil suit celui qui a posé la charge, jusqu'à la manette. */
  deroule(dt) {
    const j = this.j, V = this.V, m = this.monde; if (!V.fil) { this.kf = 0; m.fil(false); return; } if (this.kf >= 1) { m.fil(true, j.haut, 1); return; }
    const id = Object.keys(V.roles).find(k => V.roles[k].includes('poseur')), c = !j.autre() || id === j.net.self.id ? j.c : j.C[j.lui]; m.fil(true, j.haut, this.kf); const [k, d] = m.long(c.x, c.z), fin = V.ph !== 'place' || Math.hypot(c.x - R.MANETTE[0], c.z - R.MANETTE[1]) < 1.3;
    const but = fin ? 1 : d < 2.2 ? Math.max(this.kf, k) : this.kf; this.kf = Math.min(1, this.kf + Math.min((but - this.kf) * (1 - Math.exp(-dt * 7)) + (fin ? dt * .5 : 0), dt * 1.6)); if (this.kf > .995) this.kf = 1; m.fil(true, j.haut, this.kf);
  }
  /** Le plan, dit à voix haute : l'écran montre chaque endroit pendant qu'on le nomme. Seul, c'est Marcel ; à deux, Baptiste, une fois les rôles choisis. Les heures sont celles de leur voix. */
  plan_() {
    const j = this.j, V = this.V, d = j.dit_, s = d?.s, dits = q => s === q || j.dits.some(o => o.s === q); this.explique = !j.autre() && V.ph === 'place' && !V.charge && V.t < 45 && (dits(R.PLAN[0]) || dits(R.CODE)); if (this.vuPlan || V.ph !== 'place' || V.charge || this.jr.seq) return; const n = R.PLAN.indexOf(s); if (n < 0 || d.t > 1.5) return; this.vuPlan = 1;
    const y = (x, z, h) => j.haut(x, z) + h, C = R.CH, M = R.MANETTE, G = R.ROCHER, vues = { charge:[[-6.4, 1.95, 8.1, C.x + .3, y(C.x, C.z, .35), C.z - .8], [-4.5, 1.75, 8.2, C.x + .2, y(C.x, C.z, .30), C.z - .9], 36], manette:[[M[0] - 2.3, 1.55, M[1] - 2.2, M[0] + .9, y(...M, .45), M[1] + 1.0], [M[0] - 1.9, 1.40, M[1] - 1.8, M[0] + .8, y(...M, .40), M[1] + .9], 44], guet:[[G[0] + 8.2, 1.9, 7.3, G[0] + .4, y(G[0], G[1], .9), G[1] + .9], [G[0] + 7.2, 1.8, 7.2, G[0] - .4, y(G[0], G[1], .9), G[1] + 1.1], 42] };
    const l = n ? [[4.45, 'charge'], [6.0, 'guet'], [8.4, 'manette']] : [[2.75, 'charge'], [4.85, 'manette'], [7.1, 'guet']], T = l.at(-1)[0]; let t0 = 0; for (const q of l) { q.push(t0); t0 = q[0]; }
    j.filme(T, () => { const t = j.film.t, q = l.find(q => t < q[0]) || l.at(-1), [a, b, f] = vues[q[1]]; return [a, b, (t - q[2]) / (q[0] - q[2]), f]; }); j.C.Marcel.h.g.visible = j.C.Robert.h.g.visible = true;
  }
  /** Le garde se relève : par-dessus l'épaule de Marcel, qui le tient au bout du Lebel. Seul seulement : à deux, c'est l'ami qui a le fusil, et lui doit viser. */
  enJoue(K) {
    const j = this.j, M = j.C.Marcel; this.fg = 1; if (!this.V.solo || M.h.joueur || this.V.roles.Marcel !== 'guetteur' || j.film) return; const vue = () => { const dx = K.x - M.x, dz = K.z - M.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; return [M.x - ux * 1.25 + uz * .52, 1.72, M.z - uz * 1.25 - ux * .52, K.x, j.haut(K.x, K.z) + .85, K.z]; };
    j.filme(4.6, () => { const a = vue(); return [a, a, 0, 30]; }, true); this.fg = j.film; M.h.g.visible = true;
  }
  /** Le coup, vu de la route : celui qui tient la manette ne voit rien de sa place. La caméra quitte les rochers le temps de l'explosion et de la chute. */
  coup() { const y = this.j.haut(R.CH.x, R.CH.z), a = [8.6, 1.5, 5.0, .6, y + 1.5, 10.2], b = [7.7, 1.25, 4.6, .2, y + 1.2, 11.2]; const j = this.j, T1 = 4.0, T2 = 6.6, film = j.G.h ? T2 : 4.4; // puis, pendant que Baptiste le dit, le chauffeur qui file vers les bois
    j.filme(film, () => { const t = j.film.t; if (t < T1 || !j.G.h) return [a, b, Math.min(1, t / (j.G.h ? T1 : 4.4)), 50]; const c = j.v2.h.conv?.position, k = (t - T1) / (T2 - T1), p = [5.0 + .5 * k, 1.55, 9.3 + .3 * k, c?.x ?? 14, (c?.y ?? j.haut(14, 13)) + .95, c?.z ?? 13]; return [p, p, 0, 36]; }); }
  /** L'homme et sa charrette. On avance à la vitesse reçue, recalé doucement sur l'hôte ; si la charge saute trop tôt, il lâche tout et court. */
  passant(dt, F, h) {
    const j = this.j, K = this.char, I = j.C.Inconnu, z = R.PASSANT.z, la = !!F && (F.e === 'passe' || F.e === 'fuit'); K.visible = la; this.lui = la && !(F.e === 'fuit' && F.t > 9); if (!la) { this.px = null; I.v = 0; I.guette = null; this.s.grince(null); return; }
    this.px ??= F.x; const v = F.e === 'passe' ? F.v : 0, x0 = this.px; if (F.e === 'passe') { this.px += v * dt; this.px += (F.x - this.px) * Math.min(1, dt * 1.5); } const x = this.px, a = Math.atan2(h(x + .8, z) - h(x - .8, z), 1.6);
    this.lache = F.e === 'fuit' ? Math.min(1, (this.lache || 0) + dt / .45) : 0; K.position.set(x, h(x, z), z); K.rotation.set(0, 0, a - .47 * this.lache * this.lache); for (const r of K.userData.roues || []) r.rotation.z -= (x - x0) / D.ESSIEU;
    if (F.e === 'passe') { I.geste = null; I.poser(x + R.PASSANT.devant, z, Math.PI / 2); I.v = v; this.ouie = (this.ouie || 0) + ((this.V.ecoute ? 1 : 0) - (this.ouie || 0)) * Math.min(1, dt * 3.5); const q = this.V.toux && (this.V.toux === j.net.self.id ? j.c : j.C[j.lui]); I.guette = q ? { p:V(q.x, h(q.x, q.z) + 1.3, q.z), k:.95 * this.ouie } : null; } else { const s = I.x > R.CH.x ? 1 : -1; I.tourne(s * Math.PI / 2 + .25 * s, dt, 6); I.v += (4.2 - I.v) * Math.min(1, dt * 3); I.x += Math.sin(I.ry) * I.v * dt; I.z += Math.cos(I.ry) * I.v * dt; }
    this.s.grince([x, h(x, z) + .6, z], Math.max(0, x - x0) / (2 * Math.PI * D.ESSIEU));
  }
  /** La place d'une caisse rangée sur le traîneau du repli. */
  surTraineau([x, y, z, r = 0], but, q) {
    const t = this.monde?.traineau; /* une partie rouverte dessine ses caisses avant que la route soit là */ if (t) { but.set(x, y, z).applyQuaternion(t.quaternion).add(t.position); q?.copy(t.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r)); return; }
    const a = D.R_TRAINEAU, [X, Z] = R.REPLI; but.set(X + x * Math.cos(a) + z * Math.sin(a), this.j.haut(X, Z) - D.ENFONCE + y, Z - x * Math.sin(a) + z * Math.cos(a)); q?.setFromAxisAngle(V(0, 1, 0), a + r);
  }
  // ---------- le départ : le traîneau chargé, Baptiste à la corde, les autres derrière
  /** On rapporte des caisses, et c'est l'heure de rentrer. */
  get emporte() { const V = this.V; return !!this.tr && V?.ph === 'bilan' && V.ramene > 0; }
  /** Un point du traîneau (x vers l'avant), au sol, dans le monde. */
  auTraineau(x, z) { const { x:X, z:Z, a } = this.tr, c = Math.cos(a), s = Math.sin(a); return [X + x * c + z * s, Z - x * s + z * c]; }
  /** Où je pousse : à deux joueurs, chacun son coin ; seul, Marcel prend l'autre (cs : le côté par où il arrive, pour ne pas buter sur moi). */
  place(q = this.j.c) { const j = this.j, duo = !!j.autre(), [x, z] = q === j.C.Marcel && !q.h.joueur ? POUSSE[duo ? 2 : 1] : POUSSE[duo && (q === j.c) !== (j.perso === 'Weygand') ? 1 : 0]; return [x, duo ? z : z * (this.cs || 1)]; }
  get grosses() { return this.G.ph === 'convoi' ? this.ng = this.G.o.filter(o => o.e === 'repli' && o.gros).length : this.ng || 0; }
  /** Au noir, les règles n'ont plus de caisses : celles du traîneau avancent encore avec lui. */
  arrime(l) { const t = this.monde.traineau; if (!t || !this.tr?.on) return; for (const v of Object.values(l)) { const u = v.userData; if (!u.rang) continue; u.lie ||= { p:t.worldToLocal(v.position.clone()), q:t.quaternion.clone().invert().multiply(v.quaternion) }; t.localToWorld(v.position.copy(u.lie.p)); v.quaternion.copy(t.quaternion).multiply(u.lie.q); } }
  /** 0 sur le plat, 1 dans la côte. */
  get raide() { return cl(((this.monde.traineau?.rotation.z || 0) - .30) / .35); }
  /** Celui-là est à sa place derrière le traîneau. */
  aide(q) { const p = this.auTraineau(...this.place(q)); return !q.geste && Math.hypot(q.x - p[0], q.z - p[1]) < .42; }
  /** Le traîneau épouse la pente, sous ses deux bouts. */
  pose_() {
    const T = this.tr, t = this.monde.traineau, m = this.monde.mt, sol = ([x, z]) => this.j.haut(x, z) /* neige comprise */, ya = sol(this.auTraineau(.72, 0)), yb = sol(this.auTraineau(-.86, 0));
    t.position.set(T.x, yb + (ya - yb) * .544 - D.ENFONCE, T.z); t.rotation.set(0, T.a, Math.atan2(ya - yb, 1.58)); t.updateMatrixWorld(true); this.j.S.glisse?.(T.x, T.z, T.a); [m.ax, m.az] = this.auTraineau(-.65, 0); [m.bx, m.bz] = this.auTraineau(.65, 0);
  }
  /** Ce que tiennent les mains pendant le départ : la corde sur l'épaule de Baptiste, l'arrière des caisses pour ceux qui poussent. */
  prise(q) {
    const br = this.emporte && this.ba.prise(q); if (br) return br; if (!this.emporte || !this.tr.on) return null; const t = this.monde.traineau; if (q === this.j.C.Robert) { const P = q.avant(); P.hale = 1; P.penche = .30; P.effort = .30; return P; }
    if (!(q === this.j.c ? this.pousse : this.aide(q)) || Math.cos(q.ry - Math.PI / 2 - this.tr.a) < .5) return null; /* on se tourne d'abord vers le traîneau, puis on pose les mains */ const [, z] = this.place(q), s = Math.sign(z), gros = this.grosses, cote = Math.abs(z) > .6; if (cote && !gros) return null; // rien à tenir de ce côté : il marche à hauteur, le fusil en main
    let y = gros > 1 ? 1.02 : .80, P = t.localToWorld(cote ? V(-.35, .88, .30) : gros ? V(-.90, y, s * .15) : V(-.90, .395, s * .20)); const trop = P.y - this.j.haut(q.x, q.z) - 1.15; if (!cote && gros && trop > 0) P = t.localToWorld(V(-.90, y = Math.max(.47, y - trop / Math.cos(t.rotation.z)), s * .15)); /* deux de front : chacun ses deux mains sur sa moitié, jamais plus haut que l'épaule ; sans grosse caisse à l'arrière, on pousse le bois du traîneau, plus bas */
    P.paume = cote ? 1 : gros ? .085 : -.12; P.incl = t.rotation.z; /* négatif : posées sur le bois, les doigts devant */ P.effort = cote ? .10 : .33 - .13 * this.raide; P.penche = cote ? .12 : this.penche(q, P, gros ? .30 * (1 - this.raide) : 0); /* les pieds loin derrière, les bras presque tendus */ if (cote) P.une = true; return P;
  }
  /** De combien il plie le dos pour que ses mains arrivent là, les bras presque tendus : beaucoup sur le plat, peu quand le traîneau est au-dessus de lui dans la côte. */
  penche(q, P, min = 0) {
    const e = P.effort, x = (P.x - q.x) * Math.sin(q.ry) + (P.z - q.z) * Math.cos(q.ry), y = P.y - this.j.haut(q.x, q.z); let b = min, m = 9; // l'épaule : la hanche à .92 du pied, genoux pliés, puis le buste, mesurés sur le corps en marche
    for (let a = min; a < .96; a += .05) { const u = e + .27 + .63 * a, d = Math.abs(Math.hypot(x - .92 * Math.sin(e) - .48 * Math.sin(u), y - .74 - .48 * Math.cos(u)) - .50); if (d < m - .004) { m = d; b = a; } }
    return q.pl = (q.pl ?? b) + (b - (q.pl ?? b)) * .12;
  }
  traine(dt) {
    const j = this.j, T = this.tr, t = this.monde.traineau; if (!T) return; const B = j.C.Robert;
    if (this.emporte) {
      if (!T.on) { T.on = this.va(B, this.auTraineau(1.10 + CORDE, 0), dt, Math.PI / 2 + T.a, 2.4) ? 1 : 0; }
      else {
        const M = j.C.Marcel, lui = j.autre() && j.C[j.lui], bras = (this.pousse && j.key.KeyW ? .46 : 0) + (lui && this.aide(lui) && lui.v > .2 ? .46 : 0) + (!M.h.joueur && this.aide(M) ? .30 : 0); // chacun ajoute ses bras
        if (T.i < CHEMIN.length - 1 && Math.hypot(CHEMIN[T.i][0] - B.x, CHEMIN[T.i][1] - B.z) < .6) T.i++; const P = CHEMIN[T.i], loin = Math.hypot(P[0] - B.x, P[1] - B.z) > .5; T.v += ((loin ? .38 + bras : 0) - T.v) * (1 - Math.exp(-dt * 2.2));
        B.tourne(Math.atan2(P[0] - B.x, P[1] - B.z), dt, 2.2); B.v = T.v; B.x += Math.sin(B.ry) * T.v * dt; B.z += Math.cos(B.ry) * T.v * dt;
        // la corde tire l'avant ; l'arrière suit dans ses traces, les patins ne glissent pas de côté
        const H = this.auTraineau(1.10, 0), dx = B.x - H[0], dz = B.z - H[1], d = Math.hypot(dx, dz); if (d > CORDE) { const e = (d - CORDE) / d, X = H[0] + dx * e, Z = H[1] + dz * e, A = this.auTraineau(-.86, 0); T.a = Math.atan2(A[1] - Z, X - A[0]); T.x = X - Math.cos(T.a) * 1.10; T.z = Z + Math.sin(T.a) * 1.10; }
        this.trace = (this.trace || 0) + T.v * dt; if (this.trace > .55) { this.trace = 0; this.s.glisse?.([T.x, t.position.y, T.z], T.v); } }
      this.pose_();
    }
    // l'autre joueur pousse aussi : ce qu'on reçoit de lui a un peu de retard, on le garde à sa place, les mains au traîneau, tant qu'il suit
    { const q = j.autre() && j.C[j.lui], p = q && j.autre().pos; if (p) { const [x, z] = this.auTraineau(...this.place(q)), d = Math.hypot(p[0] - x, p[1] - z); this.li = p[3] < .1 && T.v > .3 ? (this.li || 0) + dt : 0; this.lp = !!this.emporte && !!T.on && !q.geste && this.li < .5 && (d < (this.lp ? 1.6 : .42) || d < 1.2 && T.v > .3 && Math.abs(p[3] - T.v) < .3 && Math.cos(p[2] - Math.PI / 2 - T.a) > .8); this.lk = cl((this.lk || 0) + (this.lp ? dt : -dt) / .35); if (this.lk) { q.x += (x - q.x) * this.lk; q.z += (z - q.z) * this.lk; if (this.lp) q.tourne(Math.PI / 2 + T.a, dt, 11); } } }
    if (this.pousse) { // moi, derrière : je colle au traîneau, je le lâche en reculant
      if (!this.emporte || j.key.KeyS || j.c.geste) this.pousse = false; else { const c = j.c, [x, z] = this.auTraineau(...this.place()), k = 1 - Math.exp(-dt * 9), a = Math.PI / 2 + T.a; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.tourne(a, dt, 8); c.v = T.on ? T.v : 0; j.cy += Math.atan2(Math.sin(a - j.cy), Math.cos(a - j.cy)) * (1 - Math.exp(-dt * 1.2)); } }
  }
  /** La corde de halage, une fois les corps en place : de la traverse à l'épaule, puis dans les deux mains. */
  corde() { const T = this.tr; if (!T) return; const B = this.j.C.Robert, t = this.monde.traineau; if (!t.userData.tire) return; if (!(this.emporte && T.on && B.bw > .4)) { t.userData.tire(null); return; } const m = i => B.h.os[i].getWorldPosition(V()); t.userData.tire([B.epaule().add(V(0, .035, 0)), m(15).lerp(m(14), .35), m(9).lerp(m(8), .35)]); }
  /** Une caisse du camion : soufflée du plateau, elle tourne en l'air, rebondit et s'arrête à sa place ; celle que le feu gagne noircit et s'affaisse. Rend vrai quand elle l'a placée. */
  caisse(o, v, but, q, dt) {
    const i = o.id - 600, feu = o.e === 'feu', C = this.V?.cam; if (!CHARGE[i] || C?.e !== 'couche' || !feu && o.e !== 'camion') return false;
    const j = this.j, S = j.S, b = this.br[i] ||= { t:0 }, d = .98 + .11 * (i * 2 % 5), t = this.tb - .05 * i, u = cl(t / d), s = Math.sin(Math.PI * cl((t - d) / .34)); v.visible = true;
    if (t < d + .34) { const c = CHARGE[i]; v.position.set(this.cx + c[0], j.haut(this.cx, R.ROUTE) + c[1], R.ROUTE - .3 + c[2]).lerp(but, u); v.position.y += (5.2 + 1.3 * (i * 3 % 4)) * u * (1 - u) + .12 * s; v.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(Math.sin(i * 2.4), .35, Math.cos(i * 2.4)).normalize(), 2 * Math.PI * (1 - u) + .14 * s)); }
    if (t > d && !b.sol) { b.sol = 1; j.son.bois(j.lieu(o.x, o.z, .3), 1); S.boum?.pouf(o.x, o.z, o.gros ? 1 : .7); }
    if (t < d + .34) return true; if (!feu) { const P = PENCHE[i]; if (!P) return false; v.position.copy(but); v.position.y += P[2]; v.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(P[0], 0, P[1]))); return true; }
    b.t += dt; if (!b.feu) { b.feu = 1; this.fx.push(D.feu(S, [o.x, j.haut(o.x, o.z) + .3, o.z], .5, CAISSE)); b.mur = { ax:o.x, az:o.z, bx:o.x, bz:o.z, r:o.gros ? .62 : .48 }; const l = this.monde.obs; l.push(b.mur); delete l.dur; /* on n'entre pas dans le feu */ } if (!S.caisse) { v.visible = false; return true; }
    // en x, un rien d'échelle dit à la matière jusqu'où le bois a noirci (reel/caisses.js) ; les cordes et le pochoir brûlent d'abord
    v.scale.x = 1 - .01 * lis(.5, 16, b.t); if (b.t > 4) v.userData.brule?.(v); const k = v.scale.y = 1 - .40 * lis(9, 48, b.t); v.position.set(but.x, but.y - (1 - k) * (v.userData.h || .3) / 2, but.z); v.quaternion.copy(q); return true;
  }
  /** Le camion soufflé par la charge : il se soulève, roule sur le flanc et retombe au fossé ; ses roues tournent encore un moment. */
  bascule(T, dt, demi) {
    const h = this.j.haut, S = this.j.S, a = this.tb, t = this.tb = a + dt, D_ = .95, u = Math.min(1, t / D_), k = u * u * (3 - 2 * u), r = u < 1 ? 0 : Math.exp(-(t - D_) * 5) * Math.sin((t - D_) * 15), y0 = h(this.cx, R.ROUTE), y1 = h(this.cx, R.ROUTE + 2.2) + .70;
    T.position.set(this.cx + .35 * k, y0 + (y1 - y0) * k + 1.05 * Math.sin(Math.PI * u) * (1 - .4 * u) + .05 * Math.abs(r), R.ROUTE - .3 + 2.3 * k); T.rotation.set(1.38 * Math.pow(u, 1.35) + .045 * r, -.05 * k, (demi ? .25 : .08) * k); T.userData.roues?.forEach((q, i) => { q.rotation.z -= dt * (9 + 3 * (i % 2)) * Math.exp(-t * .55); });
    if (a < D_ && t >= D_) { S.boum?.chute(this.cx, R.ROUTE + 2.4, 2.9); this.j.secoue = Math.max(this.j.secoue || 0, .03); }
  }
  /** Dos à l'épave, la caméra recule au travers : tranchée, elle laisserait en l'air des bouts de châssis. Elle s'efface d'un bloc, son ombre reste. */
  perceEpave(p) { const t = this.j.t; if (this.epave && this.j.perce && Math.abs(p.x - this.V.cam.x) < 3.5 && Math.abs(p.z - R.ROUTE - 3.25) < 1.75) this.te = t + .25; return t < (this.te || 0); }
  /** D'où vient le signal du guetteur : du rocher, ou de soi (null). */
  auRocher() { return this.role().includes('guetteur') ? null : this.j.lieu(...R.ROCHER, 1.5); }
  evenement(m) {
    const j = this.j, s = this.s, p = j.lieu(m.x ?? j.c.x, m.z ?? j.c.z, .5);
    if (m.e === 'creuse') j.son.bois(p, 2);
    if (m.e === 'sifflet' && this.G.ph === 'convoi') { j.info(m.n > 1 ? '[ Deux coups de sifflet courts ]' : '[ Un long coup de sifflet ]'); s.sifflet(m.n, m.qui ? m.qui === j.net.self.id ? null : j.lieu(m.x, m.z, 1.5) : this.auRocher()); }
    if (m.e === 'chouette') { j.info('[ Le cri de la chouette ]'); s.chouette(this.auRocher()); }
    if (m.e === 'moteur') this.cx = R.DEPART;
    if (m.e === 'toux') { const moi = m.id === j.net.self.id; s.toux(moi ? null : j.lieu(m.x, m.z, 1.5)); j.info(`[ ${moi ? 'Tu tousses' : `${j.autre()?.name || 'L’autre'} tousse`} : la nuit a été glaciale ]`); }
    if (m.e === 'flamme') j.info('[ Une caisse prend feu ]');
    if (m.e === 'boum') { this.boum = 1; j.oublie(); this.coup(); s.boum(p, Math.hypot(j.c.x - R.CH.x, j.c.z - R.CH.z)); this.fx.push(D.explosion(j.S, p)); j.secoue = .08; }
  }
}
