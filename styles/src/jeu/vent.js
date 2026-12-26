// Le vent dans les sapins, comme dans la version Unreal (UMaquisSon) : il monte et retombe sur vingt à quarante secondes, jamais plat.
// Au plus haut, une rafale passe dans les cimes : la toile de l'abri se gonfle, et parfois une branche chargée lâche sa neige.
// Chacun a le sien : rien de tout cela ne compte dans les règles, rien ne passe par le réseau.
const cl = x => Math.min(1, Math.max(0, x)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, alea = (a, b) => a + Math.random() * (b - a);
const g = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
/** Un bruit lisse à une dimension, de -1 à 1 : une montée ou une descente par unité. */
const onde = x => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return 2 * (g(i) * f * (1 - u) + g(i + 1) * (f - 1) * u); };
const FORT = .66; // au-dessus, une rafale peut partir

export class Vent {
  constructor(j) { this.j = j; this.t = Math.random() * 4000; this.n = .5; this.fort = 0; this.r = 9; this.raf = alea(8, 18); this.bra = alea(30, 70); this.chute = null; }
  /** Ce que la rafale ajoute à ce qu'on voit bouger : elle monte en deux secondes et retombe en trois, comme on l'entend. */
  get rafale() { return lis(0, 2.2, this.r) * (1 - lis(2.7, 5.6, this.r)); }
  /** k : sa force, selon l'heure et l'endroit ; calme : la forêt se tait ; abri : on est sous un toit ; neige : les branches en portent. */
  pas(dt, { k, calme, abri, neige }) {
    const c = this.j.c, y = this.j.haut(c.x, c.z); this.t += dt; this.n = cl(.5 + .9 * onde(this.t * .035)); this.r += dt; this.raf -= dt; this.bra -= dt; this.tombe(dt);
    this.fort = k * (calme ? .04 : .3 * (.55 + .75 * this.n)) * (abri ? .5 : 1); if (calme || !k) return;
    if (this.raf < 0 && this.n > FORT) { const a = Math.random() * 6.283; this.raf = alea(14, 30); this.r = 0; this.j.son.rafale([c.x + Math.cos(a) * 6, y + 12, c.z + Math.sin(a) * 6], (abri ? .4 : .8) * Math.min(1, k), abri ? 1600 : 12000); if (Math.random() < .45) this.bra = Math.min(this.bra, alea(1.2, 2.8)); }
    if (this.bra < 0) { this.bra = alea(45, 120); if (neige) this.lache(); }
  }
  /** Une branche lâche sa neige : de préférence sur un sapin qu'on a devant soi. */
  lache() {
    const j = this.j, c = j.c, d = j.cam.getWorldDirection(j.cam.position.clone()), l = (j.S.recolte?.sapins || []).map(q => { const x = q.x - c.x, z = q.z - c.z, m = Math.hypot(x, z); return { q, m, vu:(x * d.x + z * d.z) / (m * Math.hypot(d.x, d.z) || 1) }; }).filter(o => o.m > 4.5 && o.m < 16 && o.q.r > .7).sort((a, b) => a.m - b.m), devant = l.filter(o => o.vu > .82).slice(0, 3), s = (devant.length ? devant : l)[Math.random() * (devant.length || l.length) | 0]; if (!s) return;
    const a = Math.atan2(c.x - s.q.x, c.z - s.q.z) + (Math.random() - .5) * 1.6, x = s.q.x + Math.sin(a) * s.q.r * .85, z = s.q.z + Math.cos(a) * s.q.r * .85; /* de notre côté : derrière l'arbre, on ne verrait rien */ this.chute = { t:0, n:0, x, y:j.haut(x, z), z, h:Math.min(3.1, 1.2 + 1.1 * s.q.r) }; /* h : d'où elle glisse, selon la taille de l'arbre */ j.son.tombe([x, this.chute.y + 1, z]);
  }
  tombe(dt) { const q = this.chute, G = this.j.S.recolte?.grains; if (!q || !G) return; q.t += dt; const k = 1 - q.t / 1.3; if (k <= 0) { this.chute = null; return; } const n = (q.n += dt * 90 * k) | 0; q.n -= n; if (n) G.coulee([q.x, q.y + q.h * (1 - .3 * Math.random()), q.z], n); }
}
