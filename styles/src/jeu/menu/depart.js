// Le menu s'ouvre avant le jeu : la table de photos, les commandes et les réglages sont là tout de suite, les fichiers arrivent
// et le camp se monte derrière. Un choix fait trop tôt est retenu ; la page dit où l'on en est, et la partie part dès qu'elle peut.
import { Menu } from '../menu.js';
import { accueille, rejoue } from '../liaison.js';
const $ = i => document.getElementById(i), promesse = () => { let f; const p = new Promise(r => { f = r; }); p.dit = () => { p.oui = true; f(); }; return p; };
// où en est le chargement, de 0 à 1 : les fichiers d'abord, puis le camp monté (BATI, pour qui doit tout préparer avant de jouer), puis de quoi jouer dans la cuisine, puis tout le camp
export const FICHIERS = .45, BATI = .6, CUISINE = .8;
/** Où en est le camp, derrière la cuisine : de 0 à 99. */
export const montage = () => Math.max(0, Math.min(99, Math.floor((k - CUISINE) / (1 - CUISINE) * 100)));
/** On peut commencer dans la cuisine ; le camp entier est prêt à montrer. */
export const jouable = promesse(), complet = promesse();
const TOT = /^(seul|seulcamp|suite|retour|creer|joindre)$/; // les boutons qui ont besoin du jeu
let k = 0, choix = null, poses = null;

const ou = vers => `On monte le camp… ${Math.min(99, Math.floor(k / vers * 100))} %`;
function ecrit() {
  const m = $('monte'), vers = choix?.vers || CUISINE; if (!m) return; m.hidden = !choix && !!jouable.oui; if (choix?.deux) $('err').textContent = ou(vers);
  m.querySelector('b').textContent = choix?.pret ? 'Tout est prêt.' : ou(vers); m.querySelector('u').style.transform = `scaleX(${choix?.pret ? 1 : Math.min(1, k / vers)})`;
}
export function avance(v) { if (v > k) { k = v; ecrit(); } }
// derrière la cuisine, le camp avance de trois côtés à la fois : ses images arrivent, ses programmes se fabriquent, ses objets partent à la carte graphique
const CAMP = { images:0, programmes:0, dessins:0 }, PART = { images:.3, programmes:.4, dessins:.3 };
export function duCamp(quoi, v) { CAMP[quoi] = Math.max(CAMP[quoi], Math.min(1, v)); const bas = jouable.oui ? CUISINE : BATI, haut = jouable.oui ? 1 : CUISINE; if (k >= bas) avance(bas + (haut - bas) * Object.keys(PART).reduce((s, q) => s + CAMP[q] * PART[q], 0)); }

// le navigateur ne donne la souris qu'à la suite d'un clic récent : après une longue attente, on en demande un autre
const frais = () => new URLSearchParams(location.search).has('test') || navigator.userActivation?.isActive !== false;
/** L'attente prend la place des boutons, la table de photos reste. quand : ce qu'on attend ; vers : où en sera alors le chargement. Rend vrai quand la partie peut partir, faux si le joueur renonce. bouton : ce qu'on lui redemande alors de cliquer ; rien, s'il n'a pas besoin de la souris tout de suite. */
export function attends(quand, vers = 1, bouton = 'Commencer') {
  const r = $('m-racine'), ici = [...document.querySelectorAll('#accueil section')].find(s => !s.hidden) || r, c = choix = { vers }; ici.hidden = true; r.hidden = false; r.classList.add('part'); $('part').hidden = true; ecrit();
  return new Promise(f => {
    const fin = v => { if (choix !== c) return; choix = null; r.classList.remove('part'); r.hidden = true; ici.hidden = false; ecrit(); f(v); };
    $('renonce').onclick = () => fin(false); $('part').onclick = () => fin(true);
    quand.then(() => { if (choix !== c) return; if (!bouton || frais()) { fin(true); return; } c.pret = true; ecrit(); $('part').textContent = bouton; $('part').hidden = false; $('part').focus({ preventScroll:true }); });
  });
}
/** À deux, on reste sur sa page : le nom et le code peuvent s'écrire pendant ce temps. L'ami qui rejoint attend tout le camp : l'hôte y est peut-être déjà. */
function gele(o, vers = 1) { if (o) { poses = [...document.querySelectorAll('#m-deux button:not(.ret)')].filter(b => !b.disabled); choix = { vers, deux:1 }; } else choix = null; for (const b of poses) b.disabled = o; if (!o) $('err').textContent = ''; ecrit(); return choix; }
async function choisit(b) {
  if (b.closest('#m-deux')) { const ami = b.id === 'joindre', c = gele(true, ami ? 1 : CUISINE); await (ami ? complet : jouable); if (choix !== c) return; gele(false); } else if (!await (b.id === 'seul' ? attends(jouable, CUISINE) : attends(complet, 1, { suite:'Reprendre', seulcamp:'Commencer' }[b.id] || ''))) return;
  b.click();
}

/** Ouvre le menu, avant que le jeu existe. Le jeu s'y branche ensuite (jeu.js, charge). */
export function ouvreMenu() {
  const m = new Menu(), a = accueille(); const lu = globalThis.__avance = (cuisine, camp) => { avance(cuisine * FICHIERS); duCamp('images', camp * .97); }; if (globalThis.__lots) lu(...globalThis.__lu || [0, 0]); else avance(FICHIERS); ecrit();
  $('accueil').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ret') && choix?.deux) { gele(false); return; } if (!TOT.test(b.id) || complet.oui || jouable.oui && b.id !== 'joindre') return;
    e.stopImmediatePropagation(); choisit(b); }, true);
  if (a) m.va('deux'); $('att')?.remove(); rejoue(m);
  const t = globalThis.__tot, q = globalThis.__veut; if (t) removeEventListener('click', t, true); if (q) { q.style.color = ''; q.click(); } // cliqué avant même que ce code soit là (outils/alleger.mjs)
  return m;
}
/** Une panne au démarrage : le dire en grand, à la place du menu. */
export function panne(t) { const a = $('att') || document.createElement('div'); a.id = 'att'; a.hidden = false; a.textContent = t; document.body.append(a); }
