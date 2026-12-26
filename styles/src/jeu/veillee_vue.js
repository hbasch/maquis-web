// La veillée, à l'écran : Paulo joue de l'harmonica, et chacun répond à Marcel s'il veut. Les règles sont dans veillee.js (l'hôte).
import * as THREE from 'three';
import * as Ve from './veillee.js';
import { forme } from './forme.js';
import { Choix } from './choix.js';
import { FEU, SIEGES } from './lieux.js';
import { Siege } from './siege.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();

const POELE = [4.8, -1.4], RECUL = [2.12, .52]; // Baptiste a posé sa question : il lâche la marmite et se retire là, entre le seau et la bûche. La place est libre devant le feu

export class VeilleeVue {
  constructor(h) { this.h = h; this.j = h.j; this.t = 0; this.si = new Siege(h.j); }
  joue() { const j = this.j; this.t = .001; this.s = j.son.harmonica?.(j.bouche(j.C.Susz)); }
  /** Les deux mains autour de l'instrument, aux lèvres. */
  bout(q) { if (!this.t || q !== this.j.C.Susz) return null; const P = q.levres(); P.vent = this.tient ||= l => this.instrument(l); P.penche = .10; return P; }
  /** Ce qu'un joueur a répondu : chacun le lit. */
  reponse(m) { if (!m.tu) this.h.replique(m.id, Ve.REPONSES[this.maison(m.id)][m.v]); if (m.id === this.h.moi) this.ch?.fin(); }
  maison(id) { const m = this.h.maison(); return id === this.h.moi ? m : 1 - m; }
  touche(code) { return !!this.ch && this.ch.touche(code); }
  but() {
    const H = this.h.Hs; if (this.j.G.choix || H.vo) return undefined; if (this.ch && !this.ch.clos) return { t:'Réponds à Marcel', s:'Si tu veux. On peut aussi se taire.' };
    if (this.j.tph <= 9) return null; const i = this.h.ordre(), l = H.as && !this.si.e ? [{ x:SIEGES[i][0], z:SIEGES[i][1], n:'Ta place', h:.62, e:'' }] : [];
    if (l.length && !H.nl) return { t:'Assieds-toi avec eux', s:'Il reste un rondin, près de Marcel. Ta gamelle est servie.', l };
    return { t:'Autour du feu', s:H.v?.a ? 'Paulo joue. On écoute.' : this.si.assis && !H.nl ? 'On mange, on parle. Clic gauche : une cuillerée.' : 'On parle. Pour le feu, on décidera après.', l };
  }
  /** S'asseoir avec eux, dès que la soupe est servie. */
  cibles(add, main) { const H = this.h.Hs, s = SIEGES[this.h.ordre()]; if (H.as && !this.si.e && !main.length && !this.j.G.choix) add(s, this.h.ordre() ? 2.3 : 1.7, 'T’asseoir près du feu', () => this.si.va(), H.vo || H.nl && H.net < 3 && !H.netPasse ? 1 : 0); }
  /** On vote avec les mains : prendre la bûche ou le seau, puis le porter au feu (les règles sont dans veillee.js). */
  vote(add, main) {
    const j = this.j, G = j.G, H = this.h.Hs, si = this.si, mien = main.find(o => o.vote), lui = j.autre(), L_ = lui && j.C[j.lui]; if (si.frais || si.e || main.some(o => !o.vote)) return;
    for (const [v, nom, but] of [['feu', 'la bûche', 'garder le feu'], ['eau', 'le seau', 'éteindre le feu']]) { const o = G.o.find(o => o.vote === v); if (!o || G.votes[this.h.moi] === v) continue;
      if (o.e === 'sol') add([o.x, o.z], 1.6, `Prendre ${mien ? 'plutôt ' : ''}${nom} : ${but}`, () => { if (v === 'feu') { j.fais('prend', [o.x, o.z], .40, { a:'choisit', v }); return; } j.rec.vers = { x:o.x, z:o.z, y:.46 }; j.fais('ramasse', [o.x, o.z], .46, { a:'choisit', v }, null, null, 1.5); }, mien ? 1.3 : 0);
      else if (o.p === lui?.id && L_) add([L_.x, L_.z], 2.6, `D’accord avec ${lui.name} : ${but}`, () => j.envoie({ a:'choisit', v })); }
    if (mien && H.va) add([FEU.x, FEU.z], 2.5, mien.k === 'd' ? 'Mettre la bûche au feu' : 'Vider le seau sur le feu', () => { const F = [FEU.x, FEU.z], d = mien.k === 'd' ? 1.12 : 1.34, ou = j.autour(F, d); if (mien.k === 'd') j.v2.vers = [FEU.x - .10, FEU.z + .20, .24]; j.fais(mien.k === 'd' ? 'range' : 'verse', ou || F, ou ? 0 : d, { a:'vote' }, null, F); }, -.4);
  }
  /** Ce qu'il y a à savoir pendant le vote. f : ce que donnerait le feu gardé (guide.js). */
  butVote(f) {
    const j = this.j, G = j.G, H = this.h.Hs, id = this.h.moi, a = j.autre(), v = G.votes[id], w = a && G.votes[a.id], o = n => G.o.find(o => o.vote === n), L_ = a && j.C[j.lui], ou = n => o(n)?.e === 'sol' ? [o(n).x, o(n).z] : o(n)?.p === a?.id && L_ ? [L_.x, L_.z] : n === 'feu' ? FEU.buche : FEU.seau, B = (n, e = '') => ({ x:ou(n)[0], z:ou(n)[1], n:n === 'feu' ? 'Garder le feu' : 'Éteindre le feu', h:n === 'feu' ? .55 : .75, e }), veut = n => n === 'eau' ? 'éteindre le feu' : 'garder le feu', au = { x:FEU.x, z:FEU.z, n:'Au feu', h:.9, e:'' };
    const fais = G.o.find(o => o.vote && o.p === id), geste = { t:fais?.k === 'd' ? 'Mets la bûche au feu' : 'Vide le seau sur le feu', l:[au, B(v === 'feu' ? 'eau' : 'feu')] };
    if (!v) return { t:!this.si.e ? 'Décide pour la nuit' : a ? 'Lève-toi : c’est à vous de choisir' : 'Lève-toi : c’est à toi de choisir', s:w ? `${a.name} veut ${veut(w)}.` : 'La bûche pour garder le feu, le seau d’eau pour l’éteindre. À l’aube, un avion cherche les fumées.', n:[['Le garder : ' + f], ['L’éteindre : aucune fumée, mais il va geler cette nuit.']], l:[B('feu'), B('eau')] };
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
  debout() { const H = this.h.Hs, L = this.j.G.o.find(o => o.k === 'L'); return H?.vo && !this.j.G.choix || H?.nl && H.net < 3 && !H.netPasse && L?.e !== 'main' && !this.h.compteDeja() ? [0, 'Te lever', () => this.j.quitte()] : null; }
  pas(dt) {
    this.si.pas(dt); const j = this.j, H = this.h.Hs, on = j.G.ph === 'soir'; if (this.t && ((this.t += dt) > Ve.AIR || !on)) { this.t = 0; try { this.s?.stop(); } catch { /* déjà fini */ } }
    if (on && H.qu === 1 && !this.ch && H.v.r[this.h.moi] == null) this.ch = new Choix(Ve.REPONSES[this.h.maison()], Ve.TEMPS, v => j.envoie({ a:'laisse', v }), 'Marcel', 'Et toi, qui est-ce que tu as laissé, en bas ?'); if (this.ch && (!on || H.qu === 2)) { this.ch.fin(); this.ch = null; } this.ch?.pas(dt); if (!this.t && this.o) this.o.visible = false;
    const M = j.C.Marcel; this.regarde('tm', on && !!this.ch && !this.ch.clos, M.x, M.z, dt); // il pose sa question : on se tourne vers lui
    this.regarde('ts', on && !!H.as && !H.nl && !this.si.e, FEU.x, FEU.z, dt); // la soupe est servie : ils sont là, autour du feu
    { const B = j.C.Robert; if (on && H.vo && !B.h.joueur) j.marche(B, RECUL, dt, Math.atan2(FEU.x - RECUL[0], FEU.z - RECUL[1])); }
    this.regarde('tv', on && !!H.vo && !j.G.choix, FEU.x, FEU.z, dt); // on va voter : le feu et les deux choix sont devant soi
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
