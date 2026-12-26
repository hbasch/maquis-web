// La partie tient quand la page ou la liaison lâche. L'hôte note où l'on en est : il peut rouvrir la partie, seul ou à deux.
// À deux, on attend celui qui a disparu au lieu de tout perdre. Et quand la fenêtre est cachée, le jeu avance quand même : sinon l'autre reste figé.
import * as L from './lieux.js';
import { derniere } from './maison.js'; import { attends, complet } from './menu/depart.js';
const $ = i => document.getElementById(i), CLE = 'maquis-partie', INVITE = 'maquis-invite', REJOUE = 'maquis-rejoue', VIE = 48 * 3600e3;
const TITRE = document.title, VERSION = 1; // à changer quand une partie notée ne se lit plus avec les nouvelles règles
const OU = { cuisine:'Dans la cuisine', matin:'À l’arrivée au camp', travail:'Au camp, avant la nuit', soir:'Autour du feu', convoi:'Au bord de la route', retour:'Au retour au camp', para:'La nuit du parachutage', fin7:'Au sentier, à l’aube' };
const depuis = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : 'hier'; };
const lis = (S, k) => { try { return JSON.parse(S.getItem(k) || 'null'); } catch { return null; } }, ecris = (S, k, v) => { try { if (v) S.setItem(k, JSON.stringify(v)); else S.removeItem(k); } catch { /* navigation privée : tant pis */ } };
const notee = () => { const s = lis(localStorage, CLE); return s && s.v === VERSION && Date.now() - s.t < VIE && s.r?.G?.h && OU[s.r.G.ph] ? s : null; };

const bouton = (id, t, d) => { const b = document.createElement('button'), e = document.createElement('small'); b.id = id; b.append(t, e); e.textContent = d; document.querySelector('#m-racine .liste').prepend(b); };
let vu = null;
/** Ce que le menu doit montrer dès qu'il s'ouvre, avant même que le jeu soit chargé : sinon la liste bougerait sous la main. Rend vrai si un ami l'a envoyé ici avec un code. */
export function accueille() {
  if (vu != null) return vu; const s = notee(), i = lis(sessionStorage, INVITE), code = (new URLSearchParams(location.search).get('code') || '').toUpperCase(), c = $('code');
  try { $('nom').value = localStorage.getItem('maquis-nom') || ''; } catch { /* navigation privée */ } if (derniere() != null) $('seul').lastElementChild.textContent = 'Avec les hommes du camp. Cette fois, tu pars d’une autre maison';
  c.onkeydown = e => { if (e.key === 'Enter') $('joindre').click(); }; c.onpaste = e => { /* il colle le lien entier : on n'en garde que le code */ const m = /code=([a-z]{4})/i.exec(e.clipboardData?.getData('text') || ''); if (m) { e.preventDefault(); e.target.value = m[1].toUpperCase(); } };
  if (s) bouton('suite', 'Reprendre la partie', `${OU[s.r.G.ph]}, ${depuis(s.t)}${s.autre ? `, avec ${s.autre.name}` : ''}`); if (i) bouton('retour', 'Revenir dans la partie', `Celle du code ${i.code}`);
  if (!(vu = /^[A-Z]{4}$/.test(code) && !i)) return vu; c.value = code; $('err').textContent = `On t’invite dans la partie ${code}. Écris ton nom, puis clique sur Rejoindre.`; return vu;
}
/** La page s'est rouverte pour rejouer : le menu le dit tout de suite, et repart (plus bas) s'en charge dès que le jeu est là. */
export function rejoue(m) {
  const r = lis(sessionStorage, REJOUE); if (!r) return; if (!r.code) { $('seul').click(); return; }
  m.va('deux'); $('nom').value = r.nom; document.querySelectorAll('#accueil button:not(.ret)').forEach(b => { b.disabled = true; }); $('err').textContent = r.hote ? 'On rouvre la partie…' : `On retrouve ${r.avec || 'l’autre joueur'}…`;
}

export class Liaison {
  constructor(j) {
    this.j = j; const n = j.net; this.attend = null; this.coupe = false; this.tn = 0;
    n.on('absent', p => { if (j.lancee && !this.finie) { this.attend = p; this.montre(); } else n.oublie(p.id); });
    n.on('coupure', () => { if (this.finie) return; if (j.lancee) { this.coupe = true; this.montre(); } else $('err').textContent = 'On a perdu l’autre joueur. On le rappelle…'; });
    n.on('retour', () => { if (this.coupe) j.info('La liaison est revenue.'); else if (!j.lancee) $('err').textContent = 'Retrouvé. L’autre joueur doit lancer la partie.'; this.coupe = false; this.montre(); });
    n.on('lost', () => { this.coupe = false; this.montre(); ecris(sessionStorage, INVITE, null); });
    n.on('rejoue', m => { if (m.id === n.self.id) return; this.veut = 1; if (document.hidden) this.signale(`${j.autre()?.name || 'L’autre joueur'} veut rejouer`); this.bouton(); this.repars(); });
    for (const e of ['leave', 'lost', 'coupure', 'retour']) n.on(e, () => { if (this.finie) { if (!this.la()) this.veux = this.veut = 0; this.bouton(); } });
    addEventListener('pagehide', () => { this.note(true); n.leave(); });
    j.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!j.lancee) return; this.note(true); j.fin('L’image s’est arrêtée', 'La carte graphique a lâché. Reviens au menu : tu pourras reprendre la partie où tu en étais.'); });
    this.cachee(); this.menu();
  }
  get finie() { return !$('fin').hidden || ['noms', 'fin'].includes(this.j.G.ph); }
  /** Le monde s'arrête, pour l'un comme pour l'autre, tant qu'il manque quelqu'un. */
  get fige() { return !!this.attend || this.coupe; }
  montre() {
    const e = $('lien'), a = this.attend; e.hidden = !this.fige; if (e.hidden) return; this.j.key = {}; this.j.clic(false);
    const [t, s, k] = a ? [`On attend ${a.name}`, `Sa page s’est fermée, ou la connexion est tombée. Rien n’est perdu : la partie reprend dès son retour. S’il doit retaper le code, c’est ${this.j.net.self.code}.`, '<kbd>E</kbd> Continuer sans attendre'] : ['La liaison est tombée', 'On rappelle l’autre joueur. S’il recharge sa page, cela peut prendre une minute.', '<kbd>Échap</kbd> Menu'];
    e.querySelector('strong').textContent = t; e.querySelector('p').textContent = s; e.querySelector('div').innerHTML = k;
  }
  touche(c) { if (c === 'KeyE' && this.attend) this.sans(); }
  /** On n'attend plus : ce que portait l'absent est posé par terre, la partie continue. Il peut encore revenir. */
  sans() { const a = this.attend; this.attend = null; this.montre(); this.j.net.oublie(a.id); }
  revient(p) { if (this.attend?.id === p.id) { this.attend = null; this.montre(); } }

  // ---------- rejouer
  /** L'autre joueur, s'il est encore au bout du fil. */
  la() { const a = this.j.autre(); return a && !a.absent && this.j.net.connected ? a : null; }
  /** Le bouton de la dernière page. Seul, on repart d'une autre maison. À deux, il faut que les deux le veuillent : personne n'est tiré de sa lecture. */
  bouton() {
    const j = this.j, a = this.la(), b = $('reprise'), autre = derniere() === j.v2.h.maison(); b.disabled = !!a && !!this.veux;
    b.textContent = !a ? j.duo || !autre ? 'Rejouer depuis le début' : 'Rejouer, depuis une autre maison' : this.veux ? `On attend ${a.name}…` : this.veut ? `Rejouer : ${a.name} t’attend` : autre ? 'Rejouer à deux, en échangeant vos maisons' : 'Rejouer à deux';
  }
  rejoue() {
    const j = this.j, n = j.net; if (!this.la()) { ecris(sessionStorage, REJOUE, j.duo ? null : { seul:1 }); location.reload(); return; }
    this.veux = 1; const m = { t:'rejoue', id:n.self.id }; if (n.isHost) n.broadcast(m); else n.send(m); this.bouton(); this.repars();
  }
  /** Les deux le veulent : les deux pages se rouvrent. */
  repars() { const j = this.j, n = j.net; if (!this.veux || !this.veut) return; ecris(sessionStorage, REJOUE, { code:n.self.code, nom:j.nom, avec:this.la()?.name, hote:n.isHost ? 1 : 0 }); setTimeout(() => location.reload(), 500); }
  /** La page s'est rouverte pour rejouer. Seul, la partie part tout de suite ; à deux, on se retrouve sous le même code, et elle part quand les deux sont là. */
  async repart() {
    const j = this.j, r = lis(sessionStorage, REJOUE); ecris(sessionStorage, REJOUE, null); if (!r) return; if (!r.code) { if (!j.accueil) $('seul').click(); return; }
    j.m.va('deux'); $('nom').value = r.nom; if (r.hote) { this.hote = 1; j.ouvre(r.code); return; }
    $('code').value = r.code; document.querySelectorAll('#accueil button:not(.ret)').forEach(b => { b.disabled = true; }); $('err').textContent = `On retrouve ${r.avec || 'l’autre joueur'}…`; const moi = this.quete = {}; await j.S.fond;
    for (let k = 0; k < 90 && this.quete === moi; k++) { try { await j.net.join(r.nom, r.code); if (this.quete !== moi) return; j.nom = r.nom; j.role('Boby'); this.rejoint(r.code, r.nom); $('err').textContent = 'Retrouvé. La partie va commencer.'; return; } catch { await new Promise(f => setTimeout(f, 2000)); } }
    if (this.quete === moi) this.libre('L’autre joueur n’a pas rouvert la partie. Demande-lui un nouveau code.');
  }

  // ---------- noter la partie, la rouvrir
  pas() { this.note(); const S = this.j.v2.seq; if (this.place && (S ? S.fait && !S.entre : !this.j.fondu && !this.j.v2.bloque)) { /* sur le noir : on se retrouve où l'on était, sans se voir sauter */ const [x, z, r] = this.place; this.place = null; this.j.quitte(); this.j.c.poser(...L.pousse(this.j.obs, x, z), r); this.j.cy = r; } }
  /** vite : la page se ferme, on n'attend pas le prochain tour. */
  note(vite) {
    const j = this.j, n = j.net, t = Date.now(); if (!n.isHost || !j.lancee || !vite && t - this.tn < 2500) return; this.tn = t;
    if (this.finie && $('fint').textContent !== 'L’image s’est arrêtée') { ecris(localStorage, CLE, null); return; } if (!j.partie.G.h) return;
    const a = j.autre(); ecris(localStorage, CLE, { v:VERSION, t, nom:j.nom, code:n.self.code, autre:a ? { id:a.id, name:a.name } : null, moi:[j.c.x, j.c.z, j.c.ry], r:j.partie.cliche() });
  }
  menu() {
    this.invite = accueille(); const s = notee(), i = lis(sessionStorage, INVITE), a = $('suite'), b = $('retour');
    if (a) a.onclick = () => this.reprends(s, a.lastElementChild, a); if (b) b.onclick = () => this.reviens(i, b.lastElementChild, b);
  }
  /** Le code et un lien à envoyer : l'ami clique, il n'a plus que son nom à écrire. */
  salon(c) {
    const b = $('copier'), t = b.textContent = 'Copier le lien à lui envoyer';
    b.onclick = async () => { b.textContent = await this.copie(c) || 'Lien copié'; setTimeout(() => { b.textContent = t; }, 6000); };
  }
  /** Met le lien de la partie dans le presse-papiers ; s'il ne veut pas, on rend le lien, à recopier. */
  async copie(c) { const u = location.href.split(/[?#]/)[0] + '?code=' + c; try { await navigator.clipboard.writeText(u); return ''; } catch { return u; } }
  rejoint(code, nom) { this.quete = null; ecris(sessionStorage, INVITE, code && { code, nom }); }
  /** Au salon : nom, celui qui vient d'arriver ; null, on l'attend encore, et l'on peut commencer sans lui. */
  attendu(nom) { $('attend').textContent = nom ? `${nom} est là. Vous pouvez commencer.` : 'En attente de l’autre joueur…'; $('partir').textContent = nom ? 'Commencer la partie' : 'Commencer sans l’attendre'; if (nom && !this.j.lancee) this.signale(`${nom} est là`); }
  /** On n'a pas pu rejoindre, ou l'on a été renvoyé : le menu est de nouveau à nous. */
  libre(t) { $('err').textContent = t; document.querySelectorAll('#accueil button').forEach(b => { b.disabled = false; }); }
  /** Il se passe quelque chose pendant qu'on est dans un autre onglet : deux coups de sifflet, et le titre de la page le dit jusqu'au retour. */
  signale(t) { this.j.v2.h.s.sifflet(2); if (!document.hidden) return; document.title = '● ' + t; document.addEventListener('visibilitychange', () => { document.title = TITRE; }, { once:true }); }
  async reprends(s, e, b) {
    const j = this.j, n = j.net; if (j.S.fond && !await attends(complet, 1, 'Reprendre')) return; j.nom = n.self.name = s.nom || 'Maquisard'; j.son.pret(); if (s.autre) {
      b.disabled = true; e.textContent = 'On rouvre la partie…'; const c = await n.host(j.nom, s.code); b.disabled = false;
      if (!c) { e.textContent = `Le serveur de mise en relation ne répond pas. Clique encore pour continuer sans ${s.autre.name}.`; s.autre = null; s.seul = 1; return; }
      n.players.set(s.autre.id, { ...s.autre, pos:null, absent:true }); j.duo = true; this.attend = { ...s.autre };
    } else n.players.set(n.self.id, { id:n.self.id, name:j.nom, pos:null });
    j.partie.reprend(s.r, Date.now() - s.t); if (s.seul) for (const id of j.partie.inconnus()) j.partie.parti(id); this.place = s.moi; j.lance(true); this.montre();
  }
  async reviens(i, e, b) {
    const j = this.j, n = j.net; j.nom = i.nom; j.son.pret(); b.disabled = true; e.textContent = `On cherche la partie ${i.code}…`; await j.S.fond;
    for (let k = 0; ; k++) { try { await n.join(i.nom, i.code); j.role('Boby'); e.textContent = 'Retrouvée.'; return; } catch (x) { if (k > 11) { b.disabled = false; e.textContent = x.message + ' Demande à l’autre joueur s’il a rouvert la partie.'; return; } await new Promise(r => setTimeout(r, 2000)); } }
  }

  // ---------- fenêtre cachée : le navigateur n'appelle plus la boucle d'images ; une horloge à part fait avancer le jeu, sans dessiner
  cachee() {
    const j = this.j; let w = null, der = 0; const tour = () => {
      if (!document.hidden) return; const t = performance.now() / 1000; let r = Math.min(1.2, t - der), q = t - r; der = t; if (!j.lancee || !j.autre() || this.finie) return; for (; r > .001; r -= .05) { const d = Math.min(.05, r); q += d; j.pas(d, q); }
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { w?.postMessage(0); return; } if (!j.lancee) return; der = performance.now() / 1000; if (!j.autre()) { this.note(true); j.son.pause(true); return; }
      try { if (!w) { w = new Worker(URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),e.data)}'], { type:'text/javascript' }))); w.onmessage = tour; } w.postMessage(40); } catch { /* sans horloge, le jeu attend le retour de la fenêtre */ }
    });
  }
}
