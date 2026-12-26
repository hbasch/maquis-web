// Rejouer seul : la partie suivante commence dans l'autre maison (jeu/maison.js). usage : PAGE_HTML=… node maison.mjs
import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:960, height:540 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); const D = process.env.CAP_DIR || '.', sl = ms => new Promise(r => setTimeout(r, ms));
const ouvre = async f => { await f(); await p.waitForFunction(() => window.__b?.pret, null, { timeout:300000 }); }, phase = q => p.waitForFunction(q => __b.jeu.G.ph === q, q, { timeout:120000 });
const la = () => p.evaluate(() => ({ phase:__b.jeu.G.ph, maison:__b.jeu.v2.h.maison(), retenue:localStorage.getItem('maquis-maison'), seul:document.getElementById('seul').innerText.replace(/\n+/g, ' | '), pos:[__b.jeu.c.x, __b.jeu.c.z].map(v => Math.round(v)) }));
const sort = async () => { await p.evaluate(() => { const J = __b.jeu; J.passe?.(); J.envoie({ a:'sortir' }); }); await phase('matin'); await p.waitForFunction(() => __b.jeu.c.z > -100, null, { timeout:120000 }); await sl(1000); }; // sorti pour de bon : on est au camp
await ouvre(() => p.goto('file://' + process.env.PAGE_HTML + '?test=1&q=.4')); console.log('menu, première fois', JSON.stringify(await la()));
await p.evaluate(() => document.getElementById('seul').click()); await phase('cuisine'); await sl(5000); console.log('partie 1', JSON.stringify(await la())); await p.screenshot({ path:D + '/maison_1.jpg', type:'jpeg', quality:80 }); await sort(); console.log('sorti', JSON.stringify(await la()));
await p.evaluate(() => sessionStorage.setItem('maquis-rejoue', '1')); await ouvre(() => p.reload()); await phase('cuisine'); await sl(5000); console.log('partie 2 (Rejouer)', JSON.stringify(await la())); await p.screenshot({ path:D + '/maison_2.jpg', type:'jpeg', quality:80 }); await sort(); console.log('sorti', JSON.stringify(await la()));
await ouvre(() => p.reload()); await sl(2500); console.log('menu, troisième fois', JSON.stringify(await la())); await p.screenshot({ path:D + '/maison_menu.jpg', type:'jpeg', quality:80 });
console.log('ERREURS', errs.length, errs.slice(0, 4).join('\n')); await b.close();
