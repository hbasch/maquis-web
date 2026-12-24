// Quelle carte graphique dessine ? Sur un portable qui en a deux, Windows donne d'habitude au navigateur la petite puce du processeur,
// et une page ne peut rien y changer : on le dit au joueur, avec le réglage à faire.
const $ = i => document.getElementById(i);
export function puce(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  const nom = (n.replace(/^ANGLE \(/, '').split(', ')[1] || n).replace(/ Direct3D.*| \(0x.*|^ANGLE Metal Renderer: /g, '').replace(/\((R|TM|C)\)/g, '').replace(/\s+/g, ' ').trim();
  const logiciel = /swiftshader|llvmpipe|basic render|software/i.test(n), grosse = !logiciel && /nvidia|geforce|radeon (rx|pro)|arc [ab]\d|apple/i.test(n);
  return { nom, logiciel, petite:!logiciel && !grosse && /intel|radeon|amd|mali|adreno/i.test(n), windows:/Windows/.test(navigator.userAgent) }; }
/** Une ligne dans les réglages, et une autre, discrète, à l'accueil quand le jeu n'est pas sur la bonne carte. */
export function direPuce(p) {
  const regl = $('m-reglages')?.querySelector('.regl'), liste = $('m-racine')?.querySelector('.liste'); if (!regl || !p.nom || $('puce')) return; const e = document.createElement('p'); e.id = 'puce'; e.style.cssText = 'font-size:.82em;opacity:.85;max-width:34em';
  const mal = p.petite || p.logiciel; e.textContent = p.logiciel ? 'Ton navigateur dessine sans carte graphique, le jeu sera très lent. Dans ses réglages, active « accélération graphique », puis relance-le.'
    : `Carte graphique utilisée : ${p.nom}.` + (p.petite && p.windows ? ' C’est la petite puce du processeur. Si ton ordinateur a aussi une vraie carte graphique, le jeu sera bien plus fluide avec elle : Paramètres de Windows, Système, Affichage, Graphiques, ajoute ton navigateur, choisis « Hautes performances », puis ferme le navigateur et relance-le.' : '');
  regl.after(e); if (!mal || !liste || p.petite && !p.windows) return; const a = document.createElement('p'); a.id = 'puce2'; a.style.cssText = 'font-size:.78em;opacity:.8;margin-top:14px'; a.textContent = p.logiciel ? 'Ton navigateur n’utilise pas de carte graphique : voir Réglages.' : 'Le jeu tourne sur la petite puce graphique de l’ordinateur. S’il rame, voir Réglages.'; liste.after(a); }
