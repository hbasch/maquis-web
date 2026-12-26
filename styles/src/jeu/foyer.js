// Ce qui se dit et s'entend dans la cuisine : la mère, qui remue la marmite, et les gendarmes derrière la porte d'entrée.
// Chaque famille a ses mots, et chacun n'entend que la sienne : rien ne passe par le réseau.
export const MERE = 'Ta mère', PORTE = 'Derrière la porte';
const MOTS = [
  { // la ferme : le père est prisonnier en Allemagne depuis juin 1940
    accueil:['La convocation est sur la table. Les gendarmes t’attendent lundi, à la gare.', 'Ton père est prisonnier en Allemagne depuis quarante. Toi, ils ne t’auront pas.', 'Dans ta musette, trois choses, pas plus. Il faut marcher léger.'],
    pain:'Prends-le entier. Nous, on se débrouillera.', couteau:'Le couteau de ton père. Il coupe encore.', photo:'Si tu les vois venir, brûle-la. Elle les mènerait jusqu’ici.', chandail:'Je l’ai fini cette nuit. Il doit faire froid, là-haut.', souliers:'Ils sont trop grands. Mets du papier au fond.',
    assez:'C’est assez. Tu ne marcherais plus.', tract:'On a glissé un papier sous la porte. Apprends-le par cœur, et brûle-le.', brule:'Voilà. Personne ne le lira.', sans:'Tu pars sans m’embrasser ?', adieu:'N’écris pas. Ils ouvrent les lettres.', va:'Va, maintenant. Par le jardin.', frappe:'Les gendarmes ! Vite, par-derrière !', sors:'Sors, je t’en prie. Je leur parlerai.', appel:'Ça, ce n’est pas une vraie chouette. C’est pour toi.' },
  { // le logement d'ouvrier : le frère est parti en Allemagne en juin 1942, au temps de la Relève
    accueil:['Lis la convocation. C’est pour lundi, à sept heures.', 'Ton frère est parti travailler en Allemagne, en juin. On n’a plus de nouvelles.', 'Trois choses dans ta musette, pas plus. Tu feras la route à pied.'],
    pain:'C’est le pain de la semaine. Prends-le, va.', couteau:'Prends-le. Là-haut, un couteau sert à tout.', photo:'Cache-la bien. Personne ne doit savoir d’où tu viens.', chandail:'J’ai défait deux vieux tricots pour le faire. Il est chaud.', souliers:'Des semelles de cuir. On n’en trouve plus.',
    assez:'C’est assez lourd comme ça.', tract:'Quelqu’un a passé un papier sous la porte. Apprends-le, puis mets-le au feu.', brule:'C’est bien. On n’a rien vu.', sans:'Tu ne m’embrasses pas ?', adieu:'Ne nous écris pas. On saura attendre.', va:'File, maintenant. Par le jardin.', frappe:'C’est eux. Par-derrière, dépêche-toi !', sors:'Sors ! Je vais les retenir.', appel:'Tu entends ? On t’appelle, dehors.' },
];
const SOMMATION = ['Gendarmerie ! Ouvrez !', 'On sait qu’il est là, madame. Ouvrez cette porte !', 'Toi, passe par le jardin !'];
export const TOUTES = [...MOTS.flatMap(m => [...m.accueil, ...Object.values(m).filter(s => typeof s === 'string')]), ...SOMMATION];

const DITS = [2.4, 9, 16.5], COUPS = [.05, 6.3, 11, 15.6]; // secondes : ses premiers mots ; les coups à la porte, comptés depuis le premier
/** Une cuisine habitée : j = le jeu, piece = la pièce de ce joueur (jeu/histoire_vue.js), O = sa place, K = ses points ; puis l'heure où l'on frappe, et le temps qu'il reste alors.
 *  nom, c : comment l'écran appelle cette mère, et de qui elle s'occupe, quand on regarde la cuisine de l'autre (ailleurs.js). */
export class Foyer {
  constructor(j, piece, i, O, K, { frappe, fuite }, { nom = MERE, c = () => j.c } = {}) {
    Object.assign(this, { j, piece, m:MOTS[i] || MOTS[0], frappe, fuite, nom, c, r:0 }); this.d = new Set(); this.t = 0; this.tf = -1; this.coups = 0;
    const [ex, ez] = K.PTS.entree; this.porte = [O.x + ex, 1.35, O.z + ez - .1]; this.seuil = [O.x + K.PTS.derriere[0], O.z + K.PTS.derriere[1]];
    if (i === 0) this.horloge = [O.x + .70, 1.55, O.z - 2.45]; // la comtoise, dans la cuisine de la ferme (reel/comtoise.js)
    const tete = () => { const e = piece.mere?.userData.h?.os[4].matrixWorld.elements; return e ? [e[12], e[13], e[14]] : [O.x + K.PTS.mere[0], 1.45, O.z + K.PTS.mere[1]]; };
    this.gens = { [nom]:{ get h() { return piece.mere?.userData.h || VIDE; }, ou:tete }, [PORTE]:{ h:{}, ou:() => this.porte } };
  }
  qui(q) { return this.gens[q] || null; }
  /** Une réplique, une seule fois ; o.v : au-delà de ce retard (secondes), elle ne se dit plus. */
  dit(q, s, dt = 0, o) { if (!s || this.d.has(s)) return; this.d.add(s); this.j.dits.push({ q, s, dt, at:this.j.t || 0, foyer:1, ...o }); }
  /** On arrive en cours de route, t secondes après le début ; c = ce qu'il a fait, H = l'état : ce qui a déjà été dit ne se redit pas. */
  deja(t, c, H) {
    const m = this.m; this.t = t; for (const s of [...m.accueil.filter((_, i) => t > DITS[i]), ...(c?.m || []).map(k => m[k]), c?.m.length >= 3 && m.assez, H.glisse && m.tract, c?.lu & 4 && m.brule, c?.mere && m.adieu, c?.mere && m.va]) if (s) this.d.add(s);
    if (c?.mere) this.adieu = 1; if (H.frappe) this.r = Math.max(0, t - this.frappe);
  }
  /** L'ami, déjà dehors, fait la chouette sous la fenêtre (ailleurs.js) : elle a compris avant lui. */
  appelle() { if (this.tf < 0) this.dit(this.nom, this.m.appel, 2.5, { v:5 }) /* le cri dure deux secondes et demie */; }
  /** Elle a vu qu'il partait sans l'embrasser, et l'a dit. */
  get reclame() { return this.d.has(this.m.sans); }
  /** On est sorti : ce qui restait à dire dans cette cuisine se tait. */
  sort() { if (this.fini) return; this.fini = 1; const j = this.j; j.dits = j.dits.filter(d => !d.foyer); if (j.dit_?.foyer) { j.dit_.v?.coupe?.(); j.dit_.r = j.dit_.lit = 0; } }
  /** Chaque image : c = ce que ce joueur a fait, tract = le papier est là, frappe = on a frappé. */
  pas(dt, c, tract, frappe) {
    if (!c || c.parti) { this.sort(); return; } const j = this.j, m = this.m, M = this.nom, t = this.t += dt; if (this.horloge) { const n = Math.floor(performance.now() / 1000); if (n !== this.battu) { this.battu = n; j.son.tictac?.(this.horloge, n & 1); } } // au passage du balancier, à la seconde ronde
    if (frappe && this.tf < 0) { const r = this.tf = this.r; this.coups = COUPS.filter(a => a < r).length; j.dits = j.dits.filter(d => !d.foyer); for (const [q, s, a, o] of [[PORTE, SOMMATION[0], .9, { u:1 }], [M, m.frappe, 2.7, { u:1 }], [PORTE, SOMMATION[1], 7.4, { u:1 }], [M, m.sors, 12, { v:4 }], [PORTE, SOMMATION[2], this.fuite - 5, { u:1 }]]) if (a >= r) this.dit(q, s, a - r, o); }
    if (this.tf >= 0) { const T = this.tf += dt; COUPS.forEach((a, i) => { if (T > a && this.coups === i) { this.coups++; j.son.toque?.(this.porte, i); if (this.piece.gens) this.piece.gens.userData.secoue = i > 1 ? 1.6 : .5; } }); }
    else {
      if (!c.mere) m.accueil.forEach((s, i) => { if (t > DITS[i]) this.dit(M, s, 0, { v:7 }); });
      for (const k of c.m) this.dit(M, m[k], .35, { v:7 }); if (c.m.length >= 3) this.dit(M, m.assez, 3.6, { v:9 });
      if (tract && !(c.lu & 2)) this.dit(M, m.tract, 1.4, { v:9 });
      if (c.lu & 4) this.dit(M, m.brule, 1.3, { v:4 });
      if (!c.mere && t > 8 && Math.hypot(this.c().x - this.seuil[0], this.c().z - this.seuil[1]) < 1.35) this.dit(M, m.sans, 0, { v:3 });
      if (c.mere) { if (!this.adieu) { this.adieu = 1; j.dits = j.dits.filter(d => !d.foyer); } this.dit(M, m.adieu, 2.2); this.dit(M, m.va, 5.0); }
    }
    this.piece.gens?.userData.maj(dt, this.tf >= 0 ? this.tf : Math.min(-.2, t - this.frappe), this.fuite); // avant le premier coup, leur lanterne approche
  }
}
const VIDE = {};
