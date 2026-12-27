// La lampe torche de la réception : au bruit du moteur, celui qui signale la lève et fait la lettre du terrain, trait et point. Les équipes de la Drôme
// n'avaient rien d'autre, au début, qu'une lampe de poche pour se faire reconnaître. Les règles sont dans histoire.js (l'hôte) ; ici, on la voit.
import * as THREE from 'three';
import { forme } from './forme.js';
import { main, serre, paume } from './corps.js';
import { LETTRE } from './histoire.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), VERRE = .098, LONG = 3.4, q1 = new THREE.Quaternion();
const DON = .85, TRAIT = 320, FAUTE = 1.3; // le temps de passer d'une main à l'autre ; en millisecondes, au-delà c'est un trait ; en secondes, le temps de voir qu'on s'est trompé
const lis = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export class Lampe {
  constructor(h) { this.h = h; this.j = h.j; this.w = this.td = 0; this.s = 1; this.on = false; this.dn = null; }
  /** Un tube de métal, une tête plus large, son verre ; et le faisceau dans l'air froid. Faite sur le noir de la nuit. */
  faire() {
    if (this.g) return this.g; const S = this.j.S, g = this.g = new THREE.Group(), tube = (a, b, l, y, m) => { const q = forme(S, new THREE.CylinderGeometry(b, a, l, 18), m); q.position.y = y; g.add(q); };
    tube(.0185, .0185, .020, -.072, 'fer'); tube(.0170, .0170, .118, -.004, 'acier'); tube(.0170, .0265, .026, .068, 'acier'); tube(.0280, .0280, .017, .0895, 'acier'); const b = forme(S, new THREE.BoxGeometry(.010, .026, .010), 'fer'); b.position.set(0, .034, .018); g.add(b); // le poussoir, sous le pouce
    this.v = new THREE.Mesh(new THREE.CircleGeometry(.0245, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:'#26282a' })); this.v.position.y = VERRE + .001; g.add(this.v);
    this.f = new THREE.Mesh(new THREE.CylinderGeometry(.40, .022, LONG, 26, 1, true).translate(0, LONG / 2, 0), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:2, blending:THREE.AdditiveBlending, uniforms:{ l:{ value:LONG } },
      vertexShader:'uniform float l; varying float y; varying vec3 n, v; void main(){ y=position.y/l; vec4 w=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-w.xyz; gl_Position=projectionMatrix*w; }',
      fragmentShader:'varying float y; varying vec3 n, v; void main(){ float r=abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(vec3(1.,.92,.70)*.042*pow(max(0.,1.-y),2.8)*smoothstep(0.,.85,r)*smoothstep(0.,.015,y),1.); }' })); this.f.position.y = VERRE; this.f.renderOrder = 4; g.add(this.f); // de la neige très fine dans l'air : à peine un trait
    this.l = S.lueur?.('#fff2cc', 0, 11, 1.7); if (this.l) { this.l.position.y = VERRE + 1.1; g.add(this.l); } return g;
  }
  /** Dessinée un instant, minuscule, sur le noir : la carte graphique l'a prête quand on la lève. */
  prete() { this.tp = .9; }
  /** Allumée ou éteinte par ce personnage. */
  allume(on, c) { if (c) this.c = c; if (on !== this.on && this.c) this.h.s.tic?.([this.c.x, this.j.haut(this.c.x, this.c.z) + 1.6, this.c.z]); this.on = on; }
  /** C'est à ce joueur de faire la lettre, et l'avion la cherche encore. */
  get attend() { const G = this.h.G, H = G.h; return G.ph === 'para' && H?.etape === 'moteur' && H.lampe !== 1 && H.tr == null && !H.tard && (!this.j.autre() || this.h.ordre() === 0); }
  /** Le bouton, enfoncé ou relâché à l'heure t. Tenu, c'est un trait ; bref, un point. On compte à l'heure du doigt et à celle du jeu, et l'on garde la plus longue. Vrai si le clic est pour elle. */
  clic(b, t = performance.now()) {
    const la = this.attend; if (b) { if (la && !this.faute) { this.t0 = t; this.tj = 0; this.allume(true, this.j.c); } return la; }
    if (this.t0 == null) return la; const d = Math.max(t - this.t0, this.tj * 1e3); this.t0 = null; this.allume(false); /* l'avion est peut-être déjà là : ce trait-là ne compte plus, elle s'éteint quand même */ if (la) this.j.envoie({ a:'signal', s:d > TRAIT ? '-' : '.' }); return true;
  }
  /** Ce signe n'était pas le bon : trop court pour un trait, ou trop long pour un point. */
  rate(s) { this.faute = s === '-' ? 'Trop long' : 'Trop court'; this.tf = FAUTE; }
  /** Ce que montre la jauge (guide.js) : la lettre, les signes passés, où en est celui qu'on tient (à 1, c'est un trait), la faute qu'on vient de faire. */
  get signe() { return this.attend ? { m:LETTRE.m, n:this.h.G.h.code.length, tenu:this.t0 != null, u:this.t0 == null ? 0 : Math.max(performance.now() - this.t0, this.tj * 1e3) / TRAIT, faute:this.faute } : null; }
  /** Dans la main droite de cet homme : le manche va de l'auriculaire à l'index, dans le sens d. */
  tenue(c, d, s) { const H = c.h, [a, b] = [H.j[14], H.j[15]], e = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), k = V(0, 0, 1); k.addScaledVector(e, -k.dot(e)).normalize().applyQuaternion(H.os[14].getWorldQuaternion(q1)); if (d) s = k.dot(d) < 0 ? -1 : 1; return [paume(H, 'R'), new THREE.Quaternion().setFromUnitVectors(Y, k.multiplyScalar(s)), s]; }
  /** Baptiste la tend, éteinte, à celui qui fera la lettre ; il la prend, et le bras de Baptiste retombe. Vrai tant qu'elle passe de l'un à l'autre. td : le bras de Baptiste, levé ; dn : depuis quand l'autre avance la main. */
  donne(dt, G, Hs) {
    const j = this.j, B = j.C.Robert, c = !j.autre() || this.h.ordre() === 0 ? j.c : j.C[j.lui], d = Math.hypot(B.x - c.x, B.z - c.z); if (G.ph !== 'para' || Hs?.etape !== 'attente' || !Hs.lo) { this.td = 0; this.dn = null; return false; }
    if (!Hs.lp) this.dn = 0; else if (this.dn == null || this.dn >= DON || !this.dn && d > 1.7) { this.dn = DON; this.td = 0; return false; } else this.dn += dt;
    const g = this.faire(), t = this.dn, axe = B.dir(.10, .92, .38).normalize(); if (!g.parent) j.S.sc.add(g); g.scale.setScalar(1); this.td += ((t || d < 2.2 && B.v < .6 ? 1 : 0) - this.td) * (1 - Math.exp(-dt * 7)); const w = lis(this.td) * (1 - lis((t - .52) / .33)), k = lis(t / .42) * (1 - lis((t - .50) / .35)), P = B.loc(-.06, 1.12, .50);
    if (w > .02) { main(B.h, 'R', P, B.dir(-.7, -1, .1), axe, w); serre(B.h, 'R', 1.15, 1.25, .8, Math.max(w, .6)); } const [p, q] = this.tenue(B, axe); if (k > .02) { main(c.h, 'R', p.clone().addScaledVector(axe, -.075), c.dir(-.7, -1, .1), axe, k); c.vise(p, .5 * k); }
    if (t > .30) serre(c.h, 'R', 1.15, 1.25, .8, lis((t - .30) / .14)); const m = lis((t - .42) / .14); if (m) { const [a, b, s] = this.tenue(c, k > .3 && axe, this.s); if (k > .3) this.s = s; p.lerp(a, m); q.slerp(b, m); }
    g.position.copy(p); g.quaternion.copy(q); g.visible = (m > .5 ? c : B).h.g.visible; this.v.material.color.set('#26282a'); this.f.visible = false; if (this.l) this.l.intensity = 0; (m > .5 ? c : B).tenus?.push(g); return true;
  }
  /** À chaque image, une fois les corps en place : le bras se lève quand on s'arrête, et retombe si l'on repart. La lampe ne quitte pas la main. */
  pas(dt) {
    const h = this.h, j = this.j, G = h.G, Hs = G.h, la = G.ph === 'para' && Hs?.etape === 'moteur'; if (this.t0 != null) this.tj += dt; if (this.faute && (this.tf -= dt) < 0) this.faute = null;
    if (this.tp > 0) { const g = this.faire(); this.tp -= dt; if (!g.parent) j.S.sc.add(g); g.visible = this.f.visible = true; g.scale.setScalar(.001); g.position.set(j.c.x, j.haut(j.c.x, j.c.z) + 1, j.c.z); return; }
    if (this.donne(dt, G, Hs)) return; const prise = G.ph === 'para' && Hs?.etape === 'attente' && !!Hs.lp; /* il l'a en main, éteinte, en attendant le moteur */
    if (!la && !prise && this.w < .02) { if (this.g) this.g.visible = false; this.c = null; this.on = false; return; }
    const g = this.faire(), c = this.c ||= !j.autre() || h.ordre() === 0 ? j.c : j.C[j.lui], H = c.h; if (!g.parent) j.S.sc.add(g); g.scale.setScalar(1); if (!la) this.on = false;
    const leve = la && !c.geste && (this.on || Hs.lampe !== 1 && c.v < .5 || h.hal.salue); this.w += ((leve ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (leve ? 7 : 4.5)));
    const w = lis(this.w), D = c.dir(-.06, .60, .80).normalize(), tient = !c.geste && (this.w > .02 || Hs.lampe !== 1); g.visible = tient && H.g.visible; if (!tient) return;
    if (w > .02) { c.vise(c.loc(0, 4.2, 4.6), .5 * w); main(H, 'R', c.loc(-.32, 1.57, .33), c.dir(-.55, -1, .15), D, w); } serre(H, 'R', 1.20, 1.30, .85, Math.max(w, .8));
    const [p, q, s] = this.tenue(c, w > .5 && D, this.s); this.s = s; g.position.copy(p); g.quaternion.copy(q); this.v.material.color.set(this.on ? '#fff6d8' : '#26282a').multiplyScalar(this.on ? 4 : 1); this.f.visible = this.on; if (this.l) this.l.intensity = this.on ? 4 : 0; c.tenus?.push(g);
  }
}
