// La veillée, à l'écran : Paulo joue de l'harmonica, et chacun répond à Marcel s'il veut. Les règles sont dans veillee.js (l'hôte).
import * as THREE from 'three';
import * as Ve from './veillee.js';
import { forme } from './forme.js';
import { Choix } from './choix.js';
import { FEU, SIEGES } from './lieux.js';
import { Siege } from './siege.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();

export class VeilleeVue {
  constructor(h) { this.h = h; this.j = h.j; this.t = 0; this.si = new Siege(h.j); }
  joue() { const j = this.j; this.t = .001; this.s = j.son.harmonica?.(j.bouche(j.C.Susz)); }
  /** Les deux mains autour de l'instrument, aux lèvres. */
  bout(q) { if (!this.t || q !== this.j.C.Susz) return null; const P = q.levres(); P.vent = this.tient ||= l => this.instrument(l); P.penche = .10; return P; }
  /** Ce qu'un joueur a répondu : chacun le lit. */
  reponse(m) { if (!m.tu) this.h.replique(m.id, Ve.REPONSES[this.role(m.id)][m.v]); if (m.id === this.h.moi) this.ch?.fin(); }
  role(id) { return id === this.h.moi ? this.h.ordre() : 1 - this.h.ordre(); }
  touche(code) { return !!this.ch && this.ch.touche(code); }
  but() {
    const H = this.h.Hs; if (this.j.G.choix || H.vo) return undefined; if (this.ch && !this.ch.clos) return { t:'Réponds à Marcel', s:'Si tu veux. On peut aussi se taire.' };
    if (this.j.tph <= 9) return null; const i = this.h.ordre(), l = H.as && !this.si.e ? [{ x:SIEGES[i][0], z:SIEGES[i][1], n:'Ta place', h:.62, e:'' }] : [];
    if (l.length && !H.nl) return { t:'Assieds-toi avec eux', s:'Il reste un rondin, près de Marcel. Ta gamelle est servie.', l };
    return { t:'Autour du feu', s:H.v?.a ? 'Paulo joue. On écoute.' : this.si.assis && !H.nl ? 'On mange, on parle. Clic gauche : une cuillerée.' : 'On parle. Pour le feu, on décidera après.', l };
  }
  /** S'asseoir avec eux, dès que la soupe est servie. */
  cibles(add, main) { const H = this.h.Hs, s = SIEGES[this.h.ordre()]; if (H.as && !this.si.e && !main.length && !this.j.G.choix) add(s, this.h.ordre() ? 2.3 : 1.7, 'T’asseoir près du feu', () => this.si.va(), H.vo || H.nl && H.net < 3 && !H.netPasse ? 1 : 0); }
  /** Assis, quand il faut se lever : le fusil à nettoyer, le vote. */
  debout() { const H = this.h.Hs, L = this.j.G.o.find(o => o.k === 'L'); return H?.vo && !this.j.G.choix || H?.nl && H.net < 3 && !H.netPasse && L?.e !== 'main' && !this.h.compteDeja() ? [0, 'Te lever', () => this.j.quitte()] : null; }
  pas(dt) {
    this.si.pas(dt); const j = this.j, H = this.h.Hs, on = j.G.ph === 'soir'; if (this.t && ((this.t += dt) > Ve.AIR || !on)) { this.t = 0; try { this.s?.stop(); } catch { /* déjà fini */ } }
    if (on && H.qu === 1 && !this.ch && H.v.r[this.h.moi] == null) this.ch = new Choix(Ve.REPONSES[this.h.ordre()], Ve.TEMPS, v => j.envoie({ a:'laisse', v }), 'Marcel', 'Et toi, qui est-ce que tu as laissé, en bas ?'); if (this.ch && (!on || H.qu === 2)) { this.ch.fin(); this.ch = null; } this.ch?.pas(dt); if (!this.t && this.o) this.o.visible = false;
    const M = j.C.Marcel; this.regarde('tm', on && !!this.ch && !this.ch.clos, M.x, M.z, dt); // il pose sa question : on se tourne vers lui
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
