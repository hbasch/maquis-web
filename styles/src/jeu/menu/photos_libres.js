// Les photos du menu qui peuvent aller en ligne : domaine public (Wikimedia Commons).
// Les photos du Vercors (droits réservés ANPCVV) ne viennent que dans une page privée : voir outils/photos_menu.py.
import a from './libre_haute_savoie.jpg?inline';
import b from './libre_lure.jpg?inline';
export const PRIVE = false;
export default [
  { src:a, lieu:'Haute-Savoie, 1944', legende:'Un groupe de maquisards.', source:'Wikimedia Commons, domaine public', tract:false },
  { src:b, lieu:'Montagne de Lure, 1944', legende:'Maquisards.', source:'Wikimedia Commons, domaine public', tract:false },
];
