// où passe le temps du chargement : PAGE_URL=http://127.0.0.1:8123/camp/ node prof_charge.mjs [ce qu'on ajoute à l'adresse]. La page se croit sur une carte graphique ordinaire (elle prépare donc tout).
import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:320, height:180 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, g = G.getParameter; G.getParameter = function (q) { return q === 37446 ? 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)' : q === 37445 ? 'Google Inc. (NVIDIA)' : g.call(this, q); };
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__b?.pret ? 0 : raf(f); });
const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval:1000 }); await c.send('Profiler.start'); const t0 = Date.now();
await p.goto((process.env.PAGE_URL || 'file://' + process.env.PAGE_HTML) + '?test=1' + (process.argv[2] || '')); await p.waitForFunction(() => window.__b?.pret, null, { timeout:600000, polling:500 }); const ms = Date.now() - t0; const { profile:P } = await c.send('Profiler.stop');
const N = new Map(P.nodes.map(n => [n.id, n])), self = new Map(), dt = P.timeDeltas; P.samples.forEach((id, i) => { self.set(id, (self.get(id) || 0) + dt[i] / 1000); });
const nom = f => (f.functionName || '(sans nom)') + ' ' + f.url.split('/').pop().slice(0, 24) + ' ' + f.lineNumber + ':' + f.columnNumber, F = new Map(); for (const [id, v] of self) { const k = nom(N.get(id).callFrame); F.set(k, (F.get(k) || 0) + v); }
const par = new Map(); for (const n of P.nodes) for (const q of n.children || []) par.set(q, n.id); const tot = new Map(); for (const [id, v] of self) { const vu = new Set(); for (let q = id; q; q = par.get(q)) { const k = nom(N.get(q).callFrame); if (!vu.has(k)) { vu.add(k); tot.set(k, (tot.get(k) || 0) + v); } } }
console.log((ms / 1000).toFixed(1), 's de chargement'); console.log('SEUL'); for (const [k, v] of [...F].sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log('  ', v.toFixed(0).padStart(6), k); console.log('AVEC'); for (const [k, v] of [...tot].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log('  ', v.toFixed(0).padStart(6), k);
console.log('ERREURS', errs.length, errs.slice(0, 3).join(' ')); await b.close();
