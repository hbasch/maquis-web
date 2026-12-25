// combien d'objets, de triangles et de temps par image : node poids.mjs page1.html page2.html …
import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const V = { feu:[1.6, -2.2, 2.6], table:[-1.5, 2.6, 2.3], sapin:[3.0, 5.6, 0], lievre:[-8.4, 9.0, -1.0], abri:[-2.6, -3.2, -2.1], large:[2.0, 2.6, -2.6] };
for (const f of process.argv.slice(2)) {
  const p = await b.newPage({ viewport:{ width:960, height:540 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + f + '?still=1&test=1&q=1&saut=' + (process.env.SAUT || 'camp')); await p.waitForFunction(() => window.__b?.pret, null, { timeout:240000 });
  await p.evaluate(() => { document.getElementById('seul').click(); const J = window.J = __b.jeu; J.__t = 1; J.passe(); window.av = s => { for (let i = 0; i < s * 30; i++) { J.__t += 1 / 30; J.pas(1 / 30, J.__t); J.camera(__b.cam); } }; av(1.5); });
  console.log(f, await p.evaluate(() => 'programmes ' + __b.rd.info.programs.length + ' textures ' + __b.rd.info.memory.textures + ' géométries ' + __b.rd.info.memory.geometries));
  for (const [n, [x, z, r]] of Object.entries(process.env.SAUT ? { ici:[null] } : V)) console.log('  ', n.padEnd(8), await p.evaluate(([x, z, r]) => { if (x != null) { J.quitte(); J.c.poser(x, z, r); J.cy = r; } av(1); const I = __b.rd.info; I.autoReset = false; for (let i = 0; i < 2; i++) __b.dessine(J.__t += .02); I.reset(); const t = performance.now(); __b.dessine(J.__t += .02); __b.rd.getContext().finish(); const px = new Uint8Array(4); __b.rd.getContext().readPixels(0, 0, 1, 1, 6408, 5121, px); return `${I.render.calls} dessins, ${(I.render.triangles / 1000).toFixed(0)}k triangles, ${(performance.now() - t).toFixed(0)} ms`; }, [x, z, r]));
  console.log('   erreurs', errs.length); await p.close();
}
await b.close();
