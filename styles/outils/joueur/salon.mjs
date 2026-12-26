// Le salon, comme deux amis distraits s'en servent : un code faux puis on joue seul ; les deux créent, l'un renonce et rejoint ; il repart, il revient ;
// les pages n'ont pas la même version ; l'hôte est dans un autre onglet ; un troisième arrive ; on lance ; l'ami quitte, et revient en pleine partie.
// usage : (serveur de mise en relation : npm peer, ExpressPeerServer sur 127.0.0.1:9000) puis PAGE_HTML=… node salon.mjs
// MUR=1 : chez l'ami, aucun chemin ne passe entre les deux connexions (deux box qui se refusent) ; on lit ce que chacun voit pendant 27 s.
import { chromium } from 'playwright';
const { PAGE_HTML = 'jour.html', MUR, CAP_DIR = '.' } = process.env, sl = ms => new Promise(r => setTimeout(r, ms)), errs = [];
const b = await chromium.launch({ args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const ouvre = async (nom, mur) => { const p = await (await b.newContext({ viewport:{ width:1280, height:720 } })).newPage(); p.on('pageerror', e => errs.push(nom + ' ' + e.message));
  if (mur) await p.addInitScript(() => { const R = window.RTCPeerConnection; window.RTCPeerConnection = function (c, ...a) { return new R({ ...c, iceServers:[], iceTransportPolicy:'relay' }, ...a); }; window.RTCPeerConnection.prototype = R.prototype; });
  await p.goto('file://' + PAGE_HTML + '?still=1&test=1&q=.4&peer=127.0.0.1:9000', { timeout:240000 }); await p.waitForFunction(() => window.__b?.pret, null, { timeout:240000 });
  await p.evaluate(() => { window.__siffle = 0; const s = __b.jeu.v2.h.s, f = s.sifflet; s.sifflet = (...a) => { window.__siffle++; f(...a); }; }); return p; };
const [H, C] = await Promise.all([ouvre('hôte'), ouvre('ami', !!MUR)]), clic = (p, s) => p.evaluate(s => document.querySelector(s).click(), s), code = p => p.evaluate(() => document.getElementById('codeaff').textContent);
const lit = p => p.evaluate(() => { const v = s => { const e = document.querySelector(s); return e && !e.closest('[hidden]') ? e.textContent : ''; }, n = __b.jeu.net; return [v('#err'), v('#attend'), v('#partir'), document.title, n.self.host ? 'hôte' : 'ami', n.players.size + ' joueur(s)', __b.jeu.lancee ? 'LANCÉE en ' + __b.jeu.G.ph : ''].filter(x => x !== '').join(' | '); });
const dit = async t => console.log(t + '\n   hôte : ' + await lit(H) + '\n   ami  : ' + await lit(C)), image = (p, n) => p.screenshot({ path:`${CAP_DIR}/salon_${n}.jpg`, type:'jpeg', quality:85, timeout:60000 });
const deux = (p, n) => p.evaluate(n => { __b.jeu.m.va('deux'); if (n) document.getElementById('nom').value = n; }, n), joint = async (p, c, ms = 1500) => { await deux(p); await p.evaluate(c => { document.getElementById('code').value = c; document.getElementById('joindre').click(); }, c); await sl(ms); };
await deux(H, 'Jean'); await deux(C, 'Paul');
if (MUR) { await clic(H, '#creer'); await sl(1500); const c = await code(H), t = Date.now(); await joint(C, c, 0); for (const s of [3, 6, 15, 27]) { await sl(Math.max(0, s * 1000 - (Date.now() - t))); await dit(`${s} s après avoir tapé le code`); } await image(H, 'mur_hote'); await image(C, 'mur_ami'); }
else {
  await clic(H, '#creer'); await clic(C, '#creer'); await sl(1200); const c0 = await code(H); await dit(`1. les deux ont créé (${c0} et ${await code(C)})`);
  await clic(C, '#m-deux .ret'); await sl(300); await dit('2. l’ami renonce'); await joint(C, 'ZZZZ', 9000); await dit('3. il se trompe de code'); await joint(C, c0); await dit('4. il rejoint'); console.log('   coups de sifflet chez l’hôte :', await H.evaluate(() => __siffle));
  await clic(C, '#m-deux .ret'); await sl(500); await dit('5. il repart');
  await C.evaluate(() => { __b.jeu.net.version = 'vieille'; }); await joint(C, c0, 2200); await dit('6. il revient avec une vieille page'); await image(H, 'version_hote'); await image(C, 'version_ami'); await C.evaluate(() => { __b.jeu.net.version = ''; });
  await H.evaluate(() => { Object.defineProperty(document, 'hidden', { get:() => window.__cache, configurable:true }); window.__cache = true; }); await joint(C, c0); await dit('7. page à jour ; l’hôte est dans un autre onglet'); await H.evaluate(() => { window.__cache = false; document.dispatchEvent(new Event('visibilitychange')); }); await dit('8. l’hôte revient sur la page');
  const T = await ouvre('troisième'); await deux(T, 'Louis'); await joint(T, c0); await dit('9. un troisième tape le code'); console.log('   troisième :', await lit(T), '|', await T.evaluate(() => document.getElementById('fint').textContent)); await T.close();
  await clic(H, '#partir'); await sl(3000); await H.evaluate(() => { for (let k = 0; k < 20; k++) __b.jeu.pas(.05, performance.now() / 1000 + k * .05); }); await sl(600); await C.evaluate(() => { for (let k = 0; k < 20; k++) __b.jeu.pas(.05, performance.now() / 1000 + k * .05); }); await dit('10. l’hôte lance');
  const [bh, bc] = await Promise.all([H, C].map(p => p.evaluate(() => document.getElementById('butt').textContent))); console.log('   à faire :', bh, '/', bc);
  const info = async () => console.log('   dit à l’hôte :', await H.evaluate(() => document.getElementById('info2').textContent)), avance = p => p.evaluate(() => { for (let k = 0; k < 30; k++) __b.jeu.pas(.05, performance.now() / 1000 + k * .05); });
  await clic(C, '#quitter'); await sl(1200); await info(); await C.waitForFunction(() => window.__b?.pret, null, { timeout:240000 }); await dit('11. l’ami a quitté la partie, sa page est rechargée');
  await C.evaluate(() => { __b.jeu.net.version = 'vieille'; }); await joint(C, c0, 2200); await dit('12. il revient en pleine partie, avec une vieille page'); await info();
  await C.evaluate(() => { __b.jeu.net.version = ''; }); await joint(C, c0, 2000); await info(); await avance(H); await avance(C); await dit('13. page à jour : il entre'); console.log('   son carton :', await C.evaluate(() => `${document.getElementById('carte').textContent} (noir ${document.getElementById('noir').style.opacity})`));
}
console.log('ERREURS', errs.length, errs.slice(0, 4).join(' | ').slice(0, 700)); await b.close();
