// Le multi : un joueur héberge la partie dans son navigateur (PeerJS / WebRTC), les autres s'y connectent
// avec un code de 4 lettres. L'hôte fait foi pour l'état de la partie ; chacun envoie sa position.
// Sans réseau, on joue seul : l'hôte se parle à lui-même, le code de la partie ne change pas.
// Une liaison qui saute n'est pas la fin : celui qui a rejoint rappelle tout seul, l'hôte le reconnaît à son identité et garde sa place.
import { Peer } from 'peerjs';

const PREFIX = 'maquis-vercors-1943-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SILENCE = 20000;   // sans un mot pendant ce temps (ms), la liaison est morte
const RAPPEL = 240000;   // on rappelle l'hôte pendant ce temps : il a pu recharger sa page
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
  let peer = null, hostConn = null, parti = false, vuHote = 0, erreur = null;
  const self = { id: 'solo', name: 'Maquisard', host: true, code: null, status: 'seul' };

  const emit = (type, msg, from) => (listeners.get(type) || []).forEach((fn) => fn(msg, from));
  const on = (type, fn) => { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); };
  const dort = (ms) => new Promise((r) => setTimeout(r, ms));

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
    c.on('data', (msg) => {
      c.vu = Date.now();
      if (msg.t === 'ping') return;
      if (msg.t === 'hello') {
        const id = c.joueur = msg.id || c.peer, vieille = conns.get(id), la = players.get(id);
        conns.set(id, c); if (vieille && vieille !== c) vieille.close();
        players.set(id, { id, name: msg.name || 'Maquisard', pos: la?.pos || null });
        broadcast({ t: 'roster', list: roster() });
        emit('roster', roster());
        emit('join', { id, name: msg.name, retour: !!la });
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

  /** Celui qui a rejoint : ouvre une liaison avec l'hôte. */
  function relie() {
    return new Promise((ok, non) => {
      let c = null, fini = false;
      const rate = (m) => { if (fini) return; fini = true; clearTimeout(trop); erreur = null; try { c?.close(); } catch { /* déjà fermée */ } non(new Error(m)); };
      const trop = setTimeout(() => rate('Pas de réponse de la partie ' + self.code), 12000);
      const vise = () => {
        c = peer.connect(PREFIX + self.code, { reliable: true });
        c.on('open', () => {
          if (fini) { c.close(); return; } fini = true; clearTimeout(trop); erreur = null;
          hostConn = c; vuHote = Date.now(); c.send({ t: 'hello', name: self.name, id: self.id }); ok(self.code);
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
      erreur = (err) => rate(err.type === 'peer-unavailable' ? `Aucune partie « ${self.code} »` : err.message);
      if (peer && !peer.destroyed && !peer.disconnected && peer.open) { vise(); return; }
      try { peer?.destroy(); } catch { /* déjà détruit */ }
      const p = peer = new Peer(undefined, { debug: 1, ...LOCAL });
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
    self, players, on, emit,
    get isHost() { return self.host; },
    roster,
    /** Héberger : renvoie le code, ou null si le serveur de mise en relation est injoignable (on joue seul). code : celui d'une partie qu'on rouvre. */
    host(name, code) {
      self.name = name; self.host = true;
      self.code = code || makeCode();
      players.set(self.id, { id: self.id, name, pos: null });
      return new Promise((resolve) => {
        let fini = false; const rend = (v) => { if (fini) return; fini = true; clearTimeout(fail); if (!v) { self.status = 'seul (réseau indisponible)'; self.code = null; try { peer?.destroy(); } catch { /* rien à fermer */ } } resolve(v); };
        const fail = setTimeout(() => rend(null), code ? 25000 : 9000);
        const ouvre = () => {
          if (fini) return; let p; try { p = peer = new Peer(PREFIX + self.code, { debug: 1, ...LOCAL }); } catch { rend(null); return; }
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
      self.name = name; self.host = false; self.id = MOI; parti = false;
      self.code = code.toUpperCase().trim();
      await relie(); self.status = 'connecté'; return self.code;
    },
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
      const ferme = () => { for (const c of conns.values()) c.close(); hostConn?.close(); peer?.destroy(); };
      if (adieu) setTimeout(ferme, 120); else ferme();
    },
    get connected() { return self.host ? conns.size : hostConn?.open ? 1 : 0; },
  };
  return api;
}
