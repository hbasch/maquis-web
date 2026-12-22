// Textures du style réaliste, remplacées par re-vide.js dans la page « vivant »
export { default as uAtlas } from '../assets/feuillage.webp?inline'; export { default as uAtlasN } from '../assets/feuillage_n.webp?inline';
export const TX = import.meta.glob('../assets/tex/*_*.webp', { query:'?inline', import:'default', eager:true });
export { default as campB64 } from '../assets/camp.glb?inline'; export { default as arbresB64 } from '../assets/arbres.glb?inline';
export const RE_ON = true;
