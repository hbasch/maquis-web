// La suspension à pétrole au-dessus de la table de la ferme, telle qu'on en voit encore en 1943 : la fonte de laiton dans son anneau, le bec à mèche plate et sa galerie,
// le verre renflé qui traverse l'abat-jour d'opaline et le dépasse d'une main, la cloche à fumée, les deux branches, la chaîne au crochet de la solive.
import * as THREE from 'three'; import { m, galbe } from './cuisine.js';
const PI = Math.PI;
/** t : où la poser (le Tas de la pièce) ; y : la hauteur de l'anneau de l'abat-jour. Rend la flamme, à part : elle éclaire sans être éclairée. */
export function suspension(t, y) {
  const la = m('metal', '#8a6a34', .3), op = m('opaline'), fe = m('fonte'), r0 = undefined;
  // la fonte, son anneau, le bec, la galerie ajourée, la clef qui monte la mèche
  t.tour([...galbe([[.012, 0], [.040, .003], [.062, .016], [.072, .034], [.068, .050], [.050, .062], [.034, .069]], 26), [.031, .072], [.033, .076], [.033, .080], [.029, .082], [.029, .092], [.034, .095], [.034, .100], [.025, .104]], la, 0, y - .176, 0, r0, 40);
  t.tour([[.0725, .029], [.0775, .031], [.0785, .035], [.0775, .039], [.0725, .041]], la, 0, y - .176, 0, r0, 40);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; t.boite(.0042, .017, .0010, la, Math.sin(a) * .0325, y - .068, Math.cos(a) * .0325, [0, a, 0], .0004); }
  t.tube([[.030, y - .088, .012], [.062, y - .088, .026]], .0022, la, 3, 6); t.tour([[.001, 0], [.011, .0005], [.011, .0035], [.001, .004]], la, .062, y - .088, .026, [PI / 2, 0, -PI / 2 + .4], 16);
  // le verre : vingt-neuf centimètres, un renflement à hauteur de la flamme ; ses deux bords se lisent parce qu'on le regarde par la tranche
  t.tour(galbe([[.0245, 0], [.0265, .012], [.0365, .036], [.0375, .054], [.0300, .082], [.0225, .112], [.0205, .150], [.0195, .220], [.0190, .292]], 40), m('verreL'), 0, y - .072, 0, r0, 36);
  // l'abat-jour, dehors puis dedans, et son collet de laiton
  t.tour([...galbe([[.048, .1085], [.085, .093], [.114, .073], [.142, .043], [.1665, .006]], 18), [.1695, -.0005]], m('opaline', 1.6), 0, y + .03, 0, r0, 56);
  t.tour([[.1695, -.0005], [.1720, -.001], [.1725, .001], ...galbe([[.1705, .004], [.164, .017], [.146, .046], [.118, .076], [.088, .097], [.062, .108], [.047, .112]], 26)], op, 0, y + .03, 0, r0, 56);
  t.tour([[.0465, .1075], [.049, .1085], [.0495, .1145], [.046, .116], [.0445, .112]], la, 0, y + .03, 0, r0, 36);
  // la cloche à fumée, au-dessus du verre
  t.tour([...galbe([[.001, .0265], [.014, .0225], [.034, .0165], [.049, .0065], [.0535, -.0005]], 14), [.0555, 0], ...galbe([[.0550, .0015], [.050, .009], [.034, .020], [.014, .026], [.004, .030]], 16), [.003, .046]], m('opaline', .4), 0, y + .306, 0, r0, 32);
  // les deux branches et leurs volutes, la boule, la chaîne, le crochet
  for (const s of [-1, 1]) { t.tube([[s * .0785, y - .141, 0], [s * .118, y - .138, 0], [s * .160, y - .108, 0], [s * .186, y - .040, 0], [s * .191, y + .045, 0], [s * .180, y + .135, 0], [s * .147, y + .225, 0], [s * .092, y + .305, 0], [s * .030, y + .356, 0], [0, y + .370, 0]], .0042, la, 72, 9); t.tube([[s * .160, y - .108, 0], [s * .150, y - .128, 0], [s * .165, y - .146, 0], [s * .182, y - .132, 0], [s * .175, y - .117, 0]], .0030, la, 26, 7); }
  t.tour([[.001, -.012], [.007, -.010], [.0085, 0], [.007, .010], [.001, .014]], la, 0, y + .370, 0, r0, 18); for (let i = 0; i < 10; i++) t.add(new THREE.TorusGeometry(.0088, .0019, 7, 16).scale(.72, 1.25, 1), fe, 0, y + .392 + i * .0178, 0, [0, i % 2 ? PI / 2 : 0, 0]);
  t.tube([[0, y + .560, 0], [.010, y + .572, 0], [.008, y + .588, 0], [-.004, y + .592, 0], [-.004, y + .620, 0]], .0030, fe, 14, 7);
  // la flamme d'une mèche plate : large et basse, ronde du haut, mince de profil
  const b = new THREE.Mesh(new THREE.LatheGeometry(galbe([[.0001, 0], [.0100, .001], [.0140, .009], [.0136, .017], [.0092, .026], [.0001, .032]], 22).map(p => new THREE.Vector2(Math.max(.0001, p[0]), p[1])), 26).scale(1, 1, .34), new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffb45e').multiplyScalar(7) }));
  b.position.y = y - .066; b.rotation.y = 1.1; return b;
}
