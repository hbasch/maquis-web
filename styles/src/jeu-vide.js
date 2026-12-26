// Une page sans partie : ni jeu, ni menu.
const rien = () => {};
export const Jeu = null, ouvreMenu = null, avance = rien, jouable = { dit:rien }, complet = { dit:rien }, FICHIERS = 0, CUISINE = 1, panne = t => { document.getElementById('att').textContent = t; };
