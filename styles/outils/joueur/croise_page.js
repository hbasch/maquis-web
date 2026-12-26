// CROISE=1 (joueur.mjs, joueur2.mjs) : deux hommes l'un dans l'autre, un homme dans le décor. À chaque pas de jeu, la place de chacun ; ce qui dure plus d'un cinquième de seconde est gardé, avec la consigne, l'heure et l'endroit.
// « vu » : les secondes où c'était dans l'image, à moins de quinze mètres. Une étreinte, un homme assis sur sa bûche ou couché sur son lit s'y trouvent aussi : à lire, pas à compter.
window.__croise = () => {
  const J = window.__b.jeu, L = J.L, cours = new Map(), E = window.__cr = [], pas = J.pas, P = J.cam.position.clone();
  const vu = (x, y, z) => { P.set(x, y, z); if (P.distanceTo(J.cam.position) > 15) return false; P.project(J.cam); return P.z < 1 && Math.abs(P.x) < 1 && Math.abs(P.y) < 1; };
  const note = (cle, qui, d, x, z, dt, bas) => { let e = cours.get(cle); if (!e) cours.set(cle, e = { qui, d, x, z, s:0, vu:0, T:window.__T || J.__t || 0, ph:J.G.ph, t:J.guide.b?.t || '', g:'' }); e.k = 1; e.s += dt; if (vu(x, J.haut(x, z) + 1, z)) e.vu += dt; if (bas ? d < e.d : d > e.d) { e.d = d; e.x = x; e.z = z; } };
  J.pas = function (dt, t) {
    const r = pas.call(this, dt, t); for (const e of cours.values()) e.k = 0;
    const l = Object.entries(J.C).filter(([, c]) => c.h.g.visible && c.h.g.parent && Number.isFinite(c.x));
    for (let i = 0; i < l.length; i++) { const [a, A] = l[i], g = q => q.geste ? (q.geste.k || q.geste.n || 'geste') : q.assis ? 'assis' : '';
      for (let k = i + 1; k < l.length; k++) { const [b, B] = l[k], d = Math.hypot(A.x - B.x, A.z - B.z); if (d < .40) { note(a + b, `${a} et ${b}`, d, (A.x + B.x) / 2, (A.z + B.z) / 2, dt, true); cours.get(a + b).g ||= [g(A), g(B)].join('/'); } }
      const [x, z] = L.pousse(J.obs, A.x, A.z, .14), m = Math.hypot(x - A.x, z - A.z); if (m > .10) { note(a, `${a} dans le décor`, m, A.x, A.z, dt, false); cours.get(a).g ||= g(A); } }
    for (const [cle, e] of cours) if (!e.k) { cours.delete(cle); if (e.s > .2) E.push(e); } return r; };
  window.__croisements = () => { for (const e of cours.values()) if (e.s > .2) E.push(e); cours.clear(); const G = new Map(); for (const e of E) { const k = e.qui + e.ph + e.t, q = G.get(k); if (!q) G.set(k, { ...e, n:1 }); else { q.n++; q.s += e.s; q.vu += e.vu; if (e.qui.includes('décor') ? e.d > q.d : e.d < q.d) Object.assign(q, { d:e.d, x:e.x, z:e.z, T:e.T, g:e.g }); } }
    return [...G.values()].sort((a, b) => b.vu - a.vu).map(e => `${e.qui} : ${e.d.toFixed(2)} m, ${e.s.toFixed(1)} s dont ${e.vu.toFixed(1)} vues${e.n > 1 ? ` (${e.n} fois)` : ''} | ${e.ph} | ${e.t} | ${e.T / 60 | 0}:${String(e.T % 60 | 0).padStart(2, '0')} | ${e.x.toFixed(1)}, ${e.z.toFixed(1)}${e.g && e.g !== '/' ? ' | ' + e.g : ''}`); };
};
