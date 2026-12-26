// Le filtre de la souris, sans page : usage node souris_unite.mjs
import { Souris } from '../../src/jeu/souris.js';
let mal = 0; const essai = (nom, dt, suite, attendu) => { const s = new Souris(); s.neuve(0); let t = 0, X = 0, Y = 0; for (const e of suite) { const [x, y] = Array.isArray(e) ? e : [e, 0]; t += dt; const [a, b] = s.lis(x, y, t); X += a; Y += b; } const [ax, ay] = Array.isArray(attendu) ? attendu : [attendu, 0], ok = Math.abs(X - ax) < 1 && Math.abs(Y - ay) < 1; if (!ok) mal++; console.log(ok ? 'bon ' : 'MAL ', nom, X, Y, 'attendu', ax, ay); };
const som = l => l.reduce((a, b) => a + b, 0);
const geste = (total, n) => Array.from({ length:n }, (_, i) => Math.round(total / n * (1 - Math.cos(2 * Math.PI * (i + .5) / n)))); // une main : départ et arrivée doux
for (const hz of [30, 60, 144, 1000]) for (const [d, ms] of [[200, 400], [900, 150], [1800, 160], [2600, 120], [4000, 250]]) { const g = geste(d, Math.max(2, Math.round(ms * hz / 1000))); essai(`geste de ${d} points en ${ms} ms à ${hz} Hz`, 1000 / hz, g, som(g)); }
essai('saut d’une demi-fenêtre, sens contraire', 8, [20, 25, 30, -640, 30, 25, 20], 150); essai('saut dans le même sens', 8, [20, 25, 30, 640, 30, 25, 20], 150); essai('deux sauts qui se suivent', 8, [20, 25, 640, -640, 25, 20], 90); essai('saut vertical', 8, [[10, 4], [12, 5], [8, -480], [12, 4], [10, 3]], [44, 16]);
essai('saut pendant un geste rapide', 16, [40, 160, 220, -800, 210, 150, 30], 810); essai('premier pas énorme après la capture', 8, [700, 3, 4, 5], 12); essai('PC lent, 10 évènements par seconde', 100, [5, 600, 40, 0], 645); essai('grand geste sec : deux évènements', 16, [4, 300, 350, 12], 666); essai('dernier pas grand', 16, [80, 300, 400], 780);
console.log(mal ? mal + ' MAUVAIS' : 'tout est bon'); process.exit(mal ? 1 : 0);
