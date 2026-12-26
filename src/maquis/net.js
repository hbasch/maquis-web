// Le multi : un joueur héberge la partie dans son navigateur (PeerJS / WebRTC), les autres s'y connectent
// avec un code de 4 lettres. L'hôte fait foi pour l'état de la partie ; chacun envoie sa position.
// Sans réseau, on joue seul : l'hôte se parle à lui-même, le code de la partie ne change pas.
// Une liaison qui saute n'est pas la fin : celui qui a rejoint rappelle tout seul, l'hôte le reconnaît à son identité et garde sa place.
import { Peer, util } from 'peerjs';

const PREFIX = 'maquis-vercors-1943-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SILENCE = 20000;   // sans un mot pendant ce temps (ms), la liaison est morte
const RAPPEL = 240000;   // on rappelle l'hôte pendant ce temps : il a pu recharger sa page
// La version de la page (outils/alleger.mjs) : deux amis dont les pages n'ont pas les mêmes règles ne jouent pas à la même partie.
const VERSION = globalThis.__version || '';
// Les serveurs qui disent à un navigateur sous quelle adresse sa box le montre : ceux de PeerJS, et un de plus si le premier se tait.
const ICE = { ...util.defaultConfig, iceServers:[...util.defaultConfig.iceServers, { urls:'stun:stun.cloudflare.com:3478' }] };
// Pourquoi l'on n'a pas pu rejoindre : une phrase à lire, et ce qu'on peut y faire.
const RATE = {
  inconnue:(c) => `Aucune partie « ${c} ». Vérifie le code et réessaie.`,
  muette:(c) => `Pas de réponse de la partie ${c}. L’autre joueur a peut-être fermé sa page. Réessaie.`,
  serveur:() => 'Le serveur de mise en relation ne répond pas. Réessaie dans un instant.',
  mur:(c) => `La partie ${c} est bien là, mais aucun passage ne s’ouvre entre vos deux connexions Internet. Coupe ton VPN si tu en as un. Sinon, que l’un de vous deux passe par le partage de connexion de son téléphone, et réessaie.`,
};
// Essais : ?peer=hote:port pour passer par un serveur PeerJS local au lieu du serveur public.
const LOCAL = (() => { try { const q = new URLSearchParams(location.search).get('peer'); if (!q) return {}; const [host, port] = q.split(':'); return { host, port: +port, path: '/', secure: false }; } catch { return {}; } })();
// Qui l'on est : tient tant que l'onglet vit, même si la page est rechargée.
const MOI = (() => {
  const neuf = () => 'j' + Math.random().toString(36).slice(2, 12);
  try { const v = sessionStorage.getItem('maquis-moi') || neuf(); sessionStorage.setItem('maquis-moi', v); return v; } catch { return neuf(); }
})();

/** params.garde : quand un joueur disparaît, l'hôte le garde dans la liste (évènement « absent ») jusqu'à son retour ou jusqu'à oublie(id). Sinon il est rayé tout de suite (évènement « leave »). */
export function createNet({ params = {} }) {
  const listeners = new Map();
  const players = new Map();      // id -> { id, name, pos: [x, y, z, yaw], carrying, absent }
  const conns = new Map();        // hôte : id du joueur -> DataConnection
  let peer = null, hostConn = null, parti = false, vuHote = 0, erreur = null, essai = 0;
  const self = { id: 'solo', name: 'Maquisard', host: true, code: null, status: 'seul' };

  const emit = (type, msg, from) => (listeners.get(type) || []).forEach((fn) => fn(msg, from));
  const on = (type, fn) => { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); };
  const dort = (ms) => new Promise((r) => setTimeout(r, ms));
  const seul = () => Object.assign(self, { id: 'solo', host: true, code: null, status: 'seul' });

  function roster() { return [...players.values()].map((p) => ({ id: p.id, name: p.name })); }
  function broadcast(msg) { for (const c of conns.values()) if (c.open) c.send(msg); }
  function rayer(id) { const p = players.get(id); players.delete(id); broadcast({ t: 'roster', list: roster() }); emit('roster', roster()); if (p) emit('leave', { id, name: p.name }); }

  /** Messages reçus par l'hôte (de lui-même ou d'un client). */
  function hostReceive(msg, from) {
    if (msg.t === 'pos') {
      const p = players.get(from);
      if (p) { p.pos = msg.p; p.carrying = msg.c; }
      return;
    }
    // Les autres (actions, notes, sifflet) passent par le jeu de l'hôte.
    emit(msg.t, msg, from);
  }

  /** Hôte : quelqu'un appelle. Il dit d'abord qui il est ; s'il était déjà là, sa nouvelle liaison remplace l'ancienne. */
  function accueille(c) {
    c.vu = Date.now();
    // on a frappé, mais la liaison ne s'ouvre pas : l'hôte doit le savoir, sinon il attend pour rien
    let su = false; const mur = () => { clearTimeout(porte); if (!su && !parti && !conns.size) emit('mur', {}); su = true; }, porte = setTimeout(mur, 14000);
    c.on('open', () => { su = true; clearTimeout(porte); }); c.on('close', mur);
    c.on('data', (msg) => {
      c.vu = Date.now();
      if (msg.t === 'ping') return;
      if (msg.t === 'hello') {
        const id = c.joueur = msg.id || c.peer, vieille = conns.get(id), la = players.get(id);
        conns.set(id, c); if (vieille && vieille !== c) vieille.close();
        players.set(id, { id, name: msg.name || 'Maquisard', pos: la?.pos || null });
        broadcast({ t: 'roster', list: roster() });
        emit('roster', roster());
        emit('join', { id, name: msg.name, retour: !!la, v: msg.v || '' });
        return;
      }
      if (msg.t === 'adieu') { c.adieu = true; c.close(); return; }
      if (c.joueur) hostReceive(msg, c.joueur);
    });
    c.on('close', () => {
      const id = c.joueur; if (!id || conns.get(id) !== c) return; // une ancienne liaison, déjà remplacée
      conns.delete(id); const p = players.get(id); if (!p) return;
      if (params.garde && !c.adieu) { p.absent = true; emit('absent', { id, name: p.name }); } else rayer(id);
    });
  }
  /** La liaison avec le serveur de mise en relation est tombée : on la reprend, sinon plus personne ne peut revenir. */
  function renoue(p, n = 0) { setTimeout(() => { if (parti || p !== peer || p.destroyed || !p.disconnected) return; try { p.reconnect(); } catch { /* on réessaiera */ } renoue(p, n + 1); }, Math.min(1000 + n * 1500, 8000)); }

  function makeCode() { let s = ''; for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return s; }

  /** Fait f au bout de n secondes où la page répond. Occupée à monter le camp, elle ne lit pas les réponses déjà arrivées : ce temps-là ne compte pas. */
  function dans(n, f) { const t = setInterval(() => { if (--n > 0) return; clearInterval(t); f(); }, 1000); return t; }

  /** Celui qui a rejoint : ouvre une liaison avec l'hôte. */
  function relie() {
    return new Promise((ok, non) => {
      let c = null, fini = false, trop = 0;
      const rate = (quoi) => { if (fini) return; fini = true; clearInterval(trop); erreur = null; try { c?.close(); } catch { /* déjà fermée */ } non(Object.assign(new Error(RATE[quoi](self.code)), { quoi })); };
      // L'hôte a répondu par le serveur : la partie existe, il ne manque qu'un chemin entre les deux connexions. On le cherche plus longtemps.
      const trouvee = () => !!c?.peerConnection?.remoteDescription;
      trop = dans(4, () => { if (trouvee()) emit('passage', {}); trop = dans(8, () => { if (trouvee()) trop = dans(12, () => rate('mur')); else rate(peer?.open ? 'muette' : 'serveur'); }); });
      const vise = () => {
        c = peer.connect(PREFIX + self.code, { reliable: true }); c.on('error', () => rate('mur'));
        c.on('open', () => {
          if (fini || parti) { c.close(); return; } fini = true; clearInterval(trop); erreur = null;
          hostConn = c; vuHote = Date.now(); c.send({ t: 'hello', name: self.name, id: self.id, v: api.version }); ok(self.code);
        });
        c.on('data', (msg) => {
          vuHote = Date.now();
          if (msg.t === 'ping') return;
          if (msg.t === 'adieu') { parti = true; self.status = 'déconnecté'; emit('lost', { adieu: true }); return; }
          if (msg.t === 'roster') { const avant = new Map(players); players.clear(); for (const p of msg.list) players.set(p.id, { ...p, pos: avant.get(p.id)?.pos || null }); emit('roster', msg.list); return; }
          if (msg.t === 'poses') { for (const [id, pos, k] of msg.list) { const p = players.get(id); if (p) { p.pos = pos; p.carrying = k; } } return; }
          emit(msg.t, msg, 'host');
        });
        c.on('close', () => { if (hostConn === c) { hostConn = null; retrouve(); } });
      };
      erreur = (err) => rate(err.type === 'peer-unavailable' ? 'inconnue' : err.type === 'webrtc' ? 'mur' : 'serveur');
      if (peer && !peer.destroyed && !peer.disconnected && peer.open) { vise(); return; }
      try { peer?.destroy(); } catch { /* déjà détruit */ }
      const p = peer = new Peer(undefined, { debug: 1, config: ICE, ...LOCAL });
      p.on('open', vise); p.on('error', (err) => { if (p === peer) erreur?.(err); });
    });
  }
  /** La liaison est tombée : on rappelle, longtemps. L'hôte recharge peut-être sa page. */
  async function retrouve() {
    if (parti) return; const fin = Date.now() + RAPPEL; self.status = 'coupé'; emit('coupure', {});
    while (!parti && Date.now() < fin) {
      try { await relie(); self.status = 'connecté'; emit('retour', {}); return; } catch { await dort(1800); }
    }
    if (!parti) { parti = true; self.status = 'déconnecté'; emit('lost', {}); }
  }
  // Un mot toutes les deux secondes : une liaison morte ne prévient pas toujours.
  // Si c'est notre page qui s'est figée (un chargement lourd), le silence vient de nous : on ne le reproche pas à l'autre.
  let tour = Date.now();
  setInterval(() => {
    const t = Date.now(), fige = t - tour - 2000; tour = t;
    if (fige > 1500) { vuHote += fige; for (const c of conns.values()) c.vu += fige; }
    if (self.host) for (const c of [...conns.values()]) { if (t - c.vu > SILENCE) c.close(); else if (c.open) c.send({ t: 'ping' }); }
    else if (hostConn) { if (t - vuHote > SILENCE) hostConn.close(); else if (hostConn.open) hostConn.send({ t: 'ping' }); }
  }, 2000);

  const api = {
    self, players, on, emit, version: VERSION,
    get isHost() { return self.host; },
    roster,
    /** Héberger : renvoie le code, ou null si le serveur de mise en relation est injoignable (on joue seul). code : celui d'une partie qu'on rouvre. */
    host(name, code) {
      if (peer) api.raz(); essai++;
      self.name = name; self.host = true; parti = false;
      self.code = code || makeCode();
      players.set(self.id, { id: self.id, name, pos: null });
      return new Promise((resolve) => {
        let fini = false, mien = null; const rend = (v) => { if (fini) return; fini = true; clearInterval(fail); if (!v && mien === peer) { self.status = 'seul (réseau indisponible)'; self.code = null; try { mien?.destroy(); } catch { /* rien à fermer */ } } resolve(v); };
        const fail = dans(code ? 25 : 9, () => rend(null));
        const ouvre = () => {
          if (fini || parti) return; let p; try { p = mien = peer = new Peer(PREFIX + self.code, { debug: 1, config: ICE, ...LOCAL }); } catch { rend(null); return; }
          p.on('open', () => { self.status = 'hôte'; rend(self.code); });
          p.on('error', (err) => {
            console.warn('[net]', err.type, err.message);
            // le nom est pris : un autre code, ou, si l'on rouvre sa partie, on attend que le serveur oublie la page d'avant
            if (err.type === 'unavailable-id' && !fini) { try { p.destroy(); } catch { /* déjà détruit */ } if (!code) self.code = makeCode(); setTimeout(ouvre, code ? 1500 : 60); }
          });
          p.on('disconnected', () => { if (self.status === 'hôte') renoue(p); });
          p.on('connection', accueille);
        };
        ouvre();
      });
    },
    /** Rejoindre la partie d'un ami par son code. */
    async join(name, code) {
      if (peer && self.host) api.raz(); const moi = ++essai;
      self.name = name; self.host = false; self.id = MOI; parti = false;
      self.code = code.toUpperCase().trim();
      try { await relie(); } catch (e) { if (moi === essai) seul(); throw e; }
      self.status = 'connecté'; return self.code;
    },
    /** Au menu, on renonce : la partie ouverte ou cherchée se ferme. On redevient seul, libre d'en ouvrir ou d'en rejoindre une autre. */
    raz() { essai++; api.leave(true); peer = hostConn = erreur = null; conns.clear(); players.clear(); seul(); },
    /** Hôte : celui-là ne peut pas jouer (t : pourquoi). On le lui dit, puis sa liaison se ferme. */
    refuse(id, t) { const c = conns.get(id); if (c?.open) c.send({ t, id }); conns.delete(id); players.delete(id); broadcast({ t: 'roster', list: roster() }); setTimeout(() => c?.close(), 500); },
    /** Hôte : on n'attend plus celui qui a disparu. */
    oublie(id) { const p = players.get(id); if (p?.absent) rayer(id); },
    /** Hôte : b prend la place de a, qu'on attendait. */
    remplace(a, b) { const p = players.get(a), q = players.get(b); if (!p || !q) return; q.pos = p.pos; players.delete(a); broadcast({ t: 'roster', list: roster() }); emit('roster', roster()); },
    /** Envoie à l'hôte (qui peut être soi-même). */
    send(msg) {
      if (self.host) hostReceive(msg, self.id);
      else if (hostConn?.open) hostConn.send(msg);
    },
    /** L'hôte diffuse à tous (et à lui-même). */
    broadcast(msg) {
      if (!self.host) return;
      broadcast(msg);
      emit(msg.t, msg, 'host');
    },
    /** Position locale ; l'hôte renvoie toutes les positions ~10 fois par seconde. */
    tickPositions(pos, carrying) {
      if (self.host) {
        const me = players.get(self.id);
        if (me) { me.pos = pos; me.carrying = carrying; }
        broadcast({ t: 'poses', list: [...players.values()].filter((p) => p.pos).map((p) => [p.id, p.pos, p.carrying]) });
      } else if (hostConn?.open) hostConn.send({ t: 'pos', p: pos, c: carrying });
    },
    /** La page se ferme ou se recharge : l'autre est prévenu tout de suite. adieu : on quitte pour de bon, il ne nous attend pas. */
    leave(adieu) {
      parti = true;
      if (adieu) { broadcast({ t: 'adieu' }); if (hostConn?.open) hostConn.send({ t: 'adieu' }); }
      const l = [...conns.values()], h = hostConn, p = peer, ferme = () => { for (const c of l) c.close(); h?.close(); p?.destroy(); }; // ceux d'aujourd'hui : une autre partie peut s'ouvrir entre-temps
      if (adieu) setTimeout(ferme, 120); else ferme();
    },
    get connected() { return self.host ? conns.size : hostConn?.open ? 1 : 0; },
  };
  return api;
}
