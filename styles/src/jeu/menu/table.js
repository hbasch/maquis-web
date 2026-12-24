// Le menu principal, comme dans la version Unreal : une table de bois sous une lanterne, une pile de tirages
// d'archives que la main feuillette, des tracts qui traînent. Une scène à part, sur sa propre toile, derrière le menu.
// Les photos viennent de '#photos' : domaine public par défaut, la sélection du Vercors seulement dans une page privée.
import * as THREE from 'three';
import PHOTOS, { PRIVE } from '#photos';

const PILE = new THREE.Vector3(.43, 0, -.075), VUES = new THREE.Vector3(.27, 0, -.24), EP = .0011, PERIODE = 7, GESTE = 1.1;
const $ = id => document.getElementById(id), alea = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);

/** Le plateau : des planches et leur fil, dessinés une fois. */
function bois() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#3e2a1a'; x.fillRect(0, 0, 2048, 1024);
  const planches = [0, 230, 470, 700, 860, 1024];
  for (let p = 0; p < planches.length - 1; p++) {
    const y0 = planches[p], y1 = planches[p + 1], t = alea();
    x.fillStyle = `hsl(${22 + t * 8},${24 + t * 8}%,${17 + t * 6}%)`; x.fillRect(0, y0, 2048, y1 - y0);
    for (let k = 0; k < 140; k++) { // le fil du bois
      const yy = y0 + alea() * (y1 - y0), a = 2 + alea() * 9, f = .002 + alea() * .004, ph = alea() * 7;
      x.strokeStyle = `rgba(${alea() < .5 ? '30,16,6' : '120,80,45'},${.08 + alea() * .16})`; x.lineWidth = .6 + alea() * 2.2; x.beginPath();
      for (let xx = 0; xx <= 2048; xx += 16) x.lineTo(xx, yy + Math.sin(xx * f + ph) * a); x.stroke();
    }
    for (let k = 0; k < 2; k++) { const nx = alea() * 2048, ny = y0 + (y1 - y0) * (.3 + alea() * .4), r = 8 + alea() * 14; const g = x.createRadialGradient(nx, ny, 1, nx, ny, r * 2.6); g.addColorStop(0, 'rgba(25,12,4,.85)'); g.addColorStop(.4, 'rgba(45,24,10,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(nx, ny, r * 2.6, r, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(10,5,2,.85)'; x.fillRect(0, y1 - 3, 2048, 4); // le joint entre deux planches
  }
  for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(230,200,160,${.03 + alea() * .05})`; x.lineWidth = .5; x.beginPath(); const a = alea() * 2048, b = alea() * 1024; x.moveTo(a, b); x.lineTo(a + (alea() - .5) * 220, b + (alea() - .5) * 30); x.stroke(); } // rayures d'usage
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Un tirage : la photo virée au sépia dans sa marge crème, le bord dentelé des tirages d'époque. */
function tirage(img, tract) {
  const W = 1024, r = img.height / img.width, H = Math.round(W * Math.min(1.45, Math.max(.6, r))), m = tract ? 0 : W * .07, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.beginPath(); if (tract) x.rect(0, 0, W, H); else { const d = 9, z = (ax, ay, bx, by) => { const n = Math.round(Math.hypot(bx - ax, by - ay) / (d * 2)); for (let i = 0; i <= n; i++) { const u = i / n, o = i % 2 ? 0 : d; x.lineTo(ax + (bx - ax) * u + (ay === by ? 0 : (ax < W / 2 ? o : -o)), ay + (by - ay) * u + (ax === bx ? 0 : (ay < H / 2 ? o : -o))); } }; x.moveTo(d, d); z(d, d, W - d, d); z(W - d, d, W - d, H - d); z(W - d, H - d, d, H - d); z(d, H - d, d, d); }
  x.closePath(); x.fillStyle = tract ? '#d9cdb3' : '#ece2cb'; x.fill(); x.save(); x.clip();
  const iw = W - 2 * m, ih = H - 2 * m, s = Math.max(iw / img.width, ih / img.height);
  x.save(); x.beginPath(); x.rect(m, m, iw, ih); x.clip(); x.filter = tract ? 'sepia(.35) contrast(1.02)' : 'grayscale(1) sepia(.55) contrast(1.12) brightness(.93)';
  x.drawImage(img, m + (iw - img.width * s) / 2, m + (ih - img.height * s) / 2, img.width * s, img.height * s); x.restore();
  const g = x.createRadialGradient(W / 2, H / 2, W * .2, W / 2, H / 2, W * .8); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(90,60,20,.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H); // l'âge du papier
  x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, r:H / W };
}

function lanterne() {
  const g = new THREE.Group(), fer = new THREE.MeshStandardMaterial({ color:'#26211c', roughness:.55, metalness:.7 });
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(.06, .065, .025, 20), fer); pied.position.y = .012;
  const verre = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .12, 20, 1, true), new THREE.MeshStandardMaterial({ color:'#ffe2b0', emissive:'#ff9a40', emissiveIntensity:.55, transparent:true, opacity:.55, roughness:.1 })); verre.position.y = .085;
  const chap = new THREE.Mesh(new THREE.ConeGeometry(.06, .05, 20), fer); chap.position.y = .17;
  const flamme = new THREE.Mesh(new THREE.SphereGeometry(.011, 10, 8).scale(1, 2.2, 1), new THREE.MeshBasicMaterial({ color:'#ffd27a' })); flamme.position.y = .07;
  for (const a of [0, 2.1, 4.2]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .13, 6), fer); b.position.set(Math.cos(a) * .05, .085, Math.sin(a) * .05); g.add(b); }
  g.add(pied, verre, chap, flamme); g.traverse(o => { o.castShadow = o !== verre && o !== flamme; }); return { g, flamme };
}

export class TableMenu {
  constructor() {
    this.on = false; this.J = 0; this.cartes = []; this.T = 0;
  }
  async ouvre() {
    if (this.on) return; this.on = true; window.__tableOn = true;
    const cv = this.cv = document.createElement('canvas'); cv.id = 'table'; document.body.insertBefore(cv, $('accueil'));
    const flou = this.flou = document.createElement('div'); flou.id = 'tflou'; document.body.insertBefore(flou, $('accueil'));
    const rd = this.rd = new THREE.WebGLRenderer({ canvas:cv, antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:!!new URLSearchParams(location.search).get('still') });
    rd.outputColorSpace = THREE.SRGBColorSpace; rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = .9; rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.shadowMap.autoUpdate = false; this.bouge = true;
    const S = this.S = new THREE.Scene(); S.background = new THREE.Color('#0b0806'); S.fog = new THREE.Fog('#0b0806', 1.4, 3.2);
    const cam = this.cam = new THREE.PerspectiveCamera(32, 16 / 9, .02, 10); cam.position.set(.27, .66, .36); cam.lookAt(.27, 0, -.02);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map:bois(), roughness:.62, metalness:0 })); table.receiveShadow = true; S.add(table);
    S.add(new THREE.HemisphereLight('#4a5a78', '#1a0f08', .32));
    const lampe = this.lampe = new THREE.SpotLight('#ffc48a', 4.2, 3.5, .62, .8, 1.4); lampe.position.set(.2, .95, -.3); lampe.target.position.set(.42, 0, -.08); lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.radius = 5; lampe.shadow.bias = -.0004; S.add(lampe, lampe.target);
    const L = lanterne(); L.g.position.set(1.0, 0, -.42); S.add(L.g); this.flamme = L.flamme;
    const feu = this.feu = new THREE.PointLight('#ff9840', 1.6, 1.4, 1.6); feu.position.set(1.0, .1, -.42); S.add(feu);
    // les tirages et les tracts
    const imgs = await Promise.all(PHOTOS.map(p => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = p.src; })));
    const geoP = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    PHOTOS.forEach((p, i) => {
      if (!imgs[i]) return; const { t, r } = tirage(imgs[i], p.tract), w = p.tract ? .2 : .29;
      const m = new THREE.Mesh(geoP, new THREE.MeshStandardMaterial({ map:t, roughness:.48, alphaTest:.5, transparent:false, side:THREE.DoubleSide })); m.scale.set(w, 1, w * r); m.castShadow = m.receiveShadow = true; S.add(m);
      this.cartes.push({ m, p, tract:p.tract, lacet:(alea() - .5) * .22, dx:(alea() - .5) * .014, dz:(alea() - .5) * .014, de:null, vers:null, t0:-1 });
    });
    this.photos = this.cartes.filter(c => !c.tract); const tracts = this.cartes.filter(c => c.tract);
    const T = [[.02, -.2, .5], [.13, -.27, -.35], [-.06, .12, -.15], [.66, -.22, .3]];
    tracts.forEach((c, k) => { const [x, z, a] = T[k % 4]; c.m.position.set(x, .0005 + k * .0004, z); c.m.rotation.y = a; });
    this.placer(false); this.taille(); addEventListener('resize', this.tz = () => this.taille());
    // la légende, en bas à droite, et les flèches pour feuilleter soi-même
    this.taille(); const lg = this.lg = document.createElement('div'); lg.id = 'tleg'; lg.innerHTML = '<strong></strong><span></span><small></small><div><button aria-label="Photo précédente">‹</button><em></em><button aria-label="Photo suivante">›</button></div>'; document.body.insertBefore(lg, $('accueil').nextSibling);
    const [bp, bs] = lg.querySelectorAll('button'); bp.onclick = () => this.feuillette(-1); bs.onclick = () => this.feuillette(1);
    const cr = $('m-credits'); if (cr && !$('cr-photos')) { const q = document.createElement('p'); q.id = 'cr-photos'; const src = [...new Set(PHOTOS.map(p => p.source))]; q.textContent = 'Photos et documents de la table : ' + src.join(' ; ') + (PRIVE ? '. Droits réservés, page privée.' : '.'); cr.querySelector('h2').after(q); }
    this.legende(); this.prochain = PERIODE;
    if (!new URLSearchParams(location.search).get('still')) { // au repos, la flamme se contente de vingt-quatre images par seconde ; rien du tout tant que l'écran d'attente cache la table
      let t0 = performance.now(), suite = 0; const pas = now => { if (!this.on) return; requestAnimationFrame(pas); if ($('att')) { t0 = now; return; } if (now < suite - 2) return; suite = Math.max(suite + 1000 / (this.photos.some(c => c.t0 >= 0) ? 60 : document.hasFocus() ? 24 : 12), now); const dt = Math.max(0, Math.min(.1, (now - t0) / 1000)); t0 = now; this.dessine(dt); }; requestAnimationFrame(pas); }
  }
  /** Où va chaque tirage : la pile à voir (le courant dessus), la pile des vus à côté. */
  placer(anime) {
    const N = this.photos.length;
    this.photos.forEach((c, i) => {
      const vu = i < this.J, niv = vu ? i : N - 1 - i, b = vu ? VUES : PILE, v = { x:b.x + c.dx, y:.0012 + niv * EP, z:b.z + c.dz, a:c.lacet + (vu ? .5 : 0) };
      if (!anime) { c.m.position.set(v.x, v.y, v.z); c.m.rotation.set(0, v.a, 0); c.vers = v; return; }
      if (c.vers && Math.abs(c.vers.x - v.x) < 1e-4 && Math.abs(c.vers.y - v.y) < 1e-4) return;
      c.de = { x:c.m.position.x, y:c.m.position.y, z:c.m.position.z, a:c.m.rotation.y }; c.vers = v; c.t0 = this.T; c.leve = Math.abs(c.de.x - v.x) > .05; // seul celui qui change de pile se soulève
    });
  }
  feuillette(s) { const N = this.photos.length; if (!N) return; this.J = (this.J + s + N) % N; this.placer(true); this.prochain = this.T + PERIODE; this.legende(); }
  legende() { const c = this.photos[this.J]; if (!c) return; const [t, l, s] = this.lg.querySelectorAll('strong,span,small'); t.textContent = c.p.lieu; l.textContent = c.p.legende; s.textContent = c.p.source; this.lg.querySelector('em').textContent = `${this.J + 1} / ${this.photos.length}`; }
  taille() {
    const w = innerWidth, h = innerHeight; this.rd.setPixelRatio(Math.min(devicePixelRatio, 1.25)); this.rd.setSize(w, h, false); this.cam.aspect = w / h;
    // la pile reste à droite du menu, quelle que soit la largeur
    const k = Math.max(1, (16 / 9) / (w / h)); this.cam.position.set(.29 - Math.max(0, w / h - 16 / 9) * .1 - (k - 1) * .14, .74 * k, .38 * k); this.cam.lookAt(this.cam.position.x, 0, -.02); this.cam.updateProjectionMatrix();
    const p = PILE.clone().project(this.cam); this.flou.style.setProperty('--px', `${(p.x * .5 + .5) * 100}%`); this.flou.style.setProperty('--py', `${(-p.y * .5 + .5) * 100}%`);
  }
  dessine(dt = 1 / 30) {
    if (!this.on) return; this.T += dt; const T = this.T;
    if (!$('accueil') || $('accueil').hidden) { this.ferme(); return; }
    if (T >= this.prochain) this.feuillette(1);
    for (const c of this.photos) {
      if (c.t0 < 0) continue; this.bouge = true; const a = Math.min(1, (T - c.t0) / GESTE), e = a < .5 ? 2 * a * a : 1 - (-2 * a + 2) ** 2 / 2, d = c.de, v = c.vers;
      c.m.position.set(d.x + (v.x - d.x) * e, d.y + (v.y - d.y) * e + (c.leve ? Math.sin(a * Math.PI) * .06 : 0), d.z + (v.z - d.z) * e);
      c.m.rotation.set(0, d.a + (v.a - d.a) * e, c.leve ? Math.sin(a * Math.PI) * .25 : 0); if (a >= 1) c.t0 = -1;
    }
    const f = 1 + Math.sin(T * 9.1) * .05 + Math.sin(T * 23.7) * .03; this.feu.intensity = 1.6 * f; this.lampe.intensity = 4.2 * (.97 + (f - 1) * .4); this.flamme.scale.y = f;
    this.rd.shadowMap.needsUpdate = this.bouge; this.bouge = false; this.rd.render(this.S, this.cam); // l'ombre des tirages n'est refaite que s'ils bougent
  }
  ferme() {
    if (!this.on) return; this.on = false; window.__tableOn = false; removeEventListener('resize', this.tz);
    this.S.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.rd.dispose(); this.rd.forceContextLoss?.();
    this.cv.remove(); this.flou.remove(); this.lg.remove();
  }
}
export { PRIVE };
