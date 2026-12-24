// Le convoi à l'écran : la route en forêt, le camion, la charge, le sifflet, l'explosion et les caisses.
// Le décor du camp est caché le temps de la mission ; tout ce qui est construit ici passe par decor.js (remplaçable).
import * as THREE from 'three';
import * as R from './regles.js';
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
const FOYERS = [[2.5, -.35, -.45, 3], [2.9, .15, -.30, 2], [2.0, .55, -.30, 2], [1.3, -.45, -.65, 2.6], [.7, .45, -.40, 1.8], [-.5, 1.25, .45, 1.2], [1.7, -.62, -1.05, 1.2]], CAISSE = [[-.25, -.15, 0, 1], [.25, -.15, .03, 1], [0, -.10, -.05, 1.2], [.12, -.28, -.33, .5], [-.30, -.28, .31, .5]];

export class Convoi {
  constructor(j, jours) { this.j = j; this.jr = jours; this.on = false; this.cx = R.DEPART; this.fx = []; this.s = sons(j.son); }
  get G() { return this.j.G; }
  get V() { return this.j.G.cv; }
  // ---------- entrer dans la mission, en sortir
  installe() {
    const j = this.j, S = j.S, plan = j.plan; if (this.on) return; this.on = true;
    if (!this.monde) this.monde = D.monde(S, plan, j.haut);
    this.garde = { h:plan.h, hg:plan.hg }; plan.h = this.monde.h; plan.hg = this.monde.hg;
    const garder = new Set([S.sun, S.sun.target, S.hemi, S.feu, S.lampe, S.ciel, ...Object.values(j.hommes.h).map(h => h.g), j.avion, this.monde.g]);
    this.caches = S.sc.children.filter(o => !garder.has(o) && o.visible && !o.userData.garde); for (const o of this.caches) o.visible = false; if (!this.monde.g.parent) S.sc.add(this.monde.g); this.monde.g.visible = true;
    this.obs0 = [j.obs, j.murs]; j.obs = this.monde.obs; j.murs = this.monde.murs; S.feuK = 0; j.feuK = 0; j.AMP.value = 0; j.TUY.value = 0;
    j.regler('matin'); j.jk = 0; j.G_wet = 0;
    const i = j.perso === 'Weygand' ? 0 : 1; j.c.poser(...R.ARRIVEE[i], VERS); j.cy = j.c.ry; j.cp = .08; if (j.autre()) j.C[j.lui].poser(...R.ARRIVEE[1 - i], VERS);
    for (const [c, p] of [[j.C.Marcel, R.ARRIVEE[2]], [j.C.Robert, [-11.2, -9.6]]]) if (!c.h.joueur) { c.geste = null; c.poser(...p, VERS); } this.tient = false; this.pm = 0; this.cx = R.DEPART; this.boum = null; this.feu = null; this.tb = 0; this.br = {}; this.fini = false; this.fx.forEach(f => f.fin?.()); this.fx = []; this.camion = this.camion || D.camion(S); S.sc.add(this.camion); this.camion.visible = false; this.char ||= D.charrette(S); S.sc.add(this.char); this.char.visible = false; this.px = null;
    this.charge ||= CHARGE.map(([x, y, z, gros, ry]) => { const v = this.jr.objet({ k:'c', gros }); v.position.set(x, y, z); v.rotation.y = ry; this.camion.add(v); return v; });
    this.ui(true);
  }
  desinstalle() {
    if (this.epave) { for (const l of new Set([this.monde.obs, this.monde.murs])) { const i = l.indexOf(this.epave); if (i >= 0) l.splice(i, 1); delete l.dur; } this.epave = null; } if (this.pel) this.pel.visible = false;
    const j = this.j, S = j.S; if (!this.on) return; this.on = false; j.plan.h = this.garde.h; j.plan.hg = this.garde.hg; for (const o of this.caches) o.visible = true; this.monde.g.visible = false; this.camion.visible = this.char.visible = false; [j.obs, j.murs] = this.obs0; S.feuK = 1; this.s.moteur(null); this.s.grince(null); j.C.Inconnu.v = 0; for (const c of Object.values(j.C)) { c.genou = false; c.mn = 0; } this.tient = false; this.fx.forEach(f => f.fin?.()); this.fx = []; this.ui(false);
  }
  // ---------- le choix des rôles : un carton à l'écran, touches 1 à 3
  ui(o) {
    let e = this.e; if (!e) { e = this.e = document.createElement('div'); e.id = 'roles'; e.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);max-width:560px;padding:18px 24px;background:rgba(20,16,14,.72);color:#fff1d2;font:inherit;line-height:1.35;border-radius:6px;pointer-events:none;text-align:left'; document.body.append(e); }
    e.hidden = !o;
  }
  touche(code) {
    const V = this.V; if (!this.on || !V) return false;
    if (V.ph === 'plan' && /Digit[123]|Numpad[123]/.test(code)) { this.j.envoie({ a:'role', r:['chef', 'poseur', 'guetteur'][+code.slice(-1) - 1] }); return true; }
    if (code === 'KeyT' && (V.roles[this.j.net.self.id] || '').includes('guetteur')) { this.j.envoie({ a:'siffle' }); return true; }
    return false;
  }
  role() { return this.V?.roles[this.j.net.self.id] || ''; }
  // ---------- ce qu'on peut faire, à portée
  cibles(add, main) {
    const j = this.j, V = this.V, r = this.role(); if (!V) return;
    if (r.includes('poseur') && V.charge < 3 && V.ph !== 'pillage' && V.ph !== 'bilan') add([R.CH.x, R.CH.z - 1.1], 2.2, ['Creuser le trou', 'Poser la charge', 'Recouvrir de terre'][V.charge], () => j.fais(V.charge !== 1 && j.S.pelle ? 'pelle' : 'prend', [R.CH.x, R.CH.z], V.charge !== 1 && j.S.pelle ? .82 : .9, { a:'charge' }));
    if (r.includes('poseur') && V.fil && (V.ph === 'place' || V.ph === 'passage')) add(R.MANETTE, 1.6, 'Abaisser la manette', () => j.envoie({ a:'manette' }));
    if (V.ph === 'pillage') { if (!main.length) for (const o of this.G.o) if (['camion', 'sol', 'attend'].includes(o.e) && !(o.e === 'attend' && o.p === j.net.self.id)) add([o.x, o.z], 2.2, o.e === 'attend' ? 'Prendre l’autre bout' : o.gros ? 'Prendre la grosse caisse' : 'Prendre la caisse', () => { // on se baisse à la caisse ; une grosse se prend par un bout
        const a = { a:'saisir', id:o.id }; if (!o.gros) { j.fais('prend', [o.x, o.z], .50, a); return; } const u = [Math.cos(o.r || 0), -Math.sin(o.r || 0)], s = (j.c.x - o.x) * u[0] + (j.c.z - o.z) * u[1] > 0 ? 1 : -1; j.fais('prend', L.pousse(j.obs, o.x + s * u[0] * .86, o.z + s * u[1] * .86, .2), 0, a, null, [o.x, o.z], .8); });
      const mien = main.find(o => o.k === 'c' && o.e === 'main'); if (mien) add(R.REPLI, 2.5, 'Poser la caisse sur le traîneau', () => { const n = this.G.o.filter(o => o.e === 'repli' && !o.gros).length, C = j.S.rangs?.petit[n], v = V3(); if (C) { this.surTraineau(C, v); this.jr.vers = [v.x, v.z, v.y - j.haut(v.x, v.z)]; } else this.jr.vers = [...R.REPLI, .5]; j.fais('range', j.autour(R.REPLI, 1.02) || [j.c.x, j.c.z], 0, { a:'depose' }, null, R.REPLI); });
      if (r.includes('chef') && !main.length) add(R.REPLI, 3, 'Siffler le décrochage', () => j.envoie({ a:'decroche' })); }
  }
  // ---------- le but du moment, selon son rôle
  but(main) {
    const j = this.j, V = this.V, r = this.role(), c = j.c, lieu = (x, z, n, h = 1.1, e = '') => ({ x, z, n, h, e }), pres = (p, d) => Math.hypot(c.x - p[0], c.z - p[1]) < d; if (!V || this.jr.seq) return null;
    if (V.conv?.e === 'revient' && r.includes('guetteur') && this.G.h?.cart > 0) return { t:'Le chauffeur revient', s:`Clic gauche : un coup de Lebel pour le faire courir (${this.G.h.cart} cartouches).`, urgent:1, l:[lieu(V.conv.x, R.ROUTE + .9, 'Le chauffeur', 1.8)] };
    if (V.ph === 'plan') return { t:'Choisis ton rôle', s:'Touches 1, 2 ou 3. Un rôle par personne.' };
    if (V.ph === 'bilan') return { t:'On rentre', s:'Par le haut, et en silence.', l:[lieu(...R.ARRIVEE[0], 'Vers le camp', 1.3)] };
    const F = V.fa, lui = F?.e === 'passe' ? F.x + R.PASSANT.devant : null, n = Math.max(V.sif, V.faux || 0); // lui : où en est l'homme à la charrette
    if (V.ph === 'pillage') {
      const att = this.G.o.find(o => o.e === 'attend' && o.p !== j.net.self.id), mien = this.G.o.find(o => o.e === 'attend' && o.p === j.net.self.id);
      if (mien) return { t:V.solo ? 'Marcel arrive' : 'Attends un camarade', s:'Trop lourd seul : il faut quelqu’un à l’autre bout.' };
      if (main.length || this.G.o.some(o => o.e === 'deux' && (o.p === j.net.self.id || o.p2 === j.net.self.id))) return { t:'Porte la caisse au repli', s:'Derrière les arbres, à l’écart de la route.', p:[V.ramene, V.total - V.brule], l:[lieu(...R.REPLI, 'Le repli', 1.2)] };
      if (att) return { t:`Aide ${j.autre()?.name || 'ton camarade'}`, s:'Prends l’autre bout de la grosse caisse.', l:[lieu(att.x, att.z, 'L’autre bout', .8)], urgent:1 };
      const q = this.G.o.filter(o => o.e === 'camion' || o.e === 'sol').sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
      return q ? { t:'Prends les caisses au camion', s:r.includes('chef') ? 'Le feu gagne. Quand il faut partir : E au repli, les mains vides.' : 'Le feu gagne : une caisse brûle toutes les vingt secondes.', p:[V.ramene, V.total - V.brule], l:[lieu(q.x, q.z, q.gros ? 'Grosse caisse (à deux)' : 'Caisse', .7)] } : { t:'On décroche', s:'Tout le monde au repli.', l:[lieu(...R.REPLI, 'Le repli', 1.2)] };
    }
    if (r.includes('poseur')) {
      if (V.charge < 3) return { t:'Pose la charge au fanion rouge', s:'E trois fois : creuser, poser, recouvrir. Laisse la terre se tasser entre deux.', p:[V.charge, 3], l:[lieu(R.CH.x, R.CH.z, 'Le fanion', 1.1)] };
      if (!pres(R.MANETTE, 1.8)) return { t:'Va à la manette', s:'Derrière le gros rocher. Le fil s’est déroulé jusque-là.', l:[lieu(...R.MANETTE, 'La manette', .8)] };
      if (n >= 2) return { t:'Maintenant ! E', s:'Deux coups courts : abaisse la manette.', urgent:1 };
      if (!n && lui != null && Math.abs(lui - c.x) < 15) return { t:'Quelqu’un passe sur la route', s:'Une roue qui grince, des pas. Ce n’est pas le camion : n’y touche pas.' };
      return { t:n ? 'Le camion arrive' : 'Attends le signal', s:n ? 'Attends les deux coups courts, puis E.' : 'Tu ne vois pas la route. Un long coup de sifflet : le camion. Deux courts : maintenant.' };
    }
    if (r.includes('guetteur')) {
      if (!pres(R.ROCHER, 2.5)) return { t:'Va au rocher', s:'De là, tu vois venir le camion. Reste hors de la route.', l:[lieu(...R.ROCHER, 'Le rocher du guetteur', 1.4)] };
      if (lui != null && lui < 13 && V.sif === 0) return lui < -40 ? { t:'Quelque chose vient', s:'Regarde bien avant de siffler : le camion, ou autre chose ?' } : { t:'Une charrette à bras', s:'Ce n’est pas le camion. Laisse-la passer, sans bruit.' };
      return { t:V.sif === 0 ? 'Guette le camion' : V.sif === 1 ? 'Siffle quand son nez touche le fanion' : 'C’est au poseur', s:V.sif === 0 ? 'Quand tu le vois au bout de la route : T, un coup long.' : V.sif === 1 ? 'T encore : deux coups courts, « maintenant ».' : 'Reste caché.' };
    }
    if (V.charge < 3) return { t:'Garde la route', s:`${V.solo ? 'Pose la charge' : 'Le poseur pose la charge'}. Personne sur la route quand le camion arrive.`, l:[lieu(...R.REPLI, 'Le repli', 1.2)] };
    return { t:'Hors de la route', s:lui != null && Math.abs(lui - c.x) < 22 ? 'Un homme passe avec sa charrette. Ne te montre pas.' : 'Après le coup, c’est toi qui siffles le décrochage, au repli.', l:pres(R.REPLI, 4) ? [] : [lieu(...R.REPLI, 'Le repli', 1.2)] };
  }
  lignes() { const V = this.V; if (!V) return []; return [[`Ton rôle : ${this.role() ? nom(this.role()) : 'à choisir (1 à 3)'}`, !!this.role()], [`La charge : ${V.charge} sur 3`, V.charge >= 3], ['Le camion : ' + (V.res || (V.ph === 'pillage' ? 'au fossé' : V.cam.e === 'roule' ? 'il arrive' : 'pas encore')), !!V.res && !V.res.startsWith('Raté')], ...(V.ph === 'pillage' || V.ph === 'bilan' ? [[`Caisses au repli : ${V.ramene} sur ${V.total - V.brule}`, false]] : [])]; }
  // ---------- les hommes : Marcel guette ou aide, Baptiste garde le traîneau, les autres sont restés au camp
  vis() { if (!this.on) return; for (const [n, c] of Object.entries(this.j.C)) if (!c.h.joueur && n !== 'Marcel' && n !== 'Robert' && !(n === 'Inconnu' && this.lui)) c.h.g.visible = false; }
  /** La barre de la charrette, pour les mains de celui qui la pousse. */
  barre(q) { if (!this.on || !this.lui || q !== this.j.C.Inconnu || this.V?.fa?.e !== 'passe') return null; const K = this.char, a = K.rotation.z, [x, y] = D.BARRE; return V(K.position.x + x * Math.cos(a) - y * Math.sin(a), K.position.y + x * Math.sin(a) + y * Math.cos(a), K.position.z); }
  pnj(dt) {
    const j = this.j, G = this.G, V = this.V, M = j.C.Marcel, B = j.C.Robert, K = V?.conv, fini = V?.ph === 'bilan', vide = V?.ph === 'pillage'; if (!V || !this.on) return;
    if (!B.h.joueur) { // Baptiste : près du traîneau ; il se met à genou derrière le tronc quand on attend quelque chose
      const cache = !fini && !vide && (V.fa?.e === 'passe' || V.fil), p = fini ? [-9.0, -11.6] : cache ? D.TRONC : [-12.1, -5.0], q = vide && !j.c.geste && Math.hypot(j.c.x - B.x, j.c.z - B.z) < 5 ? j.c : null;
      this.va(B, p, dt, fini ? 2.9 : q ? Math.atan2(q.x - B.x, q.z - B.z) : .85, vide || fini ? 2.2 : 1.4); B.genou = cache && Math.hypot(p[0] - B.x, p[1] - B.z) < .5; }
    if (M.h.joueur || G.o.some(o => o.e === 'deux' && o.p2 === 'Marcel')) return; // les mains prises, il suit celui qui mène
    const guet = V.roles.Marcel === 'guetteur', q = V.solo && G.o.find(o => o.e === 'attend'), A = q && this.jr.h.porteur?.(q.p); let but = fini ? R.ARRIVEE[2] : guet ? vide ? R.COUVRE : R.ROCHER : R.GARDE, ry = fini ? 2.9 : guet ? K?.e === 'revient' ? Math.atan2(K.x - M.x, R.ROUTE + .9 - M.z) : -1.45 : .7;
    if (A) { const dx = q.x - A.x, dz = q.z - A.z, d = Math.hypot(dx, dz) || 1; but = [q.x + dx / d * .9, q.z + dz / d * .9]; ry = Math.atan2(-dx, -dz); }
    this.va(M, but, dt, ry, A || vide ? 3.1 : 2.2);
  }
  /** Tout droit, en glissant le long de ce qui gêne ; vrai une fois arrivé. */
  va(c, but, dt, ry, vm = 1.4) {
    but = cede(this.j.C, this.j.obs, c, but); const dx = but[0] - c.x, dz = but[1] - c.z, d = Math.hypot(dx, dz); if (d < .15 || c.cale && d < .8) { c.v *= .8; c.tourne(ry, dt, 5); return true; }
    c.tourne(Math.atan2(dx, dz), dt, 6); c.v += (Math.min(vm, d * 1.8 + .2) - c.v) * Math.min(1, dt * 5); const m = Math.min(d, c.v * dt), X = c.x + Math.sin(c.ry) * m, Z = c.z + Math.cos(c.ry) * m, [x, z] = L.pousse(this.j.obs, X, Z, .2); c.cale = d < .8 && Math.hypot(x - X, z - Z) > .004; c.x = x; c.z = z; return false;
  }
  /** Quelqu'un pellette : la terre part du côté du tas ; à chaque coup le fer crisse, puis les mottes retombent. */
  pelle(q, o) {
    const j = this.j; if (!this.pel) { this.pel = j.S.pelle?.(); if (!this.pel) return; this.pel.visible = false; j.S.sc.add(this.pel); } o.pelle = this.pel; this.pq = j.t; if (q.f < .04 || !q.ps) { q.ps = (R.CH.x + .66 - q.x) * Math.cos(q.ry) - (R.CH.z - .34 - q.z) * Math.sin(q.ry) > 0 ? 1 : -1; q.pc = (this.V?.charge || 0) >= 2; }
    const u = q.f * 2, i = u | 0, k = u - i > .74 ? i * 2 + 2 : u - i > .24 ? i * 2 + 1 : 0; if (k && k !== q.pk) { q.pk = k; const p = [this.pel.position.x, this.pel.position.y, this.pel.position.z]; this.s.pelle(p, k % 2 ? 1 : 2); if (k % 2 === 0) j.S.recolte?.grains.terre?.(p, 26, q.dir((q.pc ? -.4 : .9) * q.ps, .25, q.pc ? .3 : 0)); } if (q.f < .1) q.pk = 0;
  }
  /** Celui qui tient la manette : à genou derrière le rocher, les deux mains sur la barre. On lâche en marchant. */
  poseur(dt) {
    const j = this.j, V = this.V, P = this.monde.poste, saute = V.boum || V.res && V.ph !== 'bilan'; this.pm = (this.pm || 0) + ((saute ? 1 : 0) - (this.pm || 0)) * (1 - Math.exp(-dt * 24)); this.ap = saute ? (this.ap || 0) + dt : 0; if (!P) return;
    for (const [id, c] of [[j.net.self.id, j.c], [j.autre()?.id, j.C[j.lui]]]) {
      if (!id || !c) continue; const moi = c === j.c, d = Math.hypot(c.x - P.p[0], c.z - P.p[1]), on = !!V.fil && (V.ph === 'place' || V.ph === 'passage' || saute && this.ap < 1.4) && (V.roles[id] || '').includes('poseur') && !c.geste && (moi ? !j.va && !j.bouge && d < 1.2 : d < .3 && c.v < .3);
      if (moi) { if (on && !this.tient) this.tv = 0; this.tient = on; if (on) { if (d > .14) { c.v = Math.max(c.v, Math.min(1.35, d * 3 + .3)); c.tourne(Math.atan2(P.p[0] - c.x, P.p[1] - c.z), dt, 12); } else { const k = 1 - Math.exp(-dt * 6); c.v = 0; c.x += (P.p[0] - c.x) * k; c.z += (P.p[1] - c.z) * k; c.tourne(P.ry, dt, 8); } if ((this.tv += dt) < 1.1) { const a = P.ry + VUE_M - j.cy, q = 1 - Math.exp(-dt * 4); j.cy += Math.atan2(Math.sin(a), Math.cos(a)) * q; j.cp += (.09 - j.cp) * q; } } }
      if (on || c.mn) { const m = (c.mn || 0) + ((on && d < .2 ? 1 : 0) - (c.mn || 0)) * (1 - Math.exp(-dt * 7)); c.mn = !on && m < .01 ? 0 : m; c.genou = on && d < .2; c.mp = this.pm; c.mb = P.barre(); }
    }
  }
  // ---------- à chaque image : le camion, la charge, le fil, l'explosion, le carton des rôles
  pas(dt) {
    const j = this.j, V = this.V, G = this.G; if (!this.on || !V) return; const m = this.monde, h = j.haut;
    // le carton des rôles
    if (V.ph === 'plan') { const pris = V.roles, ids = Object.fromEntries(Object.entries(pris).map(([k, r]) => [r, k])), moi = j.net.self.id, a = j.autre();
      const k = JSON.stringify(pris); if (k !== this.kr) { this.kr = k; this.e.innerHTML = '<b style="font-size:1.25em">Le plan</b><br>On pose la charge sur la route, on s’abrite, on fait sauter le camion, on pille et on rentre.<br><br>' + ['chef', 'poseur', 'guetteur'].map((r, i) => `<div style="margin:.35em 0;opacity:${ids[r] && ids[r] !== moi ? .45 : 1}"><kbd>${i + 1}</kbd> <b>${R.ROLES[r]}</b> ${R.EXPLIQUE[r]}${ids[r] ? ` <i>(${ids[r] === moi ? 'toi' : a?.name || 'pris'})</i>` : ''}</div>`).join('') + '<br><small>Un rôle laissé libre : Marcel prend le guet.</small>'; } this.e.hidden = false; } else this.e.hidden = true;
    // la charge et le fil
    { const on = !!this.pel && j.t - this.pq < .12; if (this.pel && !on) this.pel.visible = false; m.pelle(on); } m.charge(V.boum && j.S.boum ? -1 : V.charge, h); m.fil(!!V.fil, h); this.poseur(dt); m.manette(this.pm);
    // le camion : on avance à la vitesse reçue, on se recale doucement sur l'hôte
    const C = V.cam, T = this.camion; if (C.e === 'loin' || C.e === 'parti' && Math.abs(this.cx - R.DEPART) > 200) T.visible = false; else T.visible = true;
    if (C.e === 'roule' || C.e === 'recule') { this.cx += C.v * dt; this.cx += (C.x - this.cx) * Math.min(1, dt * 1.5); } else if (C.e === 'parti') this.cx += (C.v || R.VCAM) * dt; else this.cx = C.x;
    if (C.e === 'couche' && !this.epave) { this.epave = { ax:C.x - 2.7, az:R.ROUTE + 3.1, bx:C.x + 2.7, bz:R.ROUTE + 3.1, r:1.2, haut:1 }; for (const l of new Set([m.obs, m.murs])) { l.push(this.epave); delete l.dur; } }
    for (const v of this.charge) v.visible = C.e !== 'couche'; if (C.e === 'couche') this.bascule(T, dt, V.demi);
    else { const y = h(this.cx, R.ROUTE), a = Math.atan2(h(this.cx + 2, R.ROUTE) - h(this.cx - 2, R.ROUTE), 4); T.position.set(this.cx, y, R.ROUTE - .3); T.rotation.set(0, 0, a); T.userData.roues?.forEach(r => { r.rotation.z -= C.v * dt / .45; }); }
    this.s.moteur(T.visible && C.e !== 'couche' ? [T.position.x, T.position.y + 1, T.position.z] : null, C.v, j);
    this.passant(dt, V.fa, h);
    // les caisses qui brûlent, les feux
    if (C.e === 'couche' && !this.feu) { this.feu = D.feu(j.S, [this.cx, h(this.cx, R.ROUTE + 2) + .6, R.ROUTE + 2], 1, FOYERS); this.fx.push(this.feu); }
    for (const f of this.fx) f.pas?.(dt, j.t); this.fx = this.fx.filter(f => !f.mort);
    if (V.ph === 'bilan' && V.tb > 15 && !this.fini) { this.fini = true; }
  }
  /** L'homme et sa charrette. On avance à la vitesse reçue, recalé doucement sur l'hôte ; si la charge saute trop tôt, il lâche tout et court. */
  passant(dt, F, h) {
    const j = this.j, K = this.char, I = j.C.Inconnu, z = R.PASSANT.z, la = !!F && (F.e === 'passe' || F.e === 'fuit'); K.visible = la; this.lui = la && !(F.e === 'fuit' && F.t > 9); if (!la) { this.px = null; I.v = 0; this.s.grince(null); return; }
    this.px ??= F.x; const v = F.e === 'passe' ? F.v : 0, x0 = this.px; if (F.e === 'passe') { this.px += v * dt; this.px += (F.x - this.px) * Math.min(1, dt * 1.5); } const x = this.px, a = Math.atan2(h(x + .8, z) - h(x - .8, z), 1.6);
    this.lache = F.e === 'fuit' ? Math.min(1, (this.lache || 0) + dt / .45) : 0; K.position.set(x, h(x, z), z); K.rotation.set(0, 0, a - .47 * this.lache * this.lache); for (const r of K.userData.roues || []) r.rotation.z -= (x - x0) / D.ESSIEU;
    if (F.e === 'passe') { I.geste = null; I.poser(x + R.PASSANT.devant, z, Math.PI / 2); I.v = v; } else { const s = I.x > R.CH.x ? 1 : -1; I.tourne(s * Math.PI / 2 + .25 * s, dt, 6); I.v += (4.2 - I.v) * Math.min(1, dt * 3); I.x += Math.sin(I.ry) * I.v * dt; I.z += Math.cos(I.ry) * I.v * dt; }
    this.s.grince([x, h(x, z) + .6, z], Math.max(0, x - x0) / (2 * Math.PI * D.ESSIEU));
  }
  /** La place d'une caisse rangée sur le traîneau du repli. */
  get ryT() { return D.R_TRAINEAU; }
  surTraineau([x, y, z], but) { const a = D.R_TRAINEAU, [X, Z] = R.REPLI, h = this.j.haut; but.set(X + x * Math.cos(a) + z * Math.sin(a), h(X, Z) + (this.j.S.convoi?.neige(X, Z) || 0) - D.ENFONCE + y, Z - x * Math.sin(a) + z * Math.cos(a)); }
  /** Une caisse du camion : soufflée du plateau, elle tourne en l'air, rebondit et s'arrête à sa place ; celle que le feu gagne noircit et s'affaisse. Rend vrai quand elle l'a placée. */
  caisse(o, v, but, q, dt) {
    const i = o.id - 600, feu = o.e === 'feu', C = this.V?.cam; if (!CHARGE[i] || C?.e !== 'couche' || !feu && o.e !== 'camion') return false;
    const j = this.j, S = j.S, b = this.br[i] ||= { t:0 }, d = .98 + .11 * (i * 2 % 5), t = this.tb - .05 * i, u = cl(t / d), s = Math.sin(Math.PI * cl((t - d) / .34)); v.visible = true;
    if (t < d + .34) { const c = CHARGE[i]; v.position.set(this.cx + c[0], j.haut(this.cx, R.ROUTE) + c[1], R.ROUTE - .3 + c[2]).lerp(but, u); v.position.y += (5.2 + 1.3 * (i * 3 % 4)) * u * (1 - u) + .12 * s; v.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(Math.sin(i * 2.4), .35, Math.cos(i * 2.4)).normalize(), 2 * Math.PI * (1 - u) + .14 * s)); }
    if (t > d && !b.sol) { b.sol = 1; j.son.bois(j.lieu(o.x, o.z, .3), 1); S.boum?.pouf(o.x, o.z, o.gros ? 1 : .7); }
    if (t < d + .34) return true; if (!feu) return false;
    b.t += dt; if (!b.feu) { b.feu = 1; this.fx.push(D.feu(S, [o.x, j.haut(o.x, o.z) + .3, o.z], .5, CAISSE)); } if (!S.caisse) { v.visible = false; return true; }
    // en x, un rien d'échelle dit à la matière jusqu'où le bois a noirci (reel/caisses.js) ; les cordes et le pochoir brûlent d'abord
    v.scale.x = 1 - .01 * lis(.5, 16, b.t); if (b.t > 4) v.userData.brule?.(v); const k = v.scale.y = 1 - .40 * lis(9, 48, b.t); v.position.set(but.x, but.y - (1 - k) * (v.userData.h || .3) / 2, but.z); v.quaternion.copy(q); return true;
  }
  /** Le camion soufflé par la charge : il se soulève, roule sur le flanc et retombe au fossé ; ses roues tournent encore un moment. */
  bascule(T, dt, demi) {
    const h = this.j.haut, S = this.j.S, a = this.tb, t = this.tb = a + dt, D_ = .95, u = Math.min(1, t / D_), k = u * u * (3 - 2 * u), r = u < 1 ? 0 : Math.exp(-(t - D_) * 5) * Math.sin((t - D_) * 15), y0 = h(this.cx, R.ROUTE), y1 = h(this.cx, R.ROUTE + 2.2) + .70;
    T.position.set(this.cx + .35 * k, y0 + (y1 - y0) * k + 1.05 * Math.sin(Math.PI * u) * (1 - .4 * u) + .05 * Math.abs(r), R.ROUTE - .3 + 2.3 * k); T.rotation.set(1.38 * Math.pow(u, 1.35) + .045 * r, -.05 * k, (demi ? .25 : .08) * k); T.userData.roues?.forEach((q, i) => { q.rotation.z -= dt * (9 + 3 * (i % 2)) * Math.exp(-t * .55); });
    if (a < D_ && t >= D_) { S.boum?.chute(this.cx, R.ROUTE + 2.4, 2.9); this.j.secoue = Math.max(this.j.secoue || 0, .03); }
  }
  evenement(m) {
    const j = this.j, s = this.s, p = j.lieu(m.x ?? j.c.x, m.z ?? j.c.z, .5);
    if (m.e === 'creuse') j.son.bois(p, 2);
    if (m.e === 'sifflet' && this.G.ph === 'convoi') j.info(m.n > 1 ? '[ Deux coups de sifflet courts : maintenant ! ]' : '[ Un long coup de sifflet : le camion arrive ]'); if (m.e === 'sifflet' && this.G.ph === 'convoi') s.sifflet(m.n, this.V?.roles.Marcel === 'guetteur' ? j.lieu(...R.ROCHER, 1.5) : null);
    if (m.e === 'moteur') this.cx = R.DEPART;
    if (m.e === 'boum') { j.oublie(); s.boum(p, Math.hypot(j.c.x - R.CH.x, j.c.z - R.CH.z)); this.fx.push(D.explosion(j.S, p)); j.secoue = .08; }
  }
}
