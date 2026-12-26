// Le papier glissé sous la porte : une page de cahier écrite à la main. On la ramasse, on la lit, on la garde à la main ; puis on ouvre le foyer
// du fourneau et on l'y jette. Le lieu, le jour et le mot sont dans sa tête : plus rien ne reste dans la maison.
import * as THREE from 'three';
import * as K from './cuisine/decor.js';
import { paume, serre } from './corps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = v => Math.max(0, Math.min(1, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const base = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
// la porte du foyer, vue de face sur la façade du fourneau (reel/cuisine.js, fourneau) : son milieu, sa largeur, sa hauteur ; de combien elle s'ouvre
const PORTE = { x:-.31, y:.555, z:.31, l:.215, h:.155 }, BATTANT = 1.9;
const LACHE = .50, FOND = .57; // la main lâche la page (corps.js, TRAIT) ; elle est dans les braises
/** Dans la pièce : l'ouverture du foyer, et où l'on se met pour l'ouvrir, à côté de la mère. */
export const FOYER = [K.PTS.poele[0] + PORTE.z, K.PTS.poele[1] - PORTE.x], PIED = [FOYER[0] + .42, FOYER[1] + .41];
export const DUREE = 4.4; // secondes (corps.js, TRAIT)

let BRAISES, LANGUE; const hasard = i => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
const image = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** Ce qu'on voit par la porte ouverte : un lit de braises, noir sur les bords. */
const braises = () => BRAISES ||= image(96, 72, (c, w, h) => {
  c.fillStyle = '#080403'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const x = 7 + (w - 14) * hasard(i), y = h - 6 - 40 * hasard(i + 60) ** 1.7, r = 4 + 7 * hasard(i + 120), q = hasard(i + 180), d = c.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(255,${110 + 100 * q | 0},${24 + 50 * q | 0},.9)`); d.addColorStop(.55, 'rgba(196,52,10,.55)'); d.addColorStop(1, 'rgba(50,8,0,0)'); c.fillStyle = d; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const o = c.createLinearGradient(0, 0, 0, h); o.addColorStop(0, 'rgba(6,3,2,.95)'); o.addColorStop(.5, 'rgba(6,3,2,.25)'); o.addColorStop(1, 'rgba(6,3,2,0)'); c.fillStyle = o; c.fillRect(0, 0, w, h);
});
/** La page qui flambe : une langue de feu, claire en bas. */
const langue = () => LANGUE ||= image(48, 64, (c, w, h) => { for (let i = 0; i < 4; i++) { const x = w * (.3 + .4 * hasard(i + 9)), r = w * (.30 - .03 * i), y = h - r * .9 - i * 7, d = c.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, i < 2 ? 'rgba(255,240,190,.95)' : 'rgba(255,190,80,.8)'); d.addColorStop(.5, 'rgba(255,140,40,.5)'); d.addColorStop(1, 'rgba(200,50,0,0)'); c.fillStyle = d; c.fillRect(0, 0, w, h); } });
const avec = g => { g.setAttribute('aux', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }; // les matières de la cuisine lisent là l'ombre des recoins

export class Billet {
  /** p : une des deux cuisines (histoire_vue.js) ; O : sa place dans le monde ; p.tract : la page. */
  constructor(j, p, O) {
    Object.assign(this, { j, p, O, o:0, vif:0 }); const F = new THREE.Group(), { x, y, z, l, h } = PORTE, fonte = K.m?.('fonte') || new THREE.MeshStandardMaterial({ color:'#26231f' }), laiton = K.m?.('metal', '#8a6a34', .3) || fonte;
    F.position.set(K.PTS.poele[0], 0, K.PTS.poele[1]); F.rotation.y = Math.PI / 2; p.g.add(F);
    this.trou = new THREE.Mesh(new THREE.PlaneGeometry(l - .035, h - .03), new THREE.MeshBasicMaterial({ map:braises() })); this.trou.position.set(x, y, z + .003);
    this.feu = new THREE.Mesh(new THREE.PlaneGeometry(l - .07, h - .035).translate(0, (h - .035) / 2, 0), new THREE.MeshBasicMaterial({ map:langue(), transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false })); this.feu.position.set(x, y - h / 2 + .018, z + .006);
    const b = this.battant = new THREE.Group(), f = new THREE.Mesh(avec(new THREE.BoxGeometry(l, h, .016)), fonte), t = new THREE.Mesh(avec(new THREE.LatheGeometry([[.004, 0], [.006, .020], [.013, .024], [.013, .036], [.002, .042]].map(q => new THREE.Vector2(...q)), 14).rotateX(Math.PI / 2)), laiton);
    f.position.set(l / 2, 0, .008); t.position.set(l - .027, .005, .016); f.receiveShadow = t.receiveShadow = true; b.add(f, t); b.position.set(x - l / 2, y, z + .008); F.add(this.trou, this.feu, b);
  }
  /** Un point de la façade, dans le monde : le long, en hauteur, devant. */
  sur(x, y, z) { return V(this.O.x + K.PTS.poele[0] + z, y, this.O.z + K.PTS.poele[1] - x); }
  /** Un genou en terre. Ses mains (corps.js, comme pour un objet rangé dans la musette) : la gauche tire le battant ; à la lueur du foyer il relit une dernière fois, la droite tend la page au-dessus des braises et la lâche, la gauche referme. */
  geste(c) {
    const f = c.f, d = (x, y, z) => c.dir(x, y, z).normalize(), { x, y, z, l } = PORTE, o = this.o = lis(.11, .24, f) * (1 - lis(.72, .85, f)), a = BATTANT * o, u = lis(.36, .50, f);
    const bouton = this.sur(x - l / 2 + (l - .027) * Math.cos(a) - .055 * Math.sin(a), y + .01, z + .008 + (l - .027) * Math.sin(a) + .055 * Math.cos(a)), lu = c.loc(-.12, .80, .43), H = lu.clone().lerp(this.sur(x + .01, y + .035, z + .155), u);
    this.q = this.pend(c).slerp(base(c.dir(-1, 0, 0), c.dir(0, .80, .60).normalize()), lis(.02, .14, f)).slerp(base(V(0, 0, -1), V(-1, 0, 0)), u); // de la main qui pend à la page sous ses yeux, puis tendue à plat, un bout vers le feu
    return { H, axe:d(1, -.1, 0).lerp(d(1, .1, 0), u).normalize(), doigts:d(.20, .50, .85).lerp(d(.05, -.18, .98), u).normalize(), ferme:[.50, .60, .55], S:bouton, r:lis(.02, .16, f) * (1 - lis(.60, .78, f)), l:lis(.02, .11, f) * (1 - lis(.26, .36, f)) + lis(.63, .72, f) * (1 - lis(.85, .95, f)), vise:lu.add(V(0, .09, 0)).lerp(this.sur(x, y + .02, z), lis(.34, .46, f)) };
  }
  /** La page qui pend entre les doigts, le long du corps. */
  pend(c) { return base(c.dir(-.25, 0, 1).normalize(), c.dir(0, 1, 0)); }
  /** Vu du coin du fourneau, par-dessus la cafetière : son visage à lui, que le feu éclaire d'en bas, et elle debout au-dessus. */
  plan(k) { const { x, z } = this.O, P = (...q) => [x + q[0], q[1], z + q[2]]; return [[...P(-2.92, 1.30, -1.68), ...P(-2.17, .87, -.86)], [...P(-2.86, 1.25, -1.62), ...P(-2.17, .92, -.86)], k, 46]; }
  /** Après les corps. la : le papier est passé sous la porte ; lu : ce que ce joueur en a fait (2, lu ; 4, brûlé) ; c : son homme. */
  pas(dt, la, lu, c) {
    const j = this.j, p = this.p.tract, on = c?.geste === 'poele', f = on ? c.f : 0, s = j.son; if (!on) this.o = 0; const a = this.a || 0, dit = (t, g) => on && a < t && f >= t && g(this.sur(PORTE.x, PORTE.y, PORTE.z).toArray());
    if (on && c === j.c && !this.on) j.filme(DUREE * (j.trait?.duree || 1) - .1, k => this.plan(k), true); dit(.13, q => s.fonte?.(q)); dit(FOND - .02, q => s.flambe?.(q)); dit(.83, q => s.fonte?.(q, 1)); this.on = on; this.a = f;
    this.vif = on ? lis(FOND - .03, FOND + .03, f) * (1 - lis(.70, .84, f)) : 0; const v = this.vif, bat = .5 + .5 * Math.sin(j.t * 17 + 2 * Math.sin(j.t * 7)), L = this.p.g.children.find(o => o.userData.p?.isLight)?.userData.p;
    this.battant.rotation.y = -BATTANT * this.o; this.trou.material.color.setScalar(1.7 + .3 * Math.sin(j.t * 5) + 3 * v); this.feu.material.opacity = v; this.feu.scale.set(1, .75 + .35 * bat, 1); if (L) L.intensity += this.o * (3 + (8 + 3 * bat) * v); // la lueur du fourneau, que la mère règle juste avant (reel/cuisine.js, maj)
    // la page : sous la porte, puis au bout de sa main
    if (!la) { this.t = 0; p.visible = false; return; } this.t = (this.t ?? 9) + dt;
    if (on ? f < FOND : lu & 2 && !(lu & 4) && (!c.geste || c.geste === 'ramasse')) {
      p.visible = true; if (!on) serre(c.h, 'R', .60, .70, .55); const H = paume(c.h, 'R'), q = on ? this.q : this.pend(c); if (!q) return;
      p.quaternion.copy(q); p.position.copy(H).add(V(0, on ? -.085 + .17 * lis(.02, .14, f) : -.085, .004).applyQuaternion(q)).sub(this.O); if (on) p.position.x -= .20 * lis(LACHE - .02, FOND, f); return;
    }
    p.visible = !(lu & 2); if (!p.visible) return; const q = 1 - (1 - cl(this.t / .75)) ** 2, [X, Z] = K.PTS.tract; p.rotation.set(-Math.PI / 2, 0, .30 - .12 * q); p.position.set(X - .05 + .05 * q, .012, Z + .45 * (1 - q));
  }
}
