// Jouer à la main, tour par tour, en ne regardant que l'image. Une ligne ajoutée à <nom>.cmd = un tour ; une photo à la fin de chaque tour.
// SAUT=camp Q=1 W=1280 H=720 PAGE_HTML=… node pilote.mjs <nom>
//   w 2.5  touche tenue 2,5 s (w a s d : avancer, gauche, reculer, droite) ; w+maj 3 : en courant ; e, r, t, f, g? voir TOUCHES
//   o 40 -5 .5  tourner la tête : degrés à droite, degrés vers le bas, en combien de secondes
//   tape <texte> : écrire au vrai clavier (le nom de maquis) ; touche Enter : une vraie touche. Ces lignes-là sont seules.
//   cg 1.2 / cd 1.2  clic gauche ou droit tenu ; +cg -cg +cd -cd : appuyer, relâcher ; . 3 : attendre 3 s ; js <code> : dépannage ; fin
import { chromium } from 'playwright'; import fs from 'node:fs';
const nom = process.argv[2], CMD = `${process.env.CAP_DIR || '.'}/${nom}.cmd`, sl = ms => new Promise(r => setTimeout(r, ms)), errs = []; fs.writeFileSync(CMD, '');
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:+(process.env.W || 1280), height:+(process.env.H || 720) } }); p.on('pageerror', e => errs.push(e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await p.goto((process.env.PAGE_URL || 'file://' + process.env.PAGE_HTML) + `?still=1&test=1&q=${process.env.Q || 1}${process.env.SAUT ? '&saut=' + process.env.SAUT : ''}`); await p.waitForFunction(() => window.__b?.pret, null, { timeout:280000 });
await p.evaluate(() => {
  const J = window.J = __b.jeu, N = {}; J.__t = 1; document.head.insertAdjacentHTML('beforeend', '<style>#tflou{display:none!important}</style>');
  Object.defineProperty(document, 'pointerLockElement', { configurable:true, get:() => J.canvas });
  const faux = new Proxy({}, { get:() => () => {} }), T = { w:'KeyW', a:'KeyA', s:'KeyS', d:'KeyD', maj:'ShiftLeft', e:'KeyE', r:'KeyR', t:'KeyT', f:'KeyF', g:'KeyG', c:'KeyC', tab:'Tab', esp:'Space', 1:'Digit1', 2:'Digit2', 3:'Digit3', echap:'Escape', ctrl:'ControlLeft' };
  const touche = (k, v) => document.body.dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code:T[k] || k, bubbles:true, cancelable:true })), BT = { 0:false, 2:false };
  const bouton = (q, v) => { if (BT[q] === v) return; BT[q] = v; const o = { button:q, buttons:(BT[0] ? 1 : 0) + (BT[2] ? 2 : 0), bubbles:true, cancelable:true, view:window, clientX:innerWidth / 2, clientY:innerHeight / 2 }; J.canvas.dispatchEvent(new MouseEvent(v ? 'mousedown' : 'mouseup', o)); if (!v) J.canvas.dispatchEvent(new MouseEvent(q ? 'contextmenu' : 'click', o)); };
  const pas = () => { J.__t += 1 / 30; J.pas(1 / 30, J.__t); J.camera(__b.cam); __b.cam.updateMatrixWorld(); __b.hommes.maj(faux, J.__t, J.moi, { x:0, y:1, z:0 }, null); }, av = s => { for (let i = 0; i < Math.round(s * 30); i++) pas(); };
  window.__tour = l => { for (const o of l.split(';').map(s => s.trim()).filter(Boolean)) { const [k, ...q] = o.split(/\s+/), n = q.map(Number);
    if (k === '.') av(n[0] || 1); else if (k === 'js') { try { return String(eval(o.slice(3))); } catch (e) { return 'ERREUR ' + e.message; } }
    else if (k === 'o') { const s = Math.max(2, Math.round((n[2] || .5) * 30)), x = (n[0] || 0) * Math.PI / 180 / .0024 / (J.sens || 1) / s, y = (n[1] || 0) * Math.PI / 180 / .0021 / (J.sens || 1) / s; for (let i = 0; i < s; i++) { dispatchEvent(new MouseEvent('mousemove', { movementX:x, movementY:y })); pas(); } }
    else if (/^[-+]?c[gd]$/.test(k)) { const q0 = k.endsWith('g') ? 0 : 2; if (k[0] === '+') { bouton(q0, true); av(.05); } else if (k[0] === '-') { bouton(q0, false); av(.05); } else { bouton(q0, true); av(n[0] || .12); bouton(q0, false); av(.05); } }
    else if (/^[-+]/.test(k)) { touche(k.slice(1), k[0] === '+'); av(.05); }
    else { const ks = k.split('+'); ks.forEach(c => touche(c, true)); av(n[0] || .1); ks.forEach(c => touche(c, false)); av(.05); } } return ''; };
  window.__lu = () => ['but', 'dit', 'info', 'info2', 'choix', 'carton'].map(i => { const e = document.getElementById(i); return e && !e.hidden && e.offsetParent !== null && e.innerText.trim() ? `${i}: ${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 160)}` : ''; }).filter(Boolean).join(' | ');
});
if (process.env.SAUT) await p.evaluate(() => { document.getElementById('seul')?.click(); __tour('. .1'); });
let n = 0; const photo = async m => { await p.evaluate(() => { for (let i = 0; i < 2; i++) __b.dessine(J.__t += .001); }); const f = `${process.env.CAP_DIR || '.'}/${nom}_${String(n).padStart(3, '0')}.jpg`; await p.screenshot({ path:f, type:'jpeg', quality:80, timeout:180000 }); const i = await p.evaluate(() => `${J.G?.ph || '-'} ${J.__t.toFixed(1)} s [${J.c?.x?.toFixed(1)}, ${J.c?.z?.toFixed(1)}] ${__lu()}`); console.log(`${n} ${m} => ${i}`); n++; };
await photo('(début)');
for (let lu = 0;;) { const L = fs.readFileSync(CMD, 'utf8').split('\n'); if (L.length - 1 > lu) { const l = L[lu++]; if (l.trim() === 'fin') break; let r = ''; if (/^tape /.test(l)) { await p.keyboard.type(l.slice(5), { delay:30 }); } else if (/^touche /.test(l)) { await p.keyboard.press(l.slice(7).trim()); } else if (/^clic /.test(l)) { const [, x, y] = l.split(/\s+/).map(Number); await p.mouse.click(x, y); await p.evaluate(() => __tour('. .3')); } else r = await p.evaluate(l => __tour(l), l); await photo(l + (r ? ' -> ' + r.slice(0, 300) : '')); if (errs.length) console.log('ERREURS', errs.splice(0).join(' / ')); } else await sl(120); }
await b.close(); console.log('FINI');
