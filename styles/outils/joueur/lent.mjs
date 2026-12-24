// la page en morceaux sur une liaison lente : ce que voit la personne pendant le chargement
import { chromium } from '/home/user/maquis-web/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:1280, height:720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
const c = await p.context().newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline:false, latency:40, downloadThroughput:+(process.argv[3] || 3) * 1e6, uploadThroughput:1e6 });
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1); p.goto(process.argv[2] + '?still=1&test=1').catch(() => {}); let der = '';
for (;;) { await new Promise(r => setTimeout(r, 350)); let s; try { s = await p.evaluate(() => [document.getElementById('att')?.textContent, getComputedStyle(document.getElementById('att') || document.body).display, !!window.__b?.pret]); } catch { continue; } if (s[0] !== der) { der = s[0]; console.log(T(), s[0]); } if (/ 4\d %/.test(s[0] || '') && !globalThis.pris) { globalThis.pris = 1; await p.screenshot({ path:'/tmp/t/cap/lent.jpg', type:'jpeg', quality:80 }); } if (s[2]) { console.log(T(), 'pret'); break; } if (+T() > 200) break; }
console.log('ERREURS', errs.length, errs.join('\n')); await b.close();
