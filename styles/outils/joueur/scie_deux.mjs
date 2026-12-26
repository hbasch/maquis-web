// La scie à deux, sans image, en deux secondes : deux personnes suivent les mots de l'écran, avec le temps de réagir et celui du réseau. Combien de fois la lame se coince, combien de temps durent quatre coupes.
// usage : node scie_deux.mjs [dossier styles/src/jeu à essayer] ; à refaire quand on touche à la scie (partie.js) ou à ses mots (guide.js) : ces mots sont recopiés plus bas
const D = process.argv[2] || new URL('../../src/jeu', import.meta.url).pathname, { Partie } = await import(D + '/partie.js'), L = await import(D + '/lieux.js');
for (const [nom, reaction, reseau, tard] of [['vifs, réseau rapide', .15, .04, 0], ['ordinaires', .25, .08, 0], ['lents', .40, .12, 0], ['ordinaires, qui gardent le clic une demi-seconde de trop', .25, .08, .5]]) {
  const J = [{ id:'solo', name:'Ana', b:'g', l:0 }, { id:'ami', name:'Bo', b:'d', l:reseau }]; let n = 0, blo = 0; const pos = {};
  const p = new Partie({ diffuse:m => { if (m.t === 'ev' && m.e === 'coince') n++; }, dit:() => {}, joueurs:() => J, positions:id => pos[id] || null });
  Object.assign(p.G, { ph:'travail', j:1 }); p.G.h = undefined; for (const j of J) pos[j.id] = [L.coupeX(0), L.SCIE.z + (j.b === 'g' ? -1 : 1) * L.SCIE.recul, 0];
  p.pas = Partie.prototype.pas; for (const j of J) p.act({ a:'scie', b:j.b, p:pos[j.id] }, j.id);
  let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647; const h = []; let t = 0; for (const j of J) { j.tire = false; j.ordre = false; j.q = []; }
  while (p.G.coupes < L.COUPES && t < 240) { t += 1 / 60; h.push([p.G.u, p.G.coince, p.G.fs]);
    for (const j of J) { const v = h[Math.max(0, h.length - 1 - Math.round(j.l * 60))], m = (v[0] * (j.b === 'g' ? -1 : 1) + 1) / 2, coi = v[1];
      j.dort = Math.abs(v[0] - (j.lame ?? 9)) > .004 ? 0 : (j.dort || 0) + 1 / 60; j.lame = v[0]; const arret = j.dort > .7 && m < (j.b === 'g' ? .56 : .48);
      const veut = j.tire ? !(coi || m > .9 || v[2] === j.b) : (m < .16 || arret) && !coi; // ce que dit l'écran (guide.js)
      if (veut !== j.ordre) { j.ordre = veut; j.q.push([t + reaction * (.8 + .4 * al()) + (veut ? 0 : tard) + j.l, veut]); }
      while (j.q.length && j.q[0][0] <= t) { const [, x] = j.q.shift(); if (x !== j.tire) { j.tire = x; p.act({ a:'tire', v:x, p:pos[j.id] }, j.id); } } }
    if (p.G.coince) blo += 1 / 60; p.pas(1 / 60); }
  console.log(nom.padEnd(60), 'coupes', p.G.coupes, 'en', t.toFixed(0), 's, coincée', n, 'fois,', blo.toFixed(1), 's'); }
