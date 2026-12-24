// Deux joueurs reliés, chacun dans sa page : le même robot des deux côtés (il ne lit que l'écran, marche aux touches, vise à la souris).
// usage : (serveur de mise en relation : npm peer, ExpressPeerServer sur 127.0.0.1:9000) puis PAGE_HTML=… PRE=… SAUT=… JUSQUA=… node joueur2.mjs
import { chromium } from 'playwright'; import fs from 'node:fs';
const PRE = process.env.PRE || 'jd', CAPS = process.env.CAPS !== '0', MAX = +(process.env.MAX || 55) * 60, ARRET = +(process.env.ARRET || 200), PAS = +(process.env.PAS || .5);
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const U = (process.env.PAGE_URL || 'file://' + (process.env.PAGE_HTML || 'jour.html')) + '?still=1&test=1&peer=127.0.0.1:9000', errs = [], robot = fs.readFileSync(new URL('./joueur_page.js', import.meta.url), 'utf8'), sl = ms => new Promise(r => setTimeout(r, ms));
async function page(t, x = '') { const p = await (await b.newContext({ viewport:{ width:1280, height:720 } })).newPage(); p.on('pageerror', e => errs.push(t + ' ' + e.message + ' ' + (e.stack || '').slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push(t + ' ' + m.text().slice(0, 200)); }); await p.goto(U + x); await p.waitForFunction(() => window.__b?.pret, null, { timeout:280000 }); await p.evaluate(robot); return p; }
const [H, C] = await Promise.all([page('H', process.env.SAUT ? '&saut=' + process.env.SAUT : ''), page('C')]);
await H.evaluate(() => { document.getElementById('nom').value = 'Ana'; document.getElementById('creer').click(); }); await H.waitForFunction(() => document.getElementById('codeaff').textContent.length === 4, null, { timeout:20000 }); const code = await H.evaluate(() => document.getElementById('codeaff').textContent);
await C.evaluate(c => { document.getElementById('nom').value = 'Bo'; document.getElementById('code').value = c; document.getElementById('joindre').click(); }, code); await C.waitForFunction(() => __b.jeu.net.self.status === 'connecté', null, { timeout:20000 });
const J = [['H', H, 'Digit3', process.env.MUS || 'pain,chandail,couteau'], ['C', C, 'Digit2', process.env.MUS2 || 'photo,souliers,pain']]; for (const [, p, r, m] of J) await p.evaluate(v => { window.__vote = v.vote; window.__mus = v.mus; window.__porte = [-1.2, -2.6]; window.__role = v.role; window.__suivi = v.suivi; window.__libre = v.libre; }, { vote:process.env.VOTE || 'feu', mus:m.split(','), role:r, suivi:!!process.env.SUIVI, libre:!!process.env.LIBRE });
await H.evaluate(() => document.getElementById('partir').click()); await sl(400);
let fin = 0, k = 0; const vus = new Set(), d0 = Date.now();
while (fin < 2 && (Date.now() - d0) / 1000 < +(process.env.TEMPS || 900)) {
  fin = 0; const R = await Promise.all(J.map(([, p]) => p.evaluate(d => __tour(d), PAS))); await sl(12);
  for (const [i, r] of R.entries()) { const [t, p] = J[i];
    if (r.nouveau) console.log(`${t} ${(r.T / 60 | 0)}:${String(r.T % 60 | 0).padStart(2, '0')}`, r.ph, '|', r.t, '|', r.s || '', r.l ? '→ ' + r.l : '');
    if (r.alerte) { console.log('   !!', t, r.alerte); if (process.env.SUIVI) console.log(await p.evaluate(() => { const l = (window.__tr || []).slice(-40); window.__tr = []; return l.join('\n'); })); if (+r.alerte.split(' ')[0] > ARRET) { console.log('ABANDON : bloqué'); fin = 9; } }
    if (CAPS && (r.nouveau || r.alerte)) { const c = t + r.ph + r.t.split(' [')[0]; if (!vus.has(c) || r.alerte) { vus.add(c); await p.evaluate(() => __b.dessine(__b.jeu.__t || 1)); await p.screenshot({ path:`${process.env.CAP_DIR || '.'}/${PRE}_${String(++k).padStart(2, '0')}_${t}_${(r.ph + '_' + r.t).replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 30)}${r.alerte ? '_ALERTE' : ''}.jpg`, type:'jpeg', quality:76 }); } }
    if (r.fin || r.T > MAX || process.env.JUSQUA && r.ph === process.env.JUSQUA) fin++; }
}
for (const [t, p] of J) { const z = await p.evaluate(() => ({ jr:__jr(), T:__T, G:{ ph:__b.jeu.G.ph, et:__b.jeu.G.h?.etape, cv:__b.jeu.G.c?.cv, rep:__b.jeu.G.h?.causes }, x:document.getElementById('fin').innerText.slice(0, 700) })); console.log(`\n--- ${t} : ${(z.T / 60).toFixed(1)} min`, JSON.stringify(z.G)); for (const [n, s, e] of z.jr) if (s > 3) console.log(String(Math.round(s)).padStart(5), e.padEnd(9), n); if (z.x.length > 60) console.log(z.x); }
console.log('ERREURS', errs.length, errs.slice(0, 8).join('\n')); await b.close();
