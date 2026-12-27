// La veillée, à l'écran : Paulo joue de l'harmonica, et chacun répond à Marcel s'il veut. Les règles sont dans veillee.js (l'hôte).
import * as THREE from 'three';
import * as Ve from './veillee.js';
import { forme } from './forme.js';
import { Choix } from './choix.js';
import { FEU, SIEGES } from './lieux.js';
import { LEBEL } from './arrivee.js';
import { Siege } from './siege.js';
import * as K from './cuisine/decor.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();

const FACE = [-.92, 1.86]; // au bout de la table : Baptiste y vient pour le fusil, à côté de celui qui le nettoie. De l'autre côté du feu, il aurait fallu passer à travers Paulo, assis
const POELE = [4.8, -1.4], RECUL = [2.12, .52]; // Baptiste a posé sa question : il lâche la marmite et se retire là, entre le seau et la bûche. La place est libre devant le feu

export class VeilleeVue {
  constructor(h) { this.h = h; this.j = h.j; this.t = 0; this.si = new Siege(h.j); }
  joue() { const j = this.j; this.t = .001; this.s = j.son.harmonica?.(j.bouche(j.C.Susz)); }
  /** Les deux mains autour de l'instrument, aux lèvres. */
  bout(q) { if (!this.t || q !== this.j.C.Susz) return null; const P = q.levres(); P.vent = this.tient ||= l => this.instrument(l); P.penche = .10; return P; }
  /** Ce qu'un joueur a répondu : chacun le lit. */
  reponse(m) { if (!m.tu) this.h.replique(m.id, (m.q === 0 ? Ve.AVANT : Ve.REPONSES)[this.maison(m.id)][m.v]); if (m.id === this.h.moi) { this.ch?.fin(); this.large(); } }
  maison(id) { const m = this.h.maison(); return id === this.h.moi ? m : 1 - m; }
  touche(code) { return !!this.ch && this.ch.touche(code); }
  but() {
    const H = this.h.Hs; if (this.j.G.choix || H.vo) return undefined; if (this.ch && !this.ch.clos) return { t:'Réponds à Marcel', s:'Si tu veux. On peut aussi se taire.' };
    if (this.j.tph <= 9) return null; const i = this.h.ordre(), b = this.si.bol(i), l = H.as && !this.si.e ? [{ x:b[0], z:b[1], n:'Ta place', h:.50, e:'' }] : []; // au-dessus de la gamelle qui attend : le rondin, vu de la table, est devant Marcel
    if (!H.as) return { t:'Autour du feu', s:'La soupe chauffe.', l };
    if (this.donne && !H.nl) return { t:'Les semelles de Marcel', s:'Tu as des souliers de rechange dans ta musette.', l:this.si.e ? [] : [{ x:this.j.C.Marcel.x, z:this.j.C.Marcel.z, n:'Marcel', h:1.25, e:'' }] };
    if (l.length && !H.nl) return { t:'Assieds-toi avec eux', s:'Il reste un rondin, près de Marcel. Ta gamelle est servie.', l };
    if (this.t) return { t:'Paulo joue de l’harmonica', s:l.length ? 'Reviens t’asseoir, et écoute.' : 'On écoute.', l };
    return H.nl ? { t:l.length ? 'Reviens au feu' : 'Autour du feu', s:'Avant de dormir, il faudra choisir : garder le feu, ou l’éteindre.', l } : { t:'Autour du feu', s:'On mange, on parle. Clic gauche : une cuillerée.', l };
  }
  /** J'ai pris des souliers de rechange à la maison, et Marcel marche sur du carton. */
  get donne() { const H = this.h.Hs; return this.j.G.ph === 'soir' && H?.offre === 0 && !H.vo && !(H.nl && H.net < 3 && !H.netPasse) && !!H.cu[this.h.moi]?.m.includes('souliers'); } // après le fusil, il faut être debout près de lui : assis, on écoute la musique
  /** S'asseoir avec eux, dès que la soupe est servie. */
  cibles(add, main) { const H = this.h.Hs, s = SIEGES[this.h.ordre()], M = this.j.C.Marcel; if (this.donne && !this.si.e && !main.length) add([M.x, M.z], 1.9, 'Donner tes souliers de rechange à Marcel', () => this.j.envoie({ a:'donne' }), 0, 1.25); if (H.as && !this.si.e && !main.length && !this.j.G.choix) add(s, this.h.ordre() ? 2.3 : 1.7, 'T’asseoir près du feu', () => this.si.va(), H.vo || H.nl && H.net < 3 && !H.netPasse ? 1 : 0); }
  /** On vote avec les mains : prendre la bûche ou le seau, puis le porter au feu (les règles sont dans veillee.js). */
  vote(add, main) {
    const j = this.j, G = j.G, H = this.h.Hs, si = this.si, mien = main.find(o => o.vote), lui = j.autre(), L_ = lui && j.C[j.lui]; if (si.frais || si.e || main.some(o => !o.vote)) return;
    for (const [v, nom, but] of [['feu', 'la bûche', 'garder le feu'], ['eau', 'le seau', 'éteindre le feu']]) { const o = G.o.find(o => o.vote === v); if (!o || G.votes[this.h.moi] === v) continue;
      if (mien && !lui && !H.va) continue; /* Marcel dit son avis : on l'écoute avant de changer le sien */
      if (o.e === 'sol') add([o.x, o.z], mien ? 1.05 : 1.6, `Prendre ${mien ? 'plutôt ' : ''}${nom} : ${but}`, () => { if (v === 'feu') { j.fais('prend', [o.x, o.z], .40, { a:'choisit', v }); return; } j.rec.vers = { x:o.x, z:o.z, y:.46 }; j.fais('ramasse', [o.x, o.z], .46, { a:'choisit', v }, null, null, 1.5); }, mien ? 1.3 : 0);
      else if (o.p === lui?.id && L_) add([L_.x, L_.z], 2.6, `D’accord avec ${lui.name} : ${but}`, () => j.envoie({ a:'choisit', v })); }
    if (mien && H.va) add([FEU.x, FEU.z], 2.5, mien.k === 'd' ? 'Mettre la bûche au feu' : 'Vider le seau sur le feu', () => { const F = [FEU.x, FEU.z], d = mien.k === 'd' ? 1.12 : 1.34, ou = j.autour(F, d); if (mien.k === 'd') j.v2.vers = [FEU.x - .10, FEU.z + .20, .24]; j.fais(mien.k === 'd' ? 'range' : 'verse', ou || F, ou ? 0 : d, { a:'vote' }, null, F); }, -.4);
  }
  /** Ce qu'il y a à savoir pendant le vote. f : ce que donnerait le feu gardé (guide.js). */
  butVote(f) {
    const j = this.j, G = j.G, H = this.h.Hs, id = this.h.moi, a = j.autre(), v = G.votes[id], w = a && G.votes[a.id], o = n => G.o.find(o => o.vote === n), L_ = a && j.C[j.lui], ou = n => o(n)?.e === 'sol' ? [o(n).x, o(n).z] : o(n)?.p === a?.id && L_ ? [L_.x, L_.z] : n === 'feu' ? FEU.buche : FEU.seau, B = (n, e = '') => ({ x:ou(n)[0], z:ou(n)[1], n:n === 'feu' ? 'Garder le feu' : 'Éteindre le feu', h:n === 'feu' ? .55 : .75, e }), veut = n => n === 'eau' ? 'éteindre le feu' : 'garder le feu', au = { x:FEU.x, z:FEU.z, n:'Au feu', h:.9, e:'' };
    const fais = G.o.find(o => o.vote && o.p === id), geste = { t:fais?.k === 'd' ? 'Mets la bûche au feu' : 'Vide le seau sur le feu', l:[au, B(v === 'feu' ? 'eau' : 'feu')] };
    if (!v) return { t:!this.si.e ? 'Décide pour la nuit' : a ? 'Lève-toi : c’est à vous de choisir' : 'Lève-toi : c’est à toi de choisir', s:w ? `${a.name} veut ${veut(w)}.` : 'À l’aube, l’avion cherchera les fumées.', n:[['Le garder : ' + f], ['L’éteindre : aucune fumée, mais il va geler cette nuit.']], l:[B('feu'), B('eau')] };
    if (!a) return H.va ? { ...geste, s:`Marcel ${H.avis === 'eau' ? 'éteindrait' : 'garderait'} le feu. Le dernier mot est à toi, et tu peux encore changer d’avis.` } : { t:'Écoute Marcel', s:'Il a son avis, lui aussi.' };
    if (!w) return H.va && fais ? { ...geste, s:`${a.name} ne dit rien.` } : { t:`Attends ${a.name}`, s:'Il faut choisir la même chose tous les deux.' };
    if (w === v) return fais ? { ...geste, s:'Vous êtes d’accord.', l:[au] } : { t:'Vous êtes d’accord', s:v === 'feu' ? `${a.name} met la bûche au feu.` : `${a.name} vide le seau.` };
    return H.va && fais ? { ...geste, s:'Vous n’êtes pas d’accord, mais il faut bien que quelqu’un le fasse.' } : { t:'Mettez-vous d’accord', s:`${a.name} veut ${veut(w)}. Parlez-vous.`, l:[B(w)] };
  }
  /** Le feu est décidé : un plan le montre aux deux joueurs, par-dessus le foyer, celui qui le fait et les autres autour. Son geste continue pendant ce temps. */
  evenement(m) {
    const j = this.j, c = m.id === this.h.moi ? j.c : j.C[j.lui]; if (j.G.ph !== 'soir' || !this.h.Hs?.vo || m.id == null || !c || m.e !== 'nourrit' && m.e !== 'douche') return;
    const a = Math.atan2(c.x - FEU.x, c.z - FEU.z), ou = (w, r) => [FEU.x - Math.sin(a + w) * r, FEU.z - Math.cos(a + w) * r], eau = m.e === 'douche';
    // de l'autre côté du feu, là où ni un homme assis, ni le poêle, ni un tronc ne vient au milieu de l'image : ils la bordent
    const V_ = [FEU.x + Math.sin(a) * .45, FEU.z + Math.cos(a) * .45], y = j.haut(FEU.x, FEU.z), devant = [...Object.values(j.C).filter(o => o !== c && o.h.g.visible).map(o => [o.x, o.z, .30]), [...POELE, .34], ...j.obs.filter(o => o.haut).map(o => [o.ax, o.az, o.r])];
    const cout = w => { const [x, z] = ou(w, 2.4), D = Math.hypot(V_[0] - x, V_[1] - z), ux = (V_[0] - x) / D, uz = (V_[1] - z) / D; return devant.reduce((g, [X, Z, R]) => { const p = (X - x) * ux + (Z - z) * uz, l = Math.abs((X - x) * uz - (Z - z) * ux); return g + (p < -.3 || p > D ? 0 : p < .5 ? l < R + .25 ? 3 : 0 : Math.max(0, .45 - (l - R) / p) * 3); }, Math.abs(w) * .3); };
    const w = [.2, -.2, .4, -.4, .6, -.6, .8, -.8, 1, -1].sort((p, q) => cout(p) - cout(q))[0], A = ou(w, 2.50), B = ou(w, 2.25);
    j.filme(eau ? 3.6 : 3.2, u => [[A[0], 1.44, A[1], V_[0], y + .93, V_[1]], [B[0], 1.34, B[1], V_[0], y + .88, V_[1]], u, 45], true);
  }
  /** Assis, quand il faut se lever : le fusil à nettoyer, le vote. */
  debout() { const H = this.h.Hs, L = this.j.G.o.find(o => o.k === 'L'); return H?.vo && !this.j.G.choix || H?.nl && H.net < 3 && !H.netPasse && L?.e !== 'main' && !this.h.compteDeja() ? [0, 'Te lever', () => this.j.quitte()] : this.donne && !H.nl ? [0, 'Donner tes souliers de rechange à Marcel', () => this.j.envoie({ a:'donne' })] : null; }
  // ---------- de près : celui qui pose une question, puis celui qui répond à la réponse
  /** D'où l'on voit le visage de c sans que rien ne le cache : ni un autre homme, ni le poêle, ni la marmite. Il est à droite de l'image, les réponses à gauche. */
  plan(c) {
    const j = this.j, t = j.bouche(c), moi = j.c, tour = a => Math.atan2(Math.sin(a), Math.cos(a)), base = c.ry + Math.max(-.45, Math.min(.45, tour(Math.atan2(moi.x - c.x, moi.z - c.z) - c.ry) * .5));
    const autres = Object.values(j.C).filter(q => q !== c && q.h.g.visible && q.h.os), corps = autres.flatMap(q => { const b = j.bouche(q); return [[b[0], b[2], .17], [q.x, q.z, .24]]; }), fixes = [[...POELE, .36], ...j.obs.filter(o => o.haut).map(o => [o.ax, o.az, o.r])];
    const place = (w, r) => [t[0] + Math.sin(base + w) * r, t[2] + Math.cos(base + w) * r];
    // une tête au premier plan mange la moitié de l'image, sous les réponses : chacun compte là où il est, et là où il se penche sur sa gamelle ou se redresse
    const tetes = autres.flatMap(q => { const b = j.bouche(q), s = Math.sin(q.ry), o = Math.cos(q.ry); return [0, .26, -.18].map(d => [b[0] + s * d, b[2] + o * d, q]); }), masque = (x, z, ux, uz, D, sauf) => tetes.reduce((g, [X, Z, q]) => { const p = (X - x) * ux + (Z - z) * uz, l = Math.abs((X - x) * uz - (Z - z) * ux); return g + (q !== sauf && p > .1 && p < D - .3 && l < p * .58 + .15 ? 1.3 : 0); }, 0);
    const cout = ([w, r]) => { const [x, z] = place(w, r), D = Math.hypot(t[0] - x, t[2] - z), ux = (t[0] - x) / D, uz = (t[2] - z) / D, f = Math.hypot(x - FEU.x, z - FEU.z); return [...corps, ...fixes].reduce((g, [X, Z, R]) => { const p = (X - x) * ux + (Z - z) * uz, l = Math.abs((X - x) * uz - (Z - z) * ux); return g + (Math.hypot(X - x, Z - z) < R + .26 ? 6 : p > 0 && p < D - .12 && l < R + p * .12 ? 4 : 0); }, Math.abs(w) * .6 + Math.abs(r - 1.4) + (f < .62 ? 6 : f < .85 ? 1 : 0) + masque(x, z, ux, uz, D)); };
    const choix = [0, .25, -.25, .5, -.5, .75, -.75, 1, -1].flatMap(w => [1.2, 1.4, 1.7, 2.1].map(r => [w, r])).sort((a, b) => cout(a) - cout(b))[0], [w, r] = choix;
    // aucune bonne place autour du feu : on le voit de la sienne, comme on le voit quand il se tourne vers nous
    const m = j.bouche(moi), D0 = Math.hypot(t[0] - m[0], t[2] - m[2]), ux = (t[0] - m[0]) / D0, uz = (t[2] - m[2]) / D0; if (cout(choix) > 1.2 && masque(m[0], m[2], ux, uz, D0, moi) < cout(choix) - .4) { const q = [m[0] - ux * .12, m[1] + .06 - j.haut(m[0], m[2]), m[2] - uz * .12], s = (D0 + .12) * .24, L = [t[0] + uz * s, t[1] - .045, t[2] - ux * s]; this.oeil = 1; return u => [[...q, ...L], [q[0] + ux * .08, q[1], q[2] + uz * .08, ...L], u, Math.max(17, Math.min(52, 2 * Math.atan(.43 / D0) * 57.3))]; }
    this.oeil = 0; const A = place(w, r + .12), B = place(w, r - .05), y = t[1] + .10 - j.haut(...A), D = Math.hypot(t[0] - A[0], t[2] - A[1]), s = r * .15, X_ = t[0] + (t[2] - A[1]) / D * s, Z_ = t[2] - (t[0] - A[0]) / D * s;
    return u => [[A[0], y, A[1], X_, t[1] + .035, Z_], [B[0], y, B[1], X_, t[1] + .035, Z_], u, 32];
  }
  /** Assis, on voit de près celui qui demande, le temps de répondre ; puis celui à qui la réponse a parlé. */
  pres() {
    const j = this.j, D = j.dit_; if (D === this.dq) return; this.dq = D; if (!D || !this.si.assis || this.si.e !== 'la') return; const q = Ve.Q0.includes(D.s) || D.s === Ve.Q1, c = (q || Ve.REPLIQUES.has(D.s)) && j.qui(D.q); if (!c || c.ou || c.h.joueur || !c.h.g.visible) return;
    for (const o of Object.values(j.C)) if (o.geste === 'table') o.h.g.visible = true; j.c.h.g.visible = true; // ceux que la caméra du joueur effaçait devant elle
    j.filme(q ? Ve.TEMPS + 6 : D.r + D.lit + .5, this.plan(c), true); this.film = j.film; j.c.h.g.visible = !this.oeil;
  }
  /** On a répondu : l'image s'élargit. */
  large() { if (this.film && this.j.film === this.film) this.j.film = null; this.film = null; this.revient(); }
  /** L'image était prise à la place du joueur : il réapparaît avec elle. */
  revient() { if (!this.oeil) return; this.oeil = 0; this.j.c.h.g.visible = true; }
  pas(dt) {
    this.si.pas(dt); const j = this.j, H = this.h.Hs, on = j.G.ph === 'soir'; if (this.t && ((this.t += dt) > Ve.AIR || !on)) { this.t = 0; try { this.s?.stop(); } catch { /* déjà fini */ } }
    const Q = !on ? -1 : H.q0 === 1 && H.v.s?.[this.h.moi] == null ? 0 : H.qu === 1 && H.v.r[this.h.moi] == null ? 1 : -1, m = this.h.maison(); // Paulo d'abord : ce qu'on faisait ; puis Marcel : qui on a laissé
    if (Q >= 0 && !this.ch) { this.ch = new Choix((Q ? Ve.REPONSES : Ve.AVANT)[m], Ve.TEMPS, v => j.envoie(Q ? { a:'laisse', v } : { a:'laisse', q:0, v, m }), Q ? 'Marcel' : 'Paulo', Q ? Ve.Q1 : Ve.Q0[+!!j.autre()]); this.ch.q = Q; } if (this.ch && (!on || (this.ch.q ? H.qu : H.q0) === 2)) { this.ch.fin(); this.ch = null; this.large(); } this.ch?.pas(dt); if (!this.t && this.o) this.o.visible = false;
    if (this.oeil && j.film !== this.film) this.revient(); if (on) this.pres(); this.semelles(on); if (this.film && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => j.key[k])) this.large(); // on veut se lever : on n'est pas retenu
   
    const M = this.ch?.q ? j.C.Marcel : j.C.Susz; this.regarde('tm', on && !!this.ch && !this.ch.clos, M.x, M.z, dt); // il pose sa question : on se tourne vers lui
    this.regarde('ts', on && !!H.as && !H.nl && !this.si.e, FEU.x, FEU.z, dt); // la soupe est servie : ils sont là, autour du feu
    this.baptiste(on, dt);
    this.regarde('tv', on && !!H.vo && !j.G.choix, FEU.x, FEU.z, dt); // on va voter : le feu et les deux choix sont devant soi
  }
  /** Baptiste : à la marmite ; à la table le temps du fusil, de l'autre côté, d'où il voit faire ; en retrait pendant qu'on vote. */
  baptiste(on, dt) {
    const j = this.j, H = this.h.Hs, B = j.C.Robert; if (!on || B.h.joueur) { this.tb = this.bt = 0; return; }
    if (H.vo) { j.marche(B, RECUL, dt, Math.atan2(FEU.x - RECUL[0], FEU.z - RECUL[1])); return; }
    if (H.nl && !H.netPasse && (H.net < 3 || (this.tb = (this.tb || 0) + dt) < 4.5)) { this.bt = 1; if (j.seLeve(B, dt)) return; B.geste = null; j.marche(B, FACE, dt, Math.atan2(LEBEL[0] - FACE[0], LEBEL[1] - FACE[1])); }
    else if (this.bt && j.seRassied(B, this.h.jr.assis.Robert, dt)) this.bt = 0;
  }
  /** Les souliers qu'on lui a donnés, posés à ses pieds jusqu'au matin. */
  semelles(on) {
    const j = this.j, H = this.h.Hs, la = on && !!H.offre && H.offre !== 2; if (!la) { if (this.so) this.so.visible = false; return; } if (!this.so) { this.so = K.objet(j.S, 'souliers'); j.S.sc.add(this.so); }
    const M = j.C.Marcel, s = Math.sin(M.ry), c = Math.cos(M.ry), x = M.x + s * .34 + c * .27, z = M.z + c * .34 - s * .27; this.so.visible = M.h.g.visible; this.so.position.set(x, j.haut(x, z) + .045, z); this.so.rotation.y = M.ry + .5;
  }
  /** Le regard se tourne de lui-même vers (x, z), une seconde et demie, si ce n'est pas déjà devant soi. t : le nom de son compteur. */
  regarde(t, on, x, z, dt) { const j = this.j; if (!on) { this[t] = 0; return; } if ((this[t] = (this[t] || 0) + dt) >= 1.5) return; const e = Math.atan2(x - j.c.x, z - j.c.z) + Math.asin(Math.min(.6, (j.ce || 0) / Math.max(.5, Math.hypot(x - j.c.x, z - j.c.z)))) - j.cy /* à côté du joueur, pas derrière lui */, d = Math.atan2(Math.sin(e), Math.cos(e)); if (this[t] > dt * 1.5 || Math.abs(d) > .5) j.cy += d * (1 - Math.exp(-dt * 4.5)); else this[t] = 9; }
  /** L'harmonica : un peigne de bois entre deux capots de métal, entre les mains de Paulo. l : ses lèvres, à cette image. */
  instrument(l) {
    const j = this.j, S = j.S, c = j.C.Susz;
    const o = this.o ||= (() => { const vrai = S.harmonica?.(); if (vrai) { S.sc.add(vrai); return vrai; } const g = new THREE.Group(), b = (h, y, m, p = .026, l = .100) => { const q = forme(S, new THREE.BoxGeometry(l, h, p), m); q.position.y = y; g.add(q); }; b(.008, 0, 'manche'); b(.006, .007, 'acier', .024, .096); b(.006, -.007, 'acier', .024, .096); S.sc.add(g); return g; })();
    o.visible = c.h.g.visible && (c.bw || 0) > .5; o.position.copy(l); X.copy(c.dir(1, 0, 0)); Z.copy(c.dir(0, -.18, 1)).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.position.addScaledVector(Z, .012); c.tenus?.push(o);
  }
}
