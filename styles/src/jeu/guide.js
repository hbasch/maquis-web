// Ce que le joueur doit comprendre sans aide : quoi faire maintenant, où, pourquoi, et comment faire le geste.
import * as THREE from 'three';
import * as L from './lieux.js';
import { assez, charbon, passe } from './recolte.js';
const $ = i => document.getElementById(i), P = new THREE.Vector3(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** À quelle hauteur est ce qu'un verbe propose, en mètres : le premier mot reconnu gagne. */
const HAUT = [[/^(Embrasser ta mère)/, 1.62], [/^(Casser du bois sec|Clouer|Tenir la toile|Accrocher|Reprendre ta musette)/, 1.45], [/^(Couper|Casser) des branches/, 1.35], [/^(Embrasser|Dire ton nom|Donner les armes|Dire à|Remplacer|Prendre la relève)/, 1.72], [/^Cueillir/, 1.15], [/^(Prendre la scie|Abattre|Nourrir|Se chauffer|Donner les baies|D’accord|Garder|Remettre|Mettre la bûche|Brûler)/, 1.0], [/^(Prendre la hache|Poser|Empiler|Prendre le Lebel|Lire la conv|Compter|Partager|Prendre les papiers|Abaisser|Prendre la Sten|Sortir)/, .95]];
const hauteur = v => HAUT.find(([r]) => r.test(v))?.[1] ?? .45;
const FLECHE = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 7l9 12 9-12-9 4z" fill="#ffc65c"/></svg>';
export const SEUIL = 3; // bûches mouillées à partir desquelles la fumée nous trahit
export const sousToit = (x, z) => { const A = L.RY_ABRI, [ox, oz] = L.abri(0, 0), dx = x - ox, dz = z - oz, u = Math.cos(A) * dx - Math.sin(A) * dz, v = -(Math.sin(A) * dx + Math.cos(A) * dz); return Math.abs(u) < 3.2 && v > -1.05 && v < 3.3; };
/** Le but du moment pour ce joueur : { t, s, p:[fait, total, mouillées], l:[{ x, z, h, n, e }] } */
export function but(j) {
  if (j.G.j > 1 || j.G.h) { const b = j.v2.but(); if (b !== undefined) return b; }
  const G = j.G, c = j.c, id = j.net.self.id, a = j.autre(), nomA = a?.name || 'l’autre', D = G.o.filter(o => o.k === 'd'), rang = D.filter(o => o.e === 'pile').length, mouil = D.filter(o => o.m > .5).length, main = G.o.filter(o => o.p === id), sol = k => G.o.filter(o => o.e === 'sol' && o.k === k), g = c.geste || j.va?.g;
  const pres = l => l.map(o => [Math.hypot(o.x - c.x, o.z - c.z), o]).sort((a, b) => a[0] - b[0])[0]?.[1], lieu = (x, z, n, h = 1.1, e = '') => ({ x, z, n, h, e }), bi = L.BILLOT, por = L.PILE.porte, pluie = G.ph === 'pluie';
  if (G.ph === 'soir') { if (G.choix || j.tph < 10.5) return null; const v = G.votes[id]; const f = charbon(G) ? 'on aura chaud, et le charbon de bois ne fume pas.' : (G.r ? G.mouille >= SEUIL : mouil >= SEUIL) ? 'on aura chaud, mais le bois mouillé fumera beaucoup.' : G.r && !assez(G) ? 'il n’y a pas assez de bois, il s’éteindra avant le matin.' : G.mouille || mouil ? 'on aura chaud, il fumera un peu.' : 'on aura chaud, et le bois sec fume à peine.';
    if (G.h) return j.v2.h.ve.butVote(f); return { t:v ? `Attends ${nomA}` : 'Décide pour la nuit', s:v ? 'Il faut choisir la même chose tous les deux.' : 'À l’aube, un avion cherche les fumées dans la forêt.', n:v ? [] : [['Le garder : ' + f], ['L’éteindre : aucune fumée, mais il va geler cette nuit.']], l:[lieu(...L.FEU.buche, 'Garder le feu', .55), lieu(...L.FEU.seau, 'Éteindre le feu', .75)] }; }
  if (G.ph === 'aube') { if (j.tph < 5 || j.tph > 22) return null; const ok = sousToit(c.x, c.z); return ok ? { t:'Ne bouge plus', s:'Reste sous le toit jusqu’à ce que l’avion soit passé.' } : { t:'Cache-toi sous le toit de l’abri', s:'Depuis l’avion, on voit un homme à découvert.', l:[lieu(...L.abri(-.35, .15), 'À couvert', 1.7)], urgent:1 }; }
  if (G.ph !== 'travail' && G.ph !== 'pluie' || G.vl) return null; // vl : tout est prêt, on regarde le camp
  const scier = { t:a && (G.g === a.id || G.d === a.id) ? `Scie le tronc avec ${nomA}` : 'Scie le tronc avec Paulo', s:'Quatre coupes donnent les cinq rondins pour tenir la nuit.', p:[G.coupes + Math.floor(G.cp * 6) / 6, L.COUPES] }, fendre = { t:'Fends les rondins à la hache', s:'Une bûche fendue sèche et brûle mieux.', p:[D.length / 2 + Math.min(.9, G.o.find(o => o.e === 'billot')?.n || 0), L.N_BILLETS] }, rentrer = { t:pluie ? 'Rentre les bûches, vite' : 'Porte les bûches sous le toit', s:mouil ? `${mouil} bûche${mouil > 1 ? 's ont' : ' a'} pris l’eau (en bleu). Le bois mouillé fume.` : pluie ? 'Le bois mouillé fume, et la fumée se voit de loin.' : G.r ? 'Sous la neige, elles prennent l’eau en une heure.' : 'La pluie arrive. Il faut les mettre au sec.', p:[rang, 10, mouil], mouille:pluie }, clouer = { t:'Ferme l’abri avec la toile', s:pluie ? 'Sinon il pleuvra sur les paillasses.' : 'Quatre clous, deux par poteau.', p:[G.clous.reduce((s, v) => s + Math.max(0, v), 0), 4] };
  if (g === 'scie') return passe(G, a ? 2 : 1) ? { ...scier, s:'Continue, ou laisse la place à Gaspard : il finira avec Paulo.' } : scier; const sur = G.o.some(o => o.e === 'billot'), apporte = G.r?.pl != null && !sur ? { ...fendre, s:'Paulo t’apporte le rondin suivant.' } : null; if (g === 'fend' && !(c.geste === 'fend' && !sur && !j.frappe)) return fendre; if (g === 'fend' && apporte) return apporte; if (g === 'cloue') return clouer; if (g === 'tient') return { ...clouer, t:`Tiens la toile pour ${nomA}` };
  const suite = () => {
    if (main.some(o => o.k === 'b')) return G.o.some(o => o.e === 'billot') ? { ...fendre, s:'Le billot est pris. Pose ton rondin (touche G) ou attends.', l:[lieu(bi.x, bi.z, 'Billot', 1.15)] } : { ...fendre, l:[lieu(bi.x, bi.z, 'Poser le rondin ici', 1.0)] };
    if (main.length) { const o = main.length < 4 && pres(sol('d')); return o && Math.hypot(o.x - c.x, o.z - c.z) < 1.7 ? { ...rentrer, s:`Tu en portes ${main.length} sur 4. Prends-en d’autres.`, l:[lieu(o.x, o.z, 'Encore une bûche', .35)] } : { ...rentrer, l:[lieu(...por, 'Empiler au sec', 1.2)] }; }
    const luiC = j.pris === 'cloue';
    // toile commencée et abri tout proche : on finit les clous avant de repartir au bois
    const [ax, az] = L.abri(1.9, 0), reste = G.toile && G.clous.some(v => v < 1), clou = () => { const i = luiC ? 1 - j.luiExtra % 2 : [0, 1].sort((p, q) => Math.hypot(L.CLOUS[p].pied[0] - c.x, L.CLOUS[p].pied[1] - c.z) - Math.hypot(L.CLOUS[q].pied[0] - c.x, L.CLOUS[q].pied[1] - c.z)).find(k => G.clous[k] < 1 || G.clous[k + 2] < 1); return { ...clouer, t:luiC ? `Tiens la toile pour ${nomA}` : clouer.t, l:[lieu(...L.CLOUS[i].pied, luiC ? 'Tenir la toile' : 'Clouer ici', 1.55)] }; };
    const ds = sol('d'), bs = sol('b'), luiF = j.pris === 'fend', luiS = a && (G.g === a.id || G.d === a.id);
    if (reste && Math.hypot(ax - c.x, az - c.z) < 4) return clou();
    if (G.o.some(o => o.e === 'billot') && !luiF) return { ...fendre, l:[lieu(bi.x, bi.z, 'Prendre la hache', 1.25)] };
    if (G.coupes < L.COUPES && !j.eux && !(luiS && G.g !== 'Paulo' && G.d !== 'Paulo' && G.g && G.d)) { const e = !G.g || (G.g === 'Paulo' && a) || !a ? 'g' : 'd'; return { ...scier, l:[lieu(L.coupeX(G.coupes), L.SCIE.z + (e === 'g' ? -.45 : .45), 'Prendre la scie', 1.25)] }; }
    if (ds.length && (luiF || (pluie && ds.length >= 3) || !bs.length)) { const o = pres(ds); return { ...rentrer, l:[lieu(o.x, o.z, 'Ramasser les bûches', .4)] }; }
    if (apporte && !luiF) return { ...apporte, l:[lieu(bi.x, bi.z, 'Au billot', 1.15)] };
    if (bs.length) { const o = pres(bs); return { ...fendre, l:[lieu(o.x, o.z, 'Porter ce rondin au billot', .45)] }; }
    if (!G.toile) return { ...clouer, l:[lieu(...L.ROULEAU, 'Dérouler la toile', .6)] };
    if (reste) return clou();
    if (rang < 10) return { ...rentrer, s:`${G.o.some(o => o.k === 'd' && o.p === 'Paulo') ? 'Paulo' : a ? nomA : 'Quelqu’un'} rapporte les dernières.` };
    return { t:'Le camp est prêt', s:'La nuit tombe. On se retrouve autour du feu.' };
  };
  return G.r && G.j === 1 && G.ph === 'travail' && j.rec.but({ main, lieu, suite }) || suite();
}
const arc = (r, a, b) => { const p = t => [37 + r * Math.sin(t * 6.2832), 37 - r * Math.cos(t * 6.2832)], [x, y] = p(a), [X, Y] = p(Math.min(b, .9999)); return b - a < .002 ? '' : `M${x} ${y}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${X} ${Y}`; };
export class Guide {
  constructor(jeu) { this.j = jeu; this.on = true; this.r = []; this.cle = ''; }
  rep(i) { return this.r[i] ||= (() => { const e = document.createElement('div'); e.className = 'vu rep'; e.innerHTML = '<b></b><em></em><small></small>' + FLECHE; $('reps').append(e); return { e, n:e.children[0], x:e.children[1], d:e.children[2], f:e.children[3], l:0, H:0 }; })(); }
  /** La place prise par la consigne, mesurée seulement quand son texte, sa liste (pliée ou non) ou la fenêtre changent : les repères passent dessous. */
  carte() { const k = this.cle + (this.vus ? '+' : '-') + innerWidth + 'x' + innerHeight; if (k !== this.ck) { this.ck = k; const r = $('but').getBoundingClientRect(), l = $('liste'); this.cr = this.b ? [r.right + 14, r.bottom + 10 + (this.vus ? l.scrollHeight - l.offsetHeight : 0) /* la liste se déplie en .6 s : on compte sa hauteur finale */] : [0, 0]; } return this.cr; }
  pas(dt, cam, actif) {
    const j = this.j, B = actif ? but(j) : null; this.b = B; const k = B ? B.t + B.s + (B.p || '') + (B.n || '') : '';
    if (k !== this.kv) { this.kv = k; this.tk = 0; } else this.tk += dt; this.td = (this.td || 0) + dt; // entre deux états, une consigne ne dure parfois qu'une image : elle doit tenir un dixième de seconde avant de s'écrire, sinon elle clignote et son bruit de papier part deux fois ;
    // et une fois écrite, elle reste le temps d'être lue, sauf si la suivante presse : en passant du billot au tas de bûches, le titre changeait trois fois en une seconde
    if (k !== this.cle && (!actif || this.tk > .1 && (this.td > 1.3 || !B || B.urgent || B.t === this.titre))) { const gros = !B || B.t !== this.titre; if (gros) this.td = 0; this.cle = k; this.titre = B?.t; $('but').hidden = !B; if (B) { $('butt').textContent = B.t; $('buts').textContent = B.s; $('but').classList.toggle('mouille', !!B.mouille); const [f, n, m = 0] = B.p || [0, 0], F = Math.floor(f + .02), u = f - F; /* un bon coup se voit tout de suite, même si le clou n'est pas au bout */ $('pas').replaceChildren(...Array.from({ length:n }, (_, i) => { const e = document.createElement('i'); if (i < F) e.className = i >= F - m ? 'f m' : 'f'; else if (i === F && u > .04) e.style.background = `linear-gradient(90deg,var(--or) ${Math.round(u * 100)}%,#fff1d24d 0)`; return e; })); $('liste').replaceChildren(...(B.n || []).map(([s, f, t, classe, mot]) => { const e = document.createElement('li'), b = document.createElement('b'); e.textContent = s; if (classe) e.className = classe; if (t || mot) { b.textContent = mot || `${f} sur ${t}`; e.append(b); if (t && f >= t) e.className = 'fait'; } return e; })); if (gros) { this.age = 0; if (!B?.doux || !this.listeVue) j.son.note?.(); if (B?.doux) this.listeVue = 1; } else this.age = Math.min(this.age, B.doux ? 7 : 4); } }
    this.age = (this.age || 0) + dt; $('but').classList.toggle('neuf', this.age < 8); const vus = this.vus = !B?.doux || j.rec.visibles(this.age); $('but').classList.toggle('plie', !vus);
    const l = this.on && B?.l || [], W = innerWidth, H = innerHeight, c = j.c, places = [], main = c.geste && !/^(table|assis)$/.test(c.geste); let bord = 0; let sil = null; if (l.length || j.vise) sil = this.silhouette(cam, W, H); if (l.length && sil) places.push(sil); for (const [q, R] of this.reperes(l)) {
      if (R.k !== q.n + q.e) { R.k = q.n + q.e; R.n.textContent = q.n; R.x.textContent = q.e; R.l = 0; }
      // une autre cible : le repère apparaît à sa place, il n'y glisse pas
      if (!(Math.hypot(q.x - R.qx, q.z - R.qz) < 1.2)) { R.x0 = R.y0 = NaN; R.e.style.transition = 'none'; R.e.style.opacity = 0; void R.e.offsetWidth; R.e.style.transition = ''; } R.qx = q.x; R.qz = q.z; const D = Math.hypot(q.x - c.x, q.z - c.z); P.set(q.x, j.haut(q.x, q.z) + q.h + .28 + .04 * Math.sin(j.t * 3), q.z).project(cam); const dos = P.z > 1; let x = P.x, y = P.y; if (dos) { x = -x; y = -1; } const mx = 1 - 190 / W, haut = 1 - 260 / H; if (dos && Math.abs(x) < mx) x = x < 0 ? -mx : mx; const cote = dos || Math.abs(x) > mx; if (cote && B.doux && bord++) { R.e.style.opacity = 0; R.x0 = NaN; continue; } /* dans la liste libre, une seule flèche au bord : la plus proche */ x = cl(x, -mx, mx); y = cl(y, -.34, haut);
      if (!R.l) { R.l = R.e.offsetWidth / 2; R.H = R.e.offsetHeight; } let X = (x + 1) / 2 * W, Y = (1 - y) / 2 * H; const [cd, cb] = this.carte(), sousCarte = X - R.l < cd; if (sousCarte && Y - R.H < cb) Y = cb + R.H; const Y0 = Y; Y = this.place(places, X, Y, R.l, R.H, sousCarte ? cb : 0); if (sil && !cote && Y > H * .88) { X = sil[0] + sil[2] + R.l + 12; Y = Y0; } /* plus bas, ce sont les sous-titres : il se met à côté de lui */ R.x0 = !isFinite(R.x0 ?? NaN) || Math.abs(X - R.x0) > W * .5 ? X : R.x0 + (X - R.x0) * Math.min(1, dt * 22); R.y0 = !isFinite(R.y0 ?? NaN) ? Y : R.y0 + (Y - R.y0) * Math.min(1, dt * 22); R.e.style.transform = `translate(${R.x0.toFixed(1)}px,${R.y0.toFixed(1)}px) translate(-50%,-100%)`; const der = cote && Math.cos(Math.atan2(q.x - c.x, q.z - c.z) - j.cy) < (R.der ? -.08 : -.25); /* il faut se retourner : le mot le dit, et la flèche descend vers soi */ R.f.style.transform = cote ? `rotate(${(x < 0 ? 1 : -1) * (der ? 40 : 90)}deg)` : ''; const t = der ? `${Math.max(1, Math.round(D))} m, derrière toi` : D > 2.2 ? `${Math.round(D)} m` : ''; if (R.t !== t) { if (!R.t !== !t || R.der !== der) R.l = 0; R.t = t; R.der = der; R.d.textContent = t; }
      // tout près, le verbe prend sa place ; seulement s'il parle de la même chose : un autre ne doit pas l'effacer
      const v = j.ve && j.vise?.[3], la = v && Math.hypot(v[0] - q.x, v[1] - q.z) < 1.3; R.e.style.opacity = !vus || main || la && D < 2.9 ? 0 : 1; }
    this.verbe(dt, cam, W, H, sil); if (this.vla) places.push([this.vx, this.vy, this.vl, 40]); this.parleur(dt, cam, W, H, actif, places);
    this.geste(actif);
  }
  /** Le verbe se pose au-dessus de ce que la main va prendre, là où était son repère. Hors de l'image ou derrière la tête du joueur, il revient en bas, au milieu. */
  verbe(dt, cam, W, H, sil) {
    const j = this.j, e = $('verbe'), v = j.ve ? j.vise : null, p = v?.[3]; let la = false, X = 0, Y = 0;
    if (p) { P.set(p[0], j.haut(p[0], p[1]) + (v[4] ?? hauteur(v[1])) + .18, p[1]).project(cam); X = (P.x + 1) / 2 * W; Y = (1 - P.y) / 2 * H; la = P.z < 1 && Math.abs(P.x) < .94 && Y < H * 1.05; }
    if (la !== this.vla) { this.vla = la; e.classList.toggle('la', la); if (!la) e.style.transform = ''; } if (!la) { this.vx = NaN; return; }
    if (this.vt !== v[1]) { this.vt = v[1]; this.vl = e.offsetWidth / 2; this.vx = NaN; } const [cd, cb] = this.carte(), k = Math.min(1, dt * 20); X = cl(X, this.vl + 14, W - this.vl - 14); Y = cl(Y, Math.max(X - this.vl < cd ? cb + 44 : 0, H * .16), H - 128 /* plus bas, ce sont les sous-titres */);
    if (sil && Math.abs(X - sil[0]) < this.vl + sil[2] * .4 && Y > sil[1] - sil[3] * .97 && Y - 40 < sil[1] - sil[3] * .72) X = sil[0] + (X < sil[0] ? -1 : 1) * (this.vl + sil[2] * .6 + 6); // jamais en travers de la tête du joueur
    this.vx = isFinite(this.vx) ? this.vx + (X - this.vx) * k : X; this.vy = isFinite(this.vx) && this.vy != null && Math.abs(Y - this.vy) < H * .3 ? this.vy + (Y - this.vy) * k : Y; e.style.transform = `translate(${this.vx.toFixed(1)}px,${this.vy.toFixed(1)}px) translate(-50%,-100%)`;
  }
  /** Où est la tête de chacun à l'image : [l'homme, x, y, rayon, distance, y de ses pieds]. */
  tetes(cam, W, H) {
    const j = this.j, f = H / 2 / Math.tan(cam.fov * Math.PI / 360), l = [];
    for (const q of Object.values(j.C)) { if (!q.h.g.visible || q.cache || q.trop || q.ou || !q.h.os) continue; const p = j.bouche(q); P.set(p[0], p[1] + .08, p[2]).applyMatrix4(cam.matrixWorldInverse); const d = -P.z; if (d < .3) continue; const x = W / 2 + P.x / d * f, y = H / 2 - P.y / d * f; P.set(q.x, j.haut(q.x, q.z), q.z).applyMatrix4(cam.matrixWorldInverse); l.push([q, x, y, .16 * f / d, d, H / 2 + -P.y / Math.max(.3, -P.z) * f]); }
    return l;
  }
  /** La place d'un nom, large de 2 w et haut de h : au-dessus de la tête s, sinon à sa droite, sinon à sa gauche, là où il ne touche la tête de personne d'autre. Rien si on ne voit pas cette tête : un nom posé sur un voisin est pire que pas de nom. */
  nomme(T, s, w, h, W) {
    const [, x, y, r, d] = s; if (T.some(t => t !== s && t[4] < d - .12 && (Math.hypot(t[1] - x, t[2] - y) < t[3] * 1.05 || Math.abs(t[1] - x) < t[3] * 1.5 && y > t[2] && y < t[5]))) return null;
    const libre = (X, Y) => X - w > 6 && X + w < W - 6 && Y - h > 4 && !T.some(t => { if (t === s) return false; const a = Math.max(X - w, Math.min(X + w, t[1])), b = Math.max(Y - h, Math.min(Y, t[2])); return Math.hypot(a - t[1], b - t[2]) < t[3] || t[4] < d + .3 && Math.abs(t[1] - X) < t[3] * 1.3 + w && Y > t[2] && Y - h < t[5]; });
    const l = [[x, y - r * 1.35 - 4], [x + r * 1.25 + 8 + w, y + h / 2], [x - r * 1.25 - 8 - w, y + h / 2]]; if (this.pc && libre(...l[this.pc])) return l[this.pc]; const i = l.findIndex(q => libre(...q)); this.pc = Math.max(0, i); return l[i] || null;
  }
  /** Qui parle : tant qu'on ne le connaît pas (ses cinq premières répliques), son nom s'écrit près de sa tête ; hors de l'image, une pointe à côté du texte dit de quel côté se tourner. */
  parleur(dt, cam, W, H, actif, places) {
    const j = this.j, D = j.dit_, C = D && actif && !j.v2.seq && !D.noir ? j.qui(D.q) : null, qui = C && !C.ou && !C.h.joueur && C.h.g.visible ? C : null, b = $('dit').firstElementChild; let e = this.pa;
    if (D !== this.pd) { this.pd = D; if (qui) { const n = this.connus ||= {}; n[D.q] = (n[D.q] || 0) + 1; } } const vu = qui && this.connus?.[D.q] <= 5; let cote = '';
    if (vu) { const p = j.bouche(qui); P.set(p[0], p[1] + .27, p[2]).project(cam); const dos = P.z > 1; if (dos || Math.abs(P.x) > .97) cote = (dos ? P.x < 0 : P.x > 0) ? 'dr' : 'ga'; }
    if (b && b.className !== cote) b.className = cote; if (!vu || cote) { if (e) e.hidden = true; this.ph = 0; return; }
    if (!e) { e = this.pa = document.createElement('div'); e.className = 'vu nomme'; $('reps').append(e); } e.hidden = false; if (e.textContent !== D.q) { e.textContent = D.q; this.pl = 0; } this.pl ||= e.offsetWidth / 2;
    const T = this.tetes(cam, W, H), s = T.find(t => t[0] === qui), q = s && this.nomme(T, s, this.pl, 24, W); e.style.opacity = q ? 1 : 0; if (!q) { this.ph = 0; return; }
    const X = q[0], Y = Math.max(30, q[1]), m = this.pc ? 0 : this.place(places, X, Y, this.pl, 24, 0) - Y; this.ph += (m - (this.ph ||= 0)) * Math.min(1, dt * 14); // au-dessus d'un repère qui tombe au même endroit
    e.style.transform = `translate(${X.toFixed(1)}px,${(Y + this.ph).toFixed(1)}px) translate(-50%,-100%)`;
  }
  /** La place du joueur à l'écran : un repère ne se pose pas sur lui, il passe au-dessus de sa tête. */
  silhouette(cam, W, H) { const c = this.j.c, y = this.j.haut(c.x, c.z); P.set(c.x, y + 1.80, c.z).project(cam); if (P.z > 1) return null; const X = (P.x + 1) / 2 * W, t = (1 - P.y) / 2 * H; P.set(c.x, y + .1, c.z).project(cam); const b = (1 - P.y) / 2 * H; return b - t < 40 ? null : [X, b, (b - t) * .15, b - t]; }
  /** Chaque cible garde son repère d'une image à l'autre, même quand l'ordre change. */
  reperes(l) { const pris = new Set(), m = l.map(q => { const R = this.r.find(R => !pris.has(R) && R.k === q.n + q.e); if (R) pris.add(R); return [q, R]; }); for (const p of m) if (!p[1]) { p[1] = this.r.find(R => !pris.has(R)) || this.rep(this.r.length); pris.add(p[1]); p[1].qx = NaN; } for (const R of this.r) { R.e.hidden = !pris.has(R); if (R.e.hidden) R.k = ''; } return m; }
  /** Deux repères au même endroit s'empilent : le plus proche garde sa place, l'autre monte, ou descend s'il n'y a plus de place en haut. */
  place(l, X, Y, L0, H0, haut) {
    const gene = y => l.find(q => Math.abs(q[0] - X) < q[2] + L0 - 8 && y - H0 < q[1] - 4 && y > q[1] - q[3] + 4); let y = Y, q, sens = -1;
    for (let k = 0; k < 8 && (q = gene(y)); k++) { const m = sens < 0 ? q[1] - q[3] : q[1] + H0; if (sens < 0 && m - H0 < Math.max(8, haut)) { sens = 1; y = Y; q = gene(y); y = q ? q[1] + H0 : y; } else y = m; }
    l.push([X, y, L0, H0]); return y;
  }
  /** Vue du pilote : on montre du doigt ce qui trahit le camp. */
  pilote(on) {
    const j = this.j, G = j.G; let e = this.pi; if (!on || !G.issue) { if (e) e.hidden = true; return; } if (!e) { e = this.pi = document.createElement('div'); e.className = 'vu rep'; e.innerHTML = '<b style="font-size:1.3em"></b>' + FLECHE; document.body.append(e); }
    const vu = G.issue === 'vu', p = j.autre()?.pos, q = !vu && p && !sousToit(p[0], p[1]) && sousToit(j.c.x, j.c.z) ? [p[0], p[1]] : vu ? [L.FEU.x, L.FEU.z] : [j.c.x, j.c.z]; e.hidden = !(vu || G.issue === 'decouvert'); if (e.hidden) return; e.firstChild.textContent = vu ? 'La fumée' : 'Quelqu’un à découvert'; j.cam.updateMatrixWorld(); P.set(q[0], j.haut(...q) + 1.2, q[1]).project(j.cam); e.style.transform = `translate(${((P.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - P.y) / 2 * innerHeight - 8).toFixed(1)}px) translate(-50%,-100%)`;
  }
  /** Jauge du geste : ce que le doigt doit faire, maintenant. */
  geste(actif) {
    const j = this.j, c = j.c, g = c.geste, G = j.G, e = $('geste'), o = $('ordre'), S = actif && this.on && j.v2.h?.tor.signe || null; let t = '', s = '', top = false, bas = false; const plein = g === 'fend' || g === 'cloue' || g === 'abat', aBillot = G.o.some(o => o.e === 'billot');
    const vu = actif && (S || g === 'scie' && G.coupes < L.COUPES || g === 'cloue' || g === 'abat' || g === 'fend' && (aBillot || j.frappe || j.arme)); e.hidden = !vu; if (!vu) return; e.classList.toggle('cote', !!S || g === 'abat' || g === 'fend' || g === 'scie'); e.classList.toggle('large', !!S || g === 'scie'); // à droite de ce qu'on frappe, jamais dessus
    $('an').style.display = plein && this.on && !S ? '' : 'none'; $('sc').style.display = !plein && this.on && !S ? '' : 'none'; $('mo').style.display = S ? '' : 'none';
    if (S) { // la lettre à la lampe : le signe s'allonge tant qu'on tient, il est doré une fois passé
      const trait = S.m[S.n] === '-', R = $('mor').children, or = '#ffc65c', rouge = '#e0583c'; for (let i = 0; i < R.length; i++) { const long = S.m[i] === '-', ici = i === S.n && S.tenu, u = Math.min(long ? 1 : 1.35, S.u), l = i < S.n ? long ? 60 : 16 : ici ? 16 + 44 * u : 0; R[i].setAttribute('width', l.toFixed(1)); R[i].setAttribute('fill', !ici || long && u === 1 ? or : u < 1 ? '#fff1d2' : rouge); $('mob').children[i].setAttribute('stroke', S.faute ? rouge : i === S.n ? or : '#fff1d266'); }
      if (S.faute) { t = S.faute; s = 'On reprend la lettre au début.'; } else if (S.tenu) { t = trait ? S.u < 1 ? 'Tiens…' : 'Relâche !' : S.u < 1 ? 'Relâche !' : 'Trop long'; s = trait ? 'Un trait.' : 'Un point.'; top = t === 'Relâche !'; } else { t = trait ? 'Garde le clic enfoncé' : 'Un clic bref'; s = trait ? S.n ? 'Encore un trait.' : 'Un trait.' : 'Un point.'; top = true; } bas = S.tenu; }
    else if (g === 'scie') { const sens = j.bout === 'g' ? -1 : 1, m = cl((j.us * sens + 1) / 2), lui = [G.g, G.d].find(q => q && q !== j.net.self.id), n = lui === 'Paulo' ? 'Paulo' : j.autre()?.name || 'L’autre'; bas = !!j.tire; if (Math.abs(j.us - (this.lame ?? 9)) > .004) { this.lame = j.us; this.tlame = j.t; } const arret = j.t - this.tlame > .7 && m < (j.bout === 'g' ? .56 : .48); // la lame dort au milieu, personne ne tire : c'est à celui qui en est le plus loin
      if (G.coince) { t = 'Relâche le clic'; s = 'Vous tirez tous les deux, ça coince.'; top = true; } else if (j.tire && (m > .9 || G.fs === j.bout)) { t = 'Relâche le clic'; s = `${n} ramène la lame.`; top = true; } else if (j.tire) { t = 'Tire…'; s = 'Garde le clic enfoncé.'; } else if (m < .16 || arret) { t = 'Garde le clic enfoncé'; s = 'À toi de tirer la lame.'; top = true; } else { t = `${n} tire`; s = 'Attends que la lame revienne au bout.'; }
      if (G.coupes === 0 && !this.tirees && !j.tire && m >= .16 && (lui === 'Paulo' ? m < .84 : m < (j.bout === 'g' ? .56 : .48)) /* à deux, un seul commence */) { t = 'Garde le clic enfoncé'; s = 'Tu tires la lame vers toi.'; top = true; } if (j.tire) this.tirees = 1; $('scp').setAttribute('cx', 16 + m * 198); $('scc').setAttribute('width', (G.cp * 218).toFixed(1)); }
    else { const F = g !== 'cloue', v = cl(c.f / .5), z = F ? .84 : .70; bas = j.arme; $('anz').setAttribute('d', arc(30, z, 1)); $('anv').setAttribute('d', arc(30, 0, j.arme ? v : 0)); $('anv').setAttribute('stroke', v > z ? '#ffc65c' : '#fff1d2');
      if (j.frappe) { t = this.mot || ''; s = g === 'abat' && G.r ? `${Math.floor(G.r.a.n * 5 + .02)} sur 5` : ''; } else if (!j.arme) { t = 'Garde le clic enfoncé'; s = g === 'abat' ? 'La hache part en arrière.' : F ? 'La hache monte.' : 'Le marteau monte.'; } else if (F && j.leveT > 2.4) { t = 'Relâche, tu fatigues'; top = true; } else if (v > z) { t = 'Relâche !'; s = 'C’est le moment de frapper.'; top = true; } else { t = 'Attends…'; s = 'Relâche quand la jauge est dorée.'; } }
    // le geste est su : la jauge suffit, les mots ne reviennent que si ça coince
    this.dirait = t; const su = this.su ||= {}, F = !!j.frappe; if (F && !this.fr && this.mot === 'Bien frappé') su[g] = (su[g] || 0) + 1; this.fr = F; if (!S && (g === 'scie' ? G.coupes >= 1 && !G.coince && !(j.t - this.tlame > 2) : (su[g] || 0) >= 3 && !(j.arme && j.leveT > 2.4) && !(F && this.mot !== 'Bien frappé'))) t = s = '';
    const k = t + '|' + s; if (k !== this.og) { this.og = k; e.classList.toggle('su', !t && !s); o.textContent = t; const m = document.createElement('small'); m.textContent = s || '\u00a0'; o.append(m); } o.classList.toggle('top', top); $('clg').setAttribute('fill', bas ? '#ffc65c' : 'none');
  }
}
