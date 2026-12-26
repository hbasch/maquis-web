// La pellicule de Paulo : sa boîte à cigarettes, au fond de l'abri, qu'on peut glisser dans sa poche avant de partir. Rien n'y oblige, aucun repère n'y mène :
// la page de juillet la montre (jeu/pages.js), Paulo la réclame en partant (jeu/histoire.js). Ce qu'on y gagne se voit tout à la fin (jeu/photo.js). Sa forme et d'où vient l'idée : reel/boite.js.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PRISE = .40, POCHE = .885; // la main la prend (corps.js, TRAIT) ; la poche la cache
// du point de vue de celui qui la tient (gauche, haut, devant), à trois moments : sur la planchette, devant les yeux, dans la poche. Où est la paume, dans le repère de la boîte ; vers où vont les doigts et le pouce ; comme la main se ferme
const PAUME = [V(.006, .046, .012), V(.074, -.006, .012), V(-.080, .012, 0)], DOIGTS = [V(.05, -.42, .90), V(.55, -.06, .83), V(.04, -1, .06)], POUCE = [V(1, .05, 0), V(0, .62, -.78), V(.10, 0, 1)], FERME = [[.50, .60, .60], [.80, .90, .70], [.60, .70, .60]];

export class Pellicule {
  constructor(hv) { this.j = hv.j; this.b = hv.j.S.boite; }
  /** Sur sa planchette, en novembre, tant que personne ne l'a prise. */
  get la() { return !!this.b?.g.visible && !this.j.G.h?.film; }
  /** Les mains (corps.js, comme pour un objet rangé dans la musette) : la droite la prend, la gauche passe dessous le temps de la reconnaître, puis elle descend dans la poche. */
  geste(c) {
    const b = this.b; if (!b || c.geste !== 'boite') return null; const f = c.f, d = (x, y, z) => c.dir(x, y, z), base = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    const vient = lis(.41, .56, f), va = lis(.69, .82, f), entre = lis(.81, .89, f), A = b.repos.p, B = c.loc(.015, 1.165, .335), D = c.loc(-.180, .955, .075), E = c.loc(-.140, .81, .050), M = c.loc(-.29, 1.08, .27);
    const C = A.clone().lerp(B, vient); C.y += .05 * Math.sin(Math.PI * vient); C.multiplyScalar((1 - va) ** 2).addScaledVector(M, 2 * va * (1 - va)).addScaledVector(D, va * va).lerp(E, entre);
    const T = b.repos.q.clone().slerp(base(d(-1, 0, 0), d(0, .62, -.78).normalize()), vient).slerp(base(d(0, -1, 0), d(-1, 0, 0)), va), m = l => l[0].clone().lerp(l[1], vient).lerp(l[2], va), w = l => { const q = m(l); return d(q.x, q.y, q.z).normalize(); };
    this.tenue = { f, C, T }; return { H:m(PAUME).applyQuaternion(T).add(C), doigts:w(DOIGTS), axe:w(POUCE), ferme:FERME[0].map((v, i) => v + (FERME[1][i] - v) * vient + (FERME[2][i] - FERME[1][i]) * va), S:c.loc(.078, 1.130, .345),
      r:lis(.05, .33, f) * (1 - lis(.90, .99, f)), l:lis(.45, .57, f) * (1 - lis(.66, .77, f)), vise:C.clone().lerp(c.loc(0, 1.5, 2.4), lis(.70, .82, f)) };
  }
  /** Après les corps : la boîte dans la main, à sa place, ou plus nulle part. */
  pas() {
    const b = this.b; if (!b) return; const e = this.tenue; this.tenue = null; const main = !!e && e.f >= PRISE && e.f < POCHE; b.o.visible = main || this.la && !(e && e.f >= POCHE);
    if (b.o.visible) { b.o.position.copy(main ? e.C : b.repos.p); b.o.quaternion.copy(main ? e.T : b.repos.q); }
  }
}
