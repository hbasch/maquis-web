// Les règles de la journée. Seul l'hôte les fait tourner ; il diffuse l'état, les autres l'affichent.
import { N_BILLETS, COUPES, SCIE, BILLOT, casePile, coupeX } from './lieux.js';
import { sousToit, SEUIL } from './guide.js';
import * as J from './jours.js';
import * as Hi from './histoire.js'; import * as Rv from './reveil.js';
import * as Rec from './recolte.js';
import * as Ve from './veillee.js';
import * as Co from './convoi/regles.js';
const PNJ = 'Paulo', { SECOND } = Rec, duCamp = q => q === PNJ || q === SECOND, MOUILLE = .5, RYTHME = [16, 12, 9, 8]; // RYTHME : la longueur de lame à tirer pour chaque coupe ; le geste pris, ça va plus vite
export const neuf = () => ({ j:1, c:J.camp(), ph:'matin', coupes:0, cp:0, u:0, g:null, d:null, coince:false, o:[], toile:0, clous:[0, 0, 0, 0], votes:{}, choix:null, mouille:0, expose:false });
const CHUTES = [[-1.20, 3.05], [-1.35, 3.75], [-.95, 4.35], [-1.75, 3.35], [1.45, 3.75]];
export class Partie {
  constructor({ diffuse, dit, joueurs, positions, silence = () => 9 }) { Object.assign(this, { diffuse, dit, joueurs, positions, silence }); this.G = neuf(); this.tire = {}; this.t = 0; this.dits = new Set(); this.attente = 0; this.der = 0; this.npc = 0; this.partis = []; }
  une(k, q, s, dt = 0, o) { if (this.dits.has(k)) return; this.dits.add(k); this.dit(q, s, dt, o); }
  sale() { this.der = 1; }
  saut(x) { J.saut(this, x); }
  /** Un joueur revient. Sous une autre identité (onglet fermé puis rouvert), tout ce qui portait l'ancienne passe à la nouvelle : musette, rôle, souliers, baies. */
  arrive(id) {
    const la = new Set(this.joueurs().map(j => j.id)), v = this.partis.includes(id) ? null : this.partis.find(q => !la.has(q)); this.partis = this.partis.filter(q => q !== id && q !== v);
    if (v) { const n = JSON.parse(JSON.stringify(this.G).split(JSON.stringify(v)).join(JSON.stringify(id))); for (const k of Object.keys(this.G)) delete this.G[k]; Object.assign(this.G, n); }
    // ce qu'un homme du camp portait avec celui qui était seul se repose : à deux joueurs, on le reprend ensemble (Léon, lui, est déjà en route)
    for (const o of this.G.o.slice()) if (o.e === 'deux' && (o.p2 === 'Marcel' || o.p2 === 'Boby')) { if (o.va) o.va = .01; else this.pose(o, o.p); }
    J.arrive(this, id);
  }
  /** Ceux que l'état connaît et qui ne sont pas là (partie rouverte sans l'autre joueur). */
  inconnus() { const la = new Set(this.joueurs().map(j => j.id)); return Object.keys(this.G.h?.cu || {}).filter(k => !la.has(k)); }
  /** Tout ce qu'il faut pour rouvrir la partie : l'état, et les comptes que l'hôte tient à part. */
  cliche() { const x = {}; for (const [k, v] of Object.entries(this)) if (!/^(G|lieux|dits|joueurs|positions|silence)$/.test(k) && typeof v !== 'function' && v !== undefined) x[k] = v; return { G:this.G, x, dits:[...this.dits] }; }
  /** r : un cliché ; dt : le temps passé depuis (ms), qui ne compte pas dans les durées du bilan. */
  reprend(r, dt = 0) { this.G = r.G; Object.assign(this, r.x); this.dits = new Set(r.dits); this.partis ||= []; const H = this.G.h; if (H?.debut) H.debut += dt; for (const m of H?.marques || []) m[1] += dt; Co.rouvre(this.G.cv); }
  montre() { this.diffuse({ t:'etat', G:this.G }); }
  ev(e, x = {}) { this.diffuse({ t:'ev', e, ...x }); }
  debut() { if (this.G.j > 1) return J.debut(this); if (!this.G.h && !this.ancien) return Hi.debut(this); if (this.G.r) { this.une('m0', 'Baptiste', this.joueurs().length > 1 ? 'Il reste deux clous au fond de l’abri. Posez vos musettes, ils sont à vous.' : 'Il reste un clou au fond de l’abri. Pose ta musette, il est à toi.', 1.2); this.une('m1', 'Baptiste', 'La nuit tombe vite, ici. Le bois coupé est encore vert, il fume. Du bois mort pour le feu, du sapin pour dormir dessus.', 7, { si:'feu' }); this.une('m2', 'Baptiste', 'Il y a un sapin mort, au bord de la clairière. Prends la hache, près de la table. Et la toile est roulée devant l’abri.', 17, { si:'hache' }); Hi.travail(this); } else { this.une('m1', 'Baptiste', 'Le ciel se charge. Avant ce soir, il faut mettre le bois à l’abri, et clouer la toile.', 1.5); this.une('m2', 'Baptiste', 'Va voir Paulo, au chevalet. Il a la scie. La toile est roulée devant l’abri.', 8); } this.G.ph = 'travail'; this.sale(); }
  sort(id) { const G = this.G; let la = false; for (const b of ['g', 'd']) if (G[b] === id) { G[b] = null; delete this.tire[id]; la = true; } if (la && ![G.g, G.d].some(q => q && !duCamp(q))) { for (const b of ['g', 'd']) if (duCamp(G[b])) G[b] = null; } this.sale(); }
  parti(id) { if (!this.partis.includes(id)) this.partis.push(id); this.sort(id); for (const o of this.G.o.slice()) if (o.p === id || o.p2 === id) this.pose(o, id); delete this.G.votes[id]; J.part(this, id); }
  pose(o, id, i = 0) { if (o.vote && !this.G.choix) delete this.G.votes[id]; if (Rec.pose(this, o, id)) return; if (o.k === 'L') { /* le seul fusil du camp ne se laisse pas par terre */ Object.assign(o, { e:'table', p:null, x:Hi.LEBEL[0], z:Hi.LEBEL[1] }); this.sale(); return; } if (o.gros) { /* une lourde charge retombe là où elle est : elle ne saute pas devant celui qui la lâche */ const A = o.k === 'c' && o.e === 'deux' && this.positions(o.p), B = A && this.positions(o.p2); if (B) Object.assign(o, { x:(A[0] + B[0]) / 2, z:(A[1] + B[1]) / 2, r:Math.atan2(B[1] - A[1], A[0] - B[0]) }); o.e = 'sol'; o.p = o.p2 = null; this.sale(); return; }
    const p = this.positions(id) || [0, 2.4, 0]; o.e = 'sol'; o.p = o.p2 = null; o.x = p[0] + Math.sin(p[2]) * .55 + (i % 2) * .22; o.z = p[1] + Math.cos(p[2]) * .55 + (i >> 1) * .24; o.r = p[2] + 1.5; this.sale(); }
  act(m, id) {
    const G = this.G, main = G.o.filter(o => o.p === id || G.j === 1 && o.p2 === id), P = m.p || this.positions(id); 
    if (m.a === 'scie') { const b = m.b, au = b === 'g' ? 'd' : 'g'; if (G.r && G.r.a.e !== 'chevalet' || G.coupes >= COUPES || (G[b] && G[b] !== PNJ && G[b] !== id) || main.length) return; G[b] = id; if (!G[au]) G[au] = PNJ; if (G[au] === PNJ) this.une('s1', 'Paulo', 'Tire vers toi, puis laisse-moi ramener la lame. Chacun son tour.', this.joueurs().length > 1 ? 2.5 : 0 /* l'ami a le temps de prendre l'autre bout */, { si:'paulo' }); else if (!G.coupes && G.cp < .3) this.une('s1b', 'Paulo', 'Tire vers toi, puis laisse ton camarade ramener la lame. Chacun son tour.', 0, { si:'scie' }); this.sale(); }
    if (m.a === 'quitte') this.sort(id);
    if (m.a === 'tire') this.tire[id] = m.v;
    if (m.a === 'prendre') { const k = m.k; if (k === 'b' ? main.length : main.some(o => o.k !== 'd') || main.length >= 4) return; const l = G.o.filter(o => o.k === k && o.e === 'sol').map(o => [Math.hypot(o.x - P[0], o.z - P[1]), o]).filter(q => q[0] < 1.3).sort((a, b) => a[0] - b[0]); for (const [, o] of l.slice(0, k === 'b' ? 1 : Math.min(2, 4 - main.length))) { o.e = 'main'; o.p = id; } if (l.length) this.ev('bois', { x:P[0], z:P[1] }); this.sale(); }
    if (m.a === 'lache') { main.forEach((o, i) => this.pose(o, id, i)); if (main.length) this.ev('bois', { x:P[0], z:P[1] }); }
    if (m.a === 'billot') { const o = main.find(o => o.k === 'b'); if (!o || G.o.some(q => q.e === 'billot')) return; Object.assign(o, { e:'billot', p:null, x:BILLOT.x, z:BILLOT.z, n:0 }); this.ev('bois', { x:BILLOT.x, z:BILLOT.z }); this.une('b1', 'Baptiste', 'Lève bien la hache, et laisse-la tomber.'); this.sale(); }
    if (m.a === 'coup') { if (!Rec.hacheLibre(G)) return; const o = G.o.find(q => q.e === 'billot'); const net = m.q > .78; if (o) { o.n += net ? 1 : m.q * .45; if (o.n >= 1) { this.fend(o); this.une('b3', 'Baptiste', 'Voilà. C’est comme ça qu’on fend.', .9); } } this.ev('coup', { net:!!(o && net), x:BILLOT.x, z:BILLOT.z, vide:!o }); if (o && !net && m.q < .5) this.une('b2', 'Baptiste', 'Plus haut ! Laisse la hache monter jusqu’au bout avant de frapper.', .4); this.sale(); }
    if (m.a === 'pile') { const l = main.filter(o => o.k === 'd'); for (const o of l) { const n = G.o.filter(q => q.e === 'pile').length; Object.assign(o, { e:'pile', p:null, n, ...casePile(n) }); } if (l.length) this.ev('bois', { x:P[0], z:P[1], n:l.length }); if (G.clous.some(c => c < 1) && G.o.filter(o => o.e === 'pile').length === N_BILLETS * 2) this.une('b4', 'Baptiste', 'Tout le bois est rentré. Il reste la toile.', 1); this.sale(); }
    if (m.a === 'toile' && !G.toile) { G.toile = 1; this.ev('toile'); this.une('t1', 'Gaspard', this.joueurs().length > 1 ? 'À deux, ça va plus vite : l’un tient la toile, l’autre cloue. Deux clous par poteau.' : 'Je tiens la toile. Il faut deux clous sur chaque poteau. Lève le marteau, puis laisse-le tomber droit.', .6, { si:'clous' }); this.sale(); }
    if (m.a === 'clou' && G.toile && G.clous[m.i] < 1) { const droit = m.q > .7; G.clous[m.i] = Math.min(1, G.clous[m.i] + (droit ? .34 : .10) * (m.tenu ? 1.5 : 1)); if (G.clous[m.i] > .97) G.clous[m.i] = 1; this.ev('clou', { i:m.i, droit }); if (!droit) this.une('t2', 'Gaspard', 'Trop court. Lève-le bien avant de frapper.', .3); if (G.clous.every(c => c === 1)) this.une('t3', 'Gaspard', 'Elle ne bougera plus. Le vent vient toujours de ce côté.', .5); this.sale(); }
    if (m.a === 'vote' && G.ph === 'soir' && !G.choix && Hi.voteOuvert(G)) { if (G.h && G.j === 1) { const c = Ve.tranche(this, id, P); if (c) { G.choix = c; J.decide(this, c, id); Hi.soirFait(this); this.sale(); } } else { G.votes[id] = m.v; this.compte(); this.sale(); } }
    if (G.j === 1) Rec.act(this, m, id, main, P);
    J.act(this, m, id, main, P);
  }
  /** Tout le monde a voté : d'accord, c'est fait ; sinon le chef du jour tranche, quelques secondes plus tard. */
  compte(chef) {
    const G = this.G, J_ = this.joueurs(), v = J_.map(j => G.votes[j.id]); if (!v.every(Boolean)) { this.desaccord = 0; return; }
    let c = new Set(v).size === 1 ? v[0] : null;
    if (!c && !chef) { if (!this.desaccord) { this.desaccord = 1; this.tranche = 6; const n = J_.find(j => j.id === G.c.chef)?.name; this.dit('Baptiste', n ? `Vous n’êtes pas d’accord. Parlez-vous. Sinon, c’est ${n} qui tranche : c’est le chef du jour.` : 'Vous n’êtes pas d’accord. Parlez-vous, on ne fera rien à moitié.', .3); } return; }
    if (!c) c = G.votes[G.c.chef] || v[0];
    this.desaccord = 0; G.choix = c; J.decide(this, c);
  }
  fend(o) { const G = this.G; G.o.splice(G.o.indexOf(o), 1); const k = G.o.filter(q => q.k === 'd').length / 2; [[-.52, .10, .5], [.02, .62, -.4]].forEach(([dx, dz, r], i) => G.o.push({ id:10 + o.id * 2 + i, k:'d', e:'sol', p:null, m:o.m, x:BILLOT.x + dx + (k % 2) * (i ? .28 : -.10), z:BILLOT.z + dz + (k >> 1) * (i ? .10 : -.24), r:r + k * .7 })); }
  pas(dt) {
    const G = this.G; this.t += dt; if (G.ph === 'matin' && G.j === 1) { if (G.h) Hi.accueil(this, dt); if (this.der) { this.der = 0; this.montre(); } return; }
    // la scie : une seule personne tire à la fois
    if (G.g && G.d && G.coupes < COUPES) {
      const eux = duCamp(G.g) && duCamp(G.d), npcB = eux ? null : G.g === PNJ ? 'g' : G.d === PNJ ? 'd' : null, sens = { g:-1, d:1 }, T = b => !!this.tire[G[b]]; if (eux) { /* Paulo et Gaspard, chacun son tour, sans se presser */ const la = b => { const q = this.positions(G[b]); return q && q[4] === 'scie' && Math.hypot(q[0] - coupeX(G.coupes), q[1] - SCIE.z - sens[b] * SCIE.recul) < .45; }, b = this.tour2 ||= 'g'; if (this.pause2 > 0) this.pause2 -= dt; else if (G.u * sens[b] > .95) { this.tour2 = b === 'g' ? 'd' : 'g'; this.pause2 = .18; } const ok = !(this.pause2 > 0) && la('g') && la('d'); for (const q of ['g', 'd']) this.tire[G[q]] = ok && q === this.tour2; } if (npcB) { const s = sens[npcB], a = npcB === 'g' ? 'd' : 'g'; if (this.npcTire) { if (G.u * s > .97 || G.u * s > .60 && T(a)) { /* il rend la lame dès qu'on la reprend en fin de course */ this.npcTire = false; this.npc = 0; } } else if (G.u * s < -.80 && !T(a)) { this.npc += dt; if (this.npc > .10) this.npcTire = true; } else if (!T(a) && G.u * s < .9) { this.npc += dt; if (this.npc > .9) this.npcTire = true; } else this.npc = 0; this.tire[PNJ] = this.npcTire; }
      // au bout de sa course, on a fini de tirer : si l'autre reprend la lame, garder le clic un instant de trop ne coince rien ; il ne comptera de nouveau qu'une fois relâché
      const F = this.course ||= {}; for (const q of ['g', 'd']) { if (!T(q)) F[q] = 0; else if (T(q === 'g' ? 'd' : 'g') && G.u * sens[q] > .6) F[q] = 1; } G.fs = F.g ? 'g' : F.d ? 'd' : '';
      const a = T('g') && !F.g, b = T('d') && !F.d; this.lutte = a && b ? (this.lutte || 0) + dt : 0; const c = this.lutte > .14; if (c && !G.coince) { this.ev('coince'); if (npcB) this.une('s2', 'Paulo', 'Lâche, lâche ! Si on tire tous les deux, la lame se coince.'); } G.coince = c; 
      if (a !== b) { const u = Math.max(-1, Math.min(1, G.u + (a ? -1 : 1) * dt * (eux ? 1.7 : 2.7) * (G.c.mult || 1))), du = Math.abs(u - G.u); G.u = u; G.cp += du / (eux ? 16 : RYTHME[G.coupes]); if (G.cp >= 1) { const i = G.coupes; G.cp = 0; G.coupes++; const f = (n, c) => G.o.push({ id:n, k:'b', e:'sol', p:null, m:0, x:CHUTES[c][0], z:CHUTES[c][1], r:.4 + n * 1.3 }); f(i, i); if (G.coupes === 1) this.une('s4', 'Paulo', 'Et d’une. Continue, on a le bon rythme.', .8); if (G.coupes === COUPES - 1) this.une('s5', 'Paulo', 'Encore une coupe, et on a nos cinq rondins.', .8); if (G.coupes === COUPES) { f(N_BILLETS - 1, 4); this.une('s3', 'Paulo', 'On a nos cinq rondins. Au billot, maintenant : il faut les fendre.', .6); } this.ev('tombe', { x:SCIE.x - 1, z:SCIE.z }); if (G.coupes === COUPES) { this.sort(G.g); if (G.d) this.sort(G.d); } this.sale(); } }
    } else { this.npcTire = false; G.coince = false; }
    if (this.desaccord && G.ph === 'soir' && !G.choix) { this.tranche -= dt; if (this.tranche < 0) { this.compte(true); this.sale(); } }
    J.pas(this, dt);
    if (G.j > 1) { if (this.der) { this.der = 0; this.diffuse({ t:'etat', G }); } return; }
    const D = G.o.filter(o => o.k === 'd'), rang = D.filter(o => o.e === 'pile').length;
    if (G.h && G.j === 1) Hi.jour1(this, dt); if (G.j === 1 && G.ph === 'travail') Rec.pas(this, dt);
    if (!G.h && G.ph === 'travail' && G.coupes === COUPES && D.length >= 6) { this.pl = (this.pl || 0) + dt; if (this.pl > 2.5) { G.ph = 'pluie'; this.dit('Baptiste', 'La pluie ! Rentrez le bois, vite !', .8); this.dit('Baptiste', 'Mouillé, il fume, et la fumée se voit depuis la vallée.', 4); this.sale(); } }
    if (G.ph === 'travail') for (const j of this.joueurs()) { const p = this.positions(j.id), d = p && this.t > 24 ? Math.hypot(p[0] + .9, p[1] - .45) : 9; if (d < 2.6) { this.marc = (this.marc || 0) + dt; if (this.marc > 1 && !G.av) this.une('r1', 'Marcel', 'Le feu, c’est la vie, ici. Mais jamais trop de fumée.'); if (this.marc > 40 && !G.h) this.une('r2', 'Marcel', 'Rien sur la route. C’est bon.'); } }
    if (G.ph === 'pluie') { for (const o of G.o) if (o.e !== 'pile') { const a = o.m > MOUILLE; o.m = Math.min(1, o.m + dt / (o.e === 'main' ? 190 : 95)); if (a !== o.m > MOUILLE) this.sale(); } }
    if ((rang === N_BILLETS * 2 && G.clous.every(c => c === 1) && Rec.complet(G) || Rec.nuit(G)) && Hi.pretSoir(G) && !G.av && G.ph !== 'soir' && G.ph !== 'aube' && G.ph !== 'fin') { this.fini = (this.fini || 0) + dt; if (G.r && !G.vl && !Rec.nuit(G)) { G.vl = 1; this.dit('Baptiste', 'Regardez. Ce matin, il n’y avait que des braises.', 1.6); this.sale(); } /* le camp est prêt : on le regarde un moment */ if (this.fini > (G.vl ? 7 : 3.5)) { G.mouille = D.filter(o => o.m > MOUILLE).length; const mot = G.r && Rec.mot(G); Rec.soir(this); G.ph = 'soir'; this.attente = 0; if (!G.h) { this.dit('Baptiste', mot || ['Toutes les bûches sont sèches. Vous avez bien travaillé.', 'Il y a une bûche mouillée dans le tas. Le reste est bien sec.', 'Il y a deux bûches mouillées dans le tas. Le reste est bien sec.', 'Il y a trois bûches mouillées dans le tas.', 'Il y a quatre bûches trempées dans le tas.', 'La moitié du bois a pris l’eau.', 'Presque tout le bois a pris l’eau. Il va fumer.'][Math.min(6, G.mouille)], 4.6); this.dit('Gaspard', 'Un avion passe tous les matins au-dessus de la forêt. Il cherche de la fumée.', 5); this.dit('Baptiste', 'Sans feu, on va geler. Alors, on le garde ou on l’éteint ?', 5.4); } this.sale(); } }
    if (G.h && G.ph === 'soir') Hi.soir(this, dt);
    if (G.h && G.ph === 'soir' && G.choix && Hi.soirFini(G, dt)) { this.attente -= dt; if (this.attente < 0 && (this.silence() > .3 || this.attente < -8)) Rv.debut(this); /* on laisse finir la phrase ; puis la nuit passe, et le réveil dit ce qu'elle a donné (reveil.js) */ } else if (G.h && G.ph === 'aube') Rv.pas(this, dt);
    else if (G.ph === 'soir' && G.choix) { this.attente -= dt; if (this.attente < 0) { G.ph = 'aube'; this.attente = 28; G.issue = null; this.dit('Gaspard', 'Un moteur ! Tout le monde sous le toit !', 4.6); this.sale(); } }
    if (G.ph === 'aube' && !G.h && !G.issue && this.attente < 14.4) { G.expose = this.joueurs().some(j => { const p = this.positions(j.id); return p && !sousToit(p[0], p[1]); }); const vu = G.choix === 'feu' && G.mouille >= SEUIL; G.issue = vu ? 'vu' : G.expose ? 'decouvert' : G.choix === 'eau' ? 'froid' : 'sauf'; {
      this.dit('Gaspard', { froid:'Il continue tout droit. Il n’y avait rien à voir.', vu:'Il fait demi-tour. Il a vu la fumée.', decouvert:'Il fait demi-tour. Il a vu quelqu’un.', sauf:'Il continue tout droit. Il n’a rien vu.' }[G.issue], 5.4); if (G.choix === 'eau') this.dit('Marcel', 'Je ne sens plus mes pieds. Personne n’a dormi.', 6); this.sale(); } }
    if (G.ph === 'aube' && !G.h) { this.attente -= dt; if (this.attente < 0) { J.lendemain(this); this.sale(); } }
    if (this.der) { this.der = 0; this.diffuse({ t:'etat', G }); }
  }
}
