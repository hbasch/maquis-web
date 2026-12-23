// Le multi : un joueur héberge la partie dans son navigateur (PeerJS / WebRTC), les autres s'y connectent
// avec un code de 4 lettres. L'hôte fait foi pour l'état de la partie ; chacun envoie sa position.
// Sans réseau, on joue seul : l'hôte se parle à lui-même, le code de la partie ne change pas.
import { Peer } from 'peerjs';

const PREFIX = 'maquis-vercors-1943-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
// Essais : ?peer=hote:port pour passer par un serveur PeerJS local au lieu du serveur public.
const LOCAL = (() => { try { const q = new URLSearchParams(location.search).get('peer'); if (!q) return {}; const [host, port] = q.split(':'); return { host, port: +port, path: '/', secure: false }; } catch { return {}; } })();

export function createNet({ params }) {
  const listeners = new Map();
  const players = new Map();      // id -> { id, name, pos: [x, y, z, yaw], carrying }
  const conns = new Map();        // hôte : id -> DataConnection
  let peer = null, hostConn = null;
  const self = { id: 'solo', name: 'Maquisard', host: true, code: null, status: 'seul' };

  const emit = (type, msg, from) => (listeners.get(type) || []).forEach((fn) => fn(msg, from));
  const on = (type, fn) => { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); };

  function roster() { return [...players.values()].map((p) => ({ id: p.id, name: p.name })); }
  function broadcast(msg) { for (const c of conns.values()) if (c.open) c.send(msg); }

  /** Messages reçus par l'hôte (de lui-même ou d'un client). */
  function hostReceive(msg, from) {
    if (msg.t === 'hello') {
      players.set(from, { id: from, name: msg.name || 'Maquisard', pos: null });
      broadcast({ t: 'roster', list: roster() });
      emit('roster', roster());
      emit('join', { id: from, name: msg.name });
      return;
    }
    if (msg.t === 'pos') {
      const p = players.get(from);
      if (p) { p.pos = msg.p; p.carrying = msg.c; }
      return;
    }
    // Les autres (actions, notes, sifflet) passent par le jeu de l'hôte.
    emit(msg.t, msg, from);
  }

  function makeCode() { let s = ''; for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return s; }

  const api = {
    self, players, on, emit,
    get isHost() { return self.host; },
    roster,
    /** Héberger : renvoie le code, ou null si le serveur de mise en relation est injoignable (on joue seul). */
    host(name) {
      self.name = name; self.host = true;
      self.code = makeCode();
      players.set(self.id, { id: self.id, name, pos: null });
      return new Promise((resolve) => {
        try { peer = new Peer(PREFIX + self.code, { debug: 1, ...LOCAL }); } catch (e) { self.status = 'seul (réseau indisponible)'; resolve(null); return; }
        const fail = setTimeout(() => { self.status = 'seul (réseau indisponible)'; resolve(null); }, 9000);
        peer.on('open', () => {
          clearTimeout(fail);
          self.status = 'hôte';
          resolve(self.code);
        });
        peer.on('error', (err) => { console.warn('[net]', err.type, err.message); if (err.type === 'unavailable-id') { self.code = makeCode(); } });
        peer.on('connection', (c) => {
          c.on('open', () => conns.set(c.peer, c));
          c.on('data', (msg) => hostReceive(msg, c.peer));
          c.on('close', () => {
            conns.delete(c.peer);
            const p = players.get(c.peer);
            players.delete(c.peer);
            broadcast({ t: 'roster', list: roster() });
            emit('roster', roster());
            if (p) emit('leave', { id: c.peer, name: p.name });
          });
        });
      });
    },
    /** Rejoindre la partie d'un ami par son code. */
    join(name, code) {
      self.name = name; self.host = false;
      self.code = code.toUpperCase().trim();
      return new Promise((resolve, reject) => {
        peer = new Peer(undefined, { debug: 1, ...LOCAL });
        const fail = setTimeout(() => reject(new Error('Pas de réponse de la partie ' + self.code)), 12000);
        peer.on('error', (err) => { clearTimeout(fail); reject(new Error(err.type === 'peer-unavailable' ? `Aucune partie « ${self.code} »` : err.message)); });
        peer.on('open', (id) => {
          self.id = id;
          hostConn = peer.connect(PREFIX + self.code, { reliable: true });
          hostConn.on('open', () => {
            clearTimeout(fail);
            self.status = 'connecté';
            hostConn.send({ t: 'hello', name });
            resolve(self.code);
          });
          hostConn.on('data', (msg) => {
            if (msg.t === 'roster') { players.clear(); for (const p of msg.list) players.set(p.id, { ...p, pos: null }); emit('roster', msg.list); return; }
            if (msg.t === 'poses') { for (const [id, pos, c] of msg.list) { const p = players.get(id); if (p) { p.pos = pos; p.carrying = c; } } return; }
            emit(msg.t, msg, 'host');
          });
          hostConn.on('close', () => { self.status = 'déconnecté'; emit('lost', {}); });
        });
      });
    },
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
    /** Quitter proprement : l'autre joueur est prévenu tout de suite. */
    leave() { for (const c of conns.values()) c.close(); hostConn?.close(); peer?.destroy(); },
    get connected() { return self.host ? conns.size : hostConn?.open ? 1 : 0; },
  };
  return api;
}
