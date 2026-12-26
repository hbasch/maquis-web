// Les images que montrent les deux cuisines, écrites dans assets/reel/cuisine.json. La page en ligne (alleger.mjs) les demande avant celles du camp, et l'on joue dès qu'elles sont là.
// À refaire quand une cuisine reçoit une matière nouvelle ; l'oublier ne casse rien : la partie attend alors un peu plus.
// usage : node cuisine.mjs <jour.html>   (une minute)
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets'), cle = b => createHash('sha256').update(b).digest('hex'), noms = new Map();
for (const d of ['reel', 'tex']) for (const f of fs.readdirSync(path.join(A, d))) if (f.endsWith('.webp')) noms.set(cle(fs.readFileSync(path.join(A, d, f))), `${d}/${f}`);
const b = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium', args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport:{ width:320, height:180 } }); p.on('pageerror', e => console.log('PAGE', e.message));
await p.goto(`file://${path.resolve(process.argv[2])}?still=1&test=1&prepare&chrono`); await p.waitForFunction(() => window.__cuisine, null, { timeout:300000, polling:500 });
const l = (await p.evaluate(() => [...new Set(window.__cuisine)])).map(u => cle(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')));
await b.close(); const r = l.map(k => noms.get(k)).filter(Boolean).sort(), perdues = l.length - r.length; fs.writeFileSync(path.join(A, 'reel/cuisine.json'), JSON.stringify(r, null, 1) + '\n');
console.log(`${r.length} images, ${(r.reduce((s, n) => s + fs.statSync(path.join(A, n)).size, 0) / 1e6).toFixed(2)} Mo${perdues ? ` ; ${perdues} d'ailleurs` : ''}`);
