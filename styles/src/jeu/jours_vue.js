// Les journées 2 et 3 à l'écran : ce qu'on peut faire, ce qu'on voit, ce que font les hommes du camp, et le bilan.
// Les règles sont dans jours.js (l'hôte) ; ici, chaque machine dessine l'état reçu.
import * as THREE from 'three';
import * as L from './lieux.js';
import { TABLE, VOTES, AV, OBJETS_LAISSES } from './jours.js';
import { sousToit } from './guide.js';
import { Convoi } from './convoi/vue.js';
import { forme } from './forme.js';
import { Histoire } from './histoire_vue.js';
import { BORD } from './histoire.js';
import { suit } from './corps.js';
import { bandouliere } from './bandouliere.js';
import { montage } from './menu/depart.js';
import { MarcheNoire } from './marche_noir.js';
export { forme };
const $ = i => document.getElementById(i), q0 = new THREE.Quaternion(), DEMI = new THREE.Quaternion(0, 1, 0, 0), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const FERME = ['Une heure de marche par le bois, jusqu’à la ferme d’Henry.', 'Sa femme, sur le pas de la porte : « Henry n’est pas là. Il est descendu au village ce matin. »', '« Les gendarmes sont passés hier. Ils demandaient où sont les garçons qui ne sont pas partis en Allemagne. »', '« Le pain, je vous le donne. La paille, non : ils ont compté les bottes dans la grange. »', 'Une heure pour remonter, le pain sous le bras.'];

// ce que lit celui qui entre dans une partie en cours : ce qu'il n'a pas vu, puis où et quand il arrive
const AVANT = 'Février 1943. L’Allemagne réclame des travailleurs. Tu as refusé de partir.', OUVRE = ['Février 1943. La France est occupée. L’Allemagne réclame des travailleurs.', 'Tu as vingt et un ans. Tu es sur la liste.']; // la loi du 16 février requiert les jeunes gens nés de 1920 à 1922
const ENTREE = { cuisine:'Février 1943, dans la cuisine.', matin:'Février 1943. Au camp, avant la nuit.', travail:'Février 1943. Au camp, avant la nuit.', soir:'Février 1943. Le soir, autour du feu.', aube:'Février 1943. Au camp, à l’aube.', convoi:'Février 1943. Au bord de la route, on attend un camion.', retour:'Février 1943. De retour au camp.', para:'Novembre 1943. La nuit du parachutage.', fin7:'Novembre 1943. À l’aube.' };
/** Le temps laissé à un carton : de quoi le lire (dix-sept signes par seconde), le fondu en plus. Un court garde ses 3,4 s. */
const lu = s => Math.max(3.4, .9 + s.length / 17), lus = l => l.reduce((a, s) => a + lu(s), 0), aLire = (l, t) => l.find(s => (t -= lu(s)) < 0) ?? l[l.length - 1];
const groupe = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };

export class Jours {
  constructor(j) { this.j = j; window.maquisMoment = () => this.moment(); this.v = {}; this.lits = []; this.assis = {}; for (const [n, c] of Object.entries(j.C)) this.assis[n] = [c.x, c.z, c.ry, c.geste, Object.keys(c.h.a).find(k => c.h.a[k] === c.h.act)] /* sa place, et ce qu'il y fait */; this.decor(); this.cv = new Convoi(j, this); this.h = new Histoire(j, this); this.mn = new MarcheNoire(j, this.cv.s); }
  get G() { return this.j.G; }
  // ---------- le décor des nouveaux lieux : la source, la fougère, le sentier, la marmite
  decor() {
    const S = this.j.S, h = this.j.haut, sc = S.sc, d = this.deco = new THREE.Group(); sc.add(d);
    // la source : une vasque d'eau sombre entre des pierres
    const ge = new THREE.CircleGeometry(.78, 24).rotateX(-Math.PI / 2), pe = ge.attributes.position; let bas = 9; for (let i = 0; i < pe.count; i++) bas = Math.min(bas, h(L.SOURCE.x + pe.getX(i), L.SOURCE.z + pe.getZ(i))); const eau = forme(S, ge, 'tole', { ombre:false, t:.8, v:1 }); eau.position.set(L.SOURCE.x, bas + .06, L.SOURCE.z); d.add(eau); this.eau = eau;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, r = .82 + .1 * Math.sin(i * 3), p = forme(S, new THREE.DodecahedronGeometry(.16 + .07 * Math.abs(Math.sin(i * 5)), 0), 'pierre'); p.position.set(L.SOURCE.x + Math.cos(a) * r, h(L.SOURCE.x, L.SOURCE.z) + .04, L.SOURCE.z + Math.sin(a) * r); p.scale.y = .6; p.rotation.set(i, i * 2, 0); d.add(p); }
    // la fougère : un massif dense, avec les fougères mêmes du camp, plus grandes
    const fg = []; sc.traverse(o => { if (o.isInstancedMesh && /^fougere1/.test(o.name)) fg.push(o); }); this.fg = fg[0];
    for (const im of fg.slice(0, 1)) { const n = 34, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), I = new THREE.InstancedMesh(im.geometry, im.material, n); for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i / n) * 1.9, x = L.FOUGERE.x + Math.cos(a) * r, z = L.FOUGERE.z + Math.sin(a) * r; e.set(.1 * Math.sin(i), i * 1.7, .1 * Math.cos(i)); q.setFromEuler(e); const k = 1.5 + .6 * Math.abs(Math.sin(i * 3.1)); M.compose(V(x, h(x, z) - .02, z), q, V(k, k * 1.2, k)); I.setMatrixAt(i, M); } I.computeBoundingSphere(); I.receiveShadow = true; I.layers.enable(1); d.add(I); }
    // le sentier : une trace de terre claire qui quitte le camp et plonge dans le bois, vers la ferme
    { const pts = [[-1.2, 5.2], [-1.6, 7.5], [-2.3, 10], [-2.6, 12.4], [-3.4, 15], [-4.6, 18]].map(([x, z]) => V(x, 0, z)), cu = new THREE.CatmullRomCurve3(pts), n = 60, geo = new THREE.PlaneGeometry(1, 1, 1, n), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 2) / n, s = i % 2 ? 1 : -1, c = cu.getPoint(k), t = cu.getTangent(k), w = .32 + .08 * Math.sin(k * 23), x = c.x - t.z * s * w, z = c.z + t.x * s * w; p.setXYZ(i, x, h(x, z) + .025, z); } geo.computeVertexNormals(); d.add(forme(S, geo, 'terre_cuite', { ombre:false, t:.3, v:.8 })); }
    const pi = forme(S, new THREE.CylinderGeometry(.05, .06, 1.1, 6), 'rondin'); pi.position.set(L.SENTIER[0] + .9, h(...L.SENTIER) + .5, L.SENTIER[1] - .3); pi.rotation.z = .08; d.add(pi);
    // la marmite pend à un trépied au-dessus du feu
    const [fx, fz] = [L.MARMITE.x, L.MARMITE.z], y0 = h(fx, fz); if (!S.tenir) for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4, b = forme(S, new THREE.CylinderGeometry(.03, .035, 1.55, 5), 'rondin'); b.position.set(fx + Math.cos(a) * .42, y0 + .70, fz + Math.sin(a) * .42); b.lookAt(fx, y0 + 1.45, fz); b.rotateX(Math.PI / 2); d.add(b); }
    this.marmite = forme(S, new THREE.CylinderGeometry(.21, .17, .26, 12), 'fer'); this.marmite.position.set(fx, y0 + .62, fz); if (!S.tenir) d.add(this.marmite); // en réaliste, le grand chaudron est déjà sur le feu
    d.visible = false;
  }
  // ---------- les objets qu'on porte
  objet(o) {
    const S = this.j.S; let g = this.h.objet(o);
    if (g) ;
    else if (o.k === 's') g = this.j.S.seau?.() || this.j.faire('seau');
    else if (o.k === 'p') g = groupe(forme(S, new THREE.SphereGeometry(.13, 10, 7).scale(1.35, .62, 1), 'patate', { t:.8 }));
    else if (o.k === 'f') { g = new THREE.Group(); for (let i = 0; i < 4; i++) { const f = this.fg ? new THREE.Mesh(this.fg.geometry, this.fg.material) : forme(S, new THREE.ConeGeometry(.12, .85, 4, 1, true), 'fougere'); f.rotation.set(0, i * 1.6, Math.PI / 2 + (i - 1.5) * .12); f.scale.setScalar(.9); f.position.x = -.25; g.add(f); } const l = forme(S, new THREE.TorusGeometry(.07, .015, 4, 8).rotateY(Math.PI / 2), 'linge'); l.position.x = .18; g.add(l); }
    else if (o.k === 'k') g = groupe(forme(S, new THREE.BoxGeometry(.13, .008, .025), 'acier'), (m => (m.position.set(-.11, 0, 0), m))(forme(S, new THREE.BoxGeometry(.1, .022, .03), 'manche')));
    else if (o.k === 'c' && S.caissePleine && this.G.ph === 'retour' && o.id !== 301) g = S.caissePleine(); // les godillots : deux caisses ouvertes, chacun prend les siens
    else if (o.k === 'c' && S.caisse) g = S.caisse(o.gros);
    else if (o.k === 'c') { const w = o.gros ? .95 : .6, H = o.gros ? .48 : .34, D = o.gros ? .55 : .4; g = groupe(forme(S, new THREE.BoxGeometry(w, H, D), 'planche', { t:.3 })); for (const s of [-1, 1]) { const b = forme(S, new THREE.BoxGeometry(.05, H + .02, D + .02), 'rondin'); b.position.x = s * (w / 2 - .06); g.add(b); } g.userData.h = H; }
    if (g.parent !== this.j.S.sc) this.j.S.sc.add(g); g.traverse(m => { if (m.isMesh) { m.layers.enable(1); m.receiveShadow = true; } }); return g;
  }
  /** Le brancard posé : raide, il porte sur ses deux bouts et suit la pente ; rend son inclinaison. */
  aTerre(o, but) { const h = this.j.haut, [a, b] = L.bouts(o).map(p => h(...p)); but.set(o.x, Math.max((a + b) / 2, h(o.x, o.z)) + .05, o.z); return Math.atan2(a - b, 2 * L.DEMI.B); }
  /** À chaque image, après les corps : où sont le seau, le pain, la fougère, le couteau, les caisses. */
  objets(dt, joueurs) {
    if (this.cv.on && this.G.ph !== 'convoi') { this.cv.arrime(this.v); this.cv.corde(); this.cv.ba.pas(dt); this.h?.armes(dt, joueurs); return; } // on quitte la route, l'écran se noircit : on tire, on pousse et on porte jusqu'au noir
    const G = this.G, vus = new Set(), h = this.j.haut, k = 1 - Math.exp(-dt * 10); this.deco.visible = G.ph !== 'convoi' && G.ph !== 'cuisine' && G.j > 1 && !G.h; if (this.marmite) this.marmite.visible = this.deco.visible;
    for (const o of G.o) { if ('bdmrTHhw'.includes(o.k)) continue; /* le bois et la récolte ont leur propre dessin */ const cle = o.id + (o.gros ? 'g' : ''); vus.add(cle); let v = this.v[cle]; if (!v) { v = this.v[cle] = this.objet(o); if (o.k !== 'p') v.position.set(o.x ?? 0, h(o.x ?? 0, o.z ?? 0), o.z ?? 0); else if (!(this.j.t - this.h.tMain < 1)) v.position.set(o.x ?? 0, h(o.x ?? 0, o.z ?? 0) + (o.e === 'table' ? .795 : 0), o.z ?? 0); if (o.k === 'L') this.h.arr?.pose(v); } // la miche part des mains qui la posent, le Lebel de celles de Baptiste
      v.userData.fagot?.(o, this.G.ph === 'para' && !!this.h.Hs?.feux?.[o.i], dt, joueurs); if ('LS'.includes(o.k) && this.j.S.tenir && this.arme(o, v, joueurs, dt)) continue;
      if (o.gros && this.h.lv.dessine(o, v, dt)) { v.visible = true; if (o.k === 'C' && v.children[1]) v.children[1].visible = false; continue; } // on la lève
      const but = V(), q = new THREE.Quaternion(); let ry = o.r || 0, rx = 0, rz = 0, haut = 0, mou = k, rang = null;
      if (o.e === 'dos') { const c = joueurs.find(j => j[0] === o.de)?.[1]; v.visible = !!c; if (c) { bandouliere(v, c, o.k); c.tenus.push(v); } continue; }
      if (o.e === 'main' || o.e === 'attend' && this.G.ph !== 'convoi' || o.e === 'deux') { const j = joueurs.find(j => j[0] === o.p), c = j?.[1] || 'ABCg'.includes(o.k) && this.h.porteur(o.p); if (!c || o.k === 'A' && !c.h.g.visible) { v.visible = false; continue; } v.visible = true; if (o.e === 'main') c.tenus?.push(v); if (o.k === 'A') v.children[1].visible = false;
        if (o.k === 's') { const m = c.h.os[15].getWorldPosition(V()); const u = v.userData, s = c.seau; but.copy(m).add(c.dir(-.05, 0, .02)).add(V(0, u.bail ? -.52 : -.38, 0)); ry = c.ry + (u.bail ? Math.PI / 2 * (1 - (s?.w || 0)) : 0); c.anse = 1; if (s) { but.lerp(s.p, s.w); rx = s.a * s.w; if (s.a > .95) { this.j.S.recolte?.grains.eau?.(s.bec, s.jet, dt); if (u.eau) u.eau.visible = false; } mou = 1 - Math.exp(-dt * 24); } if (u.bail) u.bail.rotation.x = s && s.a > .5 ? Math.PI - s.a : 0; } // le seau pend à la main droite ; on le vide à deux mains (corps.js, « verse »)
        else if ((o.k === 'c' || o.gros) && o.e === 'deux') { const b = joueurs.find(j => j[0] === o.p2)?.[1] || this.j.C[o.p2], m = b ? [(c.x + b.x) / 2, (c.z + b.z) / 2] : [c.x - Math.sin(c.ry) * .7, c.z - Math.cos(c.ry) * .7]; but.set(m[0], (b ? (h(c.x, c.z) + h(b.x, b.z)) / 2 : h(m[0], m[1])) + (o.k === 'c' ? .60 + Math.sin(this.j.t * 8.6) * .010 * Math.min(1, c.v) : .74), m[1]); ry = b ? Math.atan2(b.z - c.z, c.x - b.x) : c.ry + Math.PI / 2; if (b) rz = Math.atan2(h(c.x, c.z) - h(b.x, b.z), Math.max(.6, Math.hypot(c.x - b.x, c.z - b.z))); /* elle penche avec la pente */ mou = 1 - Math.exp(-dt * (o.k === 'c' ? 9 : 16)); if (o.k === 'B') { const u = v.userData; if (u.par !== o.p) { if (u.par && o.va) { u.tn = null; u.passe = 1.2; } u.par = o.p; } if (u.passe > 0) { u.passe -= dt; mou = 1 - Math.exp(-dt * 4.5); } } /* il change de mains : il glisse de l'un à l'autre */ if (o.k === 'B' && b) { const e = lis(0, 1, this.h.lv.b?.h ?? 1), m = q => h(q.x, q.z) + .05 + (.765 * q.h.j[4][1] / 1.55 - .05) * e, A = m(c), B = m(b); /* chacun le tient à bout de bras, selon sa taille ; ils le lèvent ensemble */ but.y = (A + B) / 2; rz = Math.atan2(A - B, Math.max(.6, Math.hypot(c.x - b.x, c.z - b.z))); } }
        else if (o.gros && this.G.ph !== 'convoi') { if (o.k === 'B') rz = this.aTerre(o, but); /* il attend à terre qu'on soit deux */ else { rz = ((c.x - o.x) * Math.cos(ry) - (c.z - o.z) * Math.sin(ry) > 0 ? 1 : -1) * .27; but.set(o.x, h(o.x, o.z) + .30, o.z); } } // seul : un bout levé, l'autre dans la neige
        else { but.copy(c.avant()).add(c.dir(0, o.k === 'c' ? .02 : o.k === 'A' ? -.04 : o.k === 'P' ? -.05 : .06, o.k === 'c' ? .08 : .02)); ry = c.ry + (o.k === 'f' ? Math.PI / 2 : 0); if (o.k === 'A' && !j && c.port > .02) { const e = lis(0, 1, c.port); but.lerp(c.epaule().add(c.dir(0, .03, 0)), e).add(c.dir(-.3, .5, .4).multiplyScalar(.18 * Math.sin(Math.PI * e))); ry += (Math.PI / 2 + .06) * e; } /* un camarade le monte à l'épaule (vider_vue.js) */ }
        if (o.gros) { const X = V(1, 0, 0).applyQuaternion(v.quaternion); v.userData.porte = 1; if (X.x * Math.cos(ry) - X.z * Math.sin(ry) < 0) { ry += Math.PI; rz = -rz; } } // elle garde le sens où on l'a prise
        q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); }
      else { v.visible = !['repli', 'perdu', 'tombe', 'parti'].includes(o.e) || o.e === 'repli'; if (o.e === 'lit') { const [x, z] = L.LITS[o.l].b(o.n); but.set(x, h(x, z) + .10, z); ry = L.RY_ABRI; } else if (o.e === 'table') { but.set(o.x, h(o.x, o.z) + (o.k === 'P' ? .775 : .795), o.z); ry = .4; if (o.k === 'L') { ry = Math.PI - .12; rx = -1.5; } } /* le fusil sur le flanc, le levier en l'air, la crosse vers la main droite */ else if (o.e === 'brule') { v.userData.br = (v.userData.br || 0) + dt; const b = v.userData.br; but.set(o.x, h(o.x, o.z) + .21 - .10 * Math.min(1, b / 5), o.z); ry = .7; rz = .34; v.scale.setScalar(Math.max(.02, 1 - Math.max(0, b - 1.4) / 4.6)); v.visible = b < 5.9; if (b < 5.5 && Math.random() < dt * 14) this.j.S.recolte?.grains.cendres([o.x, but.y + .12, o.z], 1); } else { haut = o.k === 'c' ? (v.userData.h || .3) / 2 : o.k === 's' ? 0 : .05; but.set(o.x, h(o.x, o.z) + haut + (o.h || 0), o.z); if (o.k === 'S' && o.h) rx = 1.45; /* couchée sur la couverture */ if (o.k === 'B') rz = this.aTerre(o, but); if (o.cale) { const [a, y] = this.h.leon.cale(o); rz = a; but.y += y; } /* un bout sur une jambe (leon.js) */ { const R_ = o.e === 'repli' && o.k === 'c' && this.j.S.rangs?.[o.gros ? 'gros' : 'petit'][o.n]; if (R_) { v.userData.rang = 1; this.cv.surTraineau(R_, but, rang = q0); const e = Math.hypot(but.x - v.position.x, but.z - v.position.z); if (e > .02) { mou = 1 - Math.exp(-dt * 4.2); /* on la hisse sur le traîneau */ but.y += Math.min(.42, e * .55); } if (this.cv.tr?.on) mou = 1; /* arrimée : elle part avec lui */ } } if ('AC'.includes(o.k) && v.children[1]) v.children[1].visible = !o.h; } if (o.e === 'feu') v.visible = false; if (o.e === 'cache' || o.k === 'B' && v.userData.porte /* reposé, il ne fait pas demi-tour */) { const X = V(1, 0, 0).applyQuaternion(v.quaternion); if (X.x * Math.cos(ry) - X.z * Math.sin(ry) < 0) ry += Math.PI; } q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); if (rang) { q.copy(rang); if (o.gros && V(1, 0, 0).applyQuaternion(rang).dot(V(1, 0, 0).applyQuaternion(v.quaternion)) < 0) q.multiply(DEMI); } }
      if (o.k === 'c' && this.cv.on && this.cv.caisse(o, v, but, q, dt)) continue; // soufflée du camion, ou en feu
      if (v.userData.paires) { const pris = Object.keys(G.c.chausse || {}).length + (G.h?.t > 11) + (G.h?.t > 17); v.userData.paires.forEach((p, i) => { p.visible = i + (o.id === 302 ? 0 : 2) >= pris; }); }
      if (o.k === 'g' && o.e === 'monte' && this.h.mort(o.i)) v.visible = false; // éteint : il n'en reste que des bûches noires (histoire_vue.js, feux)
      if (o.k === 'c' && o.gros) for (const a of v.children) if (a.userData.anse) a.rotation.z += (a.userData.anse * (o.e === 'deux' ? 1.92 : 0) - a.rotation.z) * k; // les poignées de corde se tendent
      const u = v.userData, tenu = o.e === 'main' || o.e === 'deux'; // tenue, elle avance avec les mains : seul l'écart du début s'efface, elle ne traîne pas derrière celui qui marche
      if (tenu) suit(v, but, q, mou); else { u.tn = null; v.position.lerp(but, mou); v.quaternion.slerp(q, mou); } }
    for (const c in this.v) if (!vus.has(c)) { this.j.S.sc.remove(this.v[c]); delete this.v[c]; }
    if (this.cv.on) { this.cv.corde(); this.cv.ba.pas(dt); } this.h?.armes(dt, joueurs);
    // le seau du décor (vote du soir au jour 1) laisse la place au vrai seau
    const S_ = G.o.some(o => o.k === 's'); this.j.seau.visible = G.j === 1 && !S_ || G.ph === 'soir' && !S_; if (G.ph === 'convoi') this.j.seau.visible = this.j.buche.visible = false; else this.j.buche.visible = !G.o.some(o => o.vote === 'feu');
  }
  /** Le Lebel et la Sten : pris à deux mains là où ils reposent, tenus, manœuvrés, reposés. Faux quand personne n'y touche : le dessin habituel les pose. */
  arme(o, v, joueurs, dt) {
    const j = this.j, S = j.S, Hs = this.G.h, u = v.userData, main = o.e === 'main', c = main ? joueurs.find(q => q[0] === o.p)?.[1] : u.par, moi = c === j.c, tenue = droit => { v.visible = true; c.arme = v; S.tenir(v, c, droit, dt, moi && droit ? j.cp - .12 : 0, n => this.h.metal(v, n)); c.tenus?.push(v); };
    this.h.manoeuvre(u, c, o.k === 'S' ? 's' + Hs?.sten : Hs?.net == null ? 'l' + Hs?.lebel : 'n' + Hs.net); if (o.k === 'S') { u.vide = Hs?.sten === 1; if (!main && u.chargeur) u.chargeur.visible = !u.vide; }
    if (main) { if (!c) return false; u.par = c; u.rend = 0; tenue(moi && !!j.droit && !this.h.droitPris); if (c.geste === 'saisit' || c.geste === 'prend') S.empoigne(v, c, lis(.45, .95, c.f), 1); return true; }
    if (c) { // il vient de la lâcher : il finit sa manœuvre, puis la repose lui-même
      if (c.man) { tenue(false); return true; }
      if (o.e === 'table') {
        if (!u.rend) { u.rend = .001; if (moi) j.fais('rend', BORD, 0, null, null, [o.x, o.z]); } u.rend += dt; const g = c.geste === 'rend'; if (g) u.la = true;
        if (g && c.f >= .5) { v.visible = true; S.empoigne(v, c, 0, 1 - lis(.5, .86, c.f)); return true; }
        if (g || (moi ? j.va?.g === 'rend' : !u.la && u.rend < 2.6)) { tenue(false); if (g) S.empoigne(v, c, 1 - lis(.10, .48, c.f), 1); return true; } }
      u.par = null; u.rend = 0; u.la = false; return false; }
    const R = u.repos ||= { p:V(), q:new THREE.Quaternion() }; R.p.copy(v.position); R.q.copy(v.quaternion);
    const q = joueurs.find(([, c]) => c && (c.geste === 'saisit' || c.geste === 'prend') && c.f < .5 && Math.hypot(c.x - o.x, c.z - o.z) < 1.4 && (c !== j.c || j.trait?.effet?.id === o.id))?.[1]; if (!q || !u.pose) { u.pose = true; return false; } S.empoigne(v, q, 0, lis(.06, .40, q.f)); return true;
  }
  // ---------- ce qu'on peut faire, à portée
  cibles(add, main) {
    const j = this.j, G = this.G, id = j.net.self.id, d2 = G.d2, d3 = G.d3; if (G.ph === 'convoi') return this.cv.cibles(add, main); if (G.h) { this.h.cibles(add, main); if (G.j === 9) return; } if (G.ph !== 'travail' || d2?.ferme === id) return;
    const s = main.find(o => o.k === 's'), f = main.find(o => o.k === 'f'), pn = main.find(o => o.k === 'p'), lit = L.LITS[d2 ? 0 : 1];
    if (!main.length) for (const o of G.o) if (o.e === 'sol' && 'skp'.includes(o.k)) add([o.x, o.z], 1.5, { s:'Prendre le seau', k:'Ramasser le couteau', p:'Prendre le pain' }[o.k], () => j.fais('prend', [o.x, o.z], .4, { a:'saisir', id:o.id }));
    if (!main.length && d3) for (const o of G.o) if (o.k === 'c' && !G.c.chausse[id]) add([o.x, o.z], 2.1, 'Mettre des souliers', () => j.fais('prend', [o.x, o.z], .5, { a:'saisir', id:o.id }));
    if (d2 && !d2.pain && !d2.ferme && !main.length) add(L.SENTIER, 2.4, 'Descendre à la ferme d’Henry', () => j.envoie({ a:'partir' }));
    if (s && !s.plein) add(L.SOURCE.p, 1.8, 'Remplir le seau', () => j.fais('prend', [L.SOURCE.x, L.SOURCE.z], .8, { a:'remplir' }));
    if (s && s.plein && d2?.eau < 2) add([L.MARMITE.x, L.MARMITE.z], 2.0, 'Verser l’eau dans la marmite', () => { this.vers = [L.MARMITE.x, L.MARMITE.z, .62]; j.fais('range', L.MARMITE.p, 0, { a:'verse' }, null, [L.MARMITE.x, L.MARMITE.z]); });
    if (!main.length && (d2?.besoin && d2.fou < d2.besoin || d3?.imprevu && d3.fou < 2)) add(L.FOUGERE.p, 2.2, d3 && !d3.couteau ? 'Couper la fougère : il faut le couteau' : 'Couper une botte de fougère', () => { if (d3 && !d3.couteau) { j.info('Sans le couteau du camp, on ne coupe pas la fougère. Il faut le retrouver.'); return; } j.fais('prend', [L.FOUGERE.x, L.FOUGERE.z], 1.0, { a:'couper' }); });
    if (f) add(lit.p, 1.9, 'Étaler la fougère sur le lit', () => { const [x, z] = lit.b(1); this.vers = [x, z, .25]; j.fais('range', lit.p, 0, { a:'etale' }, null, [x, z]); });
    if (pn) add([TABLE.x, TABLE.z], 2.3, 'Poser le pain sur la table', () => j.fais('range', TABLE.p, 0, { a:'table' }, null, [TABLE.x, TABLE.z]));
    if (G.av && G.feu === 1) add([L.FEU.x - .75, L.FEU.z + .55], 1.9, 'Étouffer le feu', () => j.fais('prend', [L.FEU.x, L.FEU.z], .95, { a:'etouffe' }));
  }
  enBandouliere(v, c, k) { bandouliere(v, c, k); }
  /** Où va l'objet du geste « ranger » : la pile, la marmite ou le lit. */
  rangeVers(q) { return q === this.j.c && this.vers ? this.vers : !q.h.joueur && q.sur || null; }
  // ---------- le but du moment
  but() {
    const j = this.j, G = this.G, c = j.c, id = j.net.self.id, a = j.autre(), nomA = a?.name || 'l’autre', main = G.o.filter(o => o.p === id), lieu = (x, z, n, h = 1.1, e = '') => ({ x, z, n, h, e }), d2 = G.d2, d3 = G.d3;
    if (G.h) { const b = this.h.but(); if (b !== undefined || G.j === 1) return b; }
    if (G.ph === 'convoi') return this.cv.but(main);
    if (G.ph === 'soir') { if (G.choix || j.tph < 10.5) return null; const Q = VOTES[G.j], v = G.votes[id]; return { t:v ? `Attends ${nomA}` : 'Décide au feu', s:v ? (G.c.chef ? 'Si vous n’êtes pas d’accord, le chef du jour tranche.' : 'Il faut choisir la même chose.') : Q.q, l:[lieu(...L.FEU.buche, Q.a[1], .55, Q.a[2]), lieu(...L.FEU.seau, Q.b[1], .75, Q.b[2])] }; }
    if (G.ph !== 'travail') return null;
    if (G.av && G.av.t < AV.dessus + 2) { if (G.feu === 1 && (G.j === 2 || G.av.t > 8)) return { t:'Étouffe le feu', s:'La fumée se voit d’en haut.', l:[lieu(L.FEU.x, L.FEU.z, 'Le feu', 1)], urgent:1 }; if (G.j === 2 || G.av.t > 12) return { t:'Ne bouge plus', s:sousToit(c.x, c.z) ? 'Sous le toit, il ne te voit pas.' : 'Il voit ce qui bouge. Attends qu’il soit passé.', urgent:1 }; }
    if (d2?.ferme === id) return null;
    const pn = main.find(o => o.k === 'p'), s = main.find(o => o.k === 's'), f = main.find(o => o.k === 'f'), lit = L.LITS[d2 ? 0 : 1], P = (f, n) => [f, n];
    if (pn) return { t:'Pose le pain sur la table', s:'Ce soir, on mange.', l:[lieu(TABLE.x, TABLE.z, 'La table', .9)] };
    if (s) return s.plein ? { t:'Verse l’eau dans la marmite', s:'Deux seaux pour la soupe.', p:P(d2.eau, 2), l:[lieu(L.MARMITE.x, L.MARMITE.z, 'La marmite', .9)] } : { t:'Remplis le seau à la source', s:'La source est en bas, à l’est du camp.', p:P(d2.eau, 2), l:[lieu(L.SOURCE.x, L.SOURCE.z, 'La source', .5)] };
    if (f) return { t:'Étale la fougère dans l’abri', s:'Sur la terre, on ne dort pas.', p:P(d2 ? d2.fou : d3.fou, d2 ? d2.besoin : 2), l:[lieu(...lit.b(1), 'Le lit', .4)] };
    if (d2) {
      if (!d2.pain) return d2.ferme ? { t:`${nomA} est à la ferme`, s:'Pendant ce temps, rapporte de l’eau.', l:this.seau() } : { t:'Va chercher le pain chez Henry', s:'Sa ferme est au bout du sentier, en bas. Ensuite : l’eau, puis la fougère.', l:[lieu(...L.SENTIER, 'Le sentier de la ferme', 1.2)] };
      if (d2.eau < 2) return { t:'Rapporte deux seaux d’eau', s:'De la source à la marmite.', p:P(d2.eau, 2), l:this.seau() };
      if (d2.fou < d2.besoin) return { t:'Coupe de la fougère pour les lits', s:'Pas de paille : ce sera de la fougère.', p:P(d2.fou, d2.besoin), l:[lieu(L.FOUGERE.x, L.FOUGERE.z, 'La fougère', 1)] };
      if (d2.pain === 1) return { t:'Le pain', s:'Il est par terre. Pose-le sur la table.', l:G.o.filter(o => o.k === 'p').map(o => lieu(o.x, o.z, 'Le pain', .3)) };
      return { t:'Le camp est prêt', s:'On attend le soir.' };
    }
    if (G.c.butin > 0 && !G.c.chausse[id]) return { t:'Mets des souliers', s:'Les caisses du camion, près du feu.', l:G.o.filter(o => o.k === 'c').slice(0, 1).map(o => lieu(o.x, o.z, 'Les souliers', .6)) };
    const B = G.o.filter(o => o.k === 'b'), D = G.o.filter(o => o.k === 'd'), rang = D.filter(o => o.e === 'pile').length;
    if (main.some(o => o.k === 'b')) return { t:'Fends le rondin', s:'Pose-le sur le billot.', l:[lieu(L.BILLOT.x, L.BILLOT.z, 'Le billot', 1)] };
    if (main.some(o => o.k === 'd')) return { t:'Porte les bûches sous le toit', s:'Du bois sec pour la soupe.', p:P(rang, 4), l:[lieu(...L.PILE.porte, 'Empiler au sec', 1.2)] };
    if (main.some(o => o.k === 'f')) return { t:'Étale la fougère', s:'Sur le lit, au fond de l’abri.', l:[lieu(...L.LITS[0].p, 'Le lit', .6)] };
    if (d3.imprevu && !d3.couteau) { const k = G.o.find(o => o.k === 'k'); return { t:'Retrouve le couteau du camp', s:'Il n’est plus sur la planche. Hier, on a coupé la fougère, puis on est allé à la source…', l:j.tph > 0 && (this.tCouteau = (this.tCouteau || 0) + 1 / 60) > 30 && k ? [lieu(k.x, k.z, 'Le couteau ?', .3)] : [] }; }
    if (d3.imprevu && d3.fou < 2) return { t:'Fais un lit pour Léon', s:'Deux bottes de fougère, au fond de l’abri.', p:P(d3.fou, 2), l:[lieu(L.FOUGERE.x, L.FOUGERE.z, 'La fougère', 1)] };
    if (G.o.some(o => o.e === 'billot')) return { t:'Fends le rondin', s:'La hache est contre le billot.', l:[lieu(L.BILLOT.x, L.BILLOT.z, 'Prendre la hache', 1.25)] };
    if (B.length) return { t:'Du bois pour la soupe', s:'Deux billets à fendre, près du billot.', p:P(rang, 4), l:B.slice(0, 1).map(o => lieu(o.x, o.z, 'Porter ce rondin au billot', .45)) };
    if (D.some(o => o.e === 'sol')) return { t:'Porte les bûches sous le toit', s:'Du bois sec pour la soupe.', p:P(rang, 4), l:D.filter(o => o.e === 'sol').slice(0, 1).map(o => lieu(o.x, o.z, 'Ramasser les bûches', .4)) };
    if (!d3.imprevu) return { t:'Le bois est rentré', s:'Le garçon que Morgane envoie ne devrait plus tarder.' };
    return { t:'Le camp est prêt', s:'On attend le soir.' };
  }
  seau() { const o = this.G.o.find(o => o.k === 's'); return o && o.e === 'sol' ? [{ x:o.x, z:o.z, n:'Le seau', h:.5, e:'' }] : []; }
  /** Ce que dit le carnet (Tab). */
  lignes() {
    const G = this.G, d2 = G.d2, d3 = G.d3, l = [];
    if (G.ph === 'convoi') return this.cv.lignes(); if (G.h && G.j !== 2) return this.h.lignes();
    if (d2) { l.push([d2.pain ? 'Le pain d’Henry : rapporté' : d2.besoin ? '' : 'Le pain et la paille, chez Henry, au bout du sentier', d2.pain === 2], ['Deux seaux d’eau à la marmite : ' + d2.eau + ' sur 2', d2.eau >= 2]); if (d2.besoin) l.push([`Pas de paille : de la fougère pour les lits, ${d2.fou} botte${d2.fou > 1 ? 's' : ''} sur ${d2.besoin}`, d2.fou >= d2.besoin]); }
    if (d3) { if (G.c.butin > 0) l.push(['Des souliers pour chacun, près du feu', !!G.c.tous]); l.push(['Du bois pour la soupe : ' + G.o.filter(o => o.e === 'pile').length + ' bûches sur 4', G.o.filter(o => o.e === 'pile').length >= 4]); if (d3.imprevu) l.push(['Retrouver le couteau du camp', !!d3.couteau], [`Un lit pour Léon : ${d3.fou} botte${d3.fou > 1 ? 's' : ''} sur 2`, d3.fou >= 2]); }
    if (G.av || G.avFait) l.push(['L’avion : feu étouffé, plus un geste', G.avFait && !G.c.vus.includes(G.j)]);
    if (G.c.rep) l.push([`Repérés : ${G.c.rep} fois`, false]);
    return l.filter(q => q[0]);
  }
  /** Le rappel de Baptiste quand rien n'avance. */
  suite() { const b = this.but(); return b ? `${b.t}. ${b.s}` : null; }
  // ---------- les hommes du camp, jours 2 et 3
  /** Dans la cuisine ou sur la route, le camp est rangé : ce que ses règles y rallument à chaque image (le linge, la couverture, les flammes) ne se dessine pas pour rien derrière le décor. */
  cache() { for (const v of [this.h, this.cv]) if (v.on) for (const o of v.caches) o.visible = false; }
  vis() { const G = this.G, I = this.j.C.Inconnu; if (G.ph === 'convoi' || this.cv.on) { if (!this.cv.on) I.h.g.visible = false; /* le décor de la route n'est pas encore là : pas d'inconnu au feu du camp */ return this.cv.vis(); } const leon = G.j === 3 && G.leon === 1 || G.j === 3 && G.leon === 2 && G.ph === 'soir' && !G.choix, la = this.h.leon.la; I.h.g.visible = la || I.h.g.visible && leon; if (!leon) I.absent = true; /* cache, lui, veut dire : là, mais effacé par la caméra. Confondus, un homme qu'on ne voyait plus barrait encore le passage */ this.h.vis(); }
  pnj(dt) {
    const j = this.j, G = this.G, C = j.C; if (G.ph === 'convoi' || this.cv.on) return this.cv.pnj(dt); if (this.h.pnj(dt)) return;
    const fige = G.av && G.av.t > 2 && G.av.t < AV.fin; if (fige) { for (const n of ['Susz', 'Leon', 'Marcel', 'Inconnu']) { const c = C[n]; if (!c.h.joueur && c.geste !== 'table') { c.v = 0; c.geste = null; } } return; }
    if (G.ph === 'retour') j.marche(C.Susz, L.VEILLE.Susz, dt, Math.atan2(L.FEU.x - L.VEILLE.Susz[0], L.FEU.z - L.VEILLE.Susz[1])); else j.marche(C.Susz, [L.SCIE.x + .95, 4.55], dt, -2.2); // au retour, il reste au feu : le joueur prend le bois près de la scie
    j.marche(C.Leon, L.abri(.1, -1.75), dt, .6); j.marche(C.Marcel, [4.55, -.15], dt, Math.atan2(L.FEU.x - 4.55, L.FEU.z + .15));
    const I = C.Inconnu; if (G.j === 3 && G.leon === 1) { if (I.absent) { I.absent = false; I.geste = null; I.poser(...L.SENTIER, Math.PI); } j.marche(I, [4.2, -2.35], dt, Math.atan2(L.FEU.x - 4.2, L.FEU.z + 2.35)); }
  }
  // ---------- l'avion du jour et le feu étouffé
  avion(dt) {
    const j = this.j, G = this.G, A = j.avion; if (!G.av) { this.avSon = false; return false; } if (!j.net.isHost) G.av.t += dt; /* l'hôte n'envoie l'heure que de temps en temps */ this.avT = Math.abs((this.avT ?? G.av.t) - G.av.t) > 1.5 ? G.av.t : (this.avT ?? G.av.t) + dt; const t = this.avT, s = (t - (AV.dessus - 6.5)) / 13;
    A.visible = s > 0 && s < 1.6; if (A.visible) { const vu = !!G.av.vu, X = 62 - 124 * Math.min(s, 1.25), vire = vu ? Math.max(0, s - .42) : 0, lat = vire * vire * 150; A.position.set(-.8 * X - .6 * lat, 30 - 6 * vire, -.6 * X + .8 * lat); A.rotation.order = 'YXZ'; A.rotation.set(vu && vire ? .5 : .03, -Math.atan2(.6, .8) - Math.min(.9, vire * 2.4), 0); A.scale.setScalar(1.1); }
    if (t > AV.dessus - 15 && !this.avSon) { this.avSon = true; j.son.avion([A.position.x, 30, A.position.z], Math.max(0, t - (AV.dessus - 15))); }
    this.force = Math.exp(-(((s - .55) / .32) ** 2)); return true;
  }
  // ---------- le soir, la nuit, le matin : passer d'un temps à l'autre derrière le noir
  phase(p) {
    const j = this.j, G = this.G, av = this.phAv; this.phAv = p; if (this.h.phase(p, av)) return true;
    if (p === 'matin' && G.j > 1) { j.quitte(); this.noir(G.j === 2 ? ['Le lendemain.'] : [G.c.cv?.res || '', 'Dans la matinée, au refuge.'].filter(Boolean), () => this.matin()); return true; }
    if (p === 'convoi') { j.quitte(); this.noir(['Avant le jour, on se rassemble.', 'Trois heures de marche plus tard.'], () => this.cv.installe()); return true; }
    if (p === 'fin' && G.j === 3) { this.bilan(); return true; }
    return false;
  }
  /** Un noir avec des cartons ; f() se fait quand l'image est noire ; m : ce qu'on entend quand on marche (marche_noir.js). */
  noir(l, f, vue, m) {
    const a = this.seq; if (a?.entre) { Object.assign(a, { f, fait:false, l0:l, m:m && [[0, m]] }); return; } // on entre à peine : l'image est déjà noire
    // déjà dans le noir : la suite s'écrit après ce qu'on lit, sans que l'image revienne entre les deux
    if (a && !a.vue && !a.venu && !vue && a.t < a.d - .8) { const t = .9 + lus(a.l), g = !a.fait && a.f; Object.assign(a, { l:[...a.l, ...l], f:g && f ? () => { g(); f(); } : f || a.f, fait:!f && a.fait, d:t + lus(l), m:[...a.m || [], ...(m ? [[t - .3, m]] : [])] }); return; }
    if (a && !a.fait) { a.fait = true; a.f?.(); } /* un noir en chasse un autre : ce qu'il devait changer derrière lui se fait quand même */ this.seq = { t:0, l, f, vue, fait:false, d:vue ? vue.d : .9 + lus(l), m:m && [[0, m]] }; // vue : autre chose que des cartons sur ce noir (jeu/pages.js)
  }
  /** On quitte le menu : noir tout de suite, jusqu'à ce qu'on sache où l'on en est. qui : « debut », la partie commence ; « neuf », on arrive dans celle d'un ami ; « retour », on y revient. */
  entre(qui) { this.seq = { t:.8, l:qui === 'neuf' ? [AVANT] : [], f:null, fait:true, entre:qui, d:1e3 }; $('noir').style.opacity = 1; }
  /** On le sait : en cours de partie, un carton dit où et quand ; et l'image s'ouvre quand chacun est à sa place. */
  entree(p) {
    const E = this.seq, qui = E?.entre; if (!qui) return; E.entre = null; E.venu = 1; const c = p === 'retour' && this.G.h?.etape === 'feux' ? 'Novembre 1943. On attend un avion.' : p === 'convoi' && this.G.cv?.boum ? 'Février 1943. Le camion est au fossé.' : ENTREE[p];
    if (qui === 'debut' || p === 'matin' && E.l0) E.l = E.l0 || (p === 'cuisine' ? OUVRE : []); else if (p === 'cuisine') E.l = [c]; else if (c) E.l.push(E.l.length ? c.replace('Février 1943. ', '') : c); else E.l = [];
    E.d = Math.max(.9 + lus(E.l), E.t + (E.l.length ? 2.8 : 1.3));
  }
  /** Le moment, pour le décor : jour (1, 2, 3…), heure (décimale, 6.5 = 6 h 30), lieu (« refuge » ou « convoi »), phase.
   *  Lu par window.maquisMoment(), et annoncé par l'évènement « maquis-moment » sur window quand il change. */
  moment() {
    const j = this.j, G = this.G, p = G.ph, V = G.cv;
    const heure = p === 'cuisine' ? 7 : p === 'retour' ? 18.5 : p === 'para' ? 23 : p === 'fin7' ? 6 : p === 'noms' ? 7 : p === 'convoi' ? (V ? V.heure / 60 + V.t / 3600 * 12 : 10.2) : p === 'matin' ? 7.5 : p === 'travail' ? 8 + 9 * (j.jk || 0) : p === 'pluie' ? 16 : p === 'soir' ? 19 : p === 'aube' ? 6.5 : 19.5;
    return { jour:G.j, heure:Math.round(heure * 100) / 100, lieu:p === 'convoi' ? 'convoi' : p === 'cuisine' ? 'cuisine' : 'refuge', phase:p, date:G.h && ['retour', 'para', 'fin7', 'noms'].includes(p) && !['souliers', 'bredouille'].includes(G.h.etape) ? '1943-11-13' : '1943-02' };
  }
  annonce() {
    const m = this.moment(), d = this.mDer;
    if (!d || d.jour !== m.jour || d.lieu !== m.lieu || d.phase !== m.phase || Math.abs(d.heure - m.heure) >= .25) { this.mDer = m; dispatchEvent(new CustomEvent('maquis-moment', { detail:m })); }
  }
  pas(dt) {
    if (this.j.lancee) this.annonce();
    const j = this.j, G = this.G, S = this.seq, id = j.net.self.id; let txt = '', n = 0;
    if (S) { S.t += dt; if (!S.vue && S.t > S.d - 1.6 && this.h.presque && (S.att = (S.att || 0) + dt) < 4) S.t = Math.max(S.t - dt, S.d - 1.6); /* l'ami a la main sur sa porte : on ne montre pas sa cuisine pour une seconde */ const tard = S.f && !S.fait && j.S.fond; /* le camp n'est pas encore prêt (première visite, connexion lente) : on ne le montre pas à moitié, on marche encore un peu dans le noir */ if (tard) { S.tard = (S.tard || 0) + dt; S.t = Math.min(S.t, Math.max(S.t - dt, S.d - 1.6)); } n = lis(0, .8, S.t) * (1 - lis(S.d - .8, S.d, S.t)); if (S.t > .85 && !S.fait && !tard) { S.fait = true; S.f?.(); } txt = S.t > .9 && S.t < S.d - .7 ? aLire(S.l, S.t - .9) || '' : ''; if (S.tard > S.d + 1.5 && S.t < S.d - .7) txt = `Encore un bout de chemin… ${tard ? montage() : 100} %`; /* le camp prêt, la phrase d'avant ne revient pas une seconde */ S.vue?.pas(S.t); if (S.t > S.d) { S.vue?.fin(); this.seq = null; } } this.mn.pas(dt, this.seq);
    // à la ferme : celui qui y est descendu entend la femme d'Henry
    const F = G.d2?.ferme; if (F === id) { this.tf = (this.tf || 0) + dt; n = Math.max(n, lis(0, .9, this.tf)); txt = FERME[Math.min(FERME.length - 1, this.tf / 4.8 | 0)]; } else if (this.tf) { this.tf = 0; const [x, z] = L.SENTIER; j.c.poser(x, z - 1, Math.PI); j.cy = j.c.ry; }
    for (const [pid, c] of [[id, j.c], [j.autre()?.id, j.C[j.lui]]]) if (pid && c) c.h.g.visible = c.h.g.visible && F !== pid;
    if (F && F !== id && F !== this.vuF) { this.vuF = F; j.info(`${j.autre()?.name || 'L’autre'} descend à la ferme d’Henry.`); } if (!F) this.vuF = null;
    j.carteTxt = txt || this.h.ail?.carton || ''; if (S || F === id) $('noir').style.opacity = n; else if (this.n0) $('noir').style.opacity = 0; this.n0 = !!(S || F === id);
    this.cv.pas(dt); this.h.pas(dt); this.vis();
  }
  get bloque() { return !!this.seq && this.seq.t < this.seq.d - .5 || this.G.d2?.ferme === this.j.net.self.id; }
  matin() {
    const j = this.j, C = j.C; this.cv.desinstalle(); j.regler('matin'); j.jk = 0; j.jv = -1; j.G_wet = 0; this.tCouteau = 0;
    for (const n of ['Robert', 'Marcel', 'Boby', 'Inconnu', 'Susz', 'Leon']) { const c = C[n]; if (c.h.joueur) continue; const [x, z, ry, g, clip] = this.assis[n]; c.poser(x, z, ry); c.geste = g; if (g === 'table') c.h.joue(clip, .01); c.f = 0; c.sorti = 0; c.genou = c.garnit = false; c.ch = null; c.but = null; c.v = 0; c.h.g.visible = true; }
    C.Marcel.geste = null; C.Marcel.poser(4.55, -.15, -1.2); C.Marcel.h.joue('attendre', .01); /* debout tout de suite : il finissait sinon de se lever */ C.Inconnu.absent = true;
    const s = L.PLACES.matin[j.perso === 'Weygand' ? 0 : 1]; j.c.poser(...L.pousse(j.obs, ...s), -2.4); j.cy = j.c.ry; j.cp = .06; if (j.autre()) { const o = L.PLACES.matin[j.perso === 'Weygand' ? 1 : 0]; j.C[j.lui].poser(...o, -2.4); }
  }
  // ---------- le bilan des trois jours (textes du refuge Unreal)
  bilan() {
    const G = this.G, c = G.c, D = c.dec, cv = c.cv, lig = (a, b, e, bon) => { const r = document.createElement('tr'), x = document.createElement('td'), y = document.createElement('td'), z = document.createElement('span'), m = document.createElement('em'); x.textContent = a; z.textContent = b; z.className = bon == null ? '' : bon ? 'bon' : 'mal'; m.textContent = e; y.append(z, m); r.append(x, y); return r; };
    const rep = c.rep, avn = rep > 0 ? `Vous avez été repérés ${rep} fois : ils savent qu’il y a du monde ici. Le jour du départ, il faudra laisser ${OBJETS_LAISSES(rep)}.` : c.fumee > 0 ? 'L’avion est passé chaque jour sans tourner. Mais la fumée des premiers jours, d’autres ont pu la voir.' : 'L’avion est passé chaque jour sans rien voir. Le refuge tient.';
    this.j.fin(rep ? `Repérés ${rep} fois` : 'Le refuge tient', `Trois jours au camp. ${avn}`);
    $('bilan').replaceChildren(
      lig('La première nuit', D & 1 ? 'Le feu éteint' : 'Le feu gardé', D & 1 ? 'Vous avez grelotté. Le lendemain, tout allait moins vite.' : 'Au matin, la fumée traînait entre les arbres.', D & 1 ? null : rep ? false : null),
      lig('Henry', D & 2 ? 'Une autre ferme' : 'Gardé', D & 2 ? 'Plus sûr, mais plus de pain le jour suivant.' : 'Malgré les gendarmes. On ira au pain par le bois.', null),
      lig('Le camion', cv ? cv.res : '—', cv ? (c.butin > 0 ? `${c.butin} caisse${c.butin > 1 ? 's' : ''} de souliers ramenée${c.butin > 1 ? 's' : ''} : tout le monde marche au sec.` : 'Rien ramené. Les semelles de carton tiendront ce qu’elles pourront.') : '', c.butin > 0),
      lig('Léon', D & 4 ? 'Reparti' : 'Resté', D & 4 ? 'Personne ne sait où.' : 'Le groupe compte un homme de plus.', null),
      lig('L’avion', rep ? `A tourné ${rep} fois` : 'N’a rien vu', rep ? `Le jour où ils monteront, il faudra laisser ${OBJETS_LAISSES(rep)}.` : 'Ni fumée, ni geste, ni camion raté.', !rep));
    $('idee').textContent = 'Au printemps 1943, le Vercors compte déjà huit camps d’une cinquantaine d’hommes. Le coup du camion s’inspire de celui d’Artemare (Ain), dans la nuit du 10 au 11 septembre 1943 : 6 000 paires de chaussures, sans un coup de feu.'; $('idee').hidden = $('bilan').hidden = false; $('reprise').textContent = 'Rejouer depuis le début';
  }
  evenement(m) { const s = this.j.son, p = this.j.lieu(m.x ?? this.j.c.x, m.z ?? this.j.c.z, .5); if (m.e === 'eau' || m.e === 'verse') s.vapeur(p); if (m.e === 'fougere') s.toile(p); if (m.e === 'retour' && m.id !== this.j.net.self.id) this.j.info(`${this.j.autre()?.name || 'L’autre'} remonte avec le pain.`); this.cv.evenement(m); this.h.evenement(m); }
  touche(code) { return this.cv.touche(code) || this.h.touche(code); }
}
