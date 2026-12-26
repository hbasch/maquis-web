// Ce qui pend aux murs des deux cuisines : la batterie de casseroles à ses clous, l'almanach et sa gravure ; et les mots peints sur les boîtes du buffet, la porte à panneaux du logement.
import * as THREE from 'three'; import { m, image } from './cuisine.js';
const PI = Math.PI;
/** Quatre casseroles à fond plat, l'ouverture contre le mur, pendues à un clou par l'œil du manche. s : le Tas de l'étagère (le mur à z = 0) ; haut : la hauteur des clous. */
export function batterie(s, f, haut = 1.462) {
  for (let i = 0; i < 4; i++) {
    const R = [.106, .093, .080, .068][i], H = [.098, .087, .076, .066][i], x = -.35 + i * .235, L = [.150, .142, .132, .124][i], y = haut - .009 - L - R, z = .006 + H, M = i % 2 ? m('metal', '#8d8b84', .4) : m('email', f ? '#37424f' : '#6f2f28', 'cass'), pi = [0, 0, (i % 3 - 1) * .035];
    s.tour([[.001, 0], [R * .70, 0], [R * .86, .0006], [R * .925, .0030], [R * .962, .0085], [R * .975, .016], [R, H * .55], [R * 1.008, H - .007], [R * 1.034, H - .005], [R * 1.040, H - .002], [R * 1.030, H], [R * .990, H - .001], [R * .970, H * .5], [R * .935, .010], [.001, .005]], M, x, y, z, [-PI / 2, 0, 0], 44);
    s.tour([[.001, 0], [R * .66, -.0002], [R * .84, .0002]], m('culot'), x, y, z + .0006, [-PI / 2, 0, 0], 40); // le fond noirci par le feu
    s.boite(.030, .024, .006, M, x, y + R * 1.01, .036, [-.06, 0, 0], .003); s.tube([[x, y + R * .99, .034], [x, y + R + .030, .032], [x, y + R + L * .55, .021], [x, y + R + L - .010, .013]], .0068, M, 18, 10); s.add(new THREE.TorusGeometry(.0086, .0030, 8, 20), M, x, haut - .0085, .013, pi);
    s.tube([[x, haut, -.004], [x, haut + .001, .022]], .0021, m('fonte'), 2, 7); s.tour([[.001, .0016], [.0046, .0012], [.0046, 0], [.001, 0]], m('fonte'), x, haut + .001, .022, [PI / 2, 0, 0], 12);
  }
}
/** Une gravure sur bois : des traits dont l'épaisseur fait la lumière ; une ferme sous la neige, ses sapins, la montagne. */
function gravure(c, X, Y, w, h) {
  const br = (x, k) => .5 + .5 * Math.sin(x * 2.1 + k) * Math.sin(x * .73 + k * 2), crete = x => .40 - .21 * Math.exp(-(((x - .68) / .15) ** 2)) - .14 * Math.exp(-(((x - .27) / .13) ** 2)) + .05 * br(x * 17, 1) + .016 * br(x * 70, 3);
  const sapins = [[.055, .90, .46], [.150, .95, .60], [.245, .86, .36], [.790, .88, .40], [.885, .96, .62], [.970, .89, .44]];
  const ton = (x, y) => {
    for (const [a, b, l] of sapins) { const k = (y - b + l) / l; if (k > 0 && k < 1 && Math.abs(x - a) < .19 * l * (k * .72 + .28 * ((k * 6.5) % 1) * k)) return (k * 6.5) % 1 < .16 ? .12 : .95; if (k >= 1 && k < 1.05 && Math.abs(x - a) < .007) return .9; }
    if (x > .37 && x < .65 && y > .56 && y < .84) { const u = (x - .51) / .135, r = .57 + .12 * Math.abs(u); if (y > r && y < r + .050) return .02; if (y > r && Math.abs(u) < .84) return y > .72 && Math.abs(u) < .13 || y > .70 && y < .765 && Math.abs(Math.abs(u) - .47) < .10 ? 1 : .46 + .28 * ((y * 42) % 1 > .5); }
    const k = crete(x), d = y - k; if (d < 0) return .10 + .30 * Math.max(0, .30 - y); if (d < .24) return br(x * 34 + d * 26, 2) > .60 ? .74 : .05 + .35 * d; if (y < .74 - .06 * x + .02 * br(x * 80, 5)) return .86; return .04 + .16 * (br(x * 7 + y * 26, 4) > .74);
  };
  c.strokeStyle = '#2b2a2e'; for (let y = 1.5; y < h; y += 3) for (let x = 0; x < w; x += 2) { const o = .9 * Math.sin(x * .045 + y * .02), t = ton((x + 1) / w, (y + o) / h); if (t < .06) continue; c.lineWidth = .3 + 2.7 * t; c.beginPath(); c.moveTo(X + x, Y + y + o); c.lineTo(X + x + 2.3, Y + y + o); c.stroke(); }
  c.lineWidth = 2; c.strokeRect(X, Y, w, h);
}
/** L'almanach de 1943, à la page de février (le 1er tombait un lundi) : les jours passés sont barrés au crayon. */
export const almanach = () => image('calend', 512, 692, (c, w, h) => {
  c.fillStyle = '#c3b592'; c.fillRect(0, 0, w, h); gravure(c, 30, 30, w - 60, 268); c.textAlign = 'center'; c.fillStyle = '#6b2420'; c.font = 'bold 58px Georgia'; c.fillText('1943', w / 2, 352); c.fillStyle = '#33261d'; c.font = 'bold 30px Georgia'; c.fillText('FÉVRIER', w / 2, 390); c.fillRect(40, 402, w - 80, 2);
  const cx = i => 70 + i * 62, cy = j => 476 + j * 54; c.font = 'bold 22px Georgia'; ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach((l, i) => { c.fillStyle = i === 6 ? '#8a2f28' : '#33261d'; c.fillText(l, cx(i), 430); });
  c.font = '30px Georgia'; for (let d = 1; d <= 28; d++) { const i = (d - 1) % 7, j = Math.floor((d - 1) / 7); c.fillStyle = i === 6 ? '#8a2f28' : '#33261d'; c.fillText(String(d), cx(i), cy(j)); if (d < 24) { c.strokeStyle = '#4a4a55bb'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx(i) - 19, cy(j) + 4 + (d * 7) % 5); c.lineTo(cx(i) + 19, cy(j) - 25 - (d * 5) % 6); c.stroke(); } }
});
/** Les mots peints des trois boîtes : une bande courbe, à fleur de tôle. n : 0 farine, 1 sucre, 2 café ; r, h : la boîte. */
export function mot(g, n, r, h, x, y, z) {
  const l = .052 * r / .055, e = .0235 * r / .055, q = new THREE.CylinderGeometry(r + .0007, r + .0007, e, 20, 1, true, -l / r / 1.4 - .40, l / r * 2 / 1.4), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (n + u.getX(i)) / 3);
  g.add(q, image('mots', 768, 112, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = '#d8cba6'; c.textAlign = 'center'; c.font = 'bold 58px Georgia'; ['FARINE', 'SUCRE', 'CAFÉ'].forEach((s, i) => { c.fillText(s, i * 256 + 128, 77, 236); c.fillRect(i * 256 + 14, 12, 228, 4); c.fillRect(i * 256 + 14, 97, 228, 4); }); }, { transparent:true, roughness:.35 }), x, y + h * .52, z);
}
/** La porte à quatre panneaux du logement : traverses et montants, plates-bandes et moulures, une plaque de propreté et son bouton de faïence. */
export function panneaux(g, B) {
  g.boite(.90, 2.0, .024, B, 0, 1.01, .026, undefined, .003); for (const x of [-.395, 0, .395]) g.boite(x ? .11 : .09, 2.0, .038, B, x, 1.01, .034, undefined, .003); for (const [y, h] of [[.12, .22], [.86, .17], [1.945, .13]]) for (const s of [-1, 1]) g.boite(.295, h, .038, B, s * .1925, y, .034, undefined, .003);
  for (const s of [-1, 1]) for (const [a, b] of [[.23, .775], [.945, 1.88]]) { const l = .295, h = b - a, x = s * .1925, y = (a + b) / 2; g.boite(l - .075, h - .075, .012, B, x, y, .042, undefined, .006); for (const k of [-1, 1]) { g.boite(l, .016, .014, B, x, y + k * (h / 2 - .008), .044, undefined, .006); g.boite(.016, h, .014, B, x + k * (l / 2 - .008), y, .044, undefined, .006); } }
  const la = m('metal', '#8a6a34', .3); g.boite(.048, .23, .004, la, .385, 1.05, .0555, undefined, .0015); g.tour([[.010, 0], [.010, .020], [.024, .028], [.0275, .040], [.022, .052], [.001, .056]], m('email', '#c3bca8', 'bouton'), .385, 1.10, .056, [PI / 2, 0, 0], 26); g.tour([[.001, .0016], [.0055, .0014], [.0055, 0]], m('fonte'), .385, .985, .0572, [PI / 2, 0, 0], 12);
}
