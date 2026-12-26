// Le son du camp : de vrais enregistrements et les voix, placés dans l'espace. Rien ne sonne sans cause visible.
import banque from '../../assets/son.json'; import { octets } from '../octets.js';
const { voix, sons, boucles } = banque;
// une prise : écrite dans la page, ou un morceau d'un des deux fichiers des sons (outils/alleger.mjs)
const prise = async s => { if (!s.startsWith('son:')) return octets(s); const [, f, o, n] = s.split(':').map(Number); return (await globalThis.__sons[f]).slice(o, o + n); };
export function creerSon() {
  let ac, sortie, vol = .75, fige = false, der = {}; const bus = {}, tampon = {}, lit = {};
  const charge = (cle, s) => tampon[cle] ||= prise(s).then(b => ac.decodeAudioData(b)).then(b => (tampon[cle].b = b), () => null);
  const gain = (v, vers) => { const g = ac.createGain(); g.gain.value = v; g.connect(vers); return g; };
  const pret = () => {
    if (!ac) {
      ac = new AudioContext(); sortie = gain(vol, ac.destination); const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; c.connect(sortie);
      for (const k of ['fond', 'geste', 'voix', 'avion', 'tirs']) bus[k] = gain(1, c); for (const k in sons) charge(k, sons[k]);
    }
    if (ac.state === 'suspended' && !fige) ac.resume(); return ac;
  };
  const place = (p, x, y, z) => { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); };
  /** Joue un son : p = lieu [x, y, z], v = force, r = hauteur, pres/loin = distance de référence et perte, coupe = passe-bas. */
  const joue = (cle, { p, v = 1, r = 1, b = 'geste', pres = 2, perte = 1, coupe, tampon:T, dt = 0, tour, saut = 0 } = {}) => {
    const B = T || tampon[cle]?.b; if (!ac || !B) return null; const s = ac.createBufferSource(), g = ac.createGain(); let n = s; s.buffer = B; s.playbackRate.value = r; g.gain.value = v;
    if (coupe) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = coupe; n.connect(f); n = f; s.coupe = f.frequency; } n.connect(g); n = g;
    if (p) { const a = ac.createPanner(); a.panningModel = 'equalpower'; a.distanceModel = 'inverse'; a.refDistance = pres; a.rolloffFactor = perte; place(a, ...p); n.connect(a); n = a; s.lieu = a; }
    n.connect(bus[b]); s.g = g.gain; s.onended = () => { try { n.disconnect(); } catch {} s.fini = true; }; if (tour) { s.loop = true; s.loopStart = .15; s.loopEnd = .15 + tour; } s.start(ac.currentTime + dt, saut); return s;
  };
  const un = (n, k) => { let i; do i = 1 + Math.random() * k | 0; while (k > 1 && i === der[n]); der[n] = i; return n + i; }; // jamais deux fois la même prise de suite
  const va = (g, v, k = .1) => g.setTargetAtTime(v, ac.currentTime, k), alea = (a, b) => a + Math.random() * (b - a);
  let sens = 0, trait = null, oiseau = 6, goutte = 0, parle = null, chants = [];
  // qui chante, selon l'heure
  const GORGE = ['rouge_gorge', 2, 'gorge'], CHANT = { matin:[['grive', 2], GORGE, ['pinson', 3]], jour:[['pinson', 3], GORGE, ['corbeau', 1]], route:[['pic', 2], GORGE, ['corbeau', 1]], brune:[GORGE, ['corbeau', 1], GORGE], soir:[['chouette', 2, 'hulotte']], aube:[GORGE, ['corbeau', 1]] }; // le geai et le pic noir n'y sont pas : eux ne crient et ne frappent que pour dire quelque chose (foret_vue.js)
  return {
    pret, /** Par où entrent les sons fabriqués (convoi/sons.js) : ils baissent sous une voix, et le compresseur les retient, comme les autres. */ entree(b = 'tirs') { return bus[b]; }, volume(v) { vol = v; if (ac) va(sortie.gain, v, .05); }, etat:() => ({ ac:ac?.state, prets:Object.values(tampon).filter(t => t.b).length, lit:Object.keys(lit) }),
    /** Le jeu en pause se tait. */
    pause(o) { if (fige === o) return; fige = o; if (ac) o ? ac.suspend() : ac.resume(); },
    ecoute(p, d) { if (!ac || !Number.isFinite(p.x + p.y + p.z + d.x + d.z)) return; const l = ac.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = d.x; l.forwardY.value = 0; l.forwardZ.value = d.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(d.x, 0, d.z, 0, 1, 0); } },
    /** Une réplique : rend sa durée en secondes et sa bouche (niveau de 0 à 1 selon le temps), ou null si le texte n'a pas de voix. */
    dit(texte, p) { const q = voix[texte]; if (!q) return null; const [duree, niv, s] = q, moi = parle = { duree, niveau:t => +(niv[t * 25 | 0] || 0) / 9, bouge(x) { this.s?.lieu && place(this.s.lieu, ...x); }, coupe() { if (parle === this) parle = null; try { this.s?.stop(); } catch {} } }; if (ac) charge('v:' + texte, s).then(b => { if (b && parle === moi) moi.s = joue(null, { tampon:b, p, b:'voix', v:1.7, pres:3.5, perte:.3 }); }); return moi; },
    chut() { if (parle?.s && !parle.s.fini) { va(parle.s.g, 0, .05); parle.s.stop(ac.currentTime + .3); } parle = null; },
    page() { joue('toile', { v:.10, r:1.9 }); },
    /** L'air de Paulo, au coin du feu : ce qu'on entend de musique a toujours quelqu'un qui la joue. */
    harmonica(p, v = .55) { return joue('harmonica', { p, v, b:'fond', pres:3, perte:.7 }); },
    /** La pellicule de Paulo : le troupeau du berger, au loin ou tout près ; le déclic de l'appareil ; le bain où l'image monte. */
    troupeau(v = .5, coupe) { return joue('troupeau', { v, b:'fond', coupe }); }, declic(v = .6) { joue('declic', { v }); }, bain() { [0, .8, 2.1, 3.7, 4.6].forEach((dt, i) => joue('goutte' + [1, 3, 4][i % 3], { v:alea(.12, .20), r:alea(.52, .70), dt, coupe:2400 })); },
    pas(p, v, moi, mouille) { joue(un('pas', 8), { p:moi ? null : p, v:(moi ? .13 : .16) * v * alea(.75, 1), r:alea(.92, 1.06) * (mouille ? .92 : 1), pres:1.4, perte:1.8, coupe:mouille ? 2400 : 3800 }); },
    coup(p, net, vide) { if (net) { joue(un('hache', 3), { p, v:.85, r:alea(.96, 1.04), pres:3 }); joue(un('bois', 2), { p, v:.28, dt:.22, r:1.1 }); } else joue(vide ? 'bois1' : 'hache2', { p, v:vide ? .35 : .55, r:.8, coupe:1500, pres:3 }); },
    clou(p, droit) { joue(un('clou', 6), { p, v:droit ? .8 : .5, r:droit ? alea(.97, 1.03) : alea(.78, .84), coupe:droit ? 12000 : 1800, pres:2.5 }); },
    coince(p) { joue('scie1', { p, v:.55, r:.55, coupe:1800 }); joue('clou2', { p, v:.12, r:.55, dt:.12 }); },
    /** On frappe à une porte de bois : le poing d'abord, puis le plat de la main, puis le loquet qu'on secoue. */
    tictac(p, i) { joue(i ? 'tictac2' : 'tictac1', { p, v:alea(.20, .24), r:alea(.985, 1.015), pres:1.1, perte:1.5, coupe:5200 }); }, // l'horloge de la ferme : on ne l'entend que si l'on se tait
    /** La porte cède : le bois éclate, puis le battant tape contre le mur. */
    cede(p) { joue('bois1', { p, v:.9, r:.72, coupe:1500, pres:4 }); joue('hache2', { p, v:1, r:.40, coupe:600, dt:.02, pres:4 }); joue('bois4', { p, v:.5, r:.8, coupe:1600, dt:.10, pres:4 }); joue('hache2', { p, v:.6, r:.5, coupe:500, dt:.42, pres:4 }); },
    toque(p, i = 0) { const l = [[0, .24, .47], [0, .19, .37, .56, .78], [0, .16, .33, .5, .66], [0, .15, .3, .46, .6, .78]][Math.min(3, i)]; for (const dt of l) { joue('bois2', { p, v:.95 + i * .12, r:alea(.50, .56), coupe:900, dt, pres:3 }); joue('hache2', { p, v:.42 + i * .08, r:alea(.42, .46), coupe:420, dt, pres:3 }); } if (i > 1) for (const dt of [1.05, 1.17, 1.30, 1.44]) joue('clou3', { p, v:.30, r:alea(.62, .74), coupe:3200, dt, pres:2.5 }); },
    bois(p, n = 1) { for (let i = 0; i < n; i++) joue('bois' + [1, 2, 4][Math.random() * 3 | 0], { p, v:alea(.30, .42), r:alea(.92, 1.12), dt:i * alea(.11, .17) }); },
    /** La récolte : une branche ramassée dans la neige, un rameau qui casse, l'arbre qui craque puis tombe. */
    ramasse(p) { joue(un('pas', 8), { p, v:.12, r:alea(1.15, 1.3), pres:1.6 }); joue('bois' + [1, 2, 4][Math.random() * 3 | 0], { p, v:alea(.12, .18), r:alea(1.5, 1.8), dt:.08, pres:1.8 }); },
    casse(p) { joue('toile', { p, v:.30, r:alea(1.4, 1.6), pres:2 }); joue('bois1', { p, v:.42, r:alea(1.8, 2.1), dt:.05, pres:2 }); joue('bois2', { p, v:.22, r:2.4, dt:.16, pres:2 }); },
    sec(p) { joue('bois1', { p, v:.55, r:alea(2.3, 2.7), pres:2.2 }); joue('bois4', { p, v:.34, r:alea(2.8, 3.2), dt:.03, pres:2 }); joue('bois2', { p, v:.20, r:3.1, dt:.11, pres:2 }); }, // une branche morte casse net
    craque(p) { joue('scie1', { p, v:.5, r:.36, coupe:900, pres:5 }); [.25, .8, 1.25, 1.6, 1.85, 2.05, 2.2].forEach((dt, i) => joue('bois' + [1, 2, 4][i % 3], { p, v:.24 + i * .05, r:alea(.62, .85) + i * .05, dt, pres:5 })); joue('toile', { p, v:.7, r:.62, dt:1.6, pres:5 }); },
    chute(p) { joue('hache2', { p, v:1, r:.36, coupe:520, pres:6 }); joue('bois1', { p, v:.9, r:.45, coupe:900, dt:.03, pres:6 }); joue('toile', { p, v:.8, r:.55, dt:.02, pres:6 }); [.12, .26, .5].forEach((dt, i) => joue('bois' + [2, 4, 1][i], { p, v:.4 - i * .1, r:1.3 + i * .2, dt, pres:5 })); },
    /** La porte du foyer : le loquet, puis le battant de fonte ; ferme : elle claque. */
    fonte(p, ferme) { joue('clou2', { p, v:.17, r:ferme ? .50 : .64, coupe:2600, pres:1.8 }); joue(ferme ? 'clou4' : 'clou5', { p, v:ferme ? .15 : .09, r:ferme ? .38 : .74, coupe:1500, dt:.06, pres:1.8 }); },
    /** Du papier qui prend d'un coup, dans les braises. */
    flambe(p) { joue('toile', { p, v:.12, r:2.1, pres:1.8 }); const s = joue('feu', { p, v:.01, r:1.3, pres:1.8, coupe:5200, saut:1 }); if (s) { s.g.setTargetAtTime(.95, ac.currentTime, .10); s.g.setTargetAtTime(0, ac.currentTime + .8, .30); s.stop(ac.currentTime + 2.4); } },
    toile(p) { joue('toile', { p, v:.8, pres:3 }); }, vapeur(p) { joue('seau', { p, v:.8, pres:3 }); },
    /** Ce que dit la forêt (foret_vue.js) : le geai, une salve du pic noir, le chevreuil qu'on a dérangé. */
    hulotte(p) { joue(un('hulotte', 2), { p, v:.8, r:alea(.97, 1.03), b:'fond', pres:7, perte:.8, coupe:5200 }); },
    geai(p) { joue(['geai1', 'geai3', 'geai4'][un('g', 3).slice(1) - 1], { p, v:.95, r:alea(.97, 1.04), b:'fond', pres:7, perte:.8 }); },
    pic(p) { joue(un('noir', 2), { p, v:1.1, r:alea(.98, 1.02), b:'fond', pres:6.5, perte:.75 }); },
    aboie(p) { [0, 1.25, 2.7, 7.4].forEach((dt, i) => joue(un('aboie', 3), { p, v:i > 2 ? .55 : 1.15, r:alea(.96, 1.02), b:'fond', pres:9, perte:.7, dt, coupe:i > 2 ? 2600 : 9000 })); }, // le dernier, il est déjà loin
    /** Le vent (vent.js) : une rafale dans les cimes, au-dessus de nous ; la neige qu'une branche lâche, sourde et molle. */
    rafale(p, v, coupe) { joue(un('rafale', 4), { p, v, r:alea(.92, 1.05), b:'fond', pres:12, perte:.5, coupe }); }, tombe(p) { joue(un('tombe', 6), { p, v:.8, r:alea(.92, 1.06), b:'fond', pres:6, perte:.8 }); },
    /** L'avion : le sommet du passage tombe quinze secondes après l'appel. */
    avion(p, saut = 0, r = 1) { const a = lit.avion; if (a?.g && !a.fini) { va(a.g, 0, .3); a.stop(ac.currentTime + 1.5); } lit.avion = joue('avion', { p, r, b:'avion', v:saut ? 0 : 1, pres:40, perte:.6, saut }); if (saut && lit.avion) va(lit.avion.g, 1, .4); }, // s'il passait déjà, l'un fond dans l'autre ; r : plus bas, quatre gros moteurs
    /** À chaque image. lame = vitesse signée, feu et pluie de 0 à 1, abrite = sous le toit, avion = force du passage, heure = qui chante. */
    fond(dt, { lame = 0, scie, feu = 0, pfeu, pluie = 0, abrite = 0, toile, avion = 0, pavion, heure, mur, moi, vifs, tait, vent = 0, voile = 9000 }) {
      if (!ac || fige) return; const V = parle?.s && !parle.s.fini ? 1 : 0, A = Math.min(1, avion * 1.3); va(bus.fond.gain, (1 - .5 * V) * (1 - .65 * A), .25); va(bus.geste.gain, (1 - .35 * V) * (1 - .4 * A), .2); va(bus.avion.gain, 1 - .5 * V, .2); va(bus.tirs.gain, 1 - .6 * V, V ? .05 : .3); /* un ordre crié sous le feu doit passer */
      // la scie : un trait par tirée, qui s'arrête avec la lame
      const a = Math.abs(lame), s = a > .5 ? Math.sign(lame) : 0; if (s && s !== sens) { if (trait) va(trait.g, 0, .03); trait = joue(un('scie', 6), { p:scie, v:0, r:alea(.94, 1.04) * (s > 0 ? 1 : .94), pres:3 }); sens = s; } if (!s) sens = a < .2 ? 0 : sens; if (trait) va(trait.g, Math.min(.5, a * .18), .03);
      // les boucles naissent avec leur cause
      for (const [k, v, p, coupe] of [['feu', feu * .8, pfeu], ['pluie', pluie * (abrite ? .19 : .33), null, abrite ? 1500 : 9000], ['vent', vent, null, voile]]) { if (!lit[k] && v > .01 && tampon[k]?.b) lit[k] = joue(k, { p, v:0, b:'fond', tour:boucles[k], pres:1.6, perte:1.5, coupe:coupe || 12000 }); if (lit[k]) { va(lit[k].g, v, .4); if (coupe) va(lit[k].coupe, coupe, .15); } }
      if (pluie > .02 && !lit.debut) { lit.debut = true; joue('pluie0', { v:.6, b:'fond' }); } if (abrite && toile && pluie > .3 && (goutte -= dt) < 0) { goutte = alea(.25, .9); joue('goutte' + [1, 3, 4][Math.random() * 3 | 0], { p:toile, v:alea(.10, .22), r:alea(.85, 1.15), b:'fond' }); }
      if (lit.avion?.lieu && pavion) place(lit.avion.lieu, ...pavion);
      // un oiseau de temps en temps, quelque part dans les arbres ; tous se taisent sous la pluie et sous l'avion
      if (tait && chants.length) { for (const s of chants) if (!s.fini) va(s.g, 0, .05); chants = []; } // d'un coup, au milieu d'une phrase : c'est ce silence-là qu'on entend
      const C = CHANT[heure]; if (!C || tait || pluie > .02 || avion > .02) oiseau = Math.max(oiseau, 7); else { if (vifs) oiseau = Math.min(oiseau, 1.3); if ((oiseau -= dt) < 0) { oiseau = vifs ? alea(.7, 1.5) : heure === 'soir' ? alea(14, 26) : alea(9, 20); const [n, k, f] = C[Math.random() * C.length | 0], g = Math.random() * 6.28, s = joue(un(f || n, k), { p:[moi.x + Math.cos(g) * 9, 5, moi.z + Math.sin(g) * 9], v:alea(.35, .7) * (mur ? .55 : 1), b:'fond', pres:3, perte:1, coupe:mur ? 900 : 7000 }); if (s) chants = [...chants.filter(q => !q.fini), s]; } } // vifs : ils se répondent, avant l'avion ; mur : on est dans la cuisine, on ne les entend qu'à travers la vitre
    }
  };
}
