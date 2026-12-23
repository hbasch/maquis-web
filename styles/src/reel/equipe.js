// Les hommes de la journée jouable, habillés pour le rendu réaliste.
import { Hommes, HABITS } from '../hommes.js'; import { peau, TENUES } from './peau.js'; import { mat } from './matieres.js'; import { armee } from './armee.js';
export async function equipe(S, haut, plan) { Object.assign(HABITS, { homme:(nom, n, oeil, yeux) => peau(TENUES[nom], n, oeil, yeux), buche:mat('rondin'), baton:mat('louche') }); const a = armee(S); const h = new Hommes(S, haut, null, plan, true); await Promise.all([h.pret, a]); return h; }
