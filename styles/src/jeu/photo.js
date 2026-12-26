// Été 1945 : la pellicule de Paulo, si quelqu'un l'a sauvée. Elle a attendu dans sa boîte à cigarettes ; on la tire enfin, sous la lampe rouge, et ils montent
// un à un dans le bain, devant l'abri, comme en juillet 1943. Puis la photo est collée à la dernière page du carnet, avec les noms. Sans la boîte, deux phrases sur le noir.
// D'après le fonds Paul Delobeau (archives04.fr), voir reel/boite.js. La photo : outils/photo/. Vient après la lettre de Noël, avant le bilan ; E passe.
import uPhoto from '../../assets/photo/juillet.webp?inline';
const $ = i => document.getElementById(i), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, cl = v => Math.max(0, Math.min(1, v)), doux = v => { v = cl(v); return v * v * (3 - 2 * v); };
export const POSEZ = 'Vous appuyez là. Et nous, plus personne ne bouge !'; // Paulo au berger, en juillet (jeu/pages.js), et ce qu'on en réentend dans le bain
const BAIN = 7.7, PAGE = 8.7; // la lampe rouge s'éteint ; la page du carnet

/** Ce qu'on lit sur le noir, après la lettre de Noël. F : l'état de la fin (histoire.js). */
export const cartons = F => ['Été 1945.', ...(!F.film ? ['La pellicule de Paulo est restée au fond de l’abri.', 'De nous tous, il n’y a pas une image.'] : F.partis.includes('Paulo') ? ['Paulo ouvre sa boîte à cigarettes.'] : ['Paulo n’est pas revenu. Sa boîte à cigarettes, si.'])];
/** Ce qu'on écrit sous la photo. i : 0 pour celui qui est debout, au foulard ; 1 pour celui qui a un genou en terre, au jacquard (seul, c'est Émile). */
export function legende(F, i) {
  const deux = F.joueurs.length > 1, nom = k => k === i ? 'moi' : deux ? F.joueurs[k] || 'un camarade' : 'Émile', perdus = [...F.pris, ...(F.blesse ? [] : ['Léon'])];
  return ['Juillet 1943. Dans le coin, le doigt du berger.', `Debout : Gaspard, Baptiste, ${nom(0)}, Léon.`, `Devant : Paulo, Marcel, ${nom(1)}.`,
    perdus.length ? `Pris le 14 novembre : ${perdus.join(', ')}. On ${perdus.length > 1 ? 'les' : 'l’'} attend encore.`.replace('l’ attend', 'l’attend') : 'Le 14 novembre, tout le monde est parti à temps.'];
}
/** Une voix qui n'est à personne de ce qu'on voit : on l'entend, on la lit, elle s'efface toute seule. */
export class VoixOff {
  constructor(j) { this.j = j; this.r = 0; }
  dit(q, s) { this.v = this.j.son.dit(s, null); this.r = (this.v?.duree || 1.6 + s.length * .055) + .5; $('dit').replaceChildren(el('b', '', q), ' ' + s); return this.r; }
  pas(dt) { if (this.r > 0 && (this.r -= dt) <= 0) $('dit').replaceChildren(); }
  coupe() { if (this.r > 0) { this.v?.coupe?.(); this.r = 0; $('dit').replaceChildren(); } }
}
// la boîte vue de dessus, sur la table du laboratoire : le couvercle, le fond, la bobine
const BOITE = `<svg class="fer" viewBox="0 0 260 330"><defs><linearGradient id="tole" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d8a78"/><stop offset=".55" stop-color="#2f5a4b"/><stop offset="1" stop-color="#21443a"/></linearGradient><linearGradient id="bob" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2622"/><stop offset=".35" stop-color="#9c4a35"/><stop offset=".6" stop-color="#7a3324"/><stop offset="1" stop-color="#1c1714"/></linearGradient></defs>
<g transform="rotate(-9 130 100)"><rect x="22" y="26" width="212" height="150" rx="24" fill="url(#tole)" stroke="#b9b19c" stroke-width="3"/><rect x="33" y="37" width="190" height="128" rx="17" fill="none" stroke="#d9cba6" stroke-width="2.5"/><ellipse cx="128" cy="101" rx="74" ry="45" fill="#d9cba6"/><ellipse cx="128" cy="101" rx="66" ry="38" fill="none" stroke="#8c3324" stroke-width="3"/><text x="128" y="100" text-anchor="middle" font-family="Titre" font-size="29" letter-spacing="2" fill="#2b221a">CIGARETTES</text><text x="128" y="124" text-anchor="middle" font-family="Titre" font-size="19" fill="#8c3324">50</text><path d="M24 60q9 -7 5 -22M231 150q-10 6 -7 19M60 175q22 -6 34 1" stroke="#c9c1ae" stroke-width="4" fill="none" opacity=".7"/></g>
<g transform="rotate(5 130 240)"><rect x="24" y="172" width="212" height="142" rx="22" fill="#b9b2a2" stroke="#efe9da" stroke-width="4"/><rect x="33" y="181" width="194" height="124" rx="15" fill="#5b564b"/><rect x="62" y="211" width="136" height="56" rx="5" fill="url(#bob)"/><rect x="54" y="204" width="11" height="70" rx="4" fill="#26221e"/><rect x="195" y="204" width="11" height="70" rx="4" fill="#26221e"/><path d="M96 213v52" stroke="#efe6d0" stroke-width="14" opacity=".8"/></g></svg>`;

export class Tirage {
  /** Commence sur le noir qui a refermé la lettre : ses cartons y passent déjà. */
  constructor(h, F, suite) { Object.assign(this, { h, j:h.j, F, suite, t:-1, vo:new VoixOff(h.j) }); }
  ouvre() {
    const e = this.e = el('div', 'bain'), b = this.b = el('div', 'labo'); e.id = 'appel'; b.innerHTML = `<div class="cuve"><div class="eau"><div class="feuille"><img alt=""></div><i class="reflet"></i><i class="reflet r2"></i></div></div>${BOITE}<div class="rouge"></div>`; b.style.opacity = 0;
    const f = b.querySelector('.feuille'); this.img = b.querySelector('img'); this.img.src = uPhoto; this.img.style.opacity = 0; f.style.maskImage = f.style.webkitMaskImage = `url("${uPhoto}")`; e.append(b); $('dit').before(e);
    const s = this.j.son; this.faits = [[.4, () => s.bain?.()], [1.5, () => this.tr = s.troupeau?.(.30, 1500)], [2.5, () => this.vo.dit('Paulo', POSEZ)], [6.7, () => s.declic?.(.5)]];
  }
  /** La page du carnet : la photo et ses coins, les noms, puis celui qui la regarde avec toi. */
  page() {
    const F = this.F, e = this.e, p = el('div', 'papier'), q = el('div', 'photo'), i = el('img'); i.src = uPhoto; i.alt = ''; q.append(i, el('i'), el('i'), el('i'), el('i')); p.append(q); this.b.remove(); e.className = 'album'; e.append(p); this.j.son.page?.();
    const l = legende(F, this.h.ordre()).map(s => { const x = el('p', '', s); x.style.visibility = 'hidden'; p.append(x); return x; }), paulo = F.partis.includes('Paulo'), n = l.length; // la place des lignes est prise d'avance : la photo ne bouge pas quand on écrit
    this.faits = [...l.map((x, k) => [PAGE + .9 + k * 1.15, () => { x.style.visibility = ''; x.className = 'ecrit' + (k === n - 1 ? ' fait' : ''); }]), [PAGE + 1.9 + n * 1.15, () => { this.bout = this.t + this.vo.dit(paulo ? 'Paulo' : 'Marcel', paulo ? 'Deux ans dans une boîte à cigarettes. Et regardez : personne n’a bougé.' : 'Paulo nous avait dit de ne plus bouger. Tu vois : on n’a pas bougé.') + 4.2; }]];
    this.pg = p;
  }
  passe() { const S = this.h.jr.seq; if (this.t < 0) { if (S) S.t = Math.max(S.t, S.d - 1.15); } else if (this.t < BAIN) { this.t = BAIN; this.faits = []; this.vo.coupe(); this.tr?.stop?.(); } else if (this.pg && this.faits.length > 1) { for (const f of this.faits.splice(0, this.faits.length - 1)) f[1](); } else this.fin(); }
  fin() { if (this.fini) return; this.fini = 1; this.vo.coupe(); try { this.tr?.stop?.(); } catch {} const e = this.e; if (e) { e.style.transition = 'opacity .9s'; e.style.opacity = 0; setTimeout(() => e.remove(), 1000); } this.suite(); }
  pas(dt) {
    const S = this.h.jr.seq; if (this.fini) return; if (this.t < 0) { if (S && S.t < S.d - (this.F.film ? 1.1 : .75)) return; if (!this.F.film) { this.fin(); return; } this.t = 0; this.ouvre(); }
    const t = this.t += dt; this.vo.pas(dt); if (t >= PAGE && !this.pg) this.page(); while (this.faits.length && t >= this.faits[0][0]) this.faits.shift()[1]();
    if (!this.pg) { // l'image monte : les noirs d'abord, puis les gris, et les visages en dernier
      const u = cl((t - 1.5) / 5.2), i = this.img.style; this.b.style.opacity = doux(t / 1.3) * (1 - doux((t - BAIN) / .8)); i.opacity = (doux(u / .72) * .999).toFixed(3); i.filter = `brightness(${(1 + 1.35 * (1 - doux(u))).toFixed(3)}) contrast(${(1 + .35 * (1 - u)).toFixed(3)})`; }
    else if (this.bout && t > this.bout) this.fin();
  }
}
