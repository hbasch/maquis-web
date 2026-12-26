// L'accueil, la pause et les réglages. Les pages « commandes » et « réglages » servent aux deux menus.
import { TableMenu } from './menu/table.js';
const $ = i => document.getElementById(i), CLE = 'maquis-reglages';
const DEFAUT = { q:0, v:.75, s:1, i:false, t:1, r:true };
export const lire = () => { try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { ...DEFAUT }; } };
export class Menu {
  /** Le menu peut s'ouvrir avant le jeu (menu/depart.js) : branche le lui donne ensuite. jeu : reçoit applique(reglages), reprendre() */
  constructor(jeu) {
    this.r = lire(); const r = this.r, sauve = () => { try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {} document.documentElement.style.setProperty('--k', r.t); this.jeu?.applique(r); };
    const lie = (id, k, lu, ecrit) => { const e = $(id); ecrit(e, r[k]); e.addEventListener('input', () => { r[k] = lu(e); sauve(); }); };
    lie('r-q', 'q', e => +e.value, (e, v) => { e.value = v; }); lie('r-v', 'v', e => +e.value, (e, v) => { e.value = v; }); lie('r-s', 's', e => +e.value, (e, v) => { e.value = v; }); lie('r-t', 't', e => +e.value, (e, v) => { e.value = v; }); lie('r-i', 'i', e => e.checked, (e, v) => { e.checked = v; }); lie('r-r', 'r', e => e.checked, (e, v) => { e.checked = v; });
    $('r-p').onchange = e => { if (e.target.checked) document.documentElement.requestFullscreen?.().catch(() => { e.target.checked = false; }); else if (document.fullscreenElement) document.exitFullscreen(); }; document.addEventListener('fullscreenchange', () => { $('r-p').checked = !!document.fullscreenElement; });
    sauve(); if (jeu) this.branche(jeu);
    this.table = new TableMenu(); window.__table = this.table; this.pret = /[?&]sec\b/.test(location.search) ? Promise.resolve() /* le robot qui joue sans rien dessiner */ : this.table.ouvre().catch(e => console.error(e)); // la table aux photos, derrière l'accueil
    document.querySelectorAll('[data-va]').forEach(b => { b.onclick = () => this.enPause ? this.page(null) : this.va(b.dataset.va); });
    document.querySelectorAll('[data-pva]').forEach(b => { b.onclick = () => this.page(b.dataset.pva); });
    $('reprendre').onclick = () => this.pause(false);
    // le nom des touches suit le clavier (ZQSD ou WASD)
    navigator.keyboard?.getLayoutMap?.().then(m => { const z = m.get('KeyW'), q = m.get('KeyA'); if (z && q) { $('kz').textContent = z.toUpperCase(); $('kq').textContent = q.toUpperCase(); } }).catch(() => {});
  }
  branche(jeu) { this.jeu = jeu; jeu.applique(this.r); }
  va(n) { for (const s of ['racine', 'deux', 'commandes', 'reglages', 'credits']) $('m-' + s).hidden = s !== n; $('m-' + n).querySelector('input,select,button')?.focus({ preventScroll:true }); }
  /** Dans la pause, on emprunte la page de l'accueil. */
  page(n) { $('p-racine').hidden = !!n; const h = $('p-hote'); if (h.firstChild) { const s = h.firstChild; s.hidden = true; $('accueil').firstElementChild.append(s); } if (n) { const s = $('m-' + n); s.hidden = false; h.append(s); } }
  pause(o) { if (this.enPause === o) return; this.enPause = o; this.page(null); $('pause').hidden = !o; if (o) $('reprendre').focus({ preventScroll:true }); else this.jeu.reprendre(); }
}
