// La clairière des quatre feux (parachutage) et le sentier par où montent les Allemands : on y retire les arbres du plan,
// pour qu'on voie les feux, les corolles et les soldats. Le plan est partagé : le rendu Firewatch et le réaliste le lisent tous les deux.
import plan from '../../assets/plan.json';
const dansClairiere = (x, z) => x > .4 && x < 8.8 && z > 4.8 && z < 15.8;
const surSentier = (x, z) => { const ax = -1.9, az = 8.6, bx = -6.3, bz = 32.2, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < 2.5; };
const ARBRES = /^(heros|grand|jeune|hetre|loin|fond)/;
for (const k of Object.keys(plan.inst || {})) if (ARBRES.test(k)) plan.inst[k] = plan.inst[k].filter(i => !dansClairiere(i[0], i[2]) && !surSentier(i[0], i[2]));
export default plan;
