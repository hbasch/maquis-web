// Ce qui se voit autour du joueur, objet par objet : sert à comparer une partie qui continue et la même partie rouverte (reprise.mjs).
window.__inventaire = (R = 24) => {
  const J = __b.jeu, V = J.cam?.position.clone() || __b.cam.position.clone(), out = {}, c = J.c, sc = J.S.sc; J.v2.cache(); /* ce que le dessin cacherait */ sc.updateMatrixWorld(true);
  const nom = o => { const l = []; for (let q = o; q && l.length < 3; q = q.parent) if (q.name) l.push(q.name); return l.join(' < ') || o.type; };
  const range = (k, p) => { if (Math.hypot(p.x - c.x, p.z - c.z) < R) (out[k] ||= []).push([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]); };
  // un homme : une seule ligne, son nom, ses habits, ce qu'il a sur lui ; les morceaux qu'on ne dessine pas de loin ne comptent pas
  const H = Object.values(__b.hommes?.h || {}), homme = (o, P) => { const h = H.find(h => h.g === o), l = P.filter(m => m.visible && !/^(cils|dents|sourcils|metal|oeil)$/.test(m.userData.morceau)).map(m => m.userData.morceau).sort(), sur = []; if (!l.length) return; const v = q => { if (!q.visible || q.isSkinnedMesh) return; if (q.isMesh) sur.push(q.name || q.geometry?.attributes?.position?.count); q.children.forEach(v); }; o.children.forEach(v); V.setFromMatrixPosition(o.matrixWorld); range(`HOMME ${h?.nom || 'autre'} : ${l.join('+')}${sur.length ? ' ; sur lui : ' + sur.sort().join(',') : ''}`, V); };
  const cherche = (o, corps) => {
    if (!o.visible) return; const P = o.children.filter(q => q.isSkinnedMesh && q.userData.morceau); if (P.length) { homme(o, P); return; } if (o.isMesh || o.isSprite || o.isPoints || o.isLine) { const M = [o.material].flat(), g = o.geometry;
      if (!M.every(m => !m.visible || m.opacity < .02 || !m.colorWrite) && (o.layers.mask & 1) && !(g && (g.drawRange.count === 0))) {
        const k = `${corps || nom(o)} #${g?.attributes?.position?.count || 0}${M[0].name ? ' ' + M[0].name : ''}`;
        if (o.isInstancedMesh) { const a = o.instanceMatrix.array; let n = 0; for (let i = 0; i < o.count; i++) if (a[i * 16] || a[i * 16 + 1] || a[i * 16 + 2]) n++; /* une place vidée, remise à zéro, ne se voit plus */ if (n) (out[`${k} (série)`] ||= []).push(n); }
        else { if (g && !g.boundingSphere) g.computeBoundingSphere(); if (g?.boundingSphere && !o.isSkinnedMesh) V.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); else V.setFromMatrixPosition(o.matrixWorld); if (g?.boundingSphere?.radius * Math.cbrt(Math.abs(o.matrixWorld.determinant())) > .004 || o.isSkinnedMesh || o.isSprite) range(k, V); } } }
    for (const q of o.children) cherche(q, corps);
  };
  cherche(sc); return out;
};
