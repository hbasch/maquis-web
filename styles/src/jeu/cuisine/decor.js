// La cuisine de l'ouverture : une pièce, un poêle, une table, une porte d'entrée et une porte de derrière.
// Deux familles, la même pièce rhabillée : 'ferme' (l'hôte) et 'ouvrier' (le second joueur). Décor provisoire,
// une fonction par objet pour qu'il soit remplacé.
import * as THREE from 'three';
import { forme } from '../forme.js';

export const W = 6.4, P = 5.2, HT = 2.55, HEURE = null; // largeur (x), profondeur (z), hauteur sous plafond ; pas de lumière à elle : celle de l'aube
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STYLES = {
  ferme:{ sol:'planche', mur:'planche', table:'rondin', buffet:'brun', nappe:'linge' },
  ouvrier:{ sol:'ardoise', mur:'pierre', table:'planche', buffet:'bois_tonneau', nappe:'toile' },
};
/** Les points utiles, dans le repère de la pièce (centre au sol). La porte de derrière est au fond (z négatif). */
export const PTS = {
  depart:[0.6, 1.3], table:[0, .4], poele:[-2.4, -1.6], mere:[-1.75, -1.35], entree:[2.4, 2.6], derriere:[-1.2, -2.6],
  objets:{ pain:[-.35, .25], couteau:[.25, .55], photo:[2.7, -1.9], chandail:[1.25, 1.35], souliers:[-2.75, 1.9] },
  convocation:[.35, .1], tract:[2.4, 2.25],
};

export function piece(S, variante = 'ferme') {
  const st = STYLES[variante], g = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  // sol, plafond et murs vus de l'intérieur seulement : de dehors, la caméra voit à travers
  add(forme(S, new THREE.PlaneGeometry(W, P).rotateX(-Math.PI / 2), st.sol, { ombre:false }), 0, .005, 0);
  const m = forme(S, dedans(new THREE.BoxGeometry(W, HT, P).translate(0, HT / 2, 0)), st.mur, { ombre:false }); m.castShadow = true; m.receiveShadow = true; g.add(m);
  g.add(poele(S), table(S, st), buffet(S, st), fenetre(S), porte(S, PTS.entree[0], P / 2 - .02, 0), porte(S, PTS.derriere[0], -P / 2 + .02, Math.PI));
  for (const [x, z, r] of [[-.9, .45, .3], [.9, .35, -.2], [0, 1.25, 3.1]]) g.add(chaise(S, x, z, r, st));
  const lampe = new THREE.PointLight('#ffb060', 6, 9, 1.6); lampe.position.set(-2.2, 1.0, -1.4); g.add(lampe); // la lueur du poêle
  const jour = new THREE.PointLight('#cfe0ff', 4, 10, 1.4); jour.position.set(2.6, 1.8, -1.6); g.add(jour); // le jour d'hiver par la fenêtre
  const obs = [[-W / 2, -P / 2, W / 2, -P / 2], [W / 2, -P / 2, W / 2, P / 2], [W / 2, P / 2, -W / 2, P / 2], [-W / 2, P / 2, -W / 2, -P / 2]].map(([ax, az, bx, bz]) => ({ ax, az, bx, bz, r:.18, haut:1 }));
  obs.push({ ax:-.75, az:.4, bx:.75, bz:.4, r:.45 }, { ax:-2.4, az:-1.6, bx:-2.4, bz:-1.6, r:.45 }, { ax:1.6, az:-2.25, bx:3.0, bz:-2.25, r:.3 });
  return { g, obs };
}
/** Retourne une boîte vers l'intérieur (faces et normales), pour garder le matériau partagé tel quel. */
function dedans(geo) { const i = geo.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } const n = geo.attributes.normal.array; for (let k = 0; k < n.length; k++) n[k] = -n[k]; return geo; }
function poele(S) { const g = new THREE.Group(), c = forme(S, new THREE.BoxGeometry(.75, .8, .6), 'fer'); c.position.y = .4; const t = forme(S, new THREE.CylinderGeometry(.07, .07, 1.8, 8), 'fer'); t.position.set(-.1, 1.6, -.15); const f = forme(S, new THREE.PlaneGeometry(.3, .18), 'braise', { ombre:false }); f.position.set(0, .35, .305); g.add(c, t, f); g.position.set(PTS.poele[0], 0, PTS.poele[1]); return g; }
function table(S, st) { const g = new THREE.Group(), p = forme(S, new THREE.BoxGeometry(1.5, .06, .85), st.table); p.position.y = .76; g.add(p); for (const [x, z] of [[-.68, -.36], [.68, -.36], [-.68, .36], [.68, .36]]) { const l = forme(S, new THREE.BoxGeometry(.06, .74, .06), st.table); l.position.set(x, .37, z); g.add(l); } const n = forme(S, new THREE.PlaneGeometry(1.1, .6).rotateX(-Math.PI / 2), st.nappe, { ombre:false }); n.position.y = .795; g.add(n); g.position.set(PTS.table[0], 0, PTS.table[1]); return g; }
function chaise(S, x, z, r, st) { const g = new THREE.Group(), a = forme(S, new THREE.BoxGeometry(.42, .04, .42), st.table); a.position.y = .45; const d = forme(S, new THREE.BoxGeometry(.42, .5, .04), st.table); d.position.set(0, .72, -.2); g.add(a, d); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = forme(S, new THREE.BoxGeometry(.035, .45, .035), st.table); l.position.set(i * .18, .225, k * .18); g.add(l); } g.position.set(x, 0, z); g.rotation.y = r; return g; }
function buffet(S, st) { const g = new THREE.Group(), b = forme(S, new THREE.BoxGeometry(1.4, .95, .5), st.buffet); b.position.y = .475; g.add(b); g.position.set(2.3, 0, -2.3); return g; }
function fenetre(S) { const v = forme(S, new THREE.PlaneGeometry(.9, .8), 'verre', { ombre:false }); v.position.set(W / 2 - .01, 1.5, -.9); v.rotation.y = -Math.PI / 2; return v; }
function porte(S, x, z, r) { const p = forme(S, new THREE.BoxGeometry(.9, 2.0, .05), 'planche'); p.position.set(x, 1.0, z); p.rotation.y = r; return p; }
/** Les objets qu'on peut prendre pour la musette, la convocation et le tract. */
export function objet(S, k) {
  if (k === 'pain') return forme(S, new THREE.SphereGeometry(.13, 10, 7).scale(1.35, .62, 1), 'patate', { t:.8 });
  if (k === 'couteau') { const g = new THREE.Group(), a = forme(S, new THREE.BoxGeometry(.13, .008, .025), 'acier'), b = forme(S, new THREE.BoxGeometry(.1, .022, .03), 'manche'); b.position.x = -.11; g.add(a, b); return g; }
  if (k === 'photo') { const f = forme(S, new THREE.BoxGeometry(.12, .16, .015), 'brun'); f.rotation.x = -.25; return f; }
  if (k === 'chandail') return forme(S, new THREE.BoxGeometry(.4, .08, .3), 'tricot2');
  if (k === 'souliers') { const g = new THREE.Group(); for (const s of [-1, 1]) { const c = forme(S, new THREE.BoxGeometry(.11, .1, .28), 'brun'); c.position.x = s * .08; g.add(c); } return g; }
  if (/quignon|entame|tranche/.test(k)) return forme(S, new THREE.SphereGeometry(.064, 8, 6).scale(1, .62, .8), 'patate', { t:.8 });
  if (k === 'papier') return forme(S, new THREE.PlaneGeometry(.21, .29).rotateX(-Math.PI / 2), 'linge', { ombre:false });
}
/** La mère, de dos au poêle : un corps provisoire en attendant un vrai personnage. */
export function mere(S) {
  const g = new THREE.Group(), robe = forme(S, new THREE.CylinderGeometry(.17, .3, 1.15, 10), 'ardoise'); robe.position.y = .58;
  const buste = forme(S, new THREE.CylinderGeometry(.15, .17, .38, 10), 'tricot2'); buste.position.y = 1.32;
  const tete = forme(S, new THREE.SphereGeometry(.105, 12, 10), 'patate'); tete.position.y = 1.62; const fichu = forme(S, new THREE.SphereGeometry(.115, 12, 8, 0, 6.3, 0, 1.7), 'brun'); fichu.position.y = 1.635;
  g.add(robe, buste, tete, fichu); g.userData.tete = tete; return g;
}
