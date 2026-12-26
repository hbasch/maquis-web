// ce qui arrête la page quand on clique sur « Jouer » : PAGE_HTML=… node prof_clic.mjs [secondes après le clic] [HATE=1 : cliquer dès que le menu s'ouvre]. La page se croit sur une carte graphique ordinaire.
import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:320, height:180 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript({ path:new URL('./carte_page.js', import.meta.url).pathname });
const c = await p.context().newCDPSession(p); await p.goto((process.env.PAGE_URL || 'file://' + process.env.PAGE_HTML) + '?test=1&chrono' + (process.env.PLUS || '')); const t00 = Date.now(); await p.waitForFunction(() => window.__b?.pret, null, { timeout:600000, polling:200 }); console.log('menu', ((Date.now() - t00) / 1000).toFixed(1), 's, complet', await p.evaluate(() => __b.complet));
if (!process.env.HATE) await p.waitForFunction(() => window.__b.complet !== false, null, { timeout:600000, polling:300 }); await p.waitForTimeout(process.env.HATE ? 100 : 6000); console.log('clic', ((Date.now() - t00) / 1000).toFixed(1), 's');
await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval:1000 }); await c.send('Profiler.start'); await p.evaluate(() => document.getElementById('seul').click()); await p.waitForTimeout(+(process.argv[2] || 25) * 1000); const { profile:P } = await c.send('Profiler.stop');
const N = new Map(P.nodes.map(n => [n.id, n])), dt = P.timeDeltas, nom = f => (f.functionName || '(sans nom)') + ' ' + f.lineNumber + ':' + f.columnNumber, par = new Map(); for (const n of P.nodes) for (const q of n.children || []) par.set(q, n.id);
// les longues pauses, dans l'ordre : ce qui tournait, et qui l'avait appelé
let T = 0, d = null; const l = []; P.samples.forEach((id, i) => { T += dt[i] / 1000; if (d && d.id === id) d.ms += dt[i] / 1000; else { d = { id, t:T, ms:dt[i] / 1000 }; l.push(d); } });
const chaine = id => { const r = []; for (let q = id; q && r.length < 9; q = par.get(q)) r.push(nom(N.get(q).callFrame)); return r.join(' < '); }; for (const q of l.filter(q => q.ms > 60 && !/idle|program/.test(nom(N.get(q.id).callFrame))).slice(0, 60)) console.log((q.t / 1000).toFixed(2).padStart(7), 's', q.ms.toFixed(0).padStart(6), 'ms', chaine(q.id));
console.log('ERREURS', errs.length, errs.slice(0, 3).join(' ')); await b.close();
