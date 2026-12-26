// À jouer dans la page (?test=1&saut=camp) : les matrices des os (29, et les deux os de vrille de chaque bras) de chaque homme, dans chaque geste filmé, à quatre instants.
// blender/data/poses_bras.npz en garde attendre0, attendre2, marcher0 et marcher2 (trois lignes par matrice), pour blender/reel/epaules.py.
const sortie = {}; const HH = { ...Object.fromEntries(Object.entries(J.C).map(([k, v]) => [k, v.h])), Weygand:J.c.h };
for (const [nom, h] of Object.entries(HH)) { const inv = h.g.matrixWorld.clone().invert(), q = new Float32Array(29 * 4), p = [0, 0, 0], av = h.os.map(b => b.quaternion.clone()), p0 = h.os[0].position.clone(); h.g.updateMatrixWorld(true); inv.copy(h.g.matrixWorld).invert();
  for (const [c, a] of Object.entries(h.a)) for (const f of [0, .25, .5, .75]) { a.lit(f * a.duration, q, p, true); h.os.forEach((b, i) => b.quaternion.fromArray(q, i * 4)); h.os[0].position.fromArray(p); h.g.updateMatrixWorld(true); sortie[nom + ':' + c + (f * 4)] = h.sk.bones.map((b, i) => inv.clone().multiply(b.matrixWorld).multiply(h.sk.boneInverses[i]).elements.map(x => +x.toFixed(5))); }
  h.os.forEach((b, i) => b.quaternion.copy(av[i])); h.os[0].position.copy(p0); h.g.updateMatrixWorld(true); }
return 'JSON' + JSON.stringify(sortie);
