// où passe le temps du chargement : node profil.mjs page.html [sortie.json]
import { chromium } from 'playwright'; import fs from 'node:fs';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:320, height:180 } }); const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval:2000 }); await c.send('Profiler.start');
const t0 = Date.now(); await p.goto('file://' + process.argv[2] + '?still=1&test=1&q=.2&saut=camp'); await p.waitForFunction(() => window.__b?.pret, null, { timeout:280000, polling:200 }); console.log('prêt', ((Date.now() - t0) / 1000).toFixed(1), 's');
const { profile } = await c.send('Profiler.stop'); fs.writeFileSync(process.argv[3] || 'profil.json', JSON.stringify(profile)); await b.close();
const N = new Map(profile.nodes.map(n => [n.id, { ...n, self:0, tot:0 }])); for (let i = 0; i < profile.samples.length; i++) N.get(profile.samples[i]).self += profile.timeDeltas[i] / 1000;
const som = n => { let s = n.self; for (const k of n.children || []) s += som(N.get(k)); return n.tot = s; }; som(N.get(profile.nodes[0].id)); const F = new Map(), G = new Map(); const nom = n => (n.callFrame.functionName || '(anonyme)') + ':' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber;
const desc = (n, pile) => { const k = nom(n); F.set(k, (F.get(k) || 0) + n.self); if (!pile.has(k)) G.set(k, (G.get(k) || 0) + n.tot); const q = new Set(pile).add(k); for (const e of n.children || []) desc(N.get(e), q); }; desc(N.get(profile.nodes[0].id), new Set());
const top = (M, k) => [...M].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => (v / 1000).toFixed(2).padStart(7) + ' s  ' + n).join('\n'); console.log('— soi\n' + top(F, 45) + '\n— avec ses appels\n' + top(G, 60));
