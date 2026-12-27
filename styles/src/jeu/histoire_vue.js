// La partie du PRD v3 à l'écran : la cuisine, la leçon du Lebel, le retour et les quatre feux, le parachutage,
// l'arrivée des Allemands et l'appel des noms. Les règles sont dans histoire.js (l'hôte) ; ici, chaque machine
// dessine l'état reçu. Les décors sont provisoires (cuisine/decor.js et les fonctions en bas de ce fichier).
import * as THREE from 'three';
import * as L from './lieux.js';
import * as H from './histoire.js';
import * as K from './cuisine/decor.js';
import { forme } from './forme.js';
import { quittee } from './maison.js';
import { sons } from './convoi/sons.js';
import * as CD from './convoi/decor.js';
import * as Sentier from './sentier.js';
import * as Le from './leon.js';
import * as Av from './avion.js';
import { SentierVue } from './sentier_vue.js';
import { Appel, compte } from './appel.js';
import { Levee } from './levee.js';
import { compteur, paume, TRAIT } from './corps.js';
import { sousToit } from './guide.js';
import { Ailleurs } from './ailleurs.js';
import { Foyer } from './foyer.js';
import { Pages, annee } from './pages.js';
import { Arrivee } from './arrivee_vue.js';
import { VeilleeVue } from './veillee_vue.js';
import { LeonVue } from './leon_vue.js';
import { Noel } from './noel.js';
import { Lampe } from './lampe.js';
import { Halifax, GRAVE } from './halifax.js';
import { Musettes } from './musette.js'; import { Pellicule } from './pellicule.js'; import { Tirage, cartons } from './photo.js'; import { ForetVue } from './foret_vue.js';
import { Adieu } from './adieu.js';
import { Billet, FOYER, PIED } from './brule.js';
import { Souliers } from './souliers.js';
import { ReveilVue } from './reveil_vue.js';
import * as Rv from './reveil.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CONVOC = ['ÉTAT FRANÇAIS — SERVICE DU TRAVAIL OBLIGATOIRE', 'Loi du 16 février 1943.', 'Les jeunes gens nés en 1920, 1921 et 1922 sont requis.', 'Vous êtes convoqué à la gare, le 1er mars 1943 à 7 heures, avec une valise et des vivres pour deux jours.', 'Tout requis qui ne se présente pas s’expose aux sanctions prévues, et sa famille avec lui.'];
const MOT = ['Jeudi, à la nuit noire, va à la scierie du Pont. Un homme t’attendra.', 'Là-haut, on te demandera si le Vercors est loin. Réponds : pas pour qui marche.', 'Apprends tout cela, puis brûle le papier.'], SIGNE = ['Un ami de ton père', 'Un camarade de ton frère']; // le papier glissé sous la porte : la même main dans les deux maisons, mais chacune a son ami
// l'état d'une arme qui change, et la manœuvre qu'on voit (reel/manie.js). l : la leçon du Lebel ; n : son nettoyage ; s : la Sten au parachutage ; e et j : la Sten au sentier, enrayée ou sans chargeur ; k : la culasse du Lebel au sentier
const POIGNEE = 1.22; // du milieu du brancard aux mains
const MANOEUVRE = { 'l3>l4':'culasse', 'n0>n1':'ouvre', 'n1>n2':'ecouvillon', 's1>s2':'chargeur', 's2>s3':'arme', 'e1j0>e2j0':'tape', 'e2j0>e0j0':'arme', 'e0j0>e0j1':'ote', 'e0j1>e0j0':'chargeur', 'k1>k0':'culasse' };
const v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), COUCHEE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.cos(.42), Math.sin(.42), 0), V(0, 0, -1), V(-Math.sin(.42), Math.cos(.42), 0))); // une tranche en travers de la gamelle, un bout dans la soupe
const MONTRE = L.abri(.75, .60), ECART = L.abri(-2.2, -1.5), ATTEND_NUIT = [5.9, 6.1], LISIERE = [8.7, 5.8]; // la nuit du parachutage, Marcel attend au bord de la clairière, hors des pas du joueur ; tout rentré, il va guetter à la lisière : la soie qu'on roule est à ses pieds
// l'avion du premier jour : au bout de combien de secondes chacun court se mettre à couvert (Baptiste étouffe d'abord le feu) ; puis où l'on se tient autour du fusil, au bout de la table
const COURT = { Leon:.5, Marcel:.7, Susz:.9, Boby:1.2, Robert:8.6 }, COURT2 = { Leon:.5, Inconnu:.7, Susz:.8, Marcel:1.0, Boby:1.2, Robert:2.6 }, LECON = { Robert:[-1.34, .62], Boby:[1.06, 1.86] }; // Baptiste de l'autre côté de la table : on le voit parler, il ne se cache pas derrière celui qui tient le fusil
// la dernière nuit, ce que font ceux qui ne sont pas encore partis : Baptiste va du feu à l'entrée du camp, Paulo garnit des chargeurs, Gaspard guette le sentier
const OCCUPE = { Baptiste:[[2.18, .36, 2.45], [2.75, 2.55, -.66]], Paulo:[[1.78, -1.80, 1.10]], Gaspard:[[-.42, 2.72, -.25]] };
const OFS = [V(0, 0, -200), V(40, 0, -200)]; // les deux cuisines, loin du camp ; la seconde pour le second joueur
// Le manteau de la cheminée, à la ferme : une poutre à hauteur d'objectif, et sa hotte. On passe dessous, la caméra non : dos au feu, elle entrait dans le bois et l'écran devenait noir.
const HOTTE = (() => { const x0 = OFS[0].x - K.W / 2, x = x0 + .80, z = OFS[0].z + K.PTS.poele[1], b = (ax, az, bx, bz, r) => ({ ax, az, bx, bz, r, haut:1 }); return [b(x, z - .98, x, z + .98, .16), b(x0, z - .95, x, z - .95, .10), b(x0, z + .95, x, z + .95, .10)]; })();
const ATRE = { ...HOTTE[0], r:.30, haut:0 }; // et l'on ne se tient pas la tête sous la poutre : il n'y aurait plus de place pour la caméra
const SALUT = ['La porte de derrière donne sur le jardin, puis sur le bois.'];
const ETALE = [[1.30, -1.15], [.76, -1.29], [.74, 1.31]]; // les trois soies, affalées à côté de l'endroit où l'on se met pour les rouler, loin des feux
const MICHE = 1.20; // du milieu de la table à celui qui y pose la miche, les genoux contre le banc
const PLACES_NUIT = [[5.4, 7.2], [4.4, 6.55]]; // où chacun attend l'avion : côte à côte, pas l'un dans l'autre

/** Le carton noir au retour du convoi : ce qu'on en rapporte. */
const bilanCamion = c => !c ? '' : /^Raté/.test(c.res) ? 'Le camion nous a échappé.' : c.ramene ? `${['', 'Une caisse', 'Deux caisses', 'Trois caisses', 'Quatre caisses', 'Cinq caisses'][c.ramene]} sauvée${c.ramene > 1 ? 's' : ''} du camion.` : 'Rien sauvé du camion.';
export class Histoire {
  constructor(j, jours) { this.j = j; this.jr = jours; this.v = {}; this.s = sons(j.son); this.fx = []; this.etat = {}; this.se = new SentierVue(this); this.lv = new Levee(this); this.ve = new VeilleeVue(this); this.leon = new LeonVue(this); this.tor = new Lampe(this); this.hal = new Halifax(this); this.mu = new Musettes(this); this.pel = new Pellicule(this); this.fo = new ForetVue(this); this.so = new Souliers(j); this.re = new ReveilVue(this); }
  eclair(p) { return eclair(this.j.S, p); }
  get G() { return this.j.G; }
  get Hs() { return this.j.G.h; }
  get moi() { return this.j.net.self.id; }
  ordre() { return this.j.net.isHost ? 0 : 1; }
  /** Sa maison : la ferme (0) ou le logement d'ouvrier (1), voir maison.js. */
  maison() { const m = this.Hs?.maison ? 1 : 0; return this.ordre() ? 1 - m : m; }
  // ---------- entrer dans la cuisine, en sortir
  installe() {
    const j = this.j, S = j.S, plan = j.plan; if (this.on) return; this.on = true;
    if (!this.cu) { this.cu = [0, 1].map(i => { const p = K.piece(S, i ? 'ouvrier' : 'ferme'); p.g.position.copy(OFS[i]); p.obs = p.obs.map(o => ({ ...o, ax:o.ax + OFS[i].x, az:o.az + OFS[i].z, bx:o.bx + OFS[i].x, bz:o.bz + OFS[i].z })); const m = K.mere(S); m.position.set(OFS[i].x + K.PTS.mere[0], 0, OFS[i].z + K.PTS.mere[1]); m.rotation.y = -2.3; p.g.add(m); m.position.sub(OFS[i]); p.mere = m;
      p.obj = {}; for (const [k, q] of Object.entries(K.PTS.objets)) { const o = K.objet(S, k, i ? 'ouvrier' : 'ferme'); o.position.set(q[0], k === 'souliers' ? .05 : k === 'photo' ? 1.0 : k === 'chandail' ? .5 : .83, q[1]); p.g.add(o); p.obj[k] = o; }
      const cv = K.objet(S, 'papier'); cv.position.set(K.PTS.convocation[0], .8, K.PTS.convocation[1]); cv.rotation.y = .3; p.g.add(cv); p.cv = cv; const tr = K.objet(S, 'lettre') || K.objet(S, 'papier'); tr.visible = false; p.g.add(tr); p.tract = tr; p.bi = new Billet(j, p, OFS[i]); p.gens = K.gens?.(p.g); S.sc.add(p.g); return p; }); }
    this.garde = { h:plan.h, hg:plan.hg }; plan.h = { n:plan.h.n, ext:plan.h.ext }; plan.hg = new Float32Array(plan.h.n * plan.h.n);
    const garder = new Set([S.sun, S.sun.target, S.hemi, S.feu, S.lampe, S.ciel, ...Object.values(j.hommes.h).map(h => h.g), ...this.cu.map(p => p.g)]);
    this.caches = S.sc.children.filter(o => !garder.has(o) && o.visible); for (const o of this.caches) o.visible = false; for (const p of this.cu) p.g.visible = true;
    this.obs0 = [j.obs, j.murs]; j.obs = [...this.cu[0].obs, ...this.cu[1].obs, ATRE]; j.murs = [...j.obs.filter(o => o.haut), ...HOTTE]; /* sans cette borne, marcher ramène à moins de 15 m du camp, donc hors de la pièce */ j.obs.borne = (x, z) => { const O = OFS[this.maison()], mx = K.W / 2 - .3, mz = K.P / 2 - .3; return [O.x + cl(x - O.x, -mx, mx), O.z + cl(z - O.z, -mz, mz)]; }; S.feuK = 0; j.feuK = 0; j.piece = { haut:(K.HT || 2.6) - .36 }; // la caméra reste sous les solives
    j.regler(K.HEURE || 'aube'); j.jk = 0; const i = this.maison(), O = OFS[i]; j.c.poser(O.x + K.PTS.depart[0], O.z + K.PTS.depart[1], Math.PI + 1.04); /* la mère au fourneau, la table et la convocation sont à l'image, la lampe ne cache personne */ j.cy = j.c.ry; j.cp = .12; this.tLoc = 0; this.foyer = new Foyer(j, this.cu[i], i, O, K, H.CUI); this.ad = new Adieu(this, O, this.cu[i].mere, K.PTS.mere);
  }
  desinstalle() {
    const j = this.j, S = j.S; if (!this.on) return; this.on = false; this.ail?.fin(); this.ail = null; j.plan.h = this.garde.h; j.plan.hg = this.garde.hg; for (const o of this.caches) o.visible = true; for (const p of this.cu) p.g.visible = false; [j.obs, j.murs] = this.obs0; j.piece = null; this.foyer?.sort(); this.foyer = this.ad = null; j.ek = undefined; S.feuK = 1; this.papier(null);
  }
  /** Dos à sa mère, la caméra passait dans elle : trop près de l'objectif, ou devant le joueur, elle n'est plus dessinée. */
  voile(devant) { const n = this.maison(), M = this.cu?.[n]?.mere; if (!M) return; if (!devant) { M.visible = true; return; } const q = this.mv ||= {}; q.x = OFS[n].x + M.position.x; q.z = OFS[n].z + M.position.z; M.visible = !devant(q); }
  get papierOuvert() { return !!this.pe && !this.pe.hidden; } // tant qu'on lit, E ne sert qu'à replier
  /** Un papier lu à l'écran ; null le range. main : écrit à la main (le papier sous la porte), sinon imprimé (la convocation). */
  papier(l, main) {
    let e = this.pe; if (!e) { e = this.pe = document.createElement('div'); e.id = 'lu'; document.body.append(e); }
    e.hidden = !l; if (l) { e.className = main ? 'papier main' : 'papier'; const f = document.createElement('div'); f.innerHTML = '<kbd>E</kbd> Replier'; e.replaceChildren(...l.map(t => { const p = document.createElement('p'); p.textContent = t; return p; }), f); this.pt = 2.5 + l.join('').length / 15; /* de quoi le lire en entier ; E le replie, s'éloigner aussi */ this.po = [this.j.c.x, this.j.c.z]; }
  }
  /** Le papier de chaque cuisine, sous la porte, dans la main, dans le feu (brule.js) : ce que font les mains de c, puis, après les corps, où est la page. */
  billet(c) { return c.geste === 'poele' && this.on ? this.cu[c === this.j.c ? this.maison() : 1 - this.maison()].bi.geste(c) : null; }
  billets(dt) { const j = this.j, H = this.Hs, a = j.autre(), i = this.maison(); if (!this.on || this.G.ph !== 'cuisine' || !H) return; this.cu[i].bi.pas(dt, !!H.glisse, H.cu[this.moi]?.lu || 0, j.c); if (a) this.cu[1 - i].bi.pas(dt, !!H.glisse, H.cu[a.id]?.lu || 0, j.C[j.lui]); }
  // ---------- les moments : ce qui change quand la phase change
  phase(p, avant) {
    const j = this.j, G = this.G; if (!G.h) return false;
    j.dits = j.dits.filter(d => !d.at || d.at > j.t - .6); // les répliques d'un moment passé ne débordent pas sur le suivant
    if (p === 'cuisine') { this.installe(); j.intro = null; return true; }
    if (p === 'matin' && G.j === 1) { j.intro = null; this.arr?.fin(); this.arr = null; if (G.h.acc > 1) { this.jr.matin(); this.arr = new Arrivee(this, true); return true; } // on revient dans la partie : les nouveaux sont déjà à la table
      this.jr.noir([...avant === 'cuisine' ? [] : ['Février 1943. L’Allemagne réclame des travailleurs. Tu as refusé de partir.'], 'À la scierie, un homme attend. Il s’appelle Paulo.', 'Trois nuits de marche derrière lui, dans la neige.'], () => { if (avant === 'cuisine') quittee(this.maison()); this.desinstalle(); this.jr.matin(); this.arr = new Arrivee(this); if (H.aPris(G, 'pain')) this.essuie(); setTimeout(() => j.S.ombres?.(), 300); /* toujours sur le noir, le feu rallumé */ }, null, 'file'); return true; }
    this.arr?.fin();
    if (p === 'aube') { j.quitte(); this.jr.noir(Rv.cartons(G), () => this.re.installe()); return true; }
    if (p === 'convoi' && G.j === 2) { j.quitte(); this.jr.noir(['Trois heures de marche dans la neige.'], () => this.jr.cv.installe(), null, 'route'); return true; }
    if (p === 'retour') { if (!['balaie', 'pousse'].includes(j.c.geste)) j.quitte(); /* on les laisse finir leur geste : le noir tombe dessus */ this.jr.noir(G.h.etape === 'feux' ? ['Novembre 1943. On attend un avion.'] /* on revient, ou l'on arrive, neuf mois plus tard */ : [[bilanCamion(G.c.cv), ['', 'Derrière vous, la neige est lisse.', 'Derrière vous, deux sillons montent droit vers le camp.'][G.c.cv?.traces || 0]].filter(Boolean).join(' '), 'Au camp, le soir même.'].filter(Boolean), () => { j.quitte(); this.jr.matin(); j.regler('soir'); this.place({ Susz:[...L.VEILLE.Susz, Math.atan2(L.FEU.x - L.VEILLE.Susz[0], L.FEU.z - L.VEILLE.Susz[1])] }); const c = j.c; c.ry = j.cy = Math.atan2(L.CAISSES[0][0] - c.x, L.CAISSES[0][1] - c.z); }, null, G.h.etape === 'feux' ? null : 'retour'); return true; } // face aux caisses de godillots
    if (p === 'para') { j.quitte(); this.jr.noir(['La nuit.', 'Les quatre feux sont prêts.'], () => { j.regler('nuit'); this.placeNuit(); }); return true; }
    if (p === 'fin7') { j.quitte(); this.jr.noir(['Avant l’aube.'], () => { j.regler('aube'); this.place({ Robert:OCCUPE.Baptiste[0], Susz:OCCUPE.Paulo[0], Leon:OCCUPE.Gaspard[0], Boby:[-2.72, -.30, Math.PI / 2 + .25] }); }); return true; }
    if (p === 'noms') { const F = this.G.h.fin; this.ap = new Appel(j, F, () => { this.noel = new Noel(this, F, () => { this.noel = new Tirage(this, F, () => { this.noel = null; this.noms(); }); }, cartons(F)); }); return true; } // l'appel, la lettre de Noël, l'été 1945, le bilan
    return false;
  }
  /** Dessiner une fois, minuscules, sur le noir, des objets qui viendront plus tard : la carte graphique les a prêts. */
  essuie() { const S = this.j.S, l = this.mie(), c = this.j.c; for (const o of l) { o.scale.setScalar(.001); o.position.set(c.x, this.j.haut(c.x, c.z) + 1, c.z); S.sc.add(o); } setTimeout(() => { for (const o of l) { o.scale.setScalar(1); o.removeFromParent(); } }, 900); }
  placeNuit() {
    const j = this.j, [x, z] = L.pousse(j.obs, ...PLACES_NUIT[j.perso === 'Weygand' ? 0 : 1]); j.c.poser(x, z, Math.atan2(3.4 - x, 10.1 - z)); j.cy = j.c.ry;
    this.place({ Marcel:[...ATTEND_NUIT, -.56], Robert:[2.4, 8.6, 0], ...this.leon.nuitees }); this.tor.prete(); this.hal.prete();
  }
  /** Mettre des hommes du camp à leur place, derrière le noir. */
  place(l) { for (const n in l) { const c = this.j.C[n]; if (c.h.joueur) continue; c.geste = null; c.f = 0; c.genou = c.garnit = false; c.v = 0; c.sorti = 0; c.poser(...l[n]); } }
  // ---------- les objets à dessiner
  objet(o) {
    const S = this.j.S;
    // S.arme, S.soldat… : les vrais objets du rendu réaliste (reel/armee.js), sinon les formes simples du bas de ce fichier
    if (o.k === 'L') return S.arme?.('L') || arme(S, 1.28, 'rondin');
    if (o.k === 'S') return S.arme?.('S') || arme(S, .76, 'fer');
    if (o.k === 'C' && S.container) return S.container();
    if (o.k === 'A') return S.ballot?.() || forme(S, new THREE.CylinderGeometry(.1, .1, .7, 8).rotateZ(Math.PI / 2), 'linge');
    if (o.k === 'B' && S.blesse) return S.blesse();
    if (o.k === 'p') return this.mie()[0]; // la miche de la maison, au premier soir
    if (o.k === 'g' && S.fagotin) return S.fagotin();
    if (o.k === 'g') { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = forme(S, new THREE.CylinderGeometry(.04, .05, .7, 5).rotateZ(Math.PI / 2), 'rondin'); b.position.set(0, (i % 2) * .07, (i - 2) * .07); b.rotation.y = (i - 2) * .15; g.add(b); } return g; }
    if (o.k === 'C') { const g = new THREE.Group(), c = forme(S, new THREE.CylinderGeometry(.21, .21, 1.75, 10).rotateZ(Math.PI / 2), 'acier'); g.add(c); for (const x of [-.6, 0, .6]) { const r = forme(S, new THREE.TorusGeometry(.215, .02, 4, 12).rotateY(Math.PI / 2), 'fer'); r.position.x = x; g.add(r); } g.userData.h = .42; return g; }
    if (o.k === 'P' && S.papiers) return S.papiers();
    if (o.k === 'P') return forme(S, new THREE.BoxGeometry(.32, .1, .24), 'linge');
    if (o.k === 'B') { const g = new THREE.Group(), c = forme(S, new THREE.CapsuleGeometry(.2, 1.3, 4, 10).rotateZ(Math.PI / 2), 'ardoise'), t = forme(S, new THREE.SphereGeometry(.12, 10, 8), 'patate'); t.position.x = .95; const cv = forme(S, new THREE.BoxGeometry(1.45, .08, .6), 'toile'); cv.position.y = .16; g.add(c, t, cv); g.userData.h = .3; return g; }
    return null;
  }
  /** Au milieu de l'écran, à onze degrés près. */
  regarde(p, autre) { const q = this.j.cam.position, d = this.j.cam.getWorldDirection(V()), dans = p => Math.cos(Math.atan2(p[0] - q.x, p[1] - q.z) - Math.atan2(d.x, d.z)), a = dans(p); return a > .98 && !(autre && dans(autre) > a); } // autre : ce qui est juste à côté ; de loin, les deux tiennent dans le même regard
  // ---------- ce qu'on peut faire, à portée
  cibles(add, main) {
    const j = this.j, G = this.G, Hs = G.h, id = this.moi; if (!Hs) return;
    const tient = k => main.some(o => o.k === k);
    if (G.ph === 'cuisine') { const c = Hs.cu[id]; if (!c || c.parti || !this.cu) return; const O = OFS[this.maison()], P = (q, y = 0) => [O.x + q[0], O.z + q[1]], cuis = this.cu[this.maison()];
      if (c.m.length < 3) for (const k of Object.keys(K.PTS.objets)) if (!c.m.includes(k)) add(P(K.PTS.objets[k]), 1.4, `Prendre ${H.MUSETTE[k].toLowerCase()} pour la musette`, () => { const p = P(K.PTS.objets[k]), q = this.mu.vers(k, cuis.obj[k], p), m = { a:'musette', o:k }; q ? j.fais('empoche', q, 0, m, null, p) : j.envoie(m); });
      add(P(K.PTS.convocation), 1.4, 'Lire la convocation', () => { this.papier(CONVOC); j.envoie({ a:'lu', v:1 }); }, c.lu & 1 ? .6 : 0); /* déjà lue : le pain, à côté, passe devant */
      if (Hs.glisse && !(c.lu & 2)) add(P(K.PTS.tract), 1.5, 'Ramasser le papier', () => { const q = P(K.PTS.tract); j.rec.vers = { x:q[0], z:q[1], y:.02 }; j.fais('ramasse', q, .52, { a:'lu', v:2 }, () => this.papier([...MOT, SIGNE[this.maison()]], 1)); }, 0, .12);
      const tenu = c.lu & 2 && !(c.lu & 4); if (tenu) add(P(FOYER), 1.6, 'Jeter le papier au feu', () => j.fais('poele', P(PIED), 0, { a:'lu', v:4 }, null, P(FOYER)), 0, .72);
      if (!c.mere && !tenu && (c.lu & 4 || this.foyer?.reclame)) add(P(K.PTS.mere), 1.5, 'Embrasser ta mère', () => this.ad.commence()); // on l'embrasse en dernier : elle ne se retourne qu'une fois le papier brûlé, ou si l'on s'en va sans elle
      add(P([K.PTS.derriere[0], K.PTS.derriere[1] + .35]), 1.15, 'Sortir par la porte de derrière', () => j.envoie({ a:'sortir' }));
      return; }
    if (G.ph === 'matin') { this.arr?.cibles(add); return; }
    if (!main.length && (G.j === 1 && G.ph === 'travail' && !Hs.mus?.[id] || G.ph === 'fin7' && !Hs.fuite && Hs.mus?.[id] !== 2)) { const k = L.MUSETTES[this.ordre()], g = G.ph === 'fin7' ? 'decroche' : 'accroche'; add(k.p, 1.35, g === 'accroche' ? 'Accrocher ta musette' : 'Reprendre ta musette', () => j.fais(g, k.pied, 0, { a:g }, null, k.p), g === 'decroche' && this.pel.la && this.regarde(k.p, L.BOITE.p) ? -.5 : 0); }
    if (G.j === 1) {
      const fusil = G.o.find(o => o.k === 'L');
      const va = () => j.fais('saisit', H.BORD, 0, { a:'saisir', id:700 }, G.ph === 'soir' ? () => { this.pasB = { t:0, x:j.c.x, z:j.c.z }; } : null, [fusil.x, fusil.z]), prend = () => { const c = j.c; if (main.length) j.fais('pose', [c.x + Math.sin(c.ry) * .6, c.z + Math.cos(c.ry) * .6], .6, { a:'lache' }, va); else va(); }, pose = main.length ? 'Poser ton bois et prendre le Lebel' : 'Prendre le Lebel';
      if (fusil && fusil.e === 'table' && Hs.lebel >= 1 && Hs.lebel < 4) add([fusil.x, fusil.z], 1.6, pose, prend);
      if (G.ph === 'soir' && fusil && fusil.e === 'table' && Hs.net < 2 && Hs.nl && !Hs.netPasse) /* lâché la culasse ouverte, il se reprend aussi */ add([fusil.x, fusil.z], 1.6, main.length ? pose : 'Prendre le Lebel pour le nettoyer', prend);
      if (G.ph === 'soir' && Hs.pain === 0 && !main.length && Hs.cu[id]?.m.includes('pain')) add(H.PAIN, 1.9, 'Partager ton pain', () => j.fais('rend', [j.c.x < 0 ? -MICHE : MICHE, H.PAIN[1]], 0, { a:'pain' }, null, H.PAIN, 1.5));
      if (G.ph === 'soir' && fusil && Hs.net === 2 && !this.compteDeja()) add(H.BALLES, 1.6, 'Compter les cartouches de la boîte', () => j.fais('compte', H.BORD, 0, { a:'compte' }, null, H.BALLES));
      if (G.ph === 'soir') this.ve.cibles(add, main);
      if (G.ph === 'aube') this.re.cibles(add, main);
      return; }
    if (G.ph === 'retour') {
      if (Hs.etape === 'souliers' && !G.c.chausse[id] && !main.length) for (const o of G.o) if (o.k === 'c') add([o.x, o.z], 2.1, 'Se chausser', () => j.fais('prend', [o.x, o.z], .82, { a:'saisir', id:o.id })); // accroupi à côté de la caisse, pas dedans
      if (Hs.etape === 'feux') { if (!main.length && Hs.tas > 0) add(H.CLAIRIERE.tas, 2.2, 'Prendre du bois pour un feu', () => j.fais('prend', H.CLAIRIERE.tas, j.S.tasBois ? .80 : .6, { a:'tas' })); if (!main.length) for (const o of G.o) if (o.k === 'g' && o.e === 'sol') add([o.x, o.z], 1.9, 'Reprendre le bois', () => j.fais('prend', [o.x, o.z], .5, { a:'saisir', id:o.id }));
        if (G.feu === 1 && Av.alerte(G)) add([L.FEU.x - .35, L.FEU.z + .30], 2.2, 'Étouffer le feu', () => j.fais('range', [L.FEU.x, L.FEU.z], .95, { a:'etouffe' })); // dès que les oiseaux se taisent
        if (tient('g')) H.CLAIRIERE.feux.forEach((f, i) => { if (i !== Le.FEU && !G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === i)) add(f, 2, 'Monter le feu ici', () => { const v = this.jr.vers = [...f, .20]; j.fais('range', f, .74, { a:'monte', i }, () => { v[2] = .34; j.fais('range', f, .74, null); }); }); }); }
      return; }
    if (G.ph === 'para') { if (this.leon.cibles(add)) return;
      if (Hs.etape !== 'attente') H.CLAIRIERE.feux.forEach((f, i) => { const on = Hs.feux[i]; if (Hs.etape === 'moteur' && !on) add(f, 2, 'Allumer le feu', () => j.fais('prend', f, .7, { a:'allume', i })); if (Hs.etape === 'largage' && on && (G.o.filter(o => o.k === 'C' && o.e === 'cache').length >= 3 || Hs.tl > 90)) add(f, 2, 'Éteindre le feu', () => j.fais('prend', f, .7, { a:'allume', i })); });
      if (!main.length) for (const o of G.o) if (o.k === 'C' && (o.e === 'sol' || o.e === 'attend' && o.p !== id)) add([o.x, o.z], 2.3, o.e === 'attend' ? 'Prendre l’autre bout' : 'Prendre le container', () => this.prends(o));
      const cou = Hs.cu?.[id]?.m.includes('couteau');
      Hs.soie.forEach((s, i) => { if (!s.roule && !main.length && !G.o.some(o => o.e === 'tombe')) add([s.x, s.z], 1.8, cou ? 'Couper les cordes au couteau et rouler la soie' : (s.n || 0) < H.NOEUDS ? `Défaire les cordes à la main, sans couteau (${s.n || 0} sur ${H.NOEUDS})` : 'Rouler la soie', () => j.fais('prend', [s.x, s.z], .6, { a:'soie', i })); });
      if (Hs.sten >= 3 && (Hs.remplis || 0) < 3 && !G.o.some(o => o.k === 'C' && o.e !== 'cache')) add(H.CACHE, 2.4, Hs.garni?.[id] ? `Pousser d’autres cartouches (${Hs.garni[id]} sur ${Sentier.PLEIN})` : `Garnir un chargeur de Sten (${Hs.remplis || 0} plein${(Hs.remplis || 0) > 1 ? 's' : ''})`, () => { const [p, r] = this.garnir(); j.fais('garnit', p, 0, { a:'remplit' }, null, r); });
      const S = G.o.find(o => o.k === 'S'); if (S && S.e === 'sol' && !main.length) add([S.x, S.z], 2, 'Prendre la Sten', () => S.h ? j.fais('prend', H.AU_LIT, 0, { a:'saisir', id:950 }, null, [S.x, S.z]) : j.fais('prend', [S.x, S.z], .48, { a:'saisir', id:950 }));
      return; }
    if (G.ph === 'fin7') { if (Hs.fuite) return;
      this.se.cibles(add); if (this.se.poste() === 'sentier') return;
      if (!main.length && this.pel.la && !(j.autre() && j.C[j.lui].geste === 'boite')) add(L.BOITE.p, 1.35, 'Prendre la pellicule de Paulo', () => j.fais('boite', L.BOITE.pied, 0, { a:'pellicule' }, () => j.info('La pellicule de Paulo est dans ta poche.'), L.BOITE.p), this.regarde(L.BOITE.p, Hs.mus?.[id] === 2 ? null : L.MUSETTES[this.ordre()].p) ? -.5 : 0); // sa voisine, la musette, est plus près des pieds : c'est ce qu'on regarde qui compte
      const P_ = G.o.find(o => o.k === 'P'); if (P_ && (P_.e === 'table' || P_.e === 'sol') && !main.length) add([P_.x, P_.z], 1.8, 'Prendre les papiers', () => P_.e === 'table' ? j.fais('saisit', H.BORD, 0, { a:'saisir', id:980 }, null, [P_.x, P_.z]) : j.fais('prend', [P_.x, P_.z], .5, { a:'saisir', id:980 }));
      if (tient('P')) add([L.FEU.x, L.FEU.z], 2.2, 'Brûler les papiers', () => j.fais('pose', [L.FEU.x, L.FEU.z], .8, { a:'brule' }));
      const arme = tient('A'), reste = G.o.filter(o => o.k === 'A' && o.e === 'sol'); if (!main.length && (Hs.papiers || j.autre())) /* seul, les papiers d'abord */ for (const o of reste) add([o.x, o.z], Math.hypot(o.x + 5.75, o.z + 2.5) < .9 ? 2.5 /* devant l'abri : de derrière le tonneau aussi, il en fera le tour */ : 1.9, 'Prendre un paquet de Sten', () => j.fais('prend', [o.x, o.z], .45, { a:'saisir', id:o.id }));
      if (!tient('P') && !Hs.don) for (const n of H.CAMARADES) if (!Hs.partis.some(c => c.n === n) && (arme || !reste.length || Hs.pas > .3)) { /* les mains vides, seulement s'il ne reste plus d'armes ou plus de temps */ const c = j.C[NOMS[n]]; add([c.x, c.z], 1.8, arme ? `Donner les armes à ${n}, et qu’il parte` : reste.length ? `Dire à ${n} de partir, les mains vides` : `Dire à ${n} de partir`, () => j.envoie({ a:'appelle', n })); }
      const B = G.o.find(o => o.k === 'B'); const attendus = H.CAMARADES.some(n => !Hs.partis.some(c => c.n === n)); /* le paquet est pour un camarade : tant qu'il en reste un, on ne le pose pas pour Léon sans le vouloir */ if (B && !B.ici && (!main.length || arme && (B.e === 'attend' || Hs.perdu || !attendus)) && (B.e === 'sol' || B.e === 'attend' && B.p !== id)) for (const p of this.libres(B)) add(p, 1.5, B.e === 'attend' ? 'Prendre l’autre bout' : arme ? 'Poser le paquet et porter Léon' : 'Porter Léon', () => { if (arme) j.envoie({ a:'lache' }); j.fais('prend', p, 0, { a:'saisir', id:990 }, null, [B.x, B.z]); });
    }
  }
  /** Clic gauche (b vrai : appuyé). Rend true s'il est pris ici. */
  clic(b, t) {
    const j = this.j, G = this.G, Hs = G.h; if (!Hs) return false; if (G.ph === 'retour' && Hs.etape === 'ellipse') { if (b) this.tourne(); return true; } if (this.noel) { if (b) this.noel.passe(); return true; } if (this.ap) { if (b) this.ap.repond(); return true; }
    if (this.tor.clic(b, t)) return true;
    if (this.se.clic(b)) return true;
    if (!b) return false; if (j.c.geste === 'assis') { this.ve.si.clic(); return true; } const main = G.o.filter(o => o.p === this.moi);
    if (G.j === 1 && main.some(o => o.k === 'L') && Hs.lebel === 3) { j.envoie({ a:'culasse' }); return true; }
    if (G.ph === 'soir' && main.some(o => o.k === 'L') && Hs.net < 2) { j.envoie({ a:Hs.net ? 'ecouvillon' : 'ouvre' }); return true; }
    if (G.ph === 'convoi' && G.cv?.conv?.e === 'revient' && (G.cv.roles[this.moi] || '').includes('guetteur')) { j.envoie({ a:'lebel' }); return true; }
    if (main.some(o => o.k === 'S') && Hs.sten === 2) { j.envoie({ a:'arme' }); return true; }
    return false;
  }
  /** L'autre joueur a déjà les cartouches devant lui : on ne se met pas à sa place. */
  compteDeja() { const j = this.j; return !!j.autre() && j.C[j.lui].geste === 'compte'; }
  /** Le carnet de l'ellipse : on tourne la page quand on l'a lue ; à deux, elle attend que l'autre l'ait lue aussi. */
  tourne() { const P = this.jr.seq; if (P?.vue?.mois && H.apresPage(P.t) != null) this.j.envoie({ a:'page', i:H.pageA(P.t) }); }
  /** En bas à droite : la touche du moment. */
  /** Je suis dehors, et l'ami est à sa porte, la musette pleine : il sort dans un instant. */
  get presque() { const j = this.j, a = this.G.ph === 'cuisine' && j.autre(), l = a && this.Hs.cu?.[a.id], c = j.C[j.lui]; if (!l || l.parti || l.m.length < 3 || !this.Hs.cu[this.moi]?.parti || !c) return false; const O = OFS[1 - this.maison()]; return Math.hypot(c.x - O.x - K.PTS.derriere[0], c.z - O.z - K.PTS.derriere[1]) < 1.9; }
  get pied() { if (this.ail) return this.ail.aide; if (this.papierOuvert) return null; /* la touche est écrite sous la feuille */ const P = this.jr.seq, j = this.j; if (!P?.vue?.mois || this.G.h?.etape !== 'ellipse' || H.apresPage(P.t) == null) return null; return this.G.h.pg?.[this.moi] === H.pageA(P.t) && j.autre() ? ['', `${j.autre().name} lit encore`] : ['Espace', 'tourner la page']; }
  /** Touches propres à ces moments. */
  touche(code) {
    const j = this.j, G = this.G, Hs = G.h; if (!Hs) return false; if (this.noel) { if (/KeyE|Space|Enter/.test(code)) this.noel.passe(); return true; } if (this.ap) { if (/KeyE|Space|Enter/.test(code)) this.ap.repond(); return true; }
    if (G.ph === 'retour' && Hs.etape === 'ellipse' && /KeyE|Space|Enter/.test(code)) { this.tourne(); return true; }
    if (this.arr?.touche(code) || this.ve.touche(code)) return true;
    if (code === 'KeyT' && G.ph === 'cuisine') { this.ail?.crie(); return true; } // personne n'a encore de sifflet
    if (code === 'KeyT' && G.ph !== 'convoi') { j.envoie({ a:'siffle', n:j.key.ShiftLeft ? 2 : 1 }); return true; }
    if (code === 'KeyR' && this.se.poste() === 'sentier') { j.envoie({ a:'recharge' }); return true; }
    if (code === 'KeyE' && this.papierOuvert) { this.papier(null); return true; }
    return false;
  }
  // ---------- le but du moment ; undefined laisse la main au guide d'origine
  but() {
    const j = this.j, G = this.G, Hs = G.h, id = this.moi, main = G.o.filter(o => o.p === id), lieu = (x, z, n, h = 1.1, e = '') => ({ x, z, n, h, e }); if (!Hs) return undefined;
    if (G.ph === 'cuisine') { const c = Hs.cu[id]; if (!c || c.parti) return { t:'Attends l’autre', s:'Il quitte sa famille, lui aussi.' }; const O = OFS[this.maison()], sortie = [lieu(O.x + K.PTS.derriere[0], O.z + K.PTS.derriere[1] + .3, 'La porte de derrière', 1.2)];
      if (Hs.frappe) return { t:'Sors par la porte de derrière', s:'Les gendarmes sont à l’entrée. Passé quelques secondes, ils feront le tour par le jardin.', urgent:1, l:sortie };
      if ((this.papierOuvert || j.c.geste === 'ramasse') && c.lu & 2 && !(c.lu & 4)) return { t:'Apprends-le par cœur', s:'On te demandera le mot, là-haut.' };
      if (c.lu & 2 && !(c.lu & 4)) return { t:'Brûle le papier', s:'Dans le poêle. Personne ne doit le trouver.', l:[lieu(O.x + FOYER[0], O.z + FOYER[1], 'Le poêle', .85)] };
      if (c.m.length < 3 || !Hs.glisse && !(c.lu & 4)) return { t:'Prépare ta musette', s:c.m.length < 3 ? 'Trois choses à emporter, pas plus.' : 'Elle est pleine.', p:[c.m.length, 3] };
      if (!(c.lu & 2)) return { t:'Ramasse le papier', s:'Quelqu’un vient de le glisser sous la porte d’entrée.', l:[lieu(O.x + K.PTS.tract[0], O.z + K.PTS.tract[1], 'Le papier', .25)] };
      return c.mere ? { t:'Pars par la porte de derrière', s:'Avant qu’on vienne.', l:sortie } : { t:'Dis au revoir à ta mère', s:'Puis pars par la porte de derrière.', l:[lieu(O.x + K.PTS.mere[0], O.z + K.PTS.mere[1], 'Ta mère', 1.72)] }; }
    if (G.ph === 'matin') return this.arr?.but() || null;
    if (G.j === 1) {
      if (G.ph === 'aube') return this.re.but();
      if (G.av) { const loin = G.av.t < 9 && !sousToit(j.c.x, j.c.z); return { t:'Un avion !', s:loin ? 'Colle-toi à un tronc, ou cours sous le toit de l’abri.' : 'Ne bouge plus. Il voit ce qui bouge.', urgent:1, l:loin ? [lieu(...L.abri(-.35, .15), 'À couvert', 1.7)] : [] }; }
      if (Hs.lebel >= 1 && Hs.lebel < 4) { const f = G.o.find(o => o.k === 'L'), moi = main.some(o => o.k === 'L');
        if (!moi) return f?.e === 'main' ? { t:'Regarde la leçon', s:'Un fusil pour tout le camp. On regarde l’autre faire.' } : { t:'Le Lebel', s:'Prends le fusil sur la table : Baptiste va te montrer.', l:f ? [lieu(f.x, f.z, 'Le Lebel', .9)] : [] };
        return Hs.lebel === 2 ? { t:'Épaule', s:'Clic droit, ou F : la crosse au creux de l’épaule.' } : { t:'La culasse', s:'Clic gauche : lève, tire, pousse, rabats. Sans tirer.' }; }
      if (G.ph === 'soir' && Hs.pain === 0 && Hs.cu[id]?.m.includes('pain') && !main.some(o => o.k === 'L')) return { t:'Partage ton pain', s:'Celui de la maison. Baptiste le coupera, un bout chacun.', l:[lieu(...H.PAIN, 'Poser ton pain ici', .75)] };
      if (G.ph === 'soir' && Hs.nl && Hs.net < 3 && !Hs.netPasse) { const f = G.o.find(o => o.k === 'L'), moi = main.some(o => o.k === 'L');
        if (this.j.c.man?.g === 'ecouvillon' || Hs.net === 2 && (this.j.c.geste === 'rend' || this.j.va?.g === 'rend')) return { t:'L’écouvillon', s:'La baguette va et vient. Le canon doit briller.' };
        if (moi) return Hs.net === 0 ? { t:'Ouvre la culasse', s:'Clic gauche : lève et tire le levier.' } : { t:'L’écouvillon', s:'Clic droit : passe la baguette dans le canon.' };
        if (f?.e === 'main') return { t:'Le nettoyage', s:'L’autre nettoie le Lebel. Regarde.' };
        if (Hs.net === 2 && this.compteDeja()) return { t:'Les cartouches', s:'L’autre les compte. Regarde.' };
        return { t:Hs.net === 2 ? 'Compte les cartouches' : 'Nettoie le Lebel', s:Hs.net === 2 ? 'La boîte, sur la table.' : 'Il a pris l’humidité. Prends-le sur la table.', l:Hs.net === 2 ? [lieu(...H.BALLES, 'Les cartouches', .9)] : f ? [lieu(f.x, f.z, 'Le Lebel', .9)] : [] }; }
      return G.ph === 'soir' ? this.ve.but() : undefined; }
    if (G.ph === 'retour') {
      if (Hs.etape === 'bredouille') return { t:'Autour du feu', s:'Rien ramené du camion. On se réchauffe.' };
      if (Hs.etape === 'souliers') return G.c.tous ? { t:'Les pieds au sec', s:'Chacun ses godillots.' } : G.c.chausse[id] ? { t:'Attends les autres', s:'Chacun ses godillots.' } : { t:'Les godillots', s:'Les caisses du camion, près du feu.', l:G.o.filter(o => o.k === 'c').slice(0, 1).map(o => lieu(o.x, o.z, 'Les godillots', .6)) };
      if (G.av && G.av.t < Av.AV.fin - 5 + (G.av.vu ? Av.TOURNE : 0)) { if (G.feu === 1 && G.av.t < Av.AV.dessus) return { t:'Étouffe le feu du camp', s:'Ce n’est pas l’avion anglais. Celui-là cherche la fumée des maquis.', urgent:1, l:[lieu(L.FEU.x, L.FEU.z, 'Le feu du camp', 1)] };
        return { t:'Ne bouge plus', s:sousToit(j.c.x, j.c.z) ? 'Sous le toit, il ne te voit pas.' : 'Il voit ce qui bouge. Attends qu’il soit passé.', urgent:1 }; }
      if (Hs.etape === 'feux') { const n = G.o.filter(o => o.k === 'g' && o.e === 'monte').length, aTerre = G.o.find(o => o.k === 'g' && o.e === 'sol'), libres = H.CLAIRIERE.feux.map((f, i) => [f, i]).filter(([, i]) => i !== Le.FEU && !G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === i));
        return main.some(o => o.k === 'g') ? { t:'Monte le feu', s:'Dans la clairière, en L. Sans l’allumer.', p:[n, 4], l:libres.slice(0, 1).map(([f]) => lieu(f[0], f[1], 'Un feu ici', .5)) } : { t:'Quatre feux pour cette nuit', s:Hs.tas > 0 ? 'Le bois est au bord du camp. On ne les allume qu’au bruit du moteur.' : aTerre ? 'Il en reste un par terre. On ne les allume qu’au bruit du moteur.' : j.autre() ? 'L’autre porte le dernier. On ne les allume qu’au bruit du moteur.' : 'Marcel monte le dernier. On ne les allume qu’au bruit du moteur.', p:[n, 4], l:Hs.tas > 0 ? [lieu(...H.CLAIRIERE.tas, 'Le bois', .8)] : aTerre ? [lieu(aTerre.x, aTerre.z, 'Le bois', .5)] : [] }; }
      return null; }
    if (G.ph === 'para') {
      if (Hs.etape === 'attente') return { t:'Écoute', s:'Quand on entendra l’avion anglais, on allumera les feux.' };
      if (Hs.etape === 'moteur' && Hs.tr != null) return { t:'L’avion revient', s:'Lève les yeux.' };
      if (Hs.etape === 'moteur' && Hs.tard) return { t:'Il fait un tour de plus', s:'Il n’a pas eu le signal à temps. Les feux restent allumés.', urgent:1 };
      if (Hs.etape === 'moteur' && Hs.lampe !== 1 && (this.ordre() === 0 || !j.autre())) return { t:`La lettre ${H.LETTRE.l} à la lampe`, s:`Vers l’avion, au clic gauche : ${H.LETTRE.m.split('').map(x => x === '-' ? 'un trait' : 'un point').join(', ')}.`, urgent:1 };
      if (Hs.etape === 'moteur') { const l = H.CLAIRIERE.feux.map((f, i) => [f, i]).filter(([, i]) => !Hs.feux[i]); if (!l.length) return Hs.lampe === 1 ? { t:'Il nous a vus', s:'Lève les yeux.' } : { t:'Les quatre feux brûlent', s:`${j.autre()?.name || 'Marcel'} fait la lettre à la lampe.` }; return { t:'Allume les feux !', s:'Vite : il cherche le L dans le noir.', urgent:1, p:[4 - l.length, 4], l:l.slice(0, 2).map(([f]) => lieu(f[0], f[1], 'Un feu', .4)) }; }
      { const b = this.leon.but(lieu); if (b !== undefined) return b; }
      const C = G.o.filter(o => o.k === 'C'), cache = C.filter(o => o.e === 'cache').length, att = C.find(o => o.e === 'attend' && o.p !== id), S = G.o.find(o => o.k === 'S');
      if (this.lv.fin?.k === 'C' && this.lv.fin.qui.some(w => w.c === j.c)) return { t:'Pose le container', s:`Doucement, sous la toile${['', '', ', contre l’autre', ', contre les autres'][cache] || ''}.` };
      if (C.some(o => o.e === 'attend' && o.p === id)) return { t:j.autre() ? `Attends ${j.autre().name}` : 'Marcel arrive', s:j.autre() ? 'Trop lourd seul : il faut quelqu’un à l’autre bout. G : le reposer.' : 'Il prend l’autre bout.' };
      if (main.some(o => o.k === 'C') || C.some(o => o.e === 'deux' && (o.p === id || o.p2 === id))) return { t:'Porte le container à l’abri', s:'Sous la toile, au fond.', l:[lieu(...H.CACHE, 'Le fond de l’abri', 1.2)] };
      if (att) return { t:'Aide à porter', s:'Prends l’autre bout du container.', urgent:1, l:[lieu(att.x, att.z, 'L’autre bout', .6)] };
      if (main.some(o => o.k === 'S') && Hs.sten < 3) return Hs.sten === 1 ? { t:'Engage le chargeur', s:'Clic droit : sur le côté gauche, jusqu’au déclic.' } : { t:'Arme la Sten', s:'Clic gauche : tire la culasse en arrière.' };
      if (S && S.e === 'sol' && Hs.sten < 3) return { t:'La Sten', s:'Prends-en une, Baptiste montre.', l:[lieu(S.x, S.z, 'La Sten', S.h ? .85 : .5)] };
      if (cache < 3) { const q = C.find(o => o.e === 'sol'); return { t:'Les containers', s:`À deux par container (${cache} sur 3 à l’abri).`, p:[cache, 3], l:q ? [lieu(q.x, q.z, 'Un container', .6)] : [] }; }
      const f = H.CLAIRIERE.feux.map((f, i) => [f[0], f[1], i]).filter(q => Hs.feux[q[2]]), s = Hs.soie.map((s, i) => [s.x, s.z, i]).filter(q => !Hs.soie[q[2]].roule);
      if (f.length) { const q = this.proche(f, 'feu'); return { t:'Éteins les feux', s:'Avant que ça se voie de la vallée.', p:[4 - f.length, 4], l:[lieu(q[0], q[1], 'Un feu', .4)] }; }
      if (s.length) { const q = this.proche(s, 'soie'); return { t:'Roule la soie', s:'Une toile pareille se voit d’avion, au matin.', p:[Hs.soie.length - s.length, Hs.soie.length], l:[lieu(q[0], q[1], 'La soie', .3)] }; }
      if (Hs.sten >= 3 && (Hs.remplis || 0) < 2) return { t:'Remplis les chargeurs', s:`Sous la toile de l’abri, cartouche par cartouche (${Hs.remplis || 0} sur 2). Ça servira, s’ils montent.`, l:[lieu(...H.CACHE, 'Le fond de l’abri', 1.2)] };
      return { t:'Tout est caché', s:'On attend le jour.' }; }
    if (G.ph === 'fin7') { if (!this.se.vue) return null; // on les voit monter d'abord : écrite avant, la consigne ne faisait que passer
      if (Hs.fuite) return { t:'Cours !', s:this.charge2() ? 'Par le haut, avec Léon. Ne le lâche pas.' : 'Par le haut, jusqu’au ruisseau. Majuscule tenue : tu cours.', urgent:1, l:[lieu(...H.SORTIE, 'Par ici', 1)] };
      const poste = Hs.postes[id], B = G.o.find(o => o.k === 'B'), papier = G.o.find(o => o.k === 'P'), restent = H.CAMARADES.filter(n => !Hs.partis.some(c => c.n === n));
      if (B && (B.e === 'deux' && (B.p === id || B.p2 === id))) return { t:'Emporte Léon', s:'Par le haut, vers le ruisseau.', urgent:1, l:[lieu(...H.SORTIE, 'Par ici', 1)] };
      if (B && B.e === 'attend' && B.p !== id) return { t:'Léon', s:'Prends l’autre bout, on part.', urgent:1, l:[lieu(...this.libres(B)[0], 'L’autre bout', .6)] };
      if (B && B.e === 'attend') return { t:'Léon, à deux', s:j.autre() ? 'Trop lourd seul : il faut quelqu’un aux pieds. G : le reposer.' : 'Émile prend les pieds et passe devant.' };
      if (poste === 'sentier' && Hs.pret) return { t:'Décroche !', s:'Tout le monde est en route. Un long coup de sifflet (T), et par le haut.', urgent:1, l:[lieu(...H.SORTIE, 'Par ici', 1)] };
      { const b = this.se.but(lieu); if (b) return b; }
      if (main.some(o => o.k === 'P')) return { t:'Brûle les papiers', s:'Dans le feu du camp, jusqu’à la dernière feuille.', urgent:1, l:[lieu(L.FEU.x, L.FEU.z, 'Le feu', .9)] };
      if (papier && (papier.e === 'table' || papier.e === 'sol')) return { t:'Les papiers au feu', s:'Les noms, les adresses : rien ne doit rester.', urgent:1, l:[lieu(papier.x, papier.z, 'Les papiers', .9)] };
      if (restent.length) { // les armes d'abord : un paquet dans les bras de chacun de ceux qui partent
        const pres_ = l => l.map(q => [Math.hypot(q[0] - j.c.x, q[1] - j.c.z), ...q]).sort((a, b) => a[0] - b[0])[0], c = pres_(restent.map(n => [j.C[NOMS[n]].x, j.C[NOMS[n]].z, n])), A = pres_(G.o.filter(o => o.k === 'A' && o.e === 'sol').map(o => [o.x, o.z])), n = G.o.filter(o => o.k === 'A' && o.e === 'sol').length;
        if (main.some(o => o.k === 'A')) return { t:'Donne les armes', s:`À celui qui part : ${restent.join(', ')}.`, l:[lieu(c[1], c[2], c[3], 1.9)] };
        if (A && !Hs.perdu) return { t:'Fais partir les camarades, avec les armes', s:`Un paquet de Sten à chacun, il en reste ${n}. Encore au camp : ${restent.join(', ')}.`, l:[lieu(A[1], A[2], 'Les armes', .5)] };
        return { t:'Fais partir les camarades', s:`${Hs.perdu && n ? 'Laisse les armes. ' : ''}${restent.join(', ')} : un mot à chacun.`, urgent:Hs.perdu ? 1 : 0, l:[lieu(c[1], c[2], c[3], 1.9)] }; }
      if (B && B.e !== 'parti' && !B.va && !B.ici) return { t:'Léon, à deux', s:'Le dernier à partir. Il est sur le brancard, près de la table.', l:[lieu(...this.libres(B)[0], 'Léon', .6)] };
      if (!j.autre() && !Hs.perdu && Math.hypot(j.c.x - H.POSTE[0], j.c.z - H.POSTE[1]) > 3) return { t:'Couvre Marcel', s:Hs.pret ? 'Rejoins-le au sentier, puis siffle le décrochage.' : 'Les derniers montent encore. Rejoins-le au sentier.', urgent:1, l:[lieu(...H.POSTE, 'Marcel', 1.2)] };
      if (Hs.pret) return { t:'Siffle le décrochage', s:'Un long coup de sifflet (T) : ceux du sentier décrochent, et on part.', urgent:1 };
      if (!Hs.perdu) return { t:'Attends les derniers', s:j.autre() ? 'Ils ne sont pas encore en haut. Gardez le sentier.' : 'Ils ne sont pas encore en haut. Tiens le sentier avec Marcel.' };
      return { t:'Pars', s:'Par le haut, tout de suite.', urgent:1, l:[lieu(...H.SORTIE, 'Par ici', 1)] }; }
    return G.ph === 'convoi' ? undefined : null; // le convoi garde son propre guide
  }
  lignes() {
    const G = this.G, Hs = G.h, l = []; if (!Hs) return null;
    if (G.ph === 'cuisine') { const c = Hs.cu[this.moi]; if (c) l.push([`La musette : ${c.m.map(k => H.MUSETTE[k].toLowerCase()).join(', ') || 'vide'}`, c.m.length >= 3]); }
    if (G.ph === 'fin7') l.push([`L’avance : environ ${Math.round(Hs.av / 60)} min au départ`, false], ['Les papiers brûlés', !!Hs.papiers], [`Camarades partis : ${Hs.partis.filter(c => c.ok).length} sur ${H.CAMARADES.length}`, false]);
    if (G.c.rep) l.push([`Repérés : ${G.c.rep} fois`, false]);
    for (const c of Hs.causes) l.push(['— ' + c, false]);
    return l;
  }
  // ---------- les hommes du camp
  vis() {
    const j = this.j, G = this.G, Hs = G.h; if (!Hs) return;
    if (G.ph === 'cuisine') { for (const h of Object.values(j.hommes.h)) if (!h.joueur) h.g.visible = false; const a = j.autre(); if (a) j.C[j.lui].h.g.visible = !!this.ail; return; }
    if (G.ph === 'fin7') { const B = G.o.find(o => o.k === 'B'), R = this.releve(B); for (const c of Hs.partis) if (c.ok && !R.includes(NOMS[c.n])) j.C[NOMS[c.n]].h.g.visible = false; if (B?.e === 'parti' && B.va != null && !j.C.Boby.h.joueur) j.C.Boby.h.g.visible = false; }
  }
  // ---------- porter à deux
  /** Ce que je porte avec quelqu'un, ou que je tiens en attendant. */
  charge2(id = this.moi) { return this.G.o.find(o => (o.gros || o.k === 'T') && (o.e === 'attend' && o.p === id || o.e === 'deux' && (o.p === id || o.p2 === id))) || null; }
  /** Seul à un bout, on ne va nulle part ; à deux on avance, moins vite qu'à vide. */
  get lourd() { if (this.jr.cv.pousse) return 0; /* c'est le traîneau qui mène */ const o = this.charge2(); return !o ? 1 : this.lv.tient(o) ? 0 : o.e === 'attend' ? .42 : o.k === 'c' ? 1 : .92; }
  /** Les bouts du brancard où l'on peut se mettre : seul, celui de la tête ; à deux joueurs, n'importe lequel, puis celui qui reste. */
  libres(B) { const l = L.bouts(B), A = B.e === 'attend' && this.porteur(B.p); if (!A) return this.j.autre() ? l.sort((a, b) => Math.hypot(a[0] - this.j.c.x, a[1] - this.j.c.z) - Math.hypot(b[0] - this.j.c.x, b[1] - this.j.c.z)) : [l[0]]; return [l.sort((a, b) => Math.hypot(b[0] - A.x, b[1] - A.z) - Math.hypot(a[0] - A.x, a[1] - A.z))[0]]; }
  /** Une arme qu'on manie ou qu'on apprend, sauf au sentier et au convoi où l'on vise : de quel côté se mettre pour voir la main qui travaille (1 : à droite, -1 : à gauche, 0 : rien). */
  lecon() { const G = this.G, Hs = G.h, c = this.j.c; if (!Hs || c.v > .3 || this.j.va || c.geste || G.ph === 'convoi' || this.se.poste() === 'sentier') return 0; if (c.man) return /culasse|ouvre|ecouvillon/.test(c.man.g) ? 1 : -1; const a = G.o.find(o => o.p === this.moi && (o.k === 'L' || o.k === 'S')); return !a ? 0 : a.k === 'S' ? Hs.sten < 3 ? -1 : 0 : G.j === 1 && (Hs.lebel < 4 || (Hs.net ?? 9) < 2) ? 1 : 0; }
  /** Où garnir un chargeur : sous la toile, au pied du lit où sont les cartouches ; à deux, le second se met à côté des containers. Rend la place et ce qu'on regarde. */
  garnir() { const j = this.j, A = j.autre() && j.C[j.lui], q = A && (A.ira || [A.x, A.z]), d = ([p]) => Math.hypot(p[0] - j.c.x, p[1] - j.c.z); return [[H.AU_LIT, H.STEN], [L.abri(.75, .75), L.abri(.75, 1.9)]].filter(([p], i) => A ? Math.hypot(p[0] - q[0], p[1] - q[1]) > .6 : !i).sort((a, b) => d(a) - d(b))[0]; }
  /** Le plus proche de moi parmi ces endroits [x, z, i], sauf celui où l'ami est déjà s'il en reste un autre. On garde le même tant qu'aucun n'est nettement plus près : le repère ne saute pas. */
  proche(l, cle) { const j = this.j, c = j.c, A = j.autre() && j.C[j.lui], k = q => Math.hypot(q[0] - c.x, q[1] - c.z) + (A && Math.hypot(q[0] - A.x, q[1] - A.z) < 1.6 ? 20 : 0) - (this.vis?.[cle] === q[2] ? .8 : 0), r = [...l].sort((a, b) => k(a) - k(b))[0]; (this.vis ||= {})[cle] = r[2]; return r; }
  /** Comment la caméra se place quand les mains sont prises. */
  cadre() { const j = this.j; if (this.jr.cv.souffle) return 'souffle'; if (this.jr.cv.tient) return 'manette'; if (this.jr.cv.pousse && this.jr.cv.tr?.on) return 'pousse'; const o = this.charge2(); if (o && this.lv.tient(o)) return 'leve'; if (o?.k === 'B') return 'blesse'; if (!o && this.lecon()) return 'arme'; const q = o?.k === 'c' && o.e === 'deux' && this.porteur(o.p === this.moi ? o.p2 : o.p); return q ? (q.x - j.c.x) * Math.cos(j.cy) - (q.z - j.c.z) * Math.sin(j.cy) > 0 ? 'caisseG' : 'caisseD' : null; }
  /** Les deux porteurs restent à la longueur de la charge : celui qui a pris l'autre bout suit comme une remorque. */
  attelage(dt) {
    const j = this.j, G = this.G; this.lv.pas(dt); this.tetes ||= {}; this.suite ||= {}; for (const t of [this.tetes, this.suite]) for (const id in t) if (!G.o.some(o => o.id == id && o.e === 'deux')) delete t[id]; for (const o of G.o) { if (o.e !== 'deux' || !(o.gros || o.k === 'T') || this.lv.tient(o)) continue; const A = this.porteur(o.p), B = this.porteur(o.p2), D = o.k === 'T' ? 2 * L.PRISE : L.ECART[o.k], P = this.suite[o.id]?.p === o.p ? this.suite[o.id] : this.suite[o.id] = { p:o.p }; /* ses derniers pas */ if (!A || !B) continue; if (o.k === 'c') { this.cote(o, A, B, dt); continue; }
      if (o.k !== 'T' && this.devant(o, A, B, dt)) continue;
      const suit = B === j.c || !B.h.joueur ? B : null; if (suit) { const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1, pnj = !B.h.joueur; if (pnj && d > 3.2) { B.presse = true; j.marche(B, [A.x + dx / d * D, A.z + dz / d * D], dt); continue; } const [x, z] = L.remorque(j.obs, P, A, B, dt, D, pnj ? o.k === 'B' ? 16 : 9 : 5, o.k === 'C' ? (x, z) => this.lv.contourne(o.id, A, x, z) : null); if (pnj) { const v = Math.hypot(x - B.x, z - B.z) / Math.max(dt, .001); B.geste = null; B.v += (Math.min(1.8, v) - B.v) * (1 - Math.exp(-dt * 8)); B.tourne(Math.atan2(A.x - x, A.z - z), dt, 7); } B.x = x; B.z = z; }
      else if (A === j.c) { const dx = A.x - B.x, dz = A.z - B.z, d = Math.hypot(dx, dz) || 1; if (d > D + .45) { const m = Math.min(1.6 * dt, (d - D - .45) * (1 - Math.exp(-dt * 6))); [A.x, A.z] = L.pousse(j.obs, A.x - dx / d * m, A.z - dz / d * m, .2); } } }
  }
  /** Un brancard, un container : si l'autre est du côté où va le premier, il ouvre la marche et la charge suit le cap du premier, sans tourner d'un coup. Faux : il est derrière, il suit. */
  devant(o, A, B, dt) {
    const j = this.j, tour = a => Math.atan2(Math.sin(a), Math.cos(a)), dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz), w = tour((A === j.c && j.bouge ? j.pas_ ?? A.ry /* partie rouverte, brancard en main : il n'a pas encore fait un pas */ : A.ry) - a), P = this.tetes[o.id] ||= { m:Math.abs(tour(B.ry - a)) < 1.6, d }; // il l'ouvre s'il a la charge dans le dos
    if (A.v > .25) P.m = Math.abs(w) < 1.35 ? true : Math.abs(w) > 2.1 ? false : P.m; if (!P.m) { P.d = d; return false; } if (B !== j.c && B.h.joueur) return true; // sur sa machine, il se place lui-même
    const m = .8 * dt /* plus vite, celui de devant devrait courir de côté */, b = a + Math.max(-m, Math.min(m, w)), e = P.d += (L.ECART[o.k] - P.d) * (1 - Math.exp(-dt * 8)) /* l'écart voulu, pas celui qu'on mesure : sinon il se resserre en marchant */, X = A.x + Math.sin(b) * e, Z = A.z + Math.cos(b) * e, [x, z] = L.pousse(j.obs, ...(o.k === 'C' ? this.lv.contourne(o.id, A, X, Z) : [X, Z]), .2), v = Math.hypot(x - B.x, z - B.z) / Math.max(dt, .001);
    if (!B.h.joueur) { if (B.geste !== 'prend') B.geste = null; B.v += (Math.min(2.2, v) - B.v) * (1 - Math.exp(-dt * 8)); } B.tourne(b, dt, 5); B.x = x; B.z = z; return true;
  }
  /** Une caisse à cordes se porte côte à côte, une poignée chacun : le second reste à la hauteur du premier, du côté où il est venu. */
  cote(o, A, B, dt) {
    const j = this.j, D = L.CORDES, pnj = !B.h.joueur, dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1;
    if (B !== j.c && !pnj) { if (A === j.c && d > D + .5) { const m = Math.min(1.6 * dt, (d - D - .5) * (1 - Math.exp(-dt * 6))); [A.x, A.z] = L.pousse(j.obs, A.x + dx / d * m, A.z + dz / d * m, .2); } return; } /* l'autre le retient, sans le traîner ni le tirer dans un rocher */
    const [x, z] = L.cotea(j.obs, this.suite[o.id], A, B, dt, pnj ? 8 : 6);
    if (pnj) { const v = Math.hypot(x - B.x, z - B.z) / Math.max(dt, .001); B.geste = null; B.v += (Math.min(1.9, v) - B.v) * (1 - Math.exp(-dt * 8)); B.tourne(A.ry, dt, 6); } B.x = x; B.z = z;
  }
  porteur(id) { const j = this.j; return id === this.moi ? j.c : id && id === j.autre()?.id ? j.C[j.lui] : j.C[id] || j.C[NOMS[id]] || null; }
  /** Le paquet d'armes qu'un camarade emporte ; et celui qu'un joueur est en train de ramasser. */
  paquets(q) { return this.G.ph === 'fin7' ? this.G.o.filter(o => o.k === 'A' && NOMS[o.p] === q.h.nom) : this.G.j === 1 && q.h.nom === 'Susz' ? this.G.o.filter(o => (o.k === 'b' || o.k === 'd') && o.p === 'Paulo') : []; }
  ballot(q) { const R = this.lv.repere(q); if (R) return R; const cv = this.G.ph === 'convoi'; if (!cv && this.G.ph !== 'fin7') return null;
    if (q.geste === 'saisit') { const P = this.G.o.find(o => o.k === 'P'), v = P && this.jr.v[P.id]; if (v) v.userData.prise = [.13, .02]; return v || null; }
    { const B = !cv && this.G.o.find(o => o.k === 'B' && (o.e === 'sol' || o.e === 'attend' || o.e === 'deux')), v = B && this.jr.v[B.id + 'g']; if (v) { const u = V(1, 0, 0).applyQuaternion(v.quaternion), s = (q.x - v.position.x) * u.x + (q.z - v.position.z) * u.z > 0 ? 1 : -1, P = v.position.clone().addScaledVector(u, s * POIGNEE); if (Math.hypot(P.x - q.x, P.z - q.z) < .55) { const m = q.manche ||= new THREE.Object3D(); m.position.copy(P); m.position.y += .02; m.quaternion.copy(v.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2)); m.userData.prise = [.27, 0]; m.userData.k = m.userData.tenu = null; return m; } } } /* les deux poignées du brancard */ const o = this.G.o.filter(o => (cv ? o.k === 'c' && !o.gros : o.k === 'A') && (o.e === 'sol' || o.e === 'camion' || q === this.j.c && o.p === this.moi)).map(o => [Math.hypot(o.x - q.x, o.z - q.z), o]).sort((a, b) => a[0] - b[0])[0]; return o && o[0] < 1.3 ? this.jr.v[o[1].id] || null : null; }
  /** Le joueur va au bout libre d'une lourde charge, se baisse et la prend ; pour le tronc, il passe devant. Ce qu'il a dans les bras, il le pose d'abord. */
  prends(o) {
    const j = this.j, A = o.e === 'attend' && this.porteur(o.p), lui = j.autre() && j.C[j.lui], ira = lui && (lui.ira || [lui.x, lui.z]) /* où il est, ou la place qu'il a choisie */, vient = lui && Math.hypot(ira[0] - o.x, ira[1] - o.z) < 2.8, l = L.postes(o), moi = l[this.ordre()], d = p => { const [x, z] = L.pousse(j.obs, p[0], p[1], .2); return Math.hypot(p[0] - j.c.x, p[1] - j.c.z) + 6 * Math.hypot(x - p[0], z - p[1]) - (vient ? Math.hypot(p[0] - ira[0], p[1] - ira[1]) + (p === moi ? .3 : 0) : 0); } /* un bout contre une pierre ou une épave ne se prend pas ; si l'autre joueur est là aussi, chacun va au bout qui fait marcher le moins à eux deux */, [X, Z, a] = A ? L.enFace(o, [A.x, A.z]) : o.k === 'T' && !vient ? l[0] : [...l].sort((p, q) => d(p) - d(q))[0], [x, z] = L.pousse(j.obs, X, Z, .2);
    if (this.G.o.some(q => q.p === this.moi && q.e === 'main')) j.envoie({ a:'lache' }); j.fais('prend', [x, z], 0, { a:'saisir', id:o.id }, null, [x + Math.sin(a), z + Math.cos(a)], .9); j.parCote(o, [x, z, a]);
  }
  /** Un container : celui qui prend l'autre bout, en face de q, ouvre-t-il la marche ? Oui si la cache est de son côté. */
  ouvre(o, q) { const p = L.enFace(o, q), D = (x, z) => Math.hypot(x - H.CACHE[0], z - H.CACHE[1]); return D(p[0], p[1]) < D(q[0], q[1]); }
  /** L'homme du camp qui vient au bout libre d'une charge, se baisse et la prend ; vrai s'il s'en occupe. va : comment il marche, si ce n'est pas au camp. */
  vient(c, dt, va) {
    const j = this.j, o = !j.autre() && this.G.o.find(o => (o.gros || o.k === 'T') && (o.e === 'attend' || o.e === 'deux' && j.C[o.p2] === c) && j.C[H.aide(this.G, o)] === c); if (!o) return c.mene || false;
    if (c.geste === 'prend') { c.v = 0; if ((c.f += dt / 1.4) >= 1) { c.geste = null; c.f = 0; } return true; } // on lève pendant qu'il se redresse
    if (o.e === 'deux') return true; // levee.js, puis l'attelage, le mènent
    const A = this.porteur(o.p); if (!A) return false; let [x, z, a] = o.k === 'B' ? this.libres(o)[0] : L.enFace(o, [A.x, A.z]); if (o.k === 'B' || o.k === 'C' && this.ouvre(o, [A.x, A.z])) a = Math.atan2(o.x - A.x, o.z - A.z); // le dos à la charge, celui qui ouvre la marche
    [x, z] = L.tour(o, c.x, c.z, [x, z])[0]; // il contourne la charge, ou le blessé, il ne l'enjambe pas
    if (Math.hypot(x - c.x, z - c.z) > .16) { c.presse = true; const p = [+x.toFixed(2), +z.toFixed(2)]; if (va) va(c, p, dt, a); else j.marche(c, p, dt, a); return true; }
    c.v = 0; c.x += (x - c.x) * Math.min(1, dt * 6); c.z += (z - c.z) * Math.min(1, dt * 6); if (c.tourne(a, dt, 7) < .25) { c.geste = 'prend'; c.f = 0; c.pour = o.id; } return true;
  }
  /** Le bout d'un container ou du blessé que cet homme a en main, dans le monde ; null s'il n'en porte pas. */
  bout(q, id) { const B = this.jr.cv.barre(q) || this.lv.prise(q) || this.j.rec.tient(q, id) || this.miche(q) || this.ve.bout(q); if (B) return B; const o = this.charge2(id) || this.lv.depose(q), v = o && o.k !== 'T' && this.jr.v[o.id + 'g']; if (!v || q.geste === 'prend' && o.k === 'B') return null; const u = V(1, 0, 0).applyQuaternion(v.quaternion), s = (q.x - v.position.x) * u.x + (q.z - v.position.z) * u.z > 0 ? 1 : -1; if (o.k === 'c') { if (o.e !== 'deux') return null; const P = v.position.clone().addScaledVector(u, s * .545); P.y += .125; P.une = true; return P; } if (o.k === 'B') { const P = v.position.clone().addScaledVector(u, s * POIGNEE); P.bras = true; return P; } return v.position.clone().addScaledVector(u, s * .84); }
  pnj(dt) {
    const j = this.j, G = this.G, C = j.C, Hs = G.h; if (!C.Marcel.h.joueur) C.Marcel.garnit = false; if (!Hs) return false; if (G.ph === 'cuisine') return true;
    if (G.ph === 'matin') { this.arr?.pnj(dt); return true; }
    if (G.j === 1 && G.ph === 'travail' && this.alerte(dt)) return true;
    if (G.j === 1 && G.ph === 'travail' && !C.Marcel.h.joueur) { // Marcel : près du feu, puis, si le joueur est seul, près de la bille quand le sapin est à terre ; à deux, c'est l'ami qui prend l'autre bout
      const M = C.Marcel, T = G.o.find(o => o.k === 'T'); if (!this.vient(M, dt)) { const seul = !j.autre(); M.presse = !!T && seul; const S = L.SAPIN; if (seul && (T || G.r?.a.e === 'tombe')) j.marche(M, [2.0, 9.6], dt, Math.atan2(S.bille[0] - 2.0, S.bille[1] - 9.6)); else j.marche(M, [4.55, -.15], dt, Math.atan2(L.FEU.x - 4.55, L.FEU.z + .15)); } }
    if (G.ph === 'fin7') { this.veille(dt); const B = G.o.find(o => o.k === 'B'), R = this.releve(B); for (const n of H.CAMARADES) { const c = C[NOMS[n]], p = Hs.partis.find(q => q.n === n); if (Hs.postes[n] === 'couvre') this.couvre(n, c, dt); else if (R.includes(NOMS[n])) this.prend(c, B, R.indexOf(NOMS[n]), dt); else if (p) { c.genou = c.garnit = false; c.presse = Math.hypot(c.x - H.SORTIE[0], c.z - H.SORTIE[1]) > 9 && !this.paquets(c).length; j.marche(c, c.z > H.SORTIE[1] + 1 ? H.SORTIE : H.LOIN, dt); this.contourne(c, B, dt); } else this.occupe(n, c, dt); } { const M = C.Marcel, r = Hs.postes.Marcel; if (r === 'couvre') this.couvre('Marcel', M, dt); else if (!M.h.joueur) { M.presse = r === 'sentier' || r === 'remplit' || Hs.perdu; j.marche(M, Hs.perdu ? M.z > H.SORTIE[1] + 1 ? H.SORTIE : H.LOIN : r === 'sentier' ? Sentier.MARCEL : Sentier.REMPLIT, dt, r === 'sentier' ? Sentier.RY : Sentier.RY + 2.2); M.garnit = r === 'remplit' && !Hs.perdu && Math.hypot(M.x - Sentier.REMPLIT[0], M.z - Sentier.REMPLIT[1]) < .3; } } return true; }
    if (G.ph === 'retour' && this.alerte(dt)) return true;
    if (G.ph === 'para' || G.ph === 'retour') { this.leon.pnj(dt); return G.ph === 'para'; }
    return false;
  }
  /** Celui qui part par le même chemin que le brancard passe à côté : il s'en écarte, du côté où il est déjà. */
  contourne(c, B, dt) {
    const a = B?.e === 'deux' && this.porteur(B.p), b = a && this.porteur(B.p2); if (!b || a === c || b === c) return; const dx = b.x - a.x, dz = b.z - a.z, t = cl(((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1)); let X = c.x - a.x - dx * t, Z = c.z - a.z - dz * t, d = Math.hypot(X, Z); if (d > 1) return;
    if (d < .05) { X = -dz; Z = dx; d = Math.hypot(X, Z) || 1; } const m = Math.min(1 - Math.min(d, 1), 1.7 * dt) / d; [c.x, c.z] = L.pousse(this.j.obs, c.x + X * m, c.z + Z * m, .2);
  }
  /** Ceux qui viennent prendre le brancard en haut du chemin, dès qu'il approche, puis tant qu'ils le portent. */
  releve(B) { return !B || B.e === 'parti' ? [] : B.va ? [B.p, B.p2].filter(k => k !== 'Boby') : B.eux || []; }
  /** L'un d'eux : il redescend, se met à côté de celui dont il prend le bout, puis il remonte avec. Celui qui tient l'autre bout suit (attelage). */
  prend(c, B, i, dt) {
    const j = this.j; c.genou = c.garnit = false; if (!c.redescend) { c.redescend = 1; c.geste = null; if (!c.h.g.visible) c.poser(H.LOIN[0] + i * .9, H.LOIN[1] + 1, 0); } // il était déjà loin : il revient
    if (B.ici && !B.va) { const [x, z] = L.bouts(B)[i]; c.presse = Math.hypot(x - c.x, z - c.z) > 2.2; j.marche(c, [x, z], dt, Math.atan2(B.x - x, B.z - z)); return; } // posé là : il va à son bout
    if (B.va) { c.presse = false; if (B.p === c.h.nom && !this.lv.tient(B)) j.marche(c, c.z > H.LOIN[1] + 1.2 ? H.LOIN : H.FUITE, dt); return; } // le même chemin que les autres, puis plus haut
    const S = H.SORTIE, q = this.porteur(i ? B.p2 : B.p) || j.c, la = [S[0] + .95, S[1] + 1.0 + i * 2.7], D = Math.hypot(q.x - c.x, q.z - c.z), cote = s => [q.x + Math.cos(q.ry) * .85 * s, q.z - Math.sin(q.ry) * .85 * s], g = cote(-1); // il attend au bord du chemin, là où l'on arrive ; quand le brancard est à sa hauteur, il vient et marche à côté
    const but = B.e !== 'deux' || D > (Math.hypot(B.x - S[0], B.z - S[1]) < 3.2 ? 9 : 1.9) ? la : (L.libre(j.obs, ...g, .3) ? g : cote(1)).map(v => Math.round(v * 3) / 3), d = Math.hypot(but[0] - c.x, but[1] - c.z); c.presse = d > (D > 1.9 ? 2.2 : .6); j.marche(c, but, dt, D > 1.9 ? Math.atan2(q.x - c.x, q.z - c.z) : q.ry);
  }
  /** Le petit veille Léon, un genou en terre à côté du brancard ; quand on l'emporte, il prend l'autre bout. */
  veille(dt) {
    const j = this.j, E = j.C.Boby, P = [-2.72, -.30], B = this.G.o.find(o => o.k === 'B'), la = B && B.e === 'sol' && Math.hypot(B.x - L.BRANCARD.x, B.z - L.BRANCARD.z) < .3; if (E.h.joueur) return;
    if (this.vient(E, dt)) E.genou = false; else if (j.seLeve(E, dt)) return; else if (this.G.h.fuite) { E.genou = false; E.presse = true; j.marche(E, E.z > H.SORTIE[1] + 1 ? H.SORTIE : H.LOIN, dt); } else if (la) { j.marche(E, P, dt, Math.PI / 2 + .25); E.genou = Math.hypot(E.x - P[0], E.z - P[1]) < .25; } else { E.genou = false; if (B?.e === 'parti') j.marche(E, H.LOIN, dt); }
  }
  /** Un feu éteint, Baptiste vient jeter de la neige sur les braises, une fois les joueurs partis. Vrai tant qu'il s'en occupe. */
  braises(B, dt) {
    const j = this.j, Hs = this.G.h, X = H.CLAIRIERE.feux, V = this.vuF ||= [0, 0, 0, 0]; /* 1 : on l'a vu brûler ; 2 : couvert de neige */ Hs.feux.forEach((f, i) => { if (f) V[i] = 1; });
    if (!this.nge) { if (Hs.etape !== 'largage') return false; const d = i => Math.hypot(X[i][0] - B.x, X[i][1] - B.z), l = [0, 1, 2, 3].filter(i => V[i] === 1 && !Hs.feux[i] && [j.c, j.C[j.lui]].every(q => !q || Math.hypot(q.x - X[i][0], q.z - X[i][1]) > 1.5)).sort((a, b) => d(a) - d(b)); if (!l.length) return false; const i = l[0], k = .95 / (d(i) || 1); this.nge = { i, a:[X[i][0] + (B.x - X[i][0]) * k, X[i][1] + (B.z - X[i][1]) * k], k:0 }; }
    const n = this.nge, f = X[n.i]; if (Hs.feux[n.i]) { this.nge = B.geste = null; return true; } if (!n.k && !j.marche(B, n.a, dt, Math.atan2(f[0] - n.a[0], f[1] - n.a[1]))) return true;
    n.k = Math.min(1, n.k + dt / 1.9); B.v = 0; B.sur = [f[0], f[1], .15]; B.geste = 'range'; B.f = n.k; if (n.k >= 1) { V[n.i] = 2; this.nge = B.geste = null; } return true;
  }
  /** La nuit du parachutage : Marcel attend ou porte avec le joueur ; Baptiste reste près des feux, et vient sous l'abri montrer la première Sten. */
  nuit(dt) {
    const j = this.j, C = j.C, G = this.G, Hs = G.h, M = C.Marcel, tout = G.o.filter(o => o.k === 'C' && o.e === 'cache').length >= 3, g = tout && !j.autre() && Hs.sten >= 3 && (Hs.remplis || 0) < 2, q = g ? L.abri(.75, .75) : tout ? LISIERE : ATTEND_NUIT;
    if (!this.vient(M, dt)) { M.presse = false; j.marche(M, q, dt, g ? -.10 : tout ? 1.9 : 0); M.garnit = g && Math.hypot(M.x - q[0], M.z - q[1]) < .35; } /* tout est rentré : sous l'abri, à côté des containers, il s'est mis aux cartouches */
    const B = C.Robert, st = Hs.sten >= 1 && Hs.sten < 3; this.tSt = st ? 9 : Math.max(0, (this.tSt || 0) - dt); /* le temps de finir ses deux phrases */
    if (this.tSt > 0) { const m = G.o.some(o => o.k === 'C' && o.e === 'deux') ? ECART : MONTRE; /* un container arrive : il se met dehors et laisse le passage */ B.presse = Math.hypot(m[0] - B.x, m[1] - B.z) > 2.2; j.marche(B, m, dt, Math.atan2(H.AU_LIT[0] - m[0], H.AU_LIT[1] - m[1])); } else { B.presse = false; if (!this.braises(B, dt)) j.marche(B, [2.4, 8.6], dt, 0); }
  }
  /** Au coup de sifflet, chacun lâche ce qu'il fait et court sous le toit ; Baptiste étouffe d'abord le feu. L'avion passé, on se retrouve autour du fusil, puis chacun reprend sa place. En novembre, le feu est aux joueurs : Baptiste court comme les autres. Vrai tant que l'avion est là. */
  alerte(dt) {
    const j = this.j, C = j.C, A = this.G.av, Hs = this.G.h, aube = this.G.ph === 'aube', nov = this.G.ph === 'retour' || aube, T = nov ? COURT2 : COURT;
    if (A) {
      if (!this.av) { this.av = 1; j.quitte(); } j.tenues = {};
      for (const n in T) {
        const c = C[n]; if (c.h.joueur || !c.h.g.visible || n === 'Marcel' && this.vient(c, dt)) continue; const la = A.t > T[n]; c.sorti = 1; c.garnit = false;
        if (!nov && n === 'Robert' && A.t > 6.6 && !la) { c.sur = [L.FEU.x, L.FEU.z, .25]; c.v = 0; if (c.geste !== 'range') { c.geste = 'range'; c.f = 0; } c.f = Math.min(1, c.f + dt / 1.9); continue; } // il jette de la neige sur les braises
        if (!la) { c.v = 0; if (c.geste !== 'table') c.geste = null; continue; }
        if (j.seLeve(c, dt)) continue; c.geste = null; c.presse = true; const ici = j.marche(c, L.ABRITE[n], dt, L.RY_ABRI); c.gk = (c.gk || 0) + ((ici && j.avion.visible ? .9 : 0) - (c.gk || 0)) * Math.min(1, dt * 3); c.guette = { p:j.avion.position, k:c.gk }; // de là, on le suit des yeux
      }
      return true;
    }
    if (this.av) { this.av = 0; for (const n in T) { C[n].guette = null; C[n].presse = false; } for (const n of ['Susz', 'Leon', 'Marcel', 'Inconnu']) C[n].sorti = 0; }
    if (aube) return false; // on ne se rassied pas : on part
    if (nov) { for (const n of ['Robert', 'Boby']) { const c = C[n]; if (c.sorti && !c.h.joueur && j.seRassied(c, this.jr.assis[n], dt)) c.sorti = 0; } return false; }
    for (const n in LECON) { const c = C[n], [x, z] = LECON[n]; if (!c.sorti || c.h.joueur) continue;
      if (Hs.lebel >= 1 && Hs.lebel < 4) j.marche(c, [x, z], dt, Math.atan2(H.LEBEL[0] - x, H.LEBEL[1] - z)); else if (j.seRassied(c, this.jr.assis[n], dt)) c.sorti = 0; }
    return false;
  }
  /** Le sentier perdu : à couvert dans le camp, un genou en terre, face à ceux qui montent. */
  couvre(n, c, dt) { const p = Sentier.COUVRE[n], T = Sentier.TRONC.p; c.presse = true; c.garnit = false; c.genou = this.j.marche(c, p, dt, Math.atan2(T[0] - p[0], T[1] - p[1])); }
  /** Avant de partir, personne n'attend les bras ballants. Qu'un joueur s'approche, et l'on se relève pour lui faire face. */
  occupe(n, c, dt) {
    const j = this.j, l = OCCUPE[n], [x, z, r] = l[(j.t / 11 | 0) % l.length], q = [j.c, j.autre() && j.C[j.lui]].filter(Boolean).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    c.presse = false; if (Math.hypot(q.x - c.x, q.z - c.z) < 2.3) { c.v = 0; c.genou = c.garnit = false; c.tourne(Math.atan2(q.x - c.x, q.z - c.z), dt, 5); return; }
    const ici = j.marche(c, [x, z], dt, r); c.genou = ici && n !== 'Baptiste'; c.garnit = ici && n === 'Paulo';
  }
  // ---------- chaque image
  pas(dt) {
    const j = this.j, G = this.G, Hs = G.h; if (!Hs) return;
    if (this.pe && !this.pe.hidden) { this.pt -= dt; if (this.pt < 0 || Math.hypot(j.c.x - this.po[0], j.c.z - this.po[1]) > 1.3) this.papier(null); }
    { const S = j.S, noir = G.ph === 'retour' && G.av && G.av.t > 1.4, k = S.lampeK ?? 1; S.lampeK = noir ? (k < .02 ? 0 : k * Math.exp(-dt * 11)) : k + (1 - k) * Math.min(1, dt * 2.5); } // en novembre, le premier qui quitte la table souffle la lampe
    if (G.ph === 'retour' && Hs.etape === 'ellipse' && this.ell !== Hs.t0) { this.ell = Hs.t0; j.quitte(); this.jr.noir([], () => j.regler('soir'), new Pages(j, annee(G))); this.jr.seq.t = Hs.te || 0; /* celui qui arrive en route lit la même page que l'autre */ }
    { const P = this.jr.seq; if (P?.vue?.mois && (Hs.te || 0) > P.t + .5) P.t = Hs.te; } // la page que tout le monde a lue
    if (G.ph === 'cuisine' && j.lancee) { // garder le joueur dans sa cuisine : un placement venu d'ailleurs (arrivée du second joueur, reprise) le remet dedans
      if (!this.on) this.installe();
      const O = OFS[this.maison()], c = j.c, dx = c.x - O.x, dz = c.z - O.z, mx = K.W / 2 - .3, mz = K.P / 2 - .3;
      if (Math.abs(dx) > mx + 1 || Math.abs(dz) > mz + 1) { c.poser(O.x + K.PTS.depart[0], O.z + K.PTS.depart[1], Math.PI); j.cy = c.ry; j.regler(K.HEURE || 'aube'); }
      else if (Math.abs(dx) > mx || Math.abs(dz) > mz) c.poser(O.x + Math.max(-mx, Math.min(mx, dx)), O.z + Math.max(-mz, Math.min(mz, dz)), c.ry);
      for (const o of this.caches || []) o.visible = false;
    }
    { // sorti le premier : une fois l'écran noir, on passe chez l'autre, jusqu'à ce qu'il sorte à son tour (ailleurs.js)
      if (this.ail && !j.autre() && !this.jr.seq && G.ph === 'cuisine') this.jr.noir(['Tu pars seul, par le bois.'], null, null, 'fuite'); // il a quitté la partie pendant qu'on le regardait : on part sans lui, sans repasser par sa propre cuisine
      const a = j.autre(), lui = a && Hs.cu?.[a.id], voir = G.ph === 'cuisine' && this.on && !!Hs.cu[this.moi]?.parti && !!lui && !lui.parti, S = this.jr.seq; if (voir !== !!this.ail && (!S || S.t > .85)) { if (voir) { const i = 1 - this.maison(); this.ail = new Ailleurs(this, i, OFS[i], H.CUI); } else { this.ail.fin(); this.ail = null; } }
    }
    if (this.ail) this.ail.pas(dt); else if (G.ph === 'cuisine') { const c = this.cu?.[this.maison()]; if (c) { if (Hs.glisse && !this.tractVu) { this.tractVu = 1; j.son.page?.(); j.info('Un papier a glissé sous la porte d’entrée.'); } const m = Hs.cu[this.moi]?.m || []; for (const [k, o] of Object.entries(c.obj)) o.visible = this.mu.vu(k, !m.includes(k)); this.ad?.avant(); c.mere.userData.maj?.(dt, j.t, j.c, !!Hs.cu[this.moi]?.mere, Hs.frappe && this.foyer?.porte); this.ad?.elle(); if (!this.jr.seq) this.foyer?.pas(dt, Hs.cu[this.moi], !!Hs.glisse, Hs.frappe); this.cu.forEach(p => { p.g.visible = p === c; }); if (K.HEURE) j.rd.shadowMap.needsUpdate = true; } }
    if (G.j === 1 && Hs.lebel >= 4 && !(this.tSif > 11)) { this.tSif = (this.tSif || 0) + dt; if (this.tSif > 11) j.info('T : un long coup de sifflet. Maj et T : deux courts.'); } // la touche, une fois la leçon dite
    // la Sten et le Lebel s'épaulent au clic droit
    const main = G.o.filter(o => o.p === this.moi);
    if (j.droit && !this.droitVu) { this.droitVu = 1; if (G.j === 1 && main.some(o => o.k === 'L') && Hs.lebel === 2) j.envoie({ a:'epaule' }); const outil = G.ph === 'soir' && main.some(o => o.k === 'L') && Hs.net < 2 ? Hs.net ? 'ecouvillon' : 'ouvre' : main.some(o => o.k === 'S') && Hs.sten === 1 ? 'chargeur' : ''; if (outil) { this.droitPris = 1; /* ce clic droit travaille sur l'arme : il ne la porte pas à l'épaule, il faudra le relever d'abord */ j.envoie({ a:outil }); } this.se.droit(); }
    if (!j.droit) this.droitVu = this.droitPris = 0;
    if (this.pasB) { const B = this.pasB, c = j.c, u = lis(0, .9, B.t += dt), [x, z] = L.pousse(j.obs, B.x + .06, B.z + .42); if (B.t > .9 || j.bouge || !main.some(o => o.k === 'L')) this.pasB = null; else { c.x = B.x + (x - B.x) * u; c.z = B.z + (z - B.z) * u; } } // un pas en arrière, le fusil en main : le canon ne passe pas dans la table
    { const g = j.c.geste === 'compte'; if (g && !this.vCpt) this.regardeBalles(); this.vCpt = g; }
    { const nov = G.ph === 'para' || G.ph === 'fin7' || G.ph === 'noms' || G.ph === 'retour' && Hs.etape === 'feux'; j.nov = nov; if (!(G.ph === 'retour' && Hs.etape === 'ellipse')) { const a = j.S.lessive?.(!nov), b = j.bucher(nov); if (a) L.pose(j.obs, L.LINGE, !nov); if (a || b) { j.obs.dur = null; /* la carte des chemins se refait */ if (j.rd) j.rd.shadowMap.needsUpdate = true; } } } // neuf mois ont passé : plus de linge dehors, et le bois de l'hiver est rentré
    if (this.arr) { this.arr.pas(dt); if (this.arr.vide) this.arr = null; } { const a = j.autre(), n = a && Hs.noms?.[a.id]; if (n) a.name = n; }
    this.brasiers(); this.ve.pas(dt); this.re.pas(); this.feux(dt); this.parachutes(dt); this.soldats(); this.se.pas(dt); this.ap?.pas(dt); if (this.ap?.fini > 1) this.ap = null; this.noel?.pas(dt); this.convoyeur(dt);
    for (const f of this.fx) f.pas?.(dt, j.t); this.fx = this.fx.filter(f => !f.mort);
  }
  // ---------- la clairière : le tas de bois, les quatre feux
  /** Un feu monté, on en fait le tour, lui comme eux : personne ne marche dedans. */
  brasiers() {
    const j = this.j, G = this.G, l = this.tours ||= H.CLAIRIERE.feux.map(([x, z]) => ({ ax:x, az:z, bx:x, bz:z, r:.34 })), on = i => (G.ph === 'retour' || G.ph === 'para') && G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === i);
    l.forEach((o, i) => { if (on(i) === j.obs.includes(o)) return; L.pose(j.obs, o, on(i)); j.obs.dur = null; });
  }
  feux(dt) {
    const j = this.j, S = j.S, G = this.G, Hs = G.h, vis = G.ph === 'retour' && Hs.etape === 'feux' || G.ph === 'para' || G.ph === 'fin7';
    if (!this.clair) { this.clair = new THREE.Group(); this.clair.name = 'clairiere'; S.sc.add(this.clair); const t = this.tasB = S.tasBois?.() || tas(S); t.position.set(H.CLAIRIERE.tas[0], j.haut(...H.CLAIRIERE.tas), H.CLAIRIERE.tas[1]); this.clair.add(t); this.morts = []; this.ronds = H.CLAIRIERE.feux.map(([x, z], i) => { const r = S.rond?.(i) || rond(S); r.position.set(x, j.haut(x, z), z); this.clair.add(r); return r; }); this.flammes = this.ronds.map(() => null); }
    this.clair.visible = vis; const reste = G.ph === 'retour' ? Hs.tas || 0 : 0; if (this.tasB.userData.n) this.tasB.userData.n(reste); else this.tasB.children.forEach((b, i) => { b.visible = i < 3 * reste; }); // trois rondins par feu à monter
    if (vis) this.ronds.forEach((r, i) => r.userData.etat?.(G.ph !== 'retour' || G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === i)));
    H.CLAIRIERE.feux.forEach(([x, z], i) => { const on = G.ph === 'para' && Hs.feux[i]; { const m = this.mort(i); if (m && !this.morts[i] && S.feuMort) { const r = this.morts[i] = S.feuMort(i); r.position.set(x, j.haut(x, z), z); if (S.etoile) r.rotation.y = S.etoile(x, z); S.epouse?.(r); this.clair.add(r); } if (this.morts[i]) this.morts[i].visible = m; } if (on && !this.flammes[i]) { this.flammes[i] = CD.feu(S, [x, j.haut(x, z) + .1, z], .35); } if (!on && this.flammes[i]) { this.flammes[i].fin?.(); this.flammes[i] = null; } this.flammes[i]?.pas?.(dt, j.t); });
  }
  /** Un des quatre feux, brûlé puis éteint. */
  mort(i) { const G = this.G; return !!G.h.brules?.[i] && (G.ph === 'fin7' || G.ph === 'para' && !G.h.feux[i]); }
  // ---------- l'avion allié, les parachutes, les containers qui tombent
  parachutes(dt) {
    const j = this.j, S = j.S, G = this.G, Hs = G.h; if (G.ph !== 'para') { if (this.voiles) for (const v of Object.values(this.voiles)) v.visible = false; if (G.ph === 'fin7') Hs.soie?.forEach((s, i) => { if (s.roule) this.paquet(i); }); /* une partie rouverte à la fin */ return; }
    this.voiles ||= {}; for (const o of G.o) if (o.k === 'C') { let v = this.voiles[o.id]; if (!v) { v = this.voiles[o.id] = S.voile?.(o.id - 900) || voile(S); S.sc.add(v); } const tombe = o.e === 'tombe', E = Hs.soie[o.id - 900], [ex, ez] = ETALE[o.id - 900] || [0, 0]; if (tombe && !o.to) v.userData.vole = true; v.visible = tombe || !!E && !!S.affale?.(v, dt, E.x + ex, E.z + ez, j.cam.position); if (tombe) { if (!j.net.isHost) o.tt = Math.max(.03, o.tt - dt); /* l'hôte compte la chute ; chez l'autre, on la suit */ this.leon.voile(o, v); } }
    this.soieV ||= Hs.soie.map(() => null); Hs.soie.forEach((s, i) => { let m = this.soieV[i]; if (!m) { m = this.soieV[i] = S.soie?.(i) || forme(S, new THREE.PlaneGeometry(2.4, 1.6, 4, 3).rotateX(-Math.PI / 2), 'linge', { ombre:false }); const [ox, oz] = S.soie && ETALE[i] || [0, 0]; m.position.set(s.x + ox, 0, s.z + oz); m.position.y = j.haut(m.position.x, m.position.z) + .04; m.rotation.y = i; S.sc.add(m); S.epouse?.(m); } const u = m.userData, R = s.roule ? u.r = Math.min(1, (u.r || 0) + dt / (u.drape ? 1.3 : .9)) : 0; m.visible = R < 1 && !G.o.some(o => o.e === 'tombe' && o.id === 900 + i) && !this.voiles[900 + i]?.visible;
      if (!s.roule) { if (m.visible && u.drape && (u.tp ?? 0) < 1) { u.tp = Math.min(1, (u.tp || 0) + dt / 1.5); const e = (1 - u.tp) ** 3; m.scale.set(1 - .12 * e, 1 + 1.1 * e, 1 - .12 * e); } return; } u.p0 ||= m.position.clone(); const X = s.x + (u.p0.x - s.x) * .5, Z = s.z + (u.p0.z - s.z) * .5, fin = V(X, j.haut(X, Z) + .04, Z); if (S.ramasse && u.drape) S.ramasse(m, R, u.p0, fin); else { const k = R * R * (3 - 2 * R); m.scale.set(1 - .78 * k, 1 + 1.2 * k, 1 - .88 * k); m.position.lerpVectors(u.p0, fin, k); } // elle se ramasse vers celui qui la roule
      if (R >= 1) this.paquet(i); });
  }
  /** Une soie roulée, ficelée, cachée sous une branche de sapin. */
  paquet(i) {
    const j = this.j, S = j.S, s = this.G.h.soie[i], [ox, oz] = S.soie && ETALE[i] || [0, 0], P = this.paquets_ ||= []; if (P[i] || !S.rouleau) return;
    const p = P[i] = S.rouleau(), X = s.x + ox / 2, Z = s.z + oz / 2; p.position.set(X, j.haut(X, Z) - .02, Z); p.rotation.y = i * 1.3 + .5; S.sc.add(p);
  }
  /** Le pain de la maison : la miche posée sur la table, ce qui en reste une fois partagée, et une tranche en travers de chaque gamelle pleine. Fait sur le noir de l'arrivée au camp, dessiné une fois tout petit, pour que rien ne se prépare au moment du partage. */
  mie() { return this.mi ||= [K.objet(this.j.S, 'pain'), K.objet(this.j.S, 'entame'), ...[0, 1, 2, 3].map(() => K.objet(this.j.S, 'tranche'))].map(o => { o.traverse(m => { m.frustumCulled = false; }); return o; }); }
  /** Celui qui partage son pain le sort de la musette, à deux mains, se penche par-dessus le banc et le pousse sur la table. Où est la miche ; null pour tout autre geste. */
  miche(q) {
    if (this.G.ph !== 'soir' || this.G.h.pain !== 0 || q.geste !== 'rend' || Math.hypot(Math.abs(q.x) - MICHE, q.z - H.PAIN[1]) > .35) return null;
    const [x, z] = H.PAIN, P = q.avant().add(q.dir(0, -.06, .02)), T = V(q.x + (x - q.x) * .58, this.j.haut(x, z) + .86, q.z + (z - q.z) * .58); P.add(q.dir(.17, -.24, -.10).multiplyScalar(1 - lis(.06, .26, q.f))).lerp(T, lis(.24, .47, q.f)); P.miche = true; return P;
  }
  quignons(dt) {
    { const q = Object.values(this.j.C).find(c => c.h.g.visible && c.f > .08 && this.miche(c)), o = q && this.mie()[0]; if (o) { if (!o.parent) this.j.S.sc.add(o); o.visible = true; o.position.copy(paume(q.h, 'L')).add(paume(q.h, 'R')).multiplyScalar(.5).add(v3.set(0, -.03, 0)); o.rotation.set(0, q.ry, 0); this.tMain = this.j.t; } }
    const j = this.j, Hs = this.G.h, on = this.G.ph === 'soir' && Hs.pain === 1; if (!on && !this.tMi) return; if (!on) this.coupe = this.mange = null; this.tMi = on ? (this.tMi || 0) + dt : 0; const [M, R_, ...T] = this.mie();
    // Baptiste coupe pendant qu'on a le dos tourné : rien ne change sous les yeux de personne, sauf si l'on reste planté devant
    const vu = p => { v1.copy(p).project(j.cam); return v1.z < 1 && Math.abs(v1.x) < 1.05 && Math.abs(v1.y) < 1.1 && v2.copy(p).distanceTo(j.cam.position) < 7; };
    if (on && !this.coupe && (this.tMi > 1.6 && !vu(M.position) || this.tMi > 16)) this.coupe = { t:0 }; if (this.coupe) this.coupe.t += dt;
    if (!R_.parent) j.S.sc.add(R_); R_.visible = !!this.coupe; if (this.coupe) { R_.position.copy(M.position); R_.quaternion.copy(M.quaternion); M.visible = false; }
    // une tranche par gamelle pleine, celles des hommes assis (1 et 3), puis celles des joueurs (4 et 5) ; elle a disparu quand on passe au fusil
    [1, 3, 4, 5].forEach((g, i) => { const o = T[i], b = j.S.gamelles?.[g]; if (!o || !b) return; if (!o.parent) j.S.sc.add(o); const m = this.mange ||= [0, 0, 0, 0], la = !!this.coupe && !m[i] && b.g.visible; if (la && this.coupe.t > 55 + i * 9 && (Hs.nl || !vu(b.g.position)) || la && Hs.v?.a) m[i] = 1; o.visible = la && !m[i]; if (!o.visible) return;
      const a = [2.2, 2.2, 2.5, 2.5][i]; q1.setFromAxisAngle(v3.set(0, 1, 0), a); v1.set(.056, .084, 0).applyQuaternion(q1).applyQuaternion(b.g.quaternion); o.position.copy(b.g.position).add(v1); o.quaternion.copy(b.g.quaternion).multiply(q1).multiply(COUCHEE); });
  }
  // ---------- les soldats : des silhouettes entre les arbres, qui montent le sentier (sentier_vue.js)
  soldats() { const S = this.j.S, on = this.G.ph === 'fin7'; if (!this.sol) this.sol = [0, 1, 2, 3].map(i => { const s = S.soldat?.(i) || soldat(S); S.sc.add(s); return s; }); for (const s of this.sol) s.visible = on; }
  /** On les compte de près : de l'autre côté de la boîte, un peu au-dessus, les doigts et les cinq cartouches dans la lumière de la lampe. */
  regardeBalles() {
    const j = this.j, [x, z] = H.BALLES, y = j.haut(x, z), A = [x - .38, 0, z - .56], B = [x - .32, 0, z - .50], h = 1.30 + y - j.haut(A[0], A[2]);
    j.filme(TRAIT.compte.d - .25, u => [[A[0], h, A[2], x - .13, y + .805, z + .02], [B[0], h - .04, B[2], x - .14, y + .80, z + .02], u, 27], true); // par-dessus le fusil couché, la main et les cartouches seulement : plus large, on voyait les poignets se plier
  }
  /** La boîte de cartouches, au soir : où elle est, où l'on range chaque cartouche, et où la main gauche s'appuie. */
  compte() { const [x, z] = H.BALLES, y = this.j.haut(x, z) + .772; return this.cpt = { b:V(x, y, z), r:i => V(x - .135 - i * .034, y, z + .012), g:V(x - .50, y + .03, z + .03), n:Math.min(5, this.Hs.cart ?? 5) }; }
  balles(joueurs) {
    const G = this.G, S = this.j.S, on = G.ph === 'soir' && this.Hs?.net != null; if (!S.balles || !on && !this.bl) return; const b = this.bl ||= S.balles(); if (!b.parent) S.sc.add(b); b.visible = on; if (!on) return;
    const B = this.compte(), q = joueurs.find(([, c]) => c?.geste === 'compte')?.[1], f = q ? q.f : this.Hs.net >= 3 ? 1 : 0, { k, e } = compteur(f, B.n); b.position.copy(B.b); if (q && k !== this.kb && k > 0) this.s.tic?.(B.b.toArray()); this.kb = q ? k : -1;
    for (let i = 0; i < 5; i++) { const o = b.children[i + 1], la = f >= 1 || i < k || i === k && e > .92, main = !la && i === k && e > .46; o.visible = i < B.n; o.rotation.x = la || main ? 0 : -Math.PI / 2; if (la) o.position.copy(B.r(i)).sub(B.b); else if (main && q.doigts) o.position.copy(q.doigts).sub(B.b).add(v1.set(0, -.050, 0)); else o.position.set(-.042 + i * .0205, .010, .037); }
  }
  /** L'état d'une arme vient de changer (e : lettre et chiffre, voir MANOEUVRE) : les mains de celui qui la tient font la manœuvre, reel/manie.js la dessine. */
  manoeuvre(u, c, e) { const d = u.etat, g = MANOEUVRE[d + '>' + e]; u.etat = e; if (!c || !g) return; if (c.man?.g === 'ouvre') u.ouvert = 1; c.man = { g, f:0 }; }
  /** Le métal qu'on manœuvre : un cliquetis, ou la culasse qui bute. */
  metal(v, n) { const p = v.position.toArray(); if (n) this.j.son.clou?.(p, false); else this.s.tic?.(p); }
  /** Les armes de service, que les règles ne comptent pas comme objets : le Lebel du guetteur au convoi, la Sten de celui qui tient le sentier. */
  armes(dt, joueurs) {
    this.quignons(dt); this.balles(joueurs); this.hal.pas(dt); this.tor.pas(dt); this.fo.pas(dt); this.so.pas(dt);
    const j = this.j, G = this.G, Hs = G?.h, S = j.S; if (!S.tenir || !Hs) return; this.bras ||= {}; const vus = new Set(), cv = this.jr.cv, V_ = cv.on ? cv.V : null; // l'embuscade, jusqu'au noir du départ
    const l = [...joueurs]; if (!l.some(([id]) => id === 'Marcel') && !joueurs[1]?.[0] && j.C.Marcel) l.push(['Marcel', j.C.Marcel]); if (this.arr?.fusil) l.push(['Baptiste', j.C.Robert]); // il garde le sentier
    if (G.ph === 'fin7') for (const n in Hs.arm || {}) if (!l.some(([id]) => id === n)) l.push([n, this.porteur(n)]);
    for (const [id, c] of l) if (id && c) { if (id !== 'Marcel') c.garnit = G.ph === 'para' && Hs.garni?.[id] > 0 && c.v < .2 && Math.hypot(c.x - H.CACHE[0], c.z - H.CACHE[1]) < 2.75;
      const n = c.gn > .5 ? Math.floor((c.gu - .26) / .66 * 5 + .7) : -1; if (n !== c.gt) { c.gt = n; if (n > 0 && n <= 5) this.s.tic?.([c.x, j.haut(c.x, c.z) + 1.2, c.z]); } } // les cartouches qui entrent une à une
    for (const [id, c] of l) { if (!id || !c) continue; const sienne = G.ph === 'fin7' && Hs.arm?.[id], poste = sienne ? Hs.postes?.[id] : null, tient = poste === 'sentier' || poste === 'remplit' || poste === 'couvre', k = id === 'Baptiste' && !sienne ? 'L' : V_ && (V_.roles[id] || '').includes('guetteur') && Hs.cart > 0 ? 'L' : sienne ? sienne.l ? 'L' : 'S' : null, prises = G.o.some(o => o.p === id && o.e === 'main' && !(tient && o.k === 'P')); if (!k || prises && !sienne && !V_) continue;
      // à la fin, chacun a la sienne : dans le dos tant qu'on a à faire au camp, dans les mains au sentier et dès qu'il n'y a plus qu'à décrocher
      const auDos = !!sienne && !tient && (c.auDos = prises || !!this.charge2(id) || !!c.geste || !(Hs.fuite || Hs.pret || Math.hypot(c.x - H.POSTE[0], c.z - H.POSTE[1]) < (c.auDos === false ? 5 : 4)));
      const pille = !!V_ && (prises || !!this.charge2(id) || c.geste === 'prend' || c.geste === 'range' || V_.ph === 'pillage' && V_.conv?.e !== 'revient'); // au camion, le guetteur a besoin de ses deux mains : le Lebel dans le dos, sauf si le chauffeur revient
      const cle = k + id, v = this.bras[cle] ||= S.arme(k); if (!v.parent) S.sc.add(v); vus.add(cle); if (c.geste === 'table') c.geste = null; // on se lève pour tenir l'arme
      const vu = c.h.g.visible; if (auDos || pille || c.garnit || this.charge2(id)?.e === 'deux' || this.lv.fin?.qui.some(w => w.c === c) || V_ && cv.prise(c)) { v.visible = vu; c.tenus?.push(v); this.jr.enBandouliere(v, c, k); this.passe(v, c, 1, dt); continue; } // les mains prises : le fusil passe dans le dos
      { const a = G.ph === 'fin7' && Hs.arm?.[id]; if (a) { this.manoeuvre(v.userData, c, k === 'L' ? 'k' + a.k : `e${a.enr}j${a.ej}`); v.userData.vide = !!a.ej; } }
      const moi = id === this.moi, pose = id === 'Baptiste' && !sienne ? !this.arr.bas : poste ? poste === 'couvre' ? c.genou : poste === 'sentier' && (moi ? this.se.vise || j.t - this.se.tt < .8 : Math.hypot(c.x - H.POSTE[0], c.z - H.POSTE[1]) < 2.4) : moi && j.droit || !moi && c.v < .4 && G.cv?.conv?.e === 'revient'; S.tenir(v, c, pose, dt, moi ? j.cp - (poste ? .02 : .12) : 0, n => this.metal(v, n)); this.passe(v, c, 0, dt); v.visible = vu; c.tenus?.push(v); }
    for (const c in this.bras) if (!vus.has(c)) this.bras[c].visible = false;
  }
  /** Des mains au dos, et retour : elle y passe en une demi-seconde, sans sauter, par le côté droit et un peu plus haut que l'épaule. */
  passe(v, c, dos, dt) {
    const u = v.userData, n = V(c.x, c.h.g.position.y, c.z); if (u.ou != null && u.ou !== dos && u.der) { u.pa = 0; u.de = u.der; u.der = null; } u.ou = dos;
    if (u.pa < 1) { u.pa = Math.min(1, u.pa + dt / .5); const k = u.pa * u.pa * (3 - 2 * u.pa); v.position.lerpVectors(u.de.p.clone().add(n), v.position.clone(), k).addScaledVector(c.dir(-.30, .12, 0), Math.sin(Math.PI * k)); v.quaternion.copy(u.de.q.clone().slerp(v.quaternion, k)); } u.der = { p:v.position.clone().sub(n), q:v.quaternion.clone() };
  }
  /** Celui de ces points qu'on atteint tout droit en passant le plus loin des troncs. */
  entre([x, z], l) { const T = this.j.obs.filter(o => o.haut), jeu = ([X, Z]) => { const dx = X - x, dz = Z - z, n = dx * dx + dz * dz; return Math.min(...T.map(o => { const k = Math.max(0, Math.min(1, ((o.ax - x) * dx + (o.az - z) * dz) / n)); return Math.hypot(x + dx * k - o.ax, z + dz * k - o.az) - o.r; })); }; return l.map(p => [jeu(p), p]).sort((a, b) => b[0] - a[0])[0][1]; }
  /** Au camion. Le garde, soufflé avec le reste, est à plat dans la neige derrière l'épave ; il se relève sur un genou, puis debout, met en joue, et file vers les bois au premier coup de Lebel.
   *  Le chauffeur, lui, court déjà : on le voit partir donner l'alerte. */
  convoyeur(dt) {
    const j = this.j, S = j.S, V = this.G.ph === 'convoi' ? this.G.cv : null, K = V?.conv, s = this.sol?.[0], u = s?.userData;
    if (K && !(this.cgt > 9)) {
      const neuf = !this.sentin, q = this.sentin ||= { p:[K.x, K.z], ou:this.entre([K.x, K.z], [-3, -4.5, -6, -7.5, -9, -10.5].map(d => [K.x + d, 31])) }, fuit = K.e === 'fuit', leve = K.e === 'revient' || K.e === 'tire', id = Object.keys(V.roles).find(n => V.roles[n].includes('guetteur')), m = this.porteur(id) || j.C.Marcel, vers = fuit ? [q.ou[0], 34] : K.e === 'sol' ? [K.x - 5, K.z + 8] /* le nez dans la neige, les pieds vers la route */ : [m.x, m.z]; if (fuit) this.cgt = (this.cgt || 0) + dt;
      s.visible = true;
      if (u.maj) { if (neuf) { u.p = [...q.p]; u.ry = Math.atan2(vers[0] - K.x, vers[1] - K.z); u.va = false; u.att = 0; u.pl = u.bs = K.e === 'sol'; u.pc = u.bs ? 1 : 0; } if (leve) { const t = K.e === 'tire' ? 9 : K.t; u.tp = 9; u.bas = t < 2.2; u.te = 1; u.ep = t > 2.4; } if (fuit) u.bas = false; u.maj(dt, j.t, fuit ? q.ou : q.p, vers, j.haut, K.e === 'sol'); }
      else { if (fuit) { q.p[0] -= dt * 1.3; q.p[1] += dt * 3.6; } s.position.set(q.p[0], j.haut(...q.p) - (K.e === 'sol' ? .9 : 0), q.p[1]); s.rotation.y = Math.atan2(vers[0] - q.p[0], vers[1] - q.p[1]); }
    } else if (this.sentin && !K) { this.sentin = null; this.cgt = 0; if (u) { u.p = null; u.pc = 0; u.bs = u.pl = u.ep = false; } } // les mêmes hommes reviennent à la fin de l'histoire
    if (V?.ph === 'passage') this.chf = -1.4; if (!(this.chf < 9) || V?.ph !== 'pillage' && V?.ph !== 'bilan') { if (this.conv) this.conv.visible = false; return; } // la partie rouverte après le coup : il est déjà loin
    if (!this.conv) { this.conv = S.chauffeur?.() || soldat(S); S.sc.add(this.conv); } const c = this.conv, w = c.userData; this.chf += dt; c.visible = this.chf > 0; if (!c.visible) return;
    const l = [[V.cam.x + 3.3, 13.0], [10.5, 12.2], [15.6, 12.6], [17.0, 16.2], [16.5, 20.5], [15.6, 33]], der = l.length - 2; /* le bord de la route, puis les bois, entre deux sapins */ let d = Math.max(0, this.chf - .3) * 4, i = 0, n = 0; for (; ; i++) { n = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); if (d <= n || i === der) break; d -= n; } const k = d / n, x = l[i][0] + (l[i + 1][0] - l[i][0]) * k, z = l[i][1] + (l[i + 1][1] - l[i][1]) * k, ry = Math.atan2(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]);
    this.cry = (this.cry ?? ry) + (ry - (this.cry ?? ry)) * (1 - Math.exp(-dt * 6)); c.position.set(x, j.haut(x, z), z); if (!w.anime) { c.rotation.y = this.cry; return; } c.rotation.set(0, 0, 0); if (w.h) { w.h.g.rotation.y = this.cry; w.h.sol = j.haut; } w.arme.visible = false; const a = w.h?.a.courir; w.anime(dt, j.t, 'courir', a ? 4 / a.v : 1);
  }
  /** Ce qu'un joueur dit : pas de voix, mais chacun le lit, sous son nom ou sous « Toi ». */
  replique(id, s) { const j = this.j; j.dits.unshift({ q:id === this.moi ? 'Toi' : j.autre()?.name || 'Lui', s, dt:0, at:this.j.t || 0 }); }
  evenement(m) {
    this.leon.evenement(m); this.ve.evenement(m); this.fo.evenement(m); if (m.e === 'mot') this.arr?.reponse(m); if (m.e === 'laisse') this.ve.reponse(m); if (m.e === 'air') this.ve.joue();
    const coup = (b, son, x, z, fort) => { const S = this.j.S; this.fx.push(S.eclair ? S.eclair(b, 1.6) : eclair(S, b.toArray())); this.s.tir(b.toArray(), son); setTimeout(() => { const p = [x, this.j.haut(x, z) + .03, z]; S.recolte?.grains?.balle?.(p, fort); if (son === 'loin') this.s.balle(p, false); }, 60); this.j.secoue = Math.max(this.j.secoue || 0, .012); }; // l'éclair au bout du canon, le bruit, la neige qui saute là où la balle entre
    if (m.e === 'lebel') { const c = this.porteur(m.id) || this.j.C.Marcel, v = this.bras?.['L' + (m.id ?? 'Marcel')]; coup(v?.visible ? v.localToWorld(V(.60, .03, 0)) : V(...this.j.lieu(c.x, c.z, 1.35)), 'lebel', m.x + .6, m.z - .5, 1.35); this.j.info('[ Un coup de Lebel ]'); c.recul = 1; setTimeout(() => { c.man ||= { g:'culasse', f:0 }; }, 900); } // le recul, puis la douille qu'on éjecte
    const j = this.j, p = j.lieu(m.x ?? j.c.x, m.z ?? j.c.z, .5);
    if (m.e === 'mauser') { const g = this.sol?.[0], c = j.c, a = c.ry + (Math.random() - .5) * 1.4; coup(g?.visible && g.userData.bouche ? g.userData.bouche() : V(...j.lieu(m.x, m.z, 1.3)), 'loin', c.x + Math.sin(a) * 1.7, c.z + Math.cos(a) * 1.7, .9); g?.userData.feu?.(); j.info('[ Un coup de feu, derrière le camion ]'); }
    if (m.e === 'frappe') j.info('On frappe à la porte d’entrée.');
    if (m.e === 'appel') { const O = OFS[m.id === this.moi ? 1 - this.maison() : this.maison()]; this.jr.cv.s.chouette([O.x + K.PTS.derriere[0], 1.6, O.z + K.PTS.derriere[1] - 4]); (this.ail || this).foyer?.appelle(); if (m.id !== this.moi) j.info(`Une chouette, dehors : ${j.autre()?.name || 'l’autre'} t’appelle.`); }
    if (m.e === 'sortie' && m.id !== this.moi) { const n = j.autre()?.name || 'L’autre'; if (this.Hs.cu[this.moi]?.parti) this.jr.noir([`${n} te rejoint à la lisière. Vous partez ensemble.`], null, null, 'lisiere'); else j.info(`${n} est déjà dehors, à la lisière du bois.`); }
    if (m.e === 'sortie' && m.id === this.moi) { const lu = this.Hs.cu[this.moi]?.lu || 0, reste = this.Hs.glisse && !(lu & 4), f = this.G.h.frappe; this.jr.noir(['Tu passes par le jardin, puis par le bois.' + (reste && lu & 2 ? ' Tu déchires le papier en marchant.' : ''), f ? 'Derrière toi, la porte d’entrée cède.' : `Derrière toi, ta mère ${reste && !(lu & 2) ? 'brûle le papier, puis balaie la neige' : 'balaie la neige'}. Elle efface tes pas.`], null, null, f ? 'fuite2' : 'fuite'); }
    if (m.e === 'largage') this.tor.allume(false);
    if (m.e === 'signal' && m.non && m.qui === this.moi) this.tor.rate(m.s);
    if (m.e === 'signal' && m.qui !== this.moi) { this.tor.allume(true, this.porteur(m.qui)); setTimeout(() => this.tor.allume(false), m.s === '-' ? 650 : 220); j.info(m.s === '-' ? '[ Un trait de lampe ]' : '[ Un point de lampe ]'); }
    if (m.e === 'pellicule' && m.qui !== this.moi) j.info(`${j.autre()?.name || 'L’autre'} a pris la pellicule de Paulo.`);
    if (m.e === 'ici') j.info('Léon est posé là-haut. Les premiers qui montent l’emporteront.');
    if (m.e === 'sifflet' && this.G.ph !== 'convoi') { this.s.sifflet(m.n, m.qui === this.moi ? null : p); j.info(m.n > 1 ? '[ Deux coups de sifflet courts ]' : '[ Un coup de sifflet ]'); }
    if (m.e === 'culasse') { j.son.clou?.(p, false); if (this.G.ph === 'convoi') j.info('[ Un déclic : le coup ne part pas ]'); }
    if (m.e === 'allume') j.son.bois(p, 2);
    if (m.e === 'moteurAllie') j.son.avion?.([0, 120, -60], 0, GRAVE);
    if (m.e === 'ailes') this.hal.passe(1, m.qui === this.moi ? j.c : this.porteur(m.qui) || j.c);
    if (m.e === 'revient') this.hal.passe(2);
    if (m.e === 'largage') { // les corolles au-dessus des sapins ; on les suit des yeux jusqu'aux feux
      const v = V(); let t0 = -1; j.filme(7.6, u => { const l = this.G.o.filter(o => o.k === 'C'), q = V(); for (const o of l) { const t = o.e === 'tombe' ? Math.max(0, o.tt) : 0; q.add(this.leon.chute(o).add(V(0, t * .5, 0)).multiplyScalar(1 / l.length)); } if (t0 < 0) v.copy(q); else v.lerp(q, 1 - Math.exp(-(j.t - t0) * 3)); t0 = j.t; const c = [-1.5 + .5 * u, 1.25, 4.1 + .5 * u, v.x, v.y, v.z]; return [c, c, 0, 58]; }); }
    if (m.e === 'pose') j.son.bois(p, 2);
    if (m.e === 'rafale') this.se.tir(m);
    if (m.e === 'flamme' && this.G.ph === 'fin7') this.fx.push(flambee(j.S, [m.x, j.haut(m.x, m.z) + .14, m.z]));
    else if (m.e === 'flamme' && this.G.ph !== 'convoi') this.fx.push(CD.feu(j.S, [p[0], p[1], p[2]], .4)); // au convoi, les caisses qui brûlent sont à convoi/vue.js
  }
  // ---------- la fin : combien sont partis, l'appel des noms, ce qui s'est passé
  noms() {
    const j = this.j, F = this.G.h.fin; if (!F) return; const lig = (a, b, e, bon) => { const r = document.createElement('tr'), x = document.createElement('td'), y = document.createElement('td'), z = document.createElement('span'), m = document.createElement('em'); x.textContent = a; z.textContent = b; z.className = bon == null ? '' : bon ? 'bon' : 'mal'; m.textContent = e; y.append(z, m); r.append(x, y); return r; };
    const [la, tous] = compte(F), sp = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
    j.fin(F.tous ? 'Tout le monde est parti' : `${la} sur ${tous} sont partis à temps`, `${F.joueurs.length > 1 ? 'Vous aviez' : 'Tu avais'} ${sp(Math.max(1, Math.round(F.avance / 60)), 'minute')} d’avance quand ils sont montés.`);
    const N = F.nuit;
    $('bilan').replaceChildren(
      ...(N ? [lig('La première nuit', F.chaud ? N.feu && N.tient ? 'Au chaud' : N.lits ? 'À l’abri' : 'Un chandail pour tous' : 'Dans le froid', `${sp(N.m, 'branche')} de bois mort${N.t ? `, dont ${N.t} trempée${N.t > 1 ? 's' : ''}` : ''}, ${sp(N.b, 'bûche')} au sec, ${sp(N.l, 'brassée')} de sapin. ${N.feu ? N.cb ? 'Le charbon de bois a chauffé jusqu’au matin, sans fumée.' : N.fume ? 'Le feu a fumé jusqu’au matin.' : N.tient ? 'Le feu a tenu sans fumer.' : 'Le feu est mort avant le jour.' : N.lits ? 'Pas de feu, mais de vrais lits et la toile fermée.' : 'Pas de feu.'}${N.ti ? ' De la tisane d’églantier pour tous.' : ''}${N.li ? ' Du lièvre dans la soupe.' : ''}${F.chaud ? '' : ' Les mains gourdes au convoi.'}`, F.chaud)] : []),
      lig('Les repérages', F.causes.length ? `${F.causes.length}` : 'Aucun', F.causes.length ? F.causes.join('. ') + '. Chaque repérage a coûté de l’avance.' : 'Ni fumée, ni feux, ni soie : ils ont mis du temps à trouver.', !F.causes.length),
      lig('Le camion', F.butin > 0 ? `${F.butin} caisse${F.butin > 1 ? 's' : ''}` : 'Rien', F.butin > 0 ? 'Des godillots : on a marché vite, même avec Léon.' : 'Des semelles de carton dans la neige.', F.butin > 0),
      lig('Les armes du ciel', F.recup ? `${F.sauve} paquet${F.sauve > 1 ? 's' : ''} de Sten sur 3` : 'Perdues', !F.recup ? 'Rien n’a été caché à temps.' : F.sauve >= F.recup ? `${F.recup < 3 ? `${sp(F.recup, 'container')} caché${F.recup > 1 ? 's' : ''} sur 3. ` : ''}Les armes sont parties avec les camarades.` : F.sauve ? `${F.sauve > 1 ? 'Parties' : 'Parti'} avec les camarades. Le reste est tombé entre leurs mains.` : 'Cachées, puis restées au camp : elles sont tombées entre leurs mains.', F.recup >= 3 && F.sauve >= 3),
      lig('Les papiers', F.papiers === 2 ? 'Emportés' : F.papiers ? 'Brûlés' : 'Restés au camp', F.papiers === 2 ? 'En courant, sous la veste. Aucun nom n’est tombé entre leurs mains.' : F.papiers ? 'Aucun nom n’est tombé entre leurs mains.' : 'Des noms et des adresses, sur la table.', !!F.papiers),
      ...(F.net != null ? [lig('Le Lebel', F.net >= 2 ? 'Nettoyé' : 'Encrassé', `${F.net >= 2 ? 'Nettoyé la veille du convoi' : 'Pas nettoyé'}${(F.cart ?? 5) > 4 && !F.rate ? '. Personne n’a eu à tirer.' : F.net >= 2 ? ' : il a tiré du premier coup.' : ' : il s’est enrayé sur la route.'}`, F.net >= 2)] : []),
      lig('Léon', F.blesse ? 'Emporté' : 'Resté', F.blesse ? 'La jambe cassée. Porté à deux, jusqu’au ruisseau.' : 'La jambe cassée. On n’a pas pu.', !!F.blesse),
      lig('La pellicule', F.film ? 'Sauvée' : 'Restée à l’abri', F.film ? 'La seule image de tout le groupe.' : 'Elle était sur une planchette, au fond de l’abri.', F.film ? true : null),
      ...(F.musette ? [lig('La musette', F.musette.map(k => H.MUSETTE[k].toLowerCase()).join(', ') || 'Vide', [F.musette.includes('pain') && (F.pain === 1 ? 'Le pain partagé le premier soir.' : 'Le pain est resté dans la musette.'), F.musette.includes('chandail') ? 'Le chandail a passé la nuit de main en main.' : F.chaud || N ? '' : 'Sans feu ni chandail, les mains gourdes au convoi.', F.musette.includes('couteau') ? 'Le couteau a coupé les suspentes.' : 'Sans couteau, la soie s’est roulée lentement.', F.photo && (F.papiers ? 'La photo de la famille a brûlé avec les papiers.' : 'La photo de la famille, l’adresse au dos, est restée au camp.'), [0, F.joueurs.length > 1 ? 'Une musette est restée à son clou.' : 'La musette est restée à son clou.', 'Les deux musettes sont restées à leur clou.'][Object.values(F.mus || {}).filter(v => v === 1).length]].filter(Boolean).join(' '), null),
        lig('La partie', `${Math.max(1, Math.round(F.duree / 60))} min`, 'De la cuisine au ruisseau.', null)] : []));
    console.info('durées', (F.moments || []).map(([mo, t]) => `${mo} ${t} s`).join(', ')); // pour régler le rythme
    $('idee').textContent = `Le premier parachutage d’armes du Vercors a lieu le 13 novembre 1943, à Darbounouse. Le 21 mars 1944, des Allemands attaquent le maquis d’Ornano (Tarn-et-Garonne) la nuit d’un parachutage. L’accident de Léon est inventé. Le coup du camion vient d’Artemare (Ain), où des maquisards ont vidé un dépôt d’uniformes le 10 septembre 1943 ; la photo, du maquis Fort-de-France (Basses-Alpes), où Paul Delobeau a gardé ses négatifs dans une boîte à cigarettes jusqu’à la Libération. Au camp C3, écrire chez soi était interdit ; à Noël 1943, on l’a permis, et les lettres ont été portées en cachette. À La Balme-de-Thuy (Haute-Savoie), le 26 janvier 1944, des familles ont effacé dans la neige les pas de ceux qui se cachaient. En février 1943, ce sont encore les Italiens qui occupent le Vercors, jusqu’en septembre.`;
    $('idee').hidden = $('bilan').hidden = false; j.li.bouton();
  }
}
const NOMS = { Baptiste:'Robert', Paulo:'Susz', Gaspard:'Leon', Marcel:'Marcel' };
// ---------- décors provisoires (une fonction par objet, à remplacer)
function arme(S, long, bois) { const g = new THREE.Group(), c = forme(S, new THREE.BoxGeometry(long * .55, .06, .045), bois); c.position.x = -long * .2; const t = forme(S, new THREE.CylinderGeometry(.014, .014, long * .6, 6).rotateZ(Math.PI / 2), 'acier'); t.position.set(long * .22, .03, 0); g.add(c, t); return g; }
function tas(S) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = forme(S, new THREE.CylinderGeometry(.05, .06, .9, 5).rotateZ(Math.PI / 2), 'rondin'); b.position.set((i % 3 - 1) * .05, .06 + (i / 3 | 0) * .1, (i % 3 - 1) * .12); b.rotation.y = .1 * (i % 2); g.add(b); } return g; }
function rond(S) { const P = S.pierres?.(); if (P) return P; const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, p = forme(S, new THREE.DodecahedronGeometry(.1, 0), 'pierre'); p.position.set(Math.cos(a) * .42, .04, Math.sin(a) * .42); p.scale.y = .6; g.add(p); } return g; }
function voile(S) { const g = new THREE.Group(), v = forme(S, new THREE.SphereGeometry(1.6, 14, 6, 0, 6.3, 0, 1.3), 'linge', { ombre:false }); v.position.y = 4.2; const c = forme(S, new THREE.CylinderGeometry(.21, .21, 1.75, 10), 'acier'); c.position.y = .9; g.add(v, c); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, f = forme(S, new THREE.CylinderGeometry(.006, .006, 3.3, 3), 'linge', { ombre:false }); f.position.set(Math.cos(a) * .75, 2.9, Math.sin(a) * .75); f.lookAt(0, 1.8, 0); f.rotateX(Math.PI / 2); g.add(f); } return g; }
/** Un soldat allemand de 1943, provisoire : capote feldgrau, casque, fusil. Enfants : [0] le corps, [1] le casque, [2] le fusil. */
function soldat(S) {
  const M = c => new THREE.MeshStandardMaterial({ color:c, roughness:.85 }), drap = M('#4f5444'), cuir = M('#17130f'), peau = M('#b98d72'), acier = M('#3e4239'), bois = M('#4a3220');
  const g = new THREE.Group(), corps = new THREE.Group(), m = (geo, mat, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; corps.add(o); return o; };
  m(new THREE.CylinderGeometry(.19, .27, .62, 12), drap, 0, .92, 0); // le bas de la capote
  m(new THREE.CapsuleGeometry(.19, .36, 4, 12), drap, 0, 1.36, 0); // le buste
  for (const s of [-1, 1]) { m(new THREE.CylinderGeometry(.075, .065, .62, 8), drap, s * .1, .4, 0); m(new THREE.CylinderGeometry(.075, .085, .26, 8), cuir, s * .1, .13, .02); m(new THREE.CapsuleGeometry(.055, .5, 4, 8), drap, s * .25, 1.25, .02, 0, s * .12); }
  m(new THREE.BoxGeometry(.4, .05, .26), cuir, 0, 1.12, 0); // le ceinturon
  m(new THREE.CylinderGeometry(.06, .07, .12, 8), peau, 0, 1.64, 0); m(new THREE.SphereGeometry(.105, 14, 10), peau, 0, 1.75, .01);
  g.add(corps);
  const casque = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(.135, 16, 8, 0, 6.3, 0, 1.45), acier), bord = new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .05, 16, 1, true), acier); dome.position.y = 1.79; bord.position.y = 1.76; bord.material.side = THREE.DoubleSide; casque.add(dome, bord); casque.traverse(o => { o.castShadow = true; }); g.add(casque);
  const fusil = new THREE.Group(), cr = new THREE.Mesh(new THREE.BoxGeometry(.05, .07, .72), bois), ca = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .5, 6).rotateX(Math.PI / 2), acier); ca.position.z = .55; fusil.add(cr, ca); fusil.position.set(.2, 1.22, .22); fusil.rotation.set(-.35, .15, 0); fusil.traverse(o => { o.castShadow = true; }); g.add(fusil);
  return g;
}
/** Des papiers qui brûlent : quatre flammes du feu de camp, vives puis basses, le temps qu'il n'en reste rien. */
function flambee(S, p, long = 6) {
  const g = new THREE.Group(), F = S.flammes?.[0], fl = [], lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let t = 0; S.sc.add(g);
  for (let i = 0; i < 4; i++) { const f = F ? new THREE.Mesh(F.geometry, F.material) : new THREE.Mesh(new THREE.ConeGeometry(.2, .8, 6, 1, true), new THREE.MeshBasicMaterial({ color:'#ff9a3a' })); f.position.set(p[0] + (i % 2 - .5) * .15, p[1] - .05, p[2] + ((i >> 1) - .5) * .11); f.scale.setScalar(.001); f.frustumCulled = false; f.renderOrder = 6; g.add(f); fl.push(f); }
  return { pas(dt) { t += dt; const k = lis(.1, .9, t) * (1 - lis(long * .5, long, t)); fl.forEach((f, i) => { const s = Math.max(.001, (.46 + .10 * ((i * 7) % 3)) * k); f.scale.set(s, s * 1.5 * (.85 + .2 * Math.sin(t * (7 + i) + i * 2)), 1); }); if (t > long) this.fin(); }, fin() { this.mort = true; S.sc.remove(g); } };
}
function eclair(S, p) { const l = new THREE.PointLight('#ffcf80', 8, 9, 2); l.position.set(...p); S.sc.add(l); let t = 0; return { pas(dt) { t += dt; l.intensity = Math.max(0, 8 - t * 80); if (t > .12) { S.sc.remove(l); this.mort = true; } } }; }
