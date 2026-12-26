// L'oreille du robot : un faux AudioContext réglé sur l'heure du jeu. Il note tout ce qui sonne (quoi, quand, où, à quelle force) ;
// __or.rend rejoue ensuite ce journal, par tranches, dans un vrai contexte, et rend le son que le joueur aurait entendu.
// À charger avant la page (OREILLE=1 dans joueur.mjs). ecoute.py mesure le résultat.
(() => {
  const M = window.__or = { n:[], t:() => window.__T || 0, attente:0, vifs:[], vt:window.setTimeout.bind(window) }, vrai = new OfflineAudioContext(1, 1, 44100), ROUTE = 'direct';
  // les petits délais du jeu (une rafale : cinq coups) passent aussi à l'heure du jeu
  const file = new Map(), vc = window.clearTimeout.bind(window); let nf = 0; window.setTimeout = (f, ms = 0, ...a) => { if (!M.t() || ms > 9000) return M.vt(f, ms, ...a); file.set(-++nf, [M.t() + ms / 1000, f, a]); return -nf; }; window.clearTimeout = i => { if (!file.delete(i)) vc(i); };
  // un réglage qui bouge : la liste de ses ordres, [genre, instant, valeur, constante]
  class P { constructor(n, v, pas = 1e-5) { this.n = n; this.v0 = this._v = v; this.pas = pas; this.e = []; }
    get value() { return this._v; } set value(v) { if (Math.abs(v - this._v) < this.pas) return; this.note('s', M.t(), v); }
    note(g, t, v, k) { this._v = v; this.d = null; this.e.push([g, g === 's' || g === 'c' ? Math.max(t, M.t()) : t, v, k]); this.trie = false; return this; }
    setValueAtTime(v, t) { return this.note('s', t, v); } linearRampToValueAtTime(v, t) { return this.note('l', t, v); } exponentialRampToValueAtTime(v, t) { return this.note('x', t, v); } cancelScheduledValues(t) { this.e = this.e.filter(e => e[1] < t); return this; }
    setTargetAtTime(v, t, k) { if (this.d && Math.abs(this.d[0] - v) < 1e-3 && this.d[1] === k) return this; this.note('c', t, v, k); this.d = [v, k]; return this; }
    ordre() { if (!this.trie) { this.e = this.e.map((e, i) => [e, i]).sort((a, b) => a[0][1] - b[0][1] || a[1] - b[1]).map(a => a[0]); this.trie = true; } return this.e; }
    /** Sa valeur à l'instant t. */
    a(t) { let v = this.v0, t0 = 0, c = null; const la = u => c ? c[2] + (v - c[2]) * Math.exp(-(u - c[1]) / c[3]) : v; for (const e of this.ordre()) { if (e[1] > t) { if (e[0] === 'l') return la(t0) + (e[2] - la(t0)) * (t - t0) / (e[1] - t0 || 1); if (e[0] === 'x') { const a = la(t0); return a * e[2] > 0 ? a * (e[2] / a) ** ((t - t0) / (e[1] - t0 || 1)) : a; } return la(t); } v = la(e[1]); c = null; if (e[0] === 'c') c = e; else v = e[2]; t0 = e[1]; } return la(t); } }
  class N { constructor(k, r = {}) { this.k = k; this.vers = []; M.n.push(this); this.r = Object.keys(r); for (const c in r) this[c] = new P(this, ...[].concat(r[c])); } connect(n) { if (!this.vers.includes(n)) this.vers.push(n); return n; } disconnect() {} }
  const empreinte = b => { const a = new Uint8Array(b); let h = 2166136261; for (let i = 0; i < a.length; i += 7) h = Math.imul(h ^ a[i], 16777619) >>> 0; return a.length + ':' + h; };
  const source = (k, r, dure) => { const n = new N(k, r); n.loop = false; n.t1 = Infinity; n.start = (t = 0, saut = 0) => { n.t0 = Math.max(t, M.t()); n.saut = saut; n.fin = dure(n); M.vifs.push(n); }; n.stop = (t = 0) => { n.t1 = Math.min(n.t1, Math.max(t, M.t())); }; return n; };
  class AC {
    constructor() { this.state = 'running'; this.sampleRate = 44100; this.destination = new N('fin'); const l = this.listener = M.l = {}; for (const c of ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ']) l[c] = new P(null, c === 'forwardZ' ? -1 : 0, c[0] === 'p' ? .05 : .03); }
    get currentTime() { return M.t(); }
    createGain() { return new N('gain', { gain:1 }); }
    createDynamicsCompressor() { return new N('comp', { threshold:-24, knee:30, ratio:12, attack:.003, release:.25 }); }
    createBiquadFilter() { const n = new N('filtre', { frequency:350, Q:1, gain:0 }); n.type = 'lowpass'; return n; }
    createPanner() { const n = new N('pan', { positionX:[0, .03], positionY:[0, .03], positionZ:[0, .03] }); n.refDistance = 1; n.rolloffFactor = 1; return n; }
    createBufferSource() { return source('source', { playbackRate:1 }, n => n.loop ? Infinity : n.t0 + (n.buffer.duration - n.saut) / n.playbackRate.value); }
    createOscillator() { const n = source('onde', { frequency:440, detune:0 }, () => Infinity); n.type = 'sine'; return n; }
    createBuffer(c, l, s) { return vrai.createBuffer(c, l, s); }
    decodeAudioData(b) { M.attente++; const c = empreinte(b); return vrai.decodeAudioData(b).then(B => { M.attente--; B.cle = c; return B; }, e => { M.attente--; throw e; }); }
    async resume() { this.state = 'running'; } async suspend() { this.state = 'suspended'; }
  }
  window.AudioContext = window.webkitAudioContext = AC;
  /** Entre deux pas du robot : les sons demandés sont lus, ceux qui sont finis le disent. */
  M.tic = async () => { for (let i = 0; i < 4; i++) await 0; while (M.attente > 0) await new Promise(r => M.vt(r, 1)); for (let i = 0; i < 4; i++) await 0; const t = M.t(); for (const [i, [q, f, a]] of [...file].sort((a, b) => a[1][0] - b[1][0])) if (q <= t) { file.delete(i); f(...a); } M.vifs = M.vifs.filter(n => { if (Math.min(n.fin, n.t1) > t) return true; n.onended?.(); return false; }); };
  // les cinq bus de son.js sont créés juste après la sortie ; ce qui n'y passerait pas porterait le nom de ROUTE
  const BUS = ['fond', 'geste', 'voix', 'avion', 'tirs'], bus = () => M.bus ||= M.n.filter(n => n.k === 'gain').slice(1, 6), aval = n => { const l = []; for (let q = n; q; q = q.vers[0]?.k ? q.vers[0] : q.vers[0]?.n) { l.push(q); if (l.length > 40) break; } return l; }, chemin = n => n.ch ||= aval(n), duBus = n => { const q = chemin(n).find(x => bus().includes(x)); return q ? BUS[bus().indexOf(q)] : ROUTE; };
  /** Ce qui a sonné : quoi, quand, sur quel bus, à quelle force et à quelle distance de l'oreille. */
  M.liste = () => M.n.filter(n => n.t0 != null).map(n => { const c = chemin(n), g = c.find(x => x.k === 'gain'), p = c.find(x => x.k === 'pan'), t = n.t0 + .05, L = M.l, d = p ? Math.hypot(...['positionX', 'positionY', 'positionZ'].map(k => p[k].a(t) - L[k].a(t))) : 0; return { t0:n.t0, t1:Math.min(n.fin, n.t1, M.t()), cle:n.buffer?.cle || n.k, bus:duBus(n), v:g ? g.gain.a(t) : 1, d:+d.toFixed(1), boucle:n.loop }; });
  /** Le son de t0 à t1. que : « voix », « reste » (sans compresseur, pour comparer), ou rien : le mélange tel qu'on l'entend. */
  M.rend = async (t0, t1, que, sr = 16000) => {
    const av = Math.max(0, t0 - 1), O = new OfflineAudioContext(1, Math.ceil((t1 - av) * sr), sr), F = new Map();
    const regle = (v, p) => { v.value = p.a(av); let c = null; for (const e of p.ordre()) { if (e[1] <= av) { c = e; continue; } if (e[1] >= t1 && !/[lx]/.test(e[0])) break; if (c !== 0) { if (c?.[0] === 'c') v.setTargetAtTime(c[2], 0, c[3]); else v.setValueAtTime(v.value, 0); c = 0; } const t = e[1] - av; e[0] === 's' ? v.setValueAtTime(e[2], t) : e[0] === 'c' ? v.setTargetAtTime(e[2], t, e[3]) : e[0] === 'l' ? v.linearRampToValueAtTime(e[2], t) : v.exponentialRampToValueAtTime(e[2], t); if (e[1] >= t1) break; } if (c?.[0] === 'c') v.setTargetAtTime(c[2], 0, c[3]); };
    for (const c in M.l) if (O.listener[c]) regle(O.listener[c], M.l[c]);
    const relie = (v, n) => { for (const q of n.vers) q instanceof P ? v.connect(fais(q.n)[q.n.r.find(c => q.n[c] === q)]) : v.connect(fais(q)); };
    const fais = n => { if (n.k === 'fin') return O.destination; if (F.has(n)) return F.get(n); let v; if (n.k === 'comp' && que) v = O.createGain(); else { v = n.k === 'gain' ? O.createGain() : n.k === 'comp' ? O.createDynamicsCompressor() : n.k === 'filtre' ? O.createBiquadFilter() : n.k === 'pan' ? O.createPanner() : n.k === 'onde' ? O.createOscillator() : O.createBufferSource(); if (n.k === 'filtre' || n.k === 'onde') v.type = n.type; if (n.k === 'pan') { v.panningModel = 'equalpower'; v.distanceModel = 'inverse'; v.refDistance = n.refDistance; v.rolloffFactor = n.rolloffFactor; } for (const c of n.r) regle(v[c], n[c]); } F.set(n, v); relie(v, n); return v; };
    for (const n of M.n) { if (n.t0 == null || n.t0 >= t1 || Math.min(n.fin, n.t1) <= av || que && (duBus(n) === 'voix') !== (que === 'voix')) continue; const s = fais(n), t = Math.max(0, n.t0 - av);
      if (n.k === 'source') { const r = n.playbackRate.value, deja = Math.max(0, av - n.t0); s.buffer = n.buffer; let o = n.saut + deja * r; if (n.loop) { s.loop = true; const a = n.loopStart || 0, b = n.loopEnd || n.buffer.duration; s.loopStart = a; s.loopEnd = b; if (o > b) o = a + (o - a) % (b - a); } s.start(t, o); } else s.start(t);
      if (n.t1 < t1) s.stop(Math.max(.001, n.t1 - av)); }
    const B = await O.startRendering(), a = B.getChannelData(0).subarray(Math.round((t0 - av) * sr)), I = new Int16Array(a.length); let pic = 0; for (let i = 0; i < a.length; i++) { const x = a[i], y = Math.abs(x); if (y > pic) pic = y; I[i] = Math.max(-32767, Math.min(32767, x * 32767)); }
    const o = new Uint8Array(I.buffer); let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(null, o.subarray(i, i + 32768)); return { pic, son:btoa(s) };
  };
})();
