// Tenir le sentier, à l'écran : un genou en terre derrière les rondins, épauler (clic droit), tirer court (clic gauche), recharger,
// manœuvrer la culasse ; les soldats qui avancent par bonds et se couchent, leurs balles dans le bois ; la relève. Les règles sont dans sentier.js.
import * as THREE from 'three';
import * as Se from './sentier.js';
const MONTEE = 5.4; // le premier plan : quatre hommes qui montent
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), s_ = n => n > 1 ? 's' : '';

export class SentierVue {
  constructor(h) { this.h = h; this.j = h.j; this.zoom = 0; this.tt = -9; this.recul = 0; }
  get Hs() { return this.j.G.h; }
  get moi() { return this.j.net.self.id; }
  get on() { return this.j.G.ph === 'fin7' && !!this.Hs; }
  get a() { return this.Hs?.arm?.[this.moi] || null; }
  poste(id = this.moi) { return this.on ? this.Hs.postes?.[id] : null; }
  /** Je tiens le sentier, à ma place derrière les rondins. */
  get tient() { const c = this.j.c; return this.poste() === 'sentier' && Math.hypot(c.x - Se.POSTE[0], c.z - Se.POSTE[1]) < Se.PORTEE; }
  /** Clic droit tenu, avec une arme prête. */
  get vise() { const a = this.a; return !!(a && this.j.droit && this.tient && !a.ej && !a.enr && (a.l ? !a.k && this.Hs.cart > 0 : a.b > 0)); }
  /** Plus rien à faire au camp : les papiers, les camarades, le blessé. */
  get fait() { const G = this.j.G, H = this.Hs; return !!H.pret || !!H.papiers && H.partis.length >= 3 && !G.o.some(o => o.k === 'B' && o.e !== 'parti' && !o.va && !o.ici); }
  /** Combien de soldats sont vraiment à plat dans la neige, en ce moment. */
  get couches() { return (this.h.sol || []).filter(s => (s.userData.pc ?? (this.Hs.plaque > 0 ? 1 : 0)) > .6).length; }
  get marche() { const k = this.j.key; return !!(k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight); }
  // ---------- ce qu'on peut faire
  cibles(add) {
    const j = this.j, Hs = this.Hs, E = Hs.ech, lui = j.autre(); if (Hs.perdu || this.poste() === 'sentier') return;
    const pris = lui && this.poste(lui.id) === 'sentier', p = pris ? Se.RELAIS : Se.POSTE; if (!lui && Hs.postes.Marcel === 'sentier' && E?.e !== 'appel' && !this.fait) return; // Marcel tient : on a mieux à faire au camp, tant que tout n'est pas parti
    add(p, 2.2, E?.e === 'appel' ? E.de ? 'Prendre la relève' : 'Remplacer Marcel' : Hs.postes.Marcel === 'sentier' ? 'Tenir le sentier avec Marcel' : 'Tenir le sentier', () => { j.quitte(); j.envoie({ a:'poste' }); this.glisse = { p, t:0 }; }, 0, .75 /* derrière les rondins, plus bas que son visage */);
  }
  /** Clic gauche ; rend true s'il est pris ici. */
  clic(b) {
    const j = this.j, a = this.a; if (this.poste() !== 'sentier' || !a) return false; if (!b || !this.tient) return true;
    if (a.enr === 2) { j.envoie({ a:'rearme' }); return true; } if (a.enr || a.ej) return true; if (a.l && a.k) { j.envoie({ a:'verrou' }); return true; }
    if (a.l ? !(this.Hs.cart > 0) : a.b <= 0) { j.son.clou?.(j.lieu(j.c.x, j.c.z, 1), false); return true; } // un déclic, rien d'autre
    if (j.t - this.tt < .42) return true; this.tt = j.t; this.recul = 1;
    j.envoie({ a:'tir', ...this.touche() }); { const k = a.l ? .060 : .028; j.cp = cl(j.cp - k, -1.25, .75); this.leve = (this.leve || 0) + k * .8; j.cy += (Math.random() - .45) * (a.l ? .02 : .012); } return true;
  }
  /** Clic droit, au moment où il s'enfonce : les gestes en deux temps de l'arme. */
  droit() { const j = this.j, a = this.a; if (this.poste() !== 'sentier' || !a) return; if (a.ej) j.envoie({ a:'engage' }); else if (a.enr === 1) j.envoie({ a:'tape' }); else if (a.l && a.k) j.envoie({ a:'verrou' }); }
  /** Qui est dans la ligne de mire, et où les balles arrivent. À l'épaule on vise ; à la hanche on arrose. */
  touche() {
    const j = this.j, cam = j.cam, d = cam.getWorldDirection(V()), epaule = this.zoom > .5; let m = null;
    for (const [i, s] of (this.h.sol || []).entries()) { const p = s.userData.p || [s.position.x, s.position.z], y = j.haut(...p) + ((s.userData.pc ?? (this.Hs.plaque > 0 ? 1 : 0)) > .5 ? .24 : s.userData.geste === 'genou' ? .60 : 1.15), w = V(p[0], y, p[1]).sub(cam.position), D = w.length(), a = w.angleTo(d); if (!m || a < m.a) m = { a, i, D, p }; }
    const v = m && m.a < (epaule ? .028 + Math.atan(.45 / m.D) : .14) && (epaule || Math.random() < .34) ? 1 : 0; let c = m?.p || Se.lieu(12, 0);
    if (!v) { const q = V(); for (let r = 3; r < 30; r += .4) { q.copy(cam.position).addScaledVector(d, r); if (q.y < j.haut(q.x, q.z) + .06) break; } c = [q.x, q.z]; }
    return { v, i:m ? m.i : 0, c:c.map(n => +n.toFixed(2)) };
  }
  // ---------- le but du moment ; undefined : on n'est pas concerné par le sentier
  but(lieu) {
    const j = this.j, Hs = this.Hs, a = this.a, E = Hs.ech, lui = j.autre(), P = [lieu(...Se.POSTE, 'Le sentier', .9)]; if (Hs.perdu) return undefined;
    if (this.poste() === 'sentier' && a && (!Hs.pret || Hs.der === 1)) { const D = j.droit ? 'Relâche, puis clic droit' : 'Clic droit'; // le bouton est encore tenu pour épauler : il faut le relever d'abord
      if (a.enr) return { t:'Enrayée', s:a.enr === 1 ? D + ' : tape sous le chargeur.' : 'Clic gauche : tire la culasse, réarme.', urgent:1 };
      if (a.ej) return { t:'Le chargeur plein', s:D + ' : engage-le sur le côté gauche, jusqu’au déclic.', urgent:1 };
      if (a.l) return Hs.cart > 0 || a.k ? a.k ? { t:'La culasse du Lebel', s:'Clic gauche : lève, tire, pousse, rabats.', urgent:1 } : { t:'Tiens le sentier au Lebel', s:`Une cartouche à la fois, bien visée. Il en reste ${Hs.cart}.` } : { t:'Plus une cartouche', s:'Quitte le sentier, aide les autres à partir.', urgent:1 };
      if (a.b <= 0) return a.c > 0 ? { t:'Vide', s:'R : retire le chargeur. Puis clic droit : engage le plein.', urgent:1 } : { t:'Plus une cartouche', s:'Quitte le sentier, aide les autres à partir.', urgent:1 };
      const n = `${a.b} coups${a.c ? `, ${a.c} chargeur${s_(a.c)} en réserve` : ', plus de réserve'}.`;
      if (Hs.der === 1) return { t:'Une dernière rafale', s:'Clic droit tenu, ou F : vise. Clic gauche : tire. Qu’ils se couchent, et on décroche.', urgent:1 };
      if (E?.e === 'appel' && E.de === this.moi) return { t:'La relève arrive', s:`Tiens encore un peu. ${n}` };
      const m = E?.e === 'tient' && cl(1 - E.t / Se.RELEVE.tient); /* Marcel, à côté, pousse ses cartouches une à une */ return { t:m === false ? 'Tiens le sentier' : 'Tiens le sentier pour Marcel', s:(Hs.plaque > 2 && this.couches >= 3 ? `Ils sont couchés, un seul guette : garde tes cartouches. ${n}` : `Clic droit tenu, ou F : vise. Clic gauche : tire court. ${n}`) + (m === false ? '' : ' Marcel remplit son chargeur :'), ...(m === false ? {} : { p:[Math.floor(m * 8), 8] }) }; }
    if (E?.e === 'appel' && E.de !== this.moi && !Hs.pret) return { t:E.de ? 'Prends la relève au sentier' : 'Remplace Marcel au sentier', s:E.de ? 'L’autre a tenu son tour.' : 'Son chargeur est vide. Tiens à sa place, le temps qu’il en remplisse un.', urgent:1, l:P };
    if (lui && !Hs.pret && this.h.ordre() === 0 && !E && !Object.values(Hs.postes || {}).includes('sentier') && !this.quitte) return { t:'Tiens le sentier', s:'Avec la Sten, derrière les rondins. L’autre vide le camp.', urgent:1, l:P };
    return undefined;
  }
  // ---------- chaque image
  pas(dt) {
    const h = this.h, j = this.j, S = j.S, G = j.G, Hs = this.Hs, c = j.c, on = this.on, vu = on || G.ph === 'para' || G.ph === 'retour' && Hs?.etape === 'feux';
    // les rondins en travers du sentier : montés pour l'automne, on les contourne
    if (S.barricade && vu !== this.vu) { this.vu = vu; S.barricade(vu); this.mur ||= { ax:Se.TRONC.p[0] - Se.AXE[1] * 1.7, az:Se.TRONC.p[1] + Se.AXE[0] * 1.7, bx:Se.TRONC.p[0] + Se.AXE[1] * 1.7, bz:Se.TRONC.p[1] - Se.AXE[0] * 1.7, r:.34 }; this.rocs ||= [this.mur, ...Se.COUVERTS.map(([p, t]) => ({ ax:p[0], az:p[1], bx:p[0], bz:p[1], r:t[0] * .85 }))]; const i = j.obs.indexOf(this.mur); if (vu && i < 0) j.obs.push(...this.rocs); if (!vu && i >= 0) j.obs.splice(i, this.rocs.length); delete j.obs.dur; }
    this.zoom += ((this.vise ? 1 : 0) - this.zoom) * (1 - Math.exp(-dt * 10)); if (this.zoom < .002) this.zoom = 0; this.recul *= Math.exp(-dt * 9); if (this.leve > .0005) { const r = this.leve * (1 - Math.exp(-dt * 5)); j.cp += r; this.leve -= r; } // l'arme retombe presque d'elle-même
    if (!on) { if (this.la) for (const q of Object.values(j.C)) q.genou = false; this.la = false; if (this.lb) this.lb.visible = false; if (this.tm != null) { this.tm = null; h.s.moteur(null); } this.quitte = false; this.saute = this.vue = this.gagne = 0; return; }
    this.la = true; if (!this.vue && !j.v2.seq) { this.vue = 1; if (Hs.t < Se.OUVRE + 4) this.montee(); }
    // un moteur, en bas, qui se tait : ils sont montés à pied
    { const t = this.tm = (this.tm || 0) + dt; if (t < 8) h.s.moteur([Se.POSTE[0] - 26 + t * .6, 2, Se.POSTE[1] + 74 - t * 1.6], 5); else if (!this.coupe) { this.coupe = 1; h.s.moteur(null); } }
    if (this.poste() === 'sentier') this.quitte = true;
    // on prend sa place derrière le bois, tourné vers le bas du sentier
    if (this.glisse) { const g = this.glisse, k = 1 - Math.exp(-dt * 6); g.t += dt; if (this.marche && g.t > .25 || g.t > 1.1 || this.poste() !== 'sentier' && g.t > .6) this.glisse = null; else { c.x += (g.p[0] - c.x) * k; c.z += (g.p[1] - c.z) * k; j.cy += Math.atan2(Math.sin(Se.RY - j.cy), Math.cos(Se.RY - j.cy)) * k; j.cp += (.02 - j.cp) * k; } }
    c.genou = this.tient && !this.marche; const M = j.C.Marcel; if (!M.h.joueur) M.genou = (this.poste('Marcel') === 'sentier' || Hs.ech?.e === 'appel') && Math.hypot(M.x - Se.MARCEL[0], M.z - Se.MARCEL[1]) < .3 || this.poste('Marcel') === 'remplit' && Math.hypot(M.x - Se.REMPLIT[0], M.z - Se.REMPLIT[1]) < .3 || this.poste('Marcel') === 'couvre' && Math.hypot(M.x - Se.COUVRE.Marcel[0], M.z - Se.COUVRE.Marcel[1]) < .3;
    this.soldats(dt); this.couvrent(dt); this.lebel(); if (this.recul > .02 && this.tient) j.secoue = Math.max(j.secoue || 0, .012 * this.recul);
  }
  /** Ceux qui les retiennent depuis le camp : une rafale courte, chacun à son tour. Rien à compter : on l'entend dans son dos. */
  couvrent(dt) {
    const h = this.h, P = this.Hs.postes || {}; for (const n in P) { const c = P[n] === 'couvre' && h.porteur(n); if (!c?.genou) continue; this.tc ||= {}; if ((this.tc[n] = (this.tc[n] ?? .4 + Math.random()) - dt) > 0) continue; this.tc[n] = 1.8 + Math.random() * 1.7; const i = Math.random() * 4 | 0; this.tir({ id:n, v:0, i, x:c.x, z:c.z, c:h.sol?.[i]?.userData.p || Se.lieu(3, 0) }); }
  }
  /** Le Lebel attend contre le rocher, tant que personne ne l'a pris et qu'il reste des cartouches. */
  lebel() {
    const j = this.j, S = j.S, Hs = this.Hs; if (!S.tenir || !(Hs.cart > 0)) { if (this.lb) this.lb.visible = false; return; }
    if (!this.lb) { const v = this.lb = S.arme('L'); if (!v.parent) S.sc.add(v); const [x, z] = Se.LEBEL, dx = Se.ROCHER[0] - x, dz = Se.ROCHER[1] - z, l = Math.hypot(dx, dz) || 1, d = V(dx / l * .34, .94, dz / l * .34).normalize(), n = V(-dz / l, 0, dx / l), y = V().crossVectors(n, d); v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, V().crossVectors(d, y))); v.position.set(x, j.haut(x, z), z).addScaledVector(d, .72); }
    this.lb.visible = !Object.values(Hs.arm || {}).some(a => a.l);
  }
  /** Ils montent par bonds, chacun sur son bord du sentier ; couchés, ils ne bougent plus. Debout, ils tirent, et leurs balles entrent dans les rondins. */
  soldats(dt) {
    const h = this.h, j = this.j, S = j.S, Hs = this.Hs; if (!h.sol) return; if (this.file > 0) { this.monte(dt); return; }
    if (Hs.ech?.e === 'tient' && Hs.ech.id === this.moi && !this.saute) { const k = Hs.pas || 0; this.saute = Math.min(...Se.BONDS.flat().map(b => b[2]).filter(v => v > k)); } /* au moment où l'on prend sa place, le prochain à bondir n'attend pas : il court à découvert */ { const E = Hs.ech, k = Hs.pas || 0, a = E?.e === 'tient' ? Math.min(.62, k + .30 * (1 - E.t / Se.RELEVE.tient)) : 0; this.gagne = Hs.perdu ? 0 : Math.max(this.gagne || 0, a); } /* tant qu'on tient leur feu, ils gagnent un abri à chaque accalmie */ const m = Math.max(Hs.pas || 0, Hs.perdu ? 0 : Math.max(this.gagne, isFinite(this.saute) && this.saute || 0));
    // sous le feu, trois se couchent et le quatrième les couvre, un genou en terre, chacun son tour ; sinon, l'un d'eux traverse le sentier en courant : il y a toujours un homme à voir
    const sous = (Hs.plaque || 0) > 0, veille = (j.t / 6.5 | 0) % 4, tic = j.t / 5.2 | 0; if (tic !== this.tic) { this.tic = tic; const u = h.sol[tic * 3 % 4].userData; if (!sous && !Hs.perdu) u.autre = !u.autre; }
    for (const [i, s] of h.sol.entries()) { const u = s.userData, [x, z, abri] = Se.voie(cl(m), i, u.autre), bas = sous && (i !== veille || j.t < (u.rase || 0)); let tire = false, b;
      u.assaut = 1; /* d'un abri à l'autre, courbés et en courant : personne ne se promène devant une mitraillette */ if (u.maj) { u.maj(dt, j.t, [x, z, abri], Hs.perdu ? [j.c.x, j.c.z] : Se.POSTE, j.haut, bas); tire = u.tire; b = u.p || [x, z]; }
      else { b = [x, z]; s.position.set(x, j.haut(x, z), z); s.rotation.y = Math.atan2(Se.POSTE[0] - x, Se.POSTE[1] - z); const k = bas || Math.sin(j.t * 1.3 + i * 1.7) > .5; u.b = (u.b || 0) + ((k ? 1 : 0) - (u.b || 0)) * (1 - Math.exp(-dt * 8)); s.position.y -= .62 * u.b; tire = !k; }
      if (tire && Math.random() < dt * (Hs.fuite && Hs.perdu ? 1.1 : Hs.perdu ? .6 : sous ? .75 /* celui qui couvre les autres */ : .42)) { this.riposte(s, b); u.feu?.(); } }
  }
  /** Le premier plan de la fin : ils montent en file entre les arbres, le fusil en travers. Baptiste vient de le dire ; ensuite, on sait qui l'on a devant soi. */
  montee() {
    const j = this.j, A = Se.pente(17.6, .55), B = Se.pente(17.1, .35), R = Se.pente(8.6, -.1), S_ = Se.pente(11.2, -.1), y = p => j.haut(...p); if (!this.h.sol?.[0].userData.maj) return; this.file = MONTEE; this.neuf = true; this.mont = 0; this.h.fo.geai('fin', .2); // il file devant eux en criant
    j.filme(MONTEE, () => [[A[0], .95, A[1], R[0], y(R) + 1.05, R[1]], [B[0], .90, B[1], S_[0], y(S_) + 1.0, S_[1]], cl(j.film.t / MONTEE), 33]);
  }
  monte(dt) {
    const h = this.h, j = this.j, y = Math.atan2(...Se.MONTE.d); this.file -= dt; this.mont += dt; if (!j.film) this.file = 0;
    for (const [i, s] of h.sol.entries()) { const u = s.userData; const [s0, l] = Se.FILE[i]; if (this.neuf) { u.p = Se.pente(s0, l); u.va = true; u.ry = y; } u.cours = u.assaut = false; const fait = (u.p[0] - Se.MONTE.p[0]) * Se.MONTE.d[0] + (u.p[1] - Se.MONTE.p[1]) * Se.MONTE.d[1]; u.maj(dt, j.t, [...Se.pente(fait + 1.6, l), 0], Se.pente(30, 0), j.haut, false); }
    this.neuf = false;
  }
  riposte(s, b) {
    const h = this.h, j = this.j, S = j.S, m = s.userData.bouche?.() || V(b[0], j.haut(...b) + 1.3, b[1]); h.fx.push(S.eclair ? S.eclair(m, 1.8) : h.eclair(m.toArray())); h.s.tir(m.toArray(), 'loin');
    if (this.Hs.perdu) { this.derriere(m); return; }
    if (!this.tient && Math.random() < .5) return; // les balles vont au poste : dans le bois, ou dans la neige à côté
    const l = (Math.random() - .5) * 3.2, bois = Math.random() < .55, [x, z] = Se.lieu(bois ? 1.12 : 1.5 + Math.random() * 2.5, l), y = j.haut(x, z) + (bois ? .25 + Math.random() * .4 : .05), g = S.recolte?.grains; setTimeout(() => { if (!this.on) return; h.s.balle([x, y, z], bois); if (bois) { g?.eclats([x, y, z], 7, [-Se.AXE[0] * .4, 0, -Se.AXE[1] * .4]); g?.neige([x, y + .25, z], 8, .18, .5); } else g?.balle?.([x, y, z], .85); if (this.tient) j.secoue = Math.max(j.secoue || 0, .010); }, 60);
  }
  /** On court : leurs balles arrivent autour, dans la neige devant soi ou dans le tronc qu'on vient de passer. */
  derriere(m) {
    const h = this.h, j = this.j, c = j.c, g = j.S.recolte?.grains, a = c.ry + (Math.random() - .5) * 2.6, r = 1.2 + Math.random() * 3.4, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, T = j.murs.find(o => !o.abri && Math.hypot(o.ax - x, o.az - z) < 1.3);
    setTimeout(() => { if (!this.on) return; if (T) { const dx = m.x - T.ax, dz = m.z - T.az, l = Math.hypot(dx, dz) || 1, p = [T.ax + dx / l * T.r, j.haut(T.ax, T.az) + .7 + Math.random() * 1.0, T.az + dz / l * T.r]; h.s.balle(p, true); g?.eclats(p, 9, [dx / l * .5, 0, dz / l * .5]); g?.neige([p[0], p[1] + 1.2, p[2]], 22, .5, 0); } else { const p = [x, j.haut(x, z) + .04, z]; h.s.balle(p, false); g?.balle?.(p, .9); } j.secoue = Math.max(j.secoue || 0, .012); }, 50);
  }
  /** Un tir, le mien ou celui d'un autre : l'éclair, le bruit, la neige qui saute là où il arrive. */
  tir(m) {
    if (m.v && this.h.sol?.[m.i]) { const u = this.h.sol[m.i].userData; if (!(u.pc > .6)) u.frole = 1; u.rase = this.j.t + 3.5; } const h = this.h, j = this.j, S = j.S, p = j.lieu(m.x, m.z, 1.05), L = !!m.l, v = h.bras?.[(L ? 'L' : 'S') + (m.id ?? 'Marcel')], g = S.recolte?.grains, bouche = () => v?.visible ? v.localToWorld(V(L ? .60 : .42, .03, 0)) : V(...p), qui = h.porteur(m.id) || j.C.Marcel;
    for (let i = 0; i < (L ? 1 : Se.RAFALE); i++) setTimeout(() => { const b = bouche(); qui.recul = Math.min(1, (qui.recul || 0) + (L ? 1 : .5)); h.s.tir(b.toArray(), L ? 'lebel' : 'sten'); if (i % 2 === 0) h.fx.push(S.eclair ? S.eclair(b) : h.eclair(b.toArray()));
      const c = m.c || Se.lieu(12, 0), x = c[0] + (Math.random() - .5) * (m.v ? 1.5 : 1.8), z = c[1] - .2 - Math.random() * 1.3; setTimeout(() => g?.balle?.([x, j.haut(x, z) + .03, z], L ? 1.35 : 1), 45); }, i * 105);
  }
}
