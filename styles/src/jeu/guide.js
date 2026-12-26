// Ce que le joueur doit comprendre sans aide : quoi faire maintenant, où, pourquoi, et comment faire le geste.
import * as THREE from 'three';
import * as L from './lieux.js';
import { assez, charbon } from './recolte.js';
const $ = i => document.getElementById(i), P = new THREE.Vector3(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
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
  const scier = { t:a && (G.g === a.id || G.d === a.id) ? `Scie le tronc avec ${nomA}` : 'Scie le tronc avec Paulo', s:'Quatre coupes donnent les cinq rondins pour tenir la nuit.', p:[G.coupes, L.COUPES] }, fendre = { t:'Fends les rondins à la hache', s:'Une bûche fendue sèche et brûle mieux.', p:[D.length / 2, L.N_BILLETS] }, rentrer = { t:pluie ? 'Rentre les bûches, vite' : 'Porte les bûches sous le toit', s:mouil ? `${mouil} bûche${mouil > 1 ? 's ont' : ' a'} pris l’eau (en bleu). Le bois mouillé fume.` : pluie ? 'Le bois mouillé fume, et la fumée se voit de loin.' : G.r ? 'Sous la neige, elles prennent l’eau en une heure.' : 'La pluie arrive. Il faut les mettre au sec.', p:[rang, 10, mouil], mouille:pluie }, clouer = { t:'Ferme l’abri avec la toile', s:pluie ? 'Sinon il pleuvra sur les paillasses.' : 'Quatre clous, deux par poteau.', p:[G.clous.filter(v => v >= 1).length, 4] };
  if (g === 'scie') return scier; const sur = G.o.some(o => o.e === 'billot'), apporte = G.r?.pl != null && !sur ? { ...fendre, s:'Paulo t’apporte le rondin suivant.' } : null; if (g === 'fend' && !(c.geste === 'fend' && !sur && !j.frappe)) return fendre; if (g === 'fend' && apporte) return apporte; if (g === 'cloue') return clouer; if (g === 'tient') return { ...clouer, t:`Tiens la toile pour ${nomA}` };
  const suite = () => {
    if (main.some(o => o.k === 'b')) return G.o.some(o => o.e === 'billot') ? { ...fendre, s:'Le billot est pris. Pose ton rondin (touche G) ou attends.', l:[lieu(bi.x, bi.z, 'Billot', 1.15)] } : { ...fendre, l:[lieu(bi.x, bi.z, 'Poser le rondin ici', 1.0)] };
    if (main.length) { const o = main.length < 4 && pres(sol('d')); return o && Math.hypot(o.x - c.x, o.z - c.z) < 1.7 ? { ...rentrer, s:`Tu en portes ${main.length} sur 4. Prends-en d’autres.`, l:[lieu(o.x, o.z, 'Encore une bûche', .35)] } : { ...rentrer, l:[lieu(...por, 'Empiler au sec', 1.2)] }; }
    const luiC = j.pris === 'cloue';
    // toile commencée et abri tout proche : on finit les clous avant de repartir au bois
    const [ax, az] = L.abri(1.9, 0), reste = G.toile && G.clous.some(v => v < 1), clou = () => { const i = luiC ? 1 - j.luiExtra % 2 : [0, 1].sort((p, q) => Math.hypot(L.CLOUS[p].pied[0] - c.x, L.CLOUS[p].pied[1] - c.z) - Math.hypot(L.CLOUS[q].pied[0] - c.x, L.CLOUS[q].pied[1] - c.z)).find(k => G.clous[k] < 1 || G.clous[k + 2] < 1); return { ...clouer, t:luiC ? `Tiens la toile pour ${nomA}` : clouer.t, l:[lieu(...L.CLOUS[i].pied, luiC ? 'Tenir la toile' : 'Clouer ici', 1.55)] }; };
    const ds = sol('d'), bs = sol('b'), luiF = j.pris === 'fend', luiS = a && (G.g === a.id || G.d === a.id);
    if (reste && Math.hypot(ax - c.x, az - c.z) < 4) return clou();
    if (G.o.some(o => o.e === 'billot') && !luiF) return { ...fendre, l:[lieu(bi.x, bi.z, 'Prendre la hache', 1.25)] };
    if (G.coupes < L.COUPES && !(luiS && G.g !== 'Paulo' && G.d !== 'Paulo' && G.g && G.d)) { const e = !G.g || (G.g === 'Paulo' && a) || !a ? 'g' : 'd'; return { ...scier, l:[lieu(L.coupeX(G.coupes), L.SCIE.z + (e === 'g' ? -.45 : .45), 'Prendre la scie', 1.25)] }; }
    if (ds.length && (luiF || (pluie && ds.length >= 3) || !bs.length)) { const o = pres(ds); return { ...rentrer, l:[lieu(o.x, o.z, 'Ramasser les bûches', .4)] }; }
    if (apporte && !luiF) return { ...apporte, l:[lieu(bi.x, bi.z, 'Au billot', 1.15)] };
    if (bs.length) { const o = pres(bs); return { ...fendre, l:[lieu(o.x, o.z, 'Porter ce rondin au billot', .45)] }; }
    if (!G.toile) return { ...clouer, l:[lieu(...L.ROULEAU, 'Dérouler la toile', .6)] };
    if (reste) return clou();
    if (rang < 10) return { ...rentrer, s:`${a ? nomA : 'Quelqu’un'} rapporte les dernières.` };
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
    if (k !== this.cle && (!actif || this.tk > .1 && (this.td > 1.3 || !B || B.urgent || B.t === this.titre))) { const gros = !B || B.t !== this.titre; if (gros) this.td = 0; this.cle = k; this.titre = B?.t; $('but').hidden = !B; if (B) { $('butt').textContent = B.t; $('buts').textContent = B.s; $('but').classList.toggle('mouille', !!B.mouille); const [f, n, m = 0] = B.p || [0, 0]; $('pas').replaceChildren(...Array.from({ length:n }, (_, i) => { const e = document.createElement('i'); if (i < f) e.className = i >= f - m ? 'f m' : 'f'; return e; })); $('liste').replaceChildren(...(B.n || []).map(([s, f, t]) => { const e = document.createElement('li'), b = document.createElement('b'); e.textContent = s; if (t) { b.textContent = `${f} sur ${t}`; e.append(b); if (f >= t) e.className = 'fait'; } return e; })); if (gros) { this.age = 0; if (!B?.doux || !this.listeVue) j.son.note?.(); if (B?.doux) this.listeVue = 1; } else this.age = Math.min(this.age, B.doux ? 7 : 4); } }
    this.age = (this.age || 0) + dt; $('but').classList.toggle('neuf', this.age < 8); const vus = this.vus = !B?.doux || j.rec.visibles(this.age); $('but').classList.toggle('plie', !vus);
    const l = this.on && B?.l || [], W = innerWidth, H = innerHeight, c = j.c, places = [], main = c.geste && !/^(table|assis)$/.test(c.geste); let bord = 0; let sil = null; if (l.length) { sil = this.silhouette(cam, W, H); if (sil) places.push(sil); } for (const [q, R] of this.reperes(l)) {
      if (R.k !== q.n + q.e) { R.k = q.n + q.e; R.n.textContent = q.n; R.x.textContent = q.e; R.l = 0; }
      // une autre cible : le repère apparaît à sa place, il n'y glisse pas
      if (!(Math.hypot(q.x - R.qx, q.z - R.qz) < 1.2)) { R.x0 = R.y0 = NaN; R.e.style.transition = 'none'; R.e.style.opacity = 0; void R.e.offsetWidth; R.e.style.transition = ''; } R.qx = q.x; R.qz = q.z; const D = Math.hypot(q.x - c.x, q.z - c.z); P.set(q.x, j.haut(q.x, q.z) + q.h + .28 + .04 * Math.sin(j.t * 3), q.z).project(cam); const dos = P.z > 1; let x = P.x, y = P.y; if (dos) { x = -x; y = -1; } const mx = 1 - 190 / W, haut = 1 - 260 / H; if (dos && Math.abs(x) < mx) x = x < 0 ? -mx : mx; const cote = dos || Math.abs(x) > mx; if (cote && B.doux && bord++) { R.e.style.opacity = 0; R.x0 = NaN; continue; } /* dans la liste libre, une seule flèche au bord : la plus proche */ x = cl(x, -mx, mx); y = cl(y, -.34, haut);
      if (!R.l) { R.l = R.e.offsetWidth / 2; R.H = R.e.offsetHeight; } let X = (x + 1) / 2 * W, Y = (1 - y) / 2 * H; const [cd, cb] = this.carte(), sousCarte = X - R.l < cd; if (sousCarte && Y - R.H < cb) Y = cb + R.H; const Y0 = Y; Y = this.place(places, X, Y, R.l, R.H, sousCarte ? cb : 0); if (sil && !cote && Y > H * .88) { X = sil[0] + sil[2] + R.l + 12; Y = Y0; } /* plus bas, ce sont les sous-titres : il se met à côté de lui */ R.x0 = !isFinite(R.x0 ?? NaN) || Math.abs(X - R.x0) > W * .5 ? X : R.x0 + (X - R.x0) * Math.min(1, dt * 22); R.y0 = !isFinite(R.y0 ?? NaN) ? Y : R.y0 + (Y - R.y0) * Math.min(1, dt * 22); R.e.style.transform = `translate(${R.x0.toFixed(1)}px,${R.y0.toFixed(1)}px) translate(-50%,-100%)`; R.f.style.transform = cote ? `rotate(${x < 0 ? 90 : -90}deg)` : ''; const t = D > 2.2 ? `${Math.round(D)} m` : ''; if (R.t !== t) { if (!R.t !== !t) R.l = 0; R.t = t; R.d.textContent = t; }
      // tout près, le verbe à l'écran prend le relais
      R.e.style.opacity = !vus || main || (l.length < 2 || B.doux) && j.vise && D < 2.6 ? 0 : 1; }
    this.geste(actif);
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
    const j = this.j, c = j.c, g = c.geste, G = j.G, e = $('geste'), o = $('ordre'); let t = '', s = '', top = false, bas = false; const plein = g === 'fend' || g === 'cloue' || g === 'abat', aBillot = G.o.some(o => o.e === 'billot');
    const vu = actif && (g === 'scie' && G.coupes < L.COUPES || g === 'cloue' || g === 'abat' || g === 'fend' && (aBillot || j.frappe || j.arme)); e.hidden = !vu; if (!vu) return; e.classList.toggle('cote', g === 'abat' || g === 'fend' || g === 'scie'); e.classList.toggle('large', g === 'scie'); // à droite de ce qu'on frappe, jamais dessus
    $('an').style.display = plein && this.on ? '' : 'none'; $('sc').style.display = !plein && this.on ? '' : 'none';
    if (g === 'scie') { const sens = j.bout === 'g' ? -1 : 1, m = cl((j.us * sens + 1) / 2), lui = [G.g, G.d].find(q => q && q !== j.net.self.id), n = lui === 'Paulo' ? 'Paulo' : j.autre()?.name || 'L’autre'; bas = !!j.tire; if (Math.abs(j.us - (this.lame ?? 9)) > .004) { this.lame = j.us; this.tlame = j.t; } const arret = j.t - this.tlame > .7 && m < (j.bout === 'g' ? .56 : .48); // la lame dort au milieu, personne ne tire : c'est à celui qui en est le plus loin
      if (G.coince) { t = 'Relâche le clic'; s = 'Vous tirez tous les deux, ça coince.'; top = true; } else if (j.tire && (m > .9 || G.fs === j.bout)) { t = 'Relâche le clic'; s = `${n} ramène la lame.`; top = true; } else if (j.tire) { t = 'Tire…'; s = 'Garde le clic enfoncé.'; } else if (m < .16 || arret) { t = 'Garde le clic enfoncé'; s = 'À toi de tirer la lame.'; top = true; } else { t = `${n} tire`; s = 'Attends que la lame revienne au bout.'; }
      if (G.coupes === 0 && !this.tirees && !j.tire && m >= .16 && (lui === 'Paulo' ? m < .84 : m < (j.bout === 'g' ? .56 : .48)) /* à deux, un seul commence */) { t = 'Garde le clic enfoncé'; s = 'Tu tires la lame vers toi.'; top = true; } if (j.tire) this.tirees = 1; $('scp').setAttribute('cx', 16 + m * 198); $('scc').setAttribute('width', (G.cp * 218).toFixed(1)); }
    else { const F = g !== 'cloue', v = cl(c.f / .5), z = F ? .84 : .70; bas = j.arme; $('anz').setAttribute('d', arc(30, z, 1)); $('anv').setAttribute('d', arc(30, 0, j.arme ? v : 0)); $('anv').setAttribute('stroke', v > z ? '#ffc65c' : '#fff1d2');
      if (j.frappe) { t = this.mot || ''; s = g === 'abat' && G.r ? `${Math.floor(G.r.a.n * 5 + .02)} sur 5` : ''; } else if (!j.arme) { t = 'Garde le clic enfoncé'; s = g === 'abat' ? 'La hache part en arrière.' : F ? 'La hache monte.' : 'Le marteau monte.'; } else if (F && j.leveT > 2.4) { t = 'Relâche, tu fatigues'; top = true; } else if (v > z) { t = 'Relâche !'; s = 'C’est le moment de frapper.'; top = true; } else { t = 'Attends…'; s = 'Relâche quand la jauge est dorée.'; } }
    // le geste est su : la jauge suffit, les mots ne reviennent que si ça coince
    this.dirait = t; const su = this.su ||= {}, F = !!j.frappe; if (F && !this.fr && this.mot === 'Bien frappé') su[g] = (su[g] || 0) + 1; this.fr = F; if (g === 'scie' ? G.coupes >= 1 && !G.coince && !(j.t - this.tlame > 2) : (su[g] || 0) >= 3 && !(j.arme && j.leveT > 2.4) && !(F && this.mot !== 'Bien frappé')) t = s = '';
    const k = t + '|' + s; if (k !== this.og) { this.og = k; e.classList.toggle('su', !t && !s); o.textContent = t; const m = document.createElement('small'); m.textContent = s || '\u00a0'; o.append(m); } o.classList.toggle('top', top); $('clg').setAttribute('fill', bas ? '#ffc65c' : 'none');
  }
}
