{ const s = __b.jeu.son, d = s.dit; window.__sans = new Set(); s.dit = (t, p) => { const r = d.call(s, t, p); if (!r) __sans.add(t); return r; }; } // les répliques qui n'ont pas de voix
(() => {
  const J = __b.jeu, $ = i => document.getElementById(i), dt = 1 / 30; let T = 0; J.__t = 1; window.__T = 0;
  const jr = new Map(), etat = { cle:null, depuis:0, lu:0, E:0, bloque:0, pos:null, cote:1, evite:0, derE:-9, clic:0, dr:0, avd:null, alT:0 };
  window.__jr = () => [...jr.values()].map(v => [v.n, v.s, v.ph]);
  const pas = () => { J.__t += dt; T += dt; window.__T = T; J.pas(dt, J.__t); if (window.__film && __b.hommes?.maj) { J.camera(__b.cam); __b.cam.updateMatrixWorld(); __b.hommes.maj(FAUX, J.__t, J.moi, { x:0, y:1, z:0 }, null); } else J.apresCorps(dt); J.camera(__b.cam); if (window.__suivi && T - (etat.tr || 0) > 2) { etat.tr = T; const c = J.c; (window.__tr ||= []).push([+T.toFixed(0), +c.x.toFixed(2), +c.z.toFixed(2), c.geste || '', J.key.KeyW ? 'W' : '', J.key.KeyA ? 'A' : J.key.KeyD ? 'D' : '', etat.ch?.l.length || 0, (etat.ch?.l[0] || []).map(v => +v.toFixed(2)).join(',')].join(' ')); } };
  const FAUX = { setRenderTarget() {}, clear() {}, render() {} }; // en film, les corps bougent à chaque pas, comme à l'écran
  const alea = (a, b) => a + Math.random() * (b - a);
  // la souris : on tourne la tête vers le but, à vitesse humaine
  const regarde = (x, z) => { const c = J.c, a = Math.atan2(x - c.x, z - c.z), e = Math.atan2(Math.sin(a - J.cy), Math.cos(a - J.cy)); J.cy += Math.max(-3.2 * dt, Math.min(3.2 * dt, e * .25)); return Math.abs(e); };
  const stop = () => { J.key.KeyW = J.key.KeyA = J.key.KeyD = J.key.ShiftLeft = 0; };
  // il voit les obstacles et les contourne : un chemin sur une grille de 25 cm, refait quand le but bouge ou qu'il est coincé
  const L = J.L, chemin = (bx, bz) => { const c = J.c, m = 9, p = .2, x0 = Math.min(c.x, bx) - m, z0 = Math.min(c.z, bz) - m, nx = Math.ceil((Math.abs(c.x - bx) + 2 * m) / p), nz = Math.ceil((Math.abs(c.z - bz) + 2 * m) / p), D = new Float32Array(nx * nz).fill(1e9), O = new Uint8Array(nx * nz), I = (x, z) => Math.max(0, Math.min(nz - 1, Math.round((z - z0) / p))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x - x0) / p))); const g = J.obs, bo = g.borne;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * p, z = z0 + j * p; let ok = L.libre(g, x, z, .27); if (ok && bo) { const [a, b] = bo(x, z); ok = Math.hypot(a - x, b - z) < .05; } else if (ok && Math.hypot(x, z) > 14.9) ok = false; O[j * nx + i] = ok ? 0 : 1; }
    const but = I(bx, bz), dep = I(c.x, c.z); D[but] = 0; let f = [but]; while (f.length) { const n = []; for (const k of f) { const i = k % nx, j = k / nx | 0; for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) { const a = i + dx, b = j + dz; if (a < 0 || b < 0 || a >= nx || b >= nz || !dx && !dz) continue; const q = b * nx + a, w = D[k] + Math.hypot(dx, dz) * (O[q] ? 40 : 1); if (w < D[q] - 1e-3) { D[q] = w; n.push(q); } } } f = [...new Set(n)]; }
    const l = []; let k = dep, g0 = 0; while (k !== but && g0++ < 2000) { const i = k % nx, j = k / nx | 0; let m = D[k], r = k; for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) { const a = i + dx, b = j + dz; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const q = b * nx + a; if (D[q] < m) { m = D[q]; r = q; } } if (r === k) break; k = r; l.push([x0 + (k % nx) * p, z0 + (k / nx | 0) * p]); } l.push([bx, bz]); return l; };
  const avance = (x, z, arret) => { const c = J.c, D = Math.hypot(x - c.x, z - c.z); const P = etat.ch; if (!P || Math.hypot(P.x - x, P.z - z) > .5 || T - P.t > 6) etat.ch = { x, z, t:T, l:chemin(x, z) }; const l = etat.ch.l; while (l.length > 1 && Math.hypot(l[0][0] - c.x, l[0][1] - c.z) < .55) l.shift(); const [tx, tz] = l[0] || [x, z], e = regarde(tx, tz); if (etat.evite > 0) { etat.evite -= dt; J.key.KeyW = 0; J.key[etat.cote > 0 ? 'KeyA' : 'KeyD'] = 1; J.key[etat.cote > 0 ? 'KeyD' : 'KeyA'] = 0; return D; } J.key.KeyA = J.key.KeyD = 0; J.key.KeyW = D > arret && e < 1.0 ? 1 : 0; J.key.ShiftLeft = D > 5 ? 1 : 0;
    if (J.key.KeyW) { etat.bloque += dt; if (etat.bloque > 1.4) { const q = etat.pos; if (q && Math.hypot(q[0] - c.x, q[1] - c.z) < .35) { etat.cote *= -1; etat.evite = alea(.3, .8); etat.essais = (etat.essais || 0) + 1; etat.ch = null; } etat.pos = [c.x, c.z]; etat.bloque = 0; } } return D; };
  const E = () => { if (T - etat.derE < .55 || window.__jamais && J.vise && window.__jamais.test(J.vise[1])) return; etat.derE = T; J.v2.touche('KeyE') || J.action(); };
  const dors = ms => new Promise(r => setTimeout(r, ms));
  // ce que le repère annonce, et le verbe qui doit s'afficher devant lui ; un autre verbe à cet endroit masque le bon
  const VERBES = [[/^Les armes/, /Prendre un paquet/], [/^(Paulo|Baptiste|Gaspard)$/, /^(Donner|Dire)/], [/^Le blessé/, /blessé|bout/], [/^Le feu$/, /Brûler|feu/], [/^Les papiers$/, /papiers/], [/^Du bois mort|^Encore une$/, /bois mort/], [/branches vertes|branches de sapin|Encore une brassée/, /branches de sapin/], [/^La hache|Prendre la hache/, /hache/], [/^Les lits/, /Étaler/], [/^Le tronc|L’autre bout/, /tronc|bout/], [/Prendre la scie/, /scie/], [/Porter ce rondin/, /rondin/], [/Poser le rondin/, /billot/], [/bûche/i, /bûches|encore/], [/Empiler/, /Empiler/], [/Clouer|Tenir la toile/, /Clouer|Tenir/], [/^La toile|Dérouler/, /toile/], [/^Le sapin mort/, /Abattre/]];
  const convient = (n, v) => { const r = VERBES.find(([a]) => a.test(n)); return !r || r[1].test(v); };
  window.__tour = async (duree = 40) => {
    const t0 = T;
    while (T - t0 < duree) {
      const G = J.G, B = J.guide.b, S = B ? B.t : J.intro ? '(ouverture)' : J.v2.seq ? '(carton)' : '(rien)', cj = G.ph + '|' + S, cle = cj + (B?.n ? '|' + B.n.map(n => n[1]).join(',') : '');
      if (!jr.has(cj)) jr.set(cj, { n:S, s:0, ph:G.ph }); jr.get(cj).s += dt;
      if (G.ph === 'noms' && $('fin').hidden && T - (etat.ap ||= T) < 100) { stop(); const i = document.querySelector('#appel .inv'); if (i && !i.hidden) { etat.rep = (etat.rep || 0) + dt; if (etat.rep > .9) { etat.rep = 0; J.v2.touche('KeyE'); } } pas(); continue; }
      if (G.ph === 'noms' || !$('fin').hidden) { stop(); for (let i = 0; i < 60; i++) pas(); return { nouveau:1, fin:1, T, ph:G.ph, t:'Bilan' }; }
      if (cle !== etat.cle) { etat.cle = cle; etat.depuis = 0; etat.lu = B ? B.urgent ? alea(.35, .7) : alea(1.2, 2.2) : 0; etat.alT = 0; etat.essais = 0; etat.choix = window.__libre && B?.doux ? Math.random() * Math.min(4, (B.l || []).length) | 0 : 0; pas(); return { nouveau:1, T, ph:G.ph, t:S + (B?.n ? ' [' + B.n.map(n => n[0].slice(0, 22) + ' ' + n[1] + '/' + n[2]).join(' ; ') + ']' : ''), s:B?.s, l:(B?.l || []).map(l => l.n).join(', ') }; }
      etat.depuis += dt; const lent = B ? 100 : 60; if (etat.depuis > lent * (1 + etat.alT)) { etat.alT++; const c = J.c; return { alerte:`${Math.round(etat.depuis)} s sur « ${S} » ; à ${B?.l?.[0] ? Math.hypot(B.l[0].x - c.x, B.l[0].z - c.z).toFixed(1) + ' m du repère' : 'aucun repère'} ; verbe : ${J.vise?.[1] || 'aucun'} ; geste : ${c.geste || '-'} ; position ${c.x.toFixed(1)}, ${c.z.toFixed(1)} ; essais ${etat.essais || 0}`, T, ph:G.ph, t:S }; }
      // il lit la consigne avant d'agir
      if (etat.lu > 0) { etat.lu -= dt; stop(); pas(); continue; }
      const c = J.c, ordre = J.guide.og?.split('|')[0] || '', v = J.vise?.[1] || '', tx = B ? B.t + ' ' + B.s : '';
      // 1. un geste en cours : on suit la jauge
      if (c.geste === 'scie' || c.geste === 'fend' || c.geste === 'cloue' || c.geste === 'abat') { stop(); if (!$('geste').hidden) { if (/^(Garde le clic|Tire)/.test(ordre) || ordre === 'Attends…') { if (!etat.clic) { etat.clic = 1; J.clic(true); } } else if (/^(Rel|L)âche/.test(ordre)) { if (etat.clic) { etat.lache = (etat.lache || 0) + dt; if (etat.lache > .16) { etat.lache = 0; etat.clic = 0; J.clic(false); } } } else if (etat.clic) { etat.clic = 0; J.clic(false); } } else if (etat.clic) { etat.clic = 0; J.clic(false); }
        if (c.geste === 'fend' && v && /Poser|Ramasser|encore/.test(v) && !J.arme && !J.frappe) E(); // la hache en main, un verbe s'affiche
        if (c.geste === 'fend' && $('geste').hidden && B?.l?.[0] && Math.hypot(B.l[0].x - c.x, B.l[0].z - c.z) > 1.4) { J.key.KeyW = 1; } pas(); continue; }
      if (etat.clic) { etat.clic = 0; J.clic(false); }
      if (c.geste || J.va || J.v2.seq || J.intro || J.fondu) { stop(); if (J.intro && T > 3) J.passe(); pas(); continue; }
      // 2. la lampe : un trait, un point, un trait (temps réel, comme au doigt)
      if (/à la lampe/.test(S)) { stop(); const reste = '-.-'.slice((G.h.code || '').length); if (reste && T - (etat.lampe || -9) > .7) { etat.lampe = T; J.clic(true); await dors(reste[0] === '-' ? 480 : 90); J.clic(false); } pas(); continue; }
      // le sentier : épauler, amener la mire sur un soldat, une rafale courte, puis attendre qu'ils se relèvent
      if (/R : retire/.test(tx)) { stop(); J.droit = false; J.v2.touche('KeyR'); for (let i = 0; i < 20; i++) pas(); continue; }
      if (/^(Tiens |La relève arrive)/.test(S) && !(B.l || []).length) { stop(); J.droit = true; const s = (J.v2.h.sol || []).map(s => s.userData.p || [s.position.x, s.position.z]).map(p => [Math.hypot(p[0] - c.x, p[1] - c.z), p]).sort((a, b) => a[0] - b[0])[0]; if (s) { const k = __b.cam.position, [x, z] = s[1], D = Math.hypot(x - k.x, z - k.z), a = Math.atan2(x - k.x, z - k.z), e = Math.atan2(Math.sin(a - J.cy), Math.cos(a - J.cy)), h = J.haut(x, z) + .8 - k.y, ep = -Math.atan2(h, D) - J.cp; J.cy += Math.max(-1.6 * dt, Math.min(1.6 * dt, e * .22)); J.cp += Math.max(-1.2 * dt, Math.min(1.2 * dt, ep * .22)); etat.tirs ||= 0; if (Math.abs(e) < .02 && Math.abs(ep) < .03 && !/couchés/.test(tx) && T - (etat.tir || -9) > .9) { etat.tir = T; etat.tirs++; J.clic(true); pas(); J.clic(false); } } pas(); continue; }
      if (/^Plus une cartouche/.test(S)) { J.droit = false; J.key.KeyS = 1; for (let i = 0; i < 70; i++) pas(); J.key.KeyS = 0; pas(); continue; }
      // 3. les clics demandés par la consigne
      if (/clic droit/i.test(tx) && !/clic gauche/i.test(tx.split(/clic droit/i)[0])) { stop(); etat.dr = (etat.dr || 0) + dt; J.droit = etat.dr % 1.2 < .35; pas(); if (!/clic droit/i.test(J.guide.b ? J.guide.b.t + J.guide.b.s : '')) { J.droit = false; etat.dr = 0; } continue; } J.droit = false;
      if (/clic gauche/i.test(tx)) { etat.cg = (etat.cg || 0) + dt; if (etat.cg > 1.1) { etat.cg = 0; J.clic(true); pas(); J.clic(false); } }
      if (/\(T\)/.test(tx) && !(B.l || []).length || /Siffle le décrochage|Décroche/.test(S)) { etat.t = (etat.t || 0) + dt; if (etat.t > 1.2) { etat.t = 0; J.v2.touche('KeyT'); } }
      // 4. la cuisine : trois objets, un mot à la mère, puis la porte
      if (G.ph === 'cuisine') { const cu = G.h.cu[J.net.self.id], K = J.v2.h.cu?.[J.v2.h.ordre()], O = K?.g.position; if (!K) { stop(); pas(); continue; } if (cu && !cu.parti) { const veut = __mus.filter(k => !cu.m.includes(k)); if (!cu.mere && !G.h.frappe) { const m = K.mere.position; if (v === 'Embrasser ta mère') { stop(); E(); } else avance(O.x + m.x, O.z + m.z, .9); } else if (veut.length && !G.h.frappe) { const o = K.obj[veut[0]].position; if (/^Prendre/.test(v) && v.includes({ pain:'le pain', chandail:'le chandail', couteau:'le couteau', photo:'la photo', souliers:'les souliers' }[veut[0]])) { stop(); E(); } else avance(O.x + o.x, O.z + o.z, .5); } else { const l = B?.l?.[0]; if (/^Sortir/.test(v)) { stop(); E(); } else if (l) avance(l.x, l.z, .3); else { const d = K.derriere || J.v2.h.porte || null; const Q = window.__porte; if (Q) avance(O.x + Q[0], O.z + Q[1] + .3, .3); else stop(); } } } else stop(); pas(); continue; }
      // 5. le vote : on va vers son choix
      if (/Décide/.test(S)) { const l = B.l.find(l => /Garder/.test(l.n) === (__vote === 'feu')); if (new RegExp(__vote === 'feu' ? 'garder le feu' : 'éteindre le feu').test(v)) { stop(); E(); } else avance(l.x, l.z, .6); pas(); continue; }
      // 6. le convoi à deux : les rôles, puis le guetteur qui siffle quand il voit le camion
      if (/Choisis ton rôle/.test(S)) { stop(); J.v2.touche(__role); pas(); continue; }
      if (/^(Guette le camion|Siffle quand son nez)/.test(S)) { stop(); const cx = G.cv?.cam?.x ?? -99, voit = /^Guette/.test(S) ? cx > -44 : cx + 3.2 >= 2 - 2.6; if (voit) { etat.sv = (etat.sv || 0) + dt; if (etat.sv > .3) { etat.sv = 0; J.v2.touche('KeyT'); } } else etat.sv = 0; pas(); continue; }
      if (/^(C’est au poseur|Hors de la route)/.test(S) && !(B.l || []).length) { stop(); pas(); continue; }
      if (/chauffeur revient/.test(S)) { stop(); J.clic(true); pas(); J.clic(false); for (let i = 0; i < 20; i++) pas(); continue; }
      // la manette : seulement au signal
      if (G.ph === 'convoi' && /^(Attends le signal|Le camion arrive|Quelqu’un passe)/.test(S)) { stop(); pas(); continue; }
      if (/^(Ne bouge plus|Attends|Marcel arrive|Écoute|Tout est caché|Regarde)/.test(S)) { stop(); pas(); continue; }
      // 7. sinon : on va au repère, et on appuie quand le verbe s'affiche
      let l = B?.l?.[0]; if (B?.doux && etat.choix) { if (!etat.vise || etat.viseC !== etat.cle) { etat.vise = B.l[etat.choix]?.n; etat.viseC = etat.cle; } l = B.l.find(q => q.n === etat.vise) || l; } if (l) { const D = Math.hypot(l.x - c.x, l.z - c.z); if (v && D < 1.1 && !convient(l.n, v)) { etat.masque = (etat.masque || 0) + dt; if (etat.masque > 1.5) { etat.masque = -30; pas(); return { alerte:`0 s : « ${v} » masque le repère « ${l.n} » à ${D.toFixed(1)} m`, T, ph:G.ph, t:S }; } } if (v && D < 2.9 && convient(l.n, v) && !/^(Quitter|Siffler le décrochage)/.test(v)) { stop(); etat.vu = (etat.vu || 0) + dt; if (etat.vu > .35) { etat.vu = 0; E(); } } else { etat.vu = 0; avance(l.x, l.z, .25); } }
      else { stop(); if (/^Maintenant/.test(S) && v) E(); else if (/^Tiens le sentier/.test(S)) ; else if (v && B && etat.depuis > 6 && !/^(Quitter|Verser|Remettre)/.test(v)) E(); }
      pas();
    }
    return { T, ph:J.G.ph, t:etat.cle };
  };
})();
