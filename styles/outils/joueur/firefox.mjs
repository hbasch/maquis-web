// Le banc de scènes (scene.mjs) dans un vrai Firefox : l'ami n'a pas forcément Chrome. Les mêmes fichiers de scènes servent aux deux, on compare les images.
// usage : FIREFOX=<…/firefox> GECKODRIVER=<…/geckodriver> DISPLAY=:77 PAGE_HTML=… (ou PAGE_URL=…) SAUT=camp node firefox.mjs <prefixe> < scenes.scn
// Sans carte graphique : Xvfb :77 -screen 0 1400x900x24 & (en mode sans écran, Firefox n'a pas de WebGL). Firefox et geckodriver : paquets conda-forge.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { FIREFOX, GECKODRIVER, PAGE_HTML = 'jour.html', SAUT = 'camp', Q = '1', PORT = '4570', CAP_DIR = '.' } = process.env, W = +(process.env.W || 1280), H = +(process.env.H || 720), pre = process.argv[2] || 'ff', sl = ms => new Promise(r => setTimeout(r, ms));
const g = spawn(GECKODRIVER, ['--port', PORT, '--log', 'fatal'], { env:{ ...process.env, MOZ_X11_EGL:'0', LIBGL_ALWAYS_SOFTWARE:'1' }, stdio:'ignore' });
const req = async (m, p, b) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method:m, body:b && JSON.stringify(b), headers:{ 'content-type':'application/json' } }), j = await r.json(); if (j.value?.error) throw Error(j.value.error + ' : ' + String(j.value.message).slice(0, 300)); return j.value; };
for (let i = 0; i < 40; i++) { try { await req('GET', '/status'); break; } catch { await sl(150); } }
const s = await req('POST', '/session', { capabilities:{ alwaysMatch:{ browserName:'firefox', timeouts:{ script:280000, pageLoad:280000 }, 'moz:firefoxOptions':{ binary:FIREFOX, args:['--width', String(W), '--height', String(H + 85)], prefs:{ 'services.settings.server':'data:,#remote-settings-dummy/v1', 'webgl.force-enabled':true, 'webgl.disable-fail-if-major-performance-caveat':true, 'app.update.enabled':false, 'datareporting.policy.dataSubmissionEnabled':false, 'toolkit.telemetry.enabled':false, 'browser.shell.checkDefaultBrowser':false } } } } });
const S = '/session/' + s.sessionId, js = c => req('POST', S + '/execute/sync', { script:'return (0, eval)(arguments[0])', args:[c] });
try {
  await req('POST', S + '/url', { url:`${process.env.PAGE_URL || 'file://' + path.resolve(PAGE_HTML)}?still=1&test=1&q=${Q}&saut=${SAUT}` });
  await js("window.__errs = []; addEventListener('error', e => __errs.push(e.message)); (w => { console.error = (...a) => { __errs.push(a.map(String).join(' ').slice(0, 700)); w(...a); }; })(console.error); 1");
  for (let t = Date.now(); !await js('!!window.__b?.pret');) { if (Date.now() - t > 240000) throw Error('la page ne démarre pas'); await sl(1000); }
  // les aides (av, mets, vue, libre, verbe) sont celles de scene.mjs, prises dans son texte : une seule version
  const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'scene.mjs'), 'utf8'), d = src.indexOf("await p.evaluate(() => { document.getElementById('seul')"), f = src.indexOf('\nfor (const l of', d); await js(`(() => {${src.slice(d + 'await p.evaluate(() => {'.length, src.lastIndexOf('});', f))}})()`);
  const pris = async nom => fs.writeFileSync(`${CAP_DIR}/${pre}_${nom}.png`, Buffer.from(await req('GET', S + '/screenshot'), 'base64')), dessine = 'for (let i = 0; i < 2; i++) __b.dessine(J.__t += .02); 1';
  for (const l of fs.readFileSync(0, 'utf8').split('\n---\n')) { const m = l.match(/^#shot(c?) (\S+)(?: (\S+))?/); if (!m) { const r = await js(l); if (r != null) console.log(typeof r === 'string' ? r : JSON.stringify(r)); continue; }
    if (m[3]) await js(`(v => { const P = s => s.split(',').map(Number); if (v[0] === 'j') { const [a, b] = v.slice(2).split('|').map(P), c = J.c, s = Math.sin(c.ry), k = Math.cos(c.ry), W = q => [c.x - k * q[0] + s * q[2], q[1], c.z + s * q[0] + k * q[2]]; vue(W(a), W(b)); } else vue(...v.split('|').map(P)); })(${JSON.stringify(m[3])}); 1`);
    await js(dessine); await pris(m[2]); await js('libre(); 1'); }
  const e = await js('__errs'); console.log('Firefox', s.capabilities.browserVersion, '\nERREURS', e.length, e.slice(0, 5).join('\n'));
} finally { try { await req('DELETE', S); } catch { /* déjà fermé */ } g.kill(); }
