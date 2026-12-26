// où passe le temps des règles et des corps, moment par moment : SAUT=bois PAGE_HTML=… node prof_pas.mjs [secondes de jeu]
import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:320, height:180 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + process.env.PAGE_HTML + '?still=1&test=1&saut=' + (process.env.SAUT || 'bois')); await p.waitForFunction(() => window.__b?.pret, null, { timeout:300000 });
await p.evaluate(() => { document.getElementById('seul').click(); const J = window.J = __b.jeu; J.__t = 1; J.passe(); window.av = s => { for (let i = 0; i < s * 30; i++) { J.__t += 1 / 30; J.pas(1 / 30, J.__t); J.camera(__b.cam); } }; av(+(new URLSearchParams(location.search).get('av') || 3)); });
if (process.env.AVANT) await p.evaluate(process.env.AVANT);
const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval:200 }); await c.send('Profiler.start'); const S = +(process.argv[2] || 10);
const ms = await p.evaluate(s => { const t = performance.now(); av(s); return performance.now() - t; }, S); const { profile:P } = await c.send('Profiler.stop');
const N = new Map(P.nodes.map(n => [n.id, n])), self = new Map(), dt = P.timeDeltas; P.samples.forEach((id, i) => { self.set(id, (self.get(id) || 0) + dt[i] / 1000); });
const F = new Map(); for (const [id, v] of self) { const f = N.get(id).callFrame, k = f.functionName + ' ' + f.lineNumber + ':' + f.columnNumber; F.set(k, (F.get(k) || 0) + v); }
// le temps total (avec ce qu'elles appellent) des fonctions nommées
const par = new Map(); for (const n of P.nodes) for (const q of n.children || []) par.set(q, n.id); const tot = new Map(); for (const [id, v] of self) { const vu = new Set(); for (let q = id; q; q = par.get(q)) { const f = N.get(q).callFrame, k = f.functionName + ' ' + f.lineNumber + ':' + f.columnNumber; if (!vu.has(k)) { vu.add(k); tot.set(k, (tot.get(k) || 0) + v); } } }
console.log((ms / (S * 30)).toFixed(2), 'ms par pas'); console.log('SEUL'); for (const [k, v] of [...F].sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log('  ', (v / (S * 30)).toFixed(3), k); console.log('AVEC'); for (const [k, v] of [...tot].sort((a, b) => b[1] - a[1]).slice(0, 34)) console.log('  ', (v / (S * 30)).toFixed(3), k);
console.log('ERREURS', errs.length, errs.slice(0, 3).join(' ')); await b.close();
