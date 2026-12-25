// Un joueur qui ne connaît pas le jeu : il ne lit que l'écran (consigne, repères, verbe, jauge), marche avec les touches,
// tourne avec la souris, et appuie sur E ou clique. Aucun raccourci dans les règles. Il note le temps passé sur chaque consigne.
// usage : PAGE_HTML=… PRE=… SAUT=… CAPS=1 node joueur.mjs ; DPR=2 : images deux fois plus fines ; TEXTE=1 : tout ce qui se dit, dans un fichier ; QUOI='blessé|Sten' : seulement ces consignes
import { chromium } from 'playwright';
import fs from 'node:fs';
const QUOI = process.env.QUOI && new RegExp(process.env.QUOI), PRE = process.env.PRE || 'jo', CAPS = process.env.CAPS !== '0', MAX = +(process.env.MAX || 55) * 60;
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport:{ width:1280, height:720 }, deviceScaleFactor:+(process.env.DPR || 1) }); const ARRET = +(process.env.ARRET || 260); const errs = []; p.on('pageerror', e => errs.push('PAGE ' + e.message + ' ' + (e.stack || '').slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await p.goto((process.env.PAGE_URL || 'file://' + (process.env.PAGE_HTML || 'jour.html')) + '?still=1&test=1&q=2' + (process.env.SAUT ? '&saut=' + process.env.SAUT : '')); await p.waitForFunction(() => window.__b?.pret, null, { timeout:300000 });
await p.evaluate(fs.readFileSync(new URL('./joueur_page.js', import.meta.url), 'utf8'));
await p.evaluate(v => { window.__vote = v.vote; window.__film = v.film; window.__mus = v.mus; window.__porte = [-1.2, -2.6]; window.__suivi = v.suivi; window.__baies = v.baies; window.__lievre = v.lievre; window.__libre = v.libre; window.__lent = v.lent; if (v.jamais) window.__jamais = new RegExp(v.jamais); document.getElementById('seul').click(); for (const i of ['tflou', 'table', 'tleg']) document.getElementById(i)?.remove(); }, { vote:process.env.VOTE || 'feu', film:CAPS || !!process.env.FILM, /* sinon les corps restent figés entre deux poses, et les images trompent */ suivi:!!process.env.SUIVI, baies:+(process.env.BAIES || 0), lievre:!!process.env.LIEVRE, libre:!!process.env.LIBRE, lent:!!process.env.LENT, jamais:process.env.JAMAIS || '', mus:(process.env.MUS || 'pain,chandail,couteau').split(',') });
const FILM = +(process.env.FILM || 0); let nf = 0, der = ''; const SUR = process.env.FILM_SUR ? new RegExp(process.env.FILM_SUR) : null; // FILM_SUR='Abats|tombe' : seulement pendant ces consignes // FILM=5 : une image toutes les 5 s de jeu
let k = 0, fin = false; const vus = new Set();
while (!fin) {
  const r = await p.evaluate(async d => await __tour(d), SUR ? SUR.test(der) ? FILM : 2 : FILM || 40); if (r.t) der = r.t; // jusqu'à la prochaine nouvelle consigne, ou 40 s de jeu
  if (r.nouveau) { const T = `${(r.T / 60 | 0)}:${String(r.T % 60 | 0).padStart(2, '0')}`; console.log(T, r.ph, '|', r.t, '|', r.s || '', r.l ? '→ ' + r.l : ''); }
  if (r.alerte) { console.log('   !!', r.alerte); if (process.env.SUIVI && (!process.env.SUIVI_SUR || r.alerte.includes(process.env.SUIVI_SUR))) console.log(await p.evaluate(() => { const t = (window.__tr || []).slice(-45); window.__tr = []; return t.join('\n'); })); }
  if (CAPS && (r.nouveau || r.alerte) && (!QUOI || QUOI.test(r.t))) { const cle = r.ph + r.t.split(' [')[0]; if (!vus.has(cle) || r.alerte) { vus.add(cle); await p.evaluate(() => __b.dessine(__b.jeu.__t || 1)); await p.screenshot({ path:`${process.env.CAP_DIR || '.'}/${PRE}_${String(++k).padStart(2, '0')}_${(r.ph + '_' + r.t).replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 34)}${r.alerte ? '_ALERTE' : ''}.jpg`, type:'jpeg', quality:78 }); } }
  if (FILM && (!SUR || SUR.test(der))) { await p.evaluate(() => { __b.dessine(__b.jeu.__t || 1); }); await p.screenshot({ path:`${process.env.CAP_DIR || '.'}/${PRE}_f${String(++nf).padStart(3, '0')}.jpg`, type:'jpeg', quality:80 }); }
  if (r.fin || r.T > MAX || process.env.JUSQUA && r.ph === process.env.JUSQUA) fin = true; if (r.alerte && +r.alerte.split(' ')[0] > ARRET) { console.log('ABANDON : bloqué'); fin = true; }
}
const bil = await p.evaluate(() => ({ jr:__jr(), texte:document.getElementById('fin').innerText.slice(0, 1500), T:__T }));
console.log('\n--- temps par consigne (s)'); for (const [n, s, e] of bil.jr) console.log(String(Math.round(s)).padStart(5), e.padEnd(9), n);
console.log('\n--- total', (bil.T / 60).toFixed(1), 'min'); console.log(bil.texte); const sv = await p.evaluate(() => [...(window.__sans || [])]); console.log('SANS VOIX', sv.length, sv.map(t => '\n   ' + t).join('')); console.log('ERREURS', errs.length, errs.slice(0, 8).join('\n'));
if (process.env.TEXTE) fs.writeFileSync(`${process.env.CAP_DIR || '.'}/${PRE}_texte.txt`, (await p.evaluate(() => window.__texte || [])).map(([t, ph, q, s]) => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')} ${ph} | ${q} : ${s}`).join('\n')); // tout ce qui se dit, à quel moment
await b.close();
