// La maison d'où l'on part : la ferme (0) ou le logement d'ouvrier (1), chacune avec sa mère, ses mots et sa lettre de Noël.
// Qui rejoue part de l'autre maison. À deux, chacun a la sienne : celle de l'hôte est dans l'état (G.h.maison), l'invité a l'autre.
const CLE = 'maquis-maison';
/** La dernière cuisine vraiment quittée sur cet ordinateur ; null : aucune. */
export const derniere = () => { try { const v = localStorage.getItem(CLE); return v === '0' || v === '1' ? +v : null; } catch { return null; } };
/** Celle de la prochaine partie ; ?maison=1 la choisit, pour les essais. */
export const prochaine = Q => Q?.has('maison') ? +(Q.get('maison') === '1') : +(derniere() === 0);
export const quittee = i => { try { localStorage.setItem(CLE, String(i)); } catch {} };
