// Une forme simple aux couleurs du camp (Firewatch) : la géométrie reçoit la variation de teinte que les matériaux attendent.
import * as THREE from 'three';
export function forme(S, geo, mat, { v = .85, t = .5, c = 0, ombre = true } = {}) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const h = Math.sin(i * 12.9898) * 43758.5453 % 1; a[i * 3] = v + (1 - v) * Math.abs(h); a[i * 3 + 1] = t + .25 * (Math.abs(h * 7) % 1 - .5); a[i * 3 + 2] = c; } geo.setAttribute('aux', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Mesh(geo, S.get(mat)); m.castShadow = ombre; m.receiveShadow = true; m.layers.enable(1); return m;
}
