// Les mailles réduites, calculées une fois pour toutes : la page construite les calcule, on les garde, et la page en ligne les lit (src/mailles.js, outils/alleger.mjs).
// usage : node mailles.mjs <jour.html> [plus]   (écrit assets/reel/mailles.bin ; plus : ajoute à ce qui s'y trouve)
//         node mailles.mjs <PRE>_mailles.json plus   (ce qu'une partie du robot a calculé de plus : MOISSON=1 avec joueur/joueur.mjs)
// À refaire quand un modèle ou un décor a changé. L'oublier ne casse rien : ce qui n'y est pas se calcule chez le joueur, comme avant.
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const ici = path.dirname(fileURLToPath(import.meta.url)), F = path.join(ici, '../assets/reel/mailles.bin'), [, , page, plus] = process.argv, errs = [], t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
async function moissonne() {
  const b = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium', args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport:{ width:320, height:180 } }); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript({ path:path.join(ici, 'joueur/moisson_page.js') }); await p.goto('file://' + path.resolve(page) + '?still=1&test=1&q=.2&prepare'); await p.waitForFunction(() => window.__b?.pret && window.__b.complet, null, { timeout:300000, polling:300 }); console.log(s(), 'le camp est prêt');
  const l = await p.evaluate(() => __engrange()); await b.close(); return l;
}
const l = page.endsWith('.json') ? JSON.parse(fs.readFileSync(page, 'utf8')) : await moissonne();
const M = new Map(); if (plus && fs.existsSync(F)) { const v = fs.readFileSync(F), n = v.readUInt32LE(0); for (let i = 0; i < n; i++) { const e = 4 + i * 16, d = v.readUInt32LE(e + 8), f = i < n - 1 ? v.readUInt32LE(e + 24) : v.length; M.set(v.readUInt32LE(e) + '.' + v.readUInt32LE(e + 4), [v.readUInt32LE(e + 12), v.subarray(d, f)]); } }
const avant = M.size; for (const [k, n, t] of l) M.set(k, [n, Buffer.from(t, 'base64')]); const T = Buffer.alloc(4 + M.size * 16); T.writeUInt32LE(M.size, 0); let o = T.length, i = 0; for (const [k, [n, d]] of M) { const [x, y] = k.split('.').map(Number), e = 4 + i++ * 16; T.writeUInt32LE(x, e); T.writeUInt32LE(y, e + 4); T.writeUInt32LE(o, e + 8); T.writeUInt32LE(n, e + 12); o += d.length; }
const R = Buffer.concat([T, ...[...M.values()].map(v => v[1])]); fs.writeFileSync(F, R); console.log(s(), `${M.size} mailles (${avant} déjà là), ${(R.length / 1e6).toFixed(2)} Mo, ${(zlib.gzipSync(R, { level:9 }).length / 1e6).toFixed(2)} Mo sur le réseau ; erreurs ${errs.length} ${errs.slice(0, 2).join(' ')}`);
