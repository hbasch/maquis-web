// Sons fabriqués dans le navigateur : bois, lame, marteau, pas, feu, pluie, moteur de l'avion. Aucun fichier.
export function creerSon() {
  let ac, sortie, bruit; const L = {};
  const pret = () => { if (!ac) { ac = new AudioContext(); sortie = ac.createGain(); sortie.gain.value = .75; const c = ac.createDynamicsCompressor(); sortie.connect(c).connect(ac.destination); bruit = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); return ac; };
  const env = (t, a, p, r) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, p), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r); g.connect(sortie); return g; };
  const souffle = (f, q, p, a, r, type = 'bandpass', dt = 0) => { if (!ac || p < .002) return; const t = ac.currentTime + dt, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = bruit; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, a, p, r)); s.start(t, Math.random()); s.stop(t + a + r + .05); };
  const note = (f, f2, p, r, type = 'sine', dt = 0) => { if (!ac || p < .002) return; const t = ac.currentTime + dt, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + r); o.connect(env(t, .002, p, r)); o.start(t); o.stop(t + r + .05); };
  const boucle = (n, f, q, type) => { if (L[n]) return L[n]; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(sortie); s.start(0, Math.random()); return L[n] = { g:g.gain, b }; };
  const va = (l, v, k = .08) => l.g.setTargetAtTime(v, ac.currentTime, k);
  let cr = 0;
  let vol = .75;
  return { pret:() => { const c = pret(); sortie.gain.value = vol; return c; }, volume(v) { vol = v; if (ac) sortie.gain.setTargetAtTime(v, ac.currentTime, .05); },
    note() { note(392, 390, .05, .5); note(588, 586, .035, .7, 'sine', .11); },
    pas(v, mouille) { souffle(mouille ? 420 : 900, .8, .10 * v, .004, .09); souffle(2600, .6, (mouille ? .06 : .035) * v, .002, .06, 'highpass'); note(85, 55, .10 * v, .07); },
    coup(v, net) { note(net ? 190 : 120, 60, .55 * v, .14, 'triangle'); souffle(net ? 1500 : 700, 1.2, .5 * v, .001, net ? .12 : .07); if (net) { souffle(2600, 3, .3 * v, .001, .05, 'bandpass', .02); note(420, 300, .12 * v, .08, 'triangle', .03); } },
    clou(v, droit) { note(droit ? 1450 : 980, droit ? 1380 : 700, .16 * v, droit ? .16 : .08, 'triangle'); note(210, 110, .30 * v, .06); souffle(3200, 2, .16 * v, .001, .04); },
    coince(v) { note(310, 170, .16 * v, .3, 'sawtooth'); },
    bois(v) { for (let i = 0; i < 3; i++) { note(230 + 60 * Math.random(), 120, .20 * v, .08, 'triangle', i * .07); souffle(800, 1.5, .14 * v, .001, .05, 'bandpass', i * .07); } },
    toile(v) { souffle(520, .5, .30 * v, .08, .5); },
    vapeur() { souffle(3800, .5, .5, .05, 2.2, 'highpass'); souffle(900, .5, .3, .05, 1.2); },
    page() { souffle(2600, .7, .10, .02, .16); },
    /** À chaque image : lame (vitesse), feu et pluie (0 à 1), avion (0 à 1). */
    fond(dt, { lame = 0, feu = 0, pluie = 0, avion = 0, vent = .3 }) { if (!ac) return; const l = boucle('lame', 1900, 1.6, 'bandpass'); va(l, Math.min(.34, lame), .03); l.b.frequency.setTargetAtTime(1300 + lame * 2600, ac.currentTime, .03); va(boucle('pluie', 2400, .3, 'highpass'), pluie * .11, .5); va(boucle('goutte', 700, .5, 'bandpass'), pluie * .10, .5); va(boucle('vent', 260, .5, 'lowpass'), vent * .16, .8); va(boucle('feu', 240, .7, 'lowpass'), feu * .20, .2); cr -= dt; if (cr < 0) { cr = .04 + Math.random() * .3; souffle(1800 + Math.random() * 2500, 2, feu * .16 * Math.random(), .001, .03); }
      if (avion > 0 || L.avion) { if (!L.avion) { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; g.gain.value = 0; for (const h of [58, 61, 117]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); } f.connect(g).connect(sortie); L.avion = { g:g.gain }; } va(L.avion, avion * .26, .25); } } };
}
