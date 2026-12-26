// Une partie à deux navigateurs différents : l'un dans Chrome, l'autre dans Firefox, reliés comme deux amis. Le même robot joue des deux côtés.
// usage : serveur PeerJS sur 127.0.0.1:9000, Xvfb, puis FIREFOX=… GECKODRIVER=… DISPLAY=:77 PAGE_HTML=… [HOTE=firefox] [SAUT=…] [TEMPS=<secondes de jeu>] node mixte.mjs <prefixe>
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const { FIREFOX, GECKODRIVER, PAGE_HTML = 'jour.html', SAUT = '', PORT = '4590', CAP_DIR = '.', HOTE = 'chrome' } = process.env, TEMPS = +(process.env.TEMPS || 90), pre = process.argv[2] || 'mx', sl = ms => new Promise(r => setTimeout(r, ms));
const U = `file://${path.resolve(PAGE_HTML)}?still=1&test=1&peer=127.0.0.1:9000`, robot = fs.readFileSync(new URL('./joueur_page.js', import.meta.url), 'utf8'), url = hote => U + (hote && SAUT ? '&saut=' + SAUT : ''), errs = [];
// Les adresses locales sont masquées par des noms que l'autre navigateur ne sait pas résoudre ici : on les montre, sur ce banc seulement.
async function chrome(hote) {
  const b = await chromium.launch({ args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns'] }), p = await (await b.newContext({ viewport:{ width:1280, height:720 } })).newPage(); p.on('pageerror', e => errs.push('Chrome ' + e.message)); await p.goto(url(hote));
  return { nom:'Chrome', js:c => p.evaluate(c), photo:f => p.screenshot({ path:f, type:'jpeg', quality:84, timeout:150000 }), fin:() => b.close() };
}
async function firefox(hote) {
  const g = spawn(GECKODRIVER, ['--port', PORT, '--log', 'fatal'], { env:{ ...process.env, MOZ_X11_EGL:'0', LIBGL_ALWAYS_SOFTWARE:'1' }, stdio:'ignore' });
  const req = async (m, p, b) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method:m, body:b && JSON.stringify(b), headers:{ 'content-type':'application/json' } }), j = await r.json(); if (j.value?.error) throw Error(j.value.error + ' : ' + String(j.value.message).slice(0, 300)); return j.value; };
  for (let i = 0; i < 40; i++) { try { await req('GET', '/status'); break; } catch { await sl(150); } }
  const s = await req('POST', '/session', { capabilities:{ alwaysMatch:{ browserName:'firefox', timeouts:{ script:280000, pageLoad:280000 }, 'moz:firefoxOptions':{ binary:FIREFOX, args:['--width', '1280', '--height', '805'], prefs:{ 'webgl.force-enabled':true, 'webgl.disable-fail-if-major-performance-caveat':true, 'app.update.enabled':false, 'datareporting.policy.dataSubmissionEnabled':false, 'toolkit.telemetry.enabled':false, 'browser.shell.checkDefaultBrowser':false, 'services.settings.server':'data:,#remote-settings-dummy/v1', 'media.peerconnection.ice.loopback':true, 'media.peerconnection.ice.obfuscate_host_addresses':false } } } } }), S = '/session/' + s.sessionId;
  await req('POST', S + '/url', { url:url(hote) }); await req('POST', S + '/execute/sync', { script:"window.__errs = []; addEventListener('error', e => __errs.push(e.message));", args:[] });
  return { nom:'Firefox', v:s.capabilities.browserVersion, js:c => req('POST', S + '/execute/sync', { script:'return (0, eval)(arguments[0])', args:[c] }), photo:async f => fs.writeFileSync(f.replace('.jpg', '.png'), Buffer.from(await req('GET', S + '/screenshot'), 'base64')), fin:async () => { try { await req('DELETE', S); } catch { /* déjà fermé */ } g.kill(); } };
}
const [H, C] = HOTE === 'firefox' ? await Promise.all([firefox(1), chrome()]) : await Promise.all([chrome(1), firefox()]);
try {
  for (const p of [H, C]) { for (let t = Date.now(); !await p.js('!!window.__b?.pret');) { if (Date.now() - t > 280000) throw Error(p.nom + ' : la page ne démarre pas'); await sl(1000); } await p.js(robot + '\n;1'); }
  const jusqua = async (p, c, s = 25) => { for (let i = 0; i < s * 5; i++) { const r = await p.js(c); if (r) return r; await sl(200); } throw Error(p.nom + ' attend en vain : ' + c); };
  await H.js("document.getElementById('nom').value = 'Ana'; document.getElementById('creer').click(); 1"); const code = await jusqua(H, "(c => c.length === 4 && c)(document.getElementById('codeaff').textContent)");
  const t0 = Date.now(); await C.js(`document.getElementById('nom').value = 'Bo'; document.getElementById('code').value = '${code}'; document.getElementById('joindre').click(); 1`); await jusqua(C, "__b.jeu.net.self.status === 'connecté'"); console.log(`${H.nom} ouvre la partie, ${C.nom} la rejoint en ${((Date.now() - t0) / 1000).toFixed(1)} s ; chez l'hôte : ${await H.js("document.getElementById('attend').textContent")}`);
  for (const [p, r] of [[H, 'Digit3'], [C, 'Digit2']]) await p.js(`window.__vote = 'feu'; window.__mus = ['pain', 'chandail', 'couteau']; window.__porte = [-1.2, -2.6]; window.__role = '${r}'; window.__libre = true; 1`);
  await H.js("document.getElementById('partir').click(); 1"); await jusqua(C, '!!__b.jeu.lancee'); for (const p of [H, C]) await p.js("for (const i of ['tflou', 'table', 'tleg']) document.getElementById(i)?.remove(); 1"); // la table aux photos du menu ne se range pas seule quand la page est à l'arrêt
  const vu = 'JSON.stringify((j => { const a = j.autre(), c = a && j.C[j.lui]; return { ph:j.G.ph, moi:[+j.c.x.toFixed(1), +j.c.z.toFixed(1)], lui:c && [+c.x.toFixed(1), +c.z.toFixed(1)], nom:a?.name }; })(__b.jeu))'; let T = 0, dit = 0, r = [];
  while (T < TEMPS) { r = await Promise.all([H, C].map(p => p.js('__tour(.5)'))); T = r[0].T; for (const [i, q] of r.entries()) { if (q.nouveau) console.log([H, C][i].nom.padEnd(8), `${q.T / 60 | 0}:${String(q.T % 60 | 0).padStart(2, '0')}`, q.ph, '|', q.t || ''); if (q.alerte) console.log('   !!', [H, C][i].nom, q.alerte); } if (T - dit > 20) { dit = T; console.log('  ', H.nom, await H.js(vu), '\n  ', C.nom, await C.js(vu)); } }
  for (const p of [H, C]) { await p.js('__b.dessine(__b.jeu.__t || 1); 1'); await p.photo(`${CAP_DIR}/${pre}_${p.nom}.jpg`); }
  errs.push(...(await (H.v ? H : C).js('__errs')).map(e => 'Firefox ' + e)); console.log('Firefox', H.v || C.v, '\nERREURS', errs.length, errs.slice(0, 5).join('\n'));
} finally { await Promise.all([H.fin(), C.fin()]); }
