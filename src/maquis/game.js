// La boucle du prototype, tenue par l'hôte :
// radio (message personnel) -> balisage du L de 4 feux -> attente de l'avion -> largage -> ramassage à deux
// -> conteneur à la cache. Le chef change à chaque étape (chef tournant).

export const MESSAGE = 'Le bouquetin a deux cornes. Je répète : le bouquetin a deux cornes.';

const PHASES = {
  radio: {
    tod: 0.2, title: 'Écouter Londres',
    order: 'À 19 h 30, écoute les messages personnels au poste, sur la table près du feu. Si notre phrase passe, le terrain reçoit cette nuit.',
  },
  balisage: {
    tod: 0.6, title: 'Baliser le L',
    order: 'Notre phrase est passée : parachutage cette nuit sur la clairière au nord du camp. Allumez les 4 tas de bois : 3 feux rouges en ligne, le blanc en équerre au bout. Pas de lumière ailleurs.',
  },
  attente: {
    tod: 0.72, title: "Attendre l'avion",
    order: "Le L est allumé. Silence, on écoute le moteur. Quand il passe, regardez le ciel au-dessus du feu blanc.",
  },
  largage: { tod: 0.75, title: 'Le largage', order: "Il largue ! Suivez la corolle des yeux, ne restez pas dessous." },
  ramassage: {
    tod: 0.77, title: 'Ramasser le conteneur',
    order: 'Le conteneur pèse 150 kg : on le porte à deux (E chacun sur une poignée) jusqu\'à la cache du camp. Éteignez les feux après.',
  },
  fin: { tod: 0.8, title: 'Fin du prototype', order: 'Le conteneur est à la cache, sous les planches. Bon travail. Fin du prototype : la nuit suivante, on coupera la route.' },
};
const ORDER = ['radio', 'balisage', 'attente', 'largage', 'ramassage', 'fin'];

export function createGame({ net, camp, player, tod, sound, log }) {
  const listeners = { change: [], event: [], time: [] };
  const fire = (k, v) => listeners[k].forEach((fn) => fn(v));
  // État partagé (l'hôte l'écrit, tout le monde le lit).
  const S = {
    phase: 'radio', chef: null, chefName: '', step: 0,
    beacons: { f1: false, f2: false, f3: false, f4: false },
    container: { where: 'hidden', x: 0, z: 0, alt: 0, yaw: 0.3, carriers: [] },
    notes: [], archives: [], clock: 19 * 60 + 10,
  };
  let todTarget = PHASES.radio.tod;
  let timer = 0;              // minuterie de l'hôte pour la phase en cours
  let radioOn = 0;
  let planeT = -1;

  const fmt = (m) => `${Math.floor(m / 60)} h ${String(Math.floor(m % 60)).padStart(2, '0')}`;
  const D = camp.sites.drop, C = camp.sites.camp;

  // ------------------------------------------------------------------ côté hôte
  function publish() { net.broadcast({ t: 'state', s: S }); }
  function event(text, kind = 'info') { net.broadcast({ t: 'event', text, kind, at: fmt(S.clock) }); }
  function archive(text) { S.archives.push({ at: fmt(S.clock), text }); }

  function setChef() {
    const list = net.roster();
    const p = list[S.step % Math.max(1, list.length)];
    S.chef = p?.id ?? net.self.id;
    S.chefName = p?.name ?? net.self.name;
  }

  function go(phase) {
    S.phase = phase;
    S.step = ORDER.indexOf(phase);
    setChef();
    timer = 0;
    archive(`${PHASES[phase].title}. Chef : ${S.chefName}.`);
    publish();
    event(`Nouvel ordre (chef : ${S.chefName}) : ${PHASES[phase].title}`, 'order');
  }

  const near = (pos, spot, extra = 0.8) => pos && Math.hypot(pos[0] - spot.x, pos[2] - spot.z) < spot.r + extra;
  const posOf = (id) => net.players.get(id)?.pos;

  function act(msg, from) {
    const pos = posOf(from);
    const who = net.players.get(from)?.name ?? '?';
    if (msg.a === 'radio' && S.phase === 'radio' && near(pos, camp.spots.radio)) {
      if (radioOn) return;
      radioOn = 1;
      radioT = 0;
      net.broadcast({ t: 'radio', who });
    } else if (msg.a === 'light' && S.phase === 'balisage' && S.beacons[msg.id] === false && near(pos, camp.spots[msg.id])) {
      S.beacons[msg.id] = true;
      publish();
      event(`${who} allume le ${camp.beacons[msg.id].label}.`);
      if (Object.values(S.beacons).every(Boolean)) go('attente');
    } else if (msg.a === 'grab' && S.phase === 'ramassage') {
      const c = S.container;
      if (c.where === 'ground' || c.where === 'carried') {
        if (!near(pos, { x: c.x, z: c.z, r: 1.6 })) return;
        if (!c.carriers.includes(from) && c.carriers.length < 2) c.carriers.push(from);
        event(`${who} prend une poignée du conteneur (${c.carriers.length}/2).`);
        publish();
      }
    } else if (msg.a === 'release' && S.phase === 'ramassage') {
      const c = S.container;
      c.carriers = c.carriers.filter((id) => id !== from);
      if (!c.carriers.length) c.where = 'ground';
      publish();
    }
  }

  net.on('act', (msg, from) => { if (net.isHost) act(msg, from); });
  net.on('note', (msg, from) => {
    if (!net.isHost) return;
    S.notes.push({ x: msg.x, z: msg.z, label: String(msg.label || '').slice(0, 40), by: net.players.get(from)?.name ?? '?' });
    if (S.notes.length > 40) S.notes.shift();
    publish();
  });
  net.on('whistle', (msg, from) => {
    if (!net.isHost) return;
    const p = posOf(from);
    net.broadcast({ t: 'whistled', who: net.players.get(from)?.name ?? '?', x: p?.[0], z: p?.[2] });
  });
  net.on('join', () => { if (net.isHost) { publish(); } });

  let radioT = 0;
  function hostUpdate(dt) {
    if (radioOn && (radioT += dt) > 15) {
      radioOn = 0;
      archive(`Radio Londres, messages personnels : « ${MESSAGE} »`);
      go('balisage');
    }
    S.clock += dt * (S.phase === 'radio' ? 0.4 : 1.2);   // minutes de jeu
    timer += dt;
    const c = S.container;
    if (S.phase === 'attente' && timer > 12) { go('largage'); planeT = 0; net.broadcast({ t: 'plane' }); }
    if (S.phase === 'largage') {
      if (timer > 9 && c.where === 'hidden') {
        Object.assign(c, { where: 'air', x: D.cx + 6, z: D.cz + 2, alt: 140, yaw: 0.4, carriers: [] });
      }
      if (c.where === 'air') {
        c.alt -= dt * 6.5;
        c.x += dt * 0.6;
        if (c.alt <= 0) { c.alt = 0; c.where = 'ground'; net.broadcast({ t: 'landed' }); go('ramassage'); }
      }
    }
    if (S.phase === 'ramassage' && c.carriers.length) {
      // Il faut deux porteurs ; seul dans la partie, on traîne le conteneur à vitesse réduite.
      const alone = net.players.size === 1;
      const ps = c.carriers.map(posOf).filter(Boolean);
      if (ps.length >= 2 || (alone && ps.length === 1)) {
        c.where = 'carried';
        const mx = ps.reduce((a, p) => a + p[0], 0) / ps.length, mz = ps.reduce((a, p) => a + p[2], 0) / ps.length;
        c.x = mx; c.z = mz;
        if (ps.length >= 2) c.yaw = Math.atan2(ps[1][2] - ps[0][2], ps[1][0] - ps[0][0]);
      }
      if (Math.hypot(c.x - camp.spots.cache.x, c.z - camp.spots.cache.z) < camp.spots.cache.r) {
        c.where = 'hidden'; c.carriers = [];
        for (const k of Object.keys(S.beacons)) S.beacons[k] = false;
        go('fin');
        event('Le conteneur est caché. Les feux sont éteints.', 'order');
      }
    }
    publishTimer += dt;
    if (publishTimer > 0.1 && (S.phase === 'largage' || S.phase === 'ramassage')) { publishTimer = 0; publish(); }
    else if (publishTimer > 2) { publishTimer = 0; publish(); }
  }
  let publishTimer = 0;

  // ------------------------------------------------------------------ côté tous
  let applied = { beacons: {} };
  let shownPhase = null;
  function apply(s) {
    if (s !== S) Object.assign(S, s);
    for (const [id, lit] of Object.entries(S.beacons)) if (applied.beacons[id] !== lit) { camp.setBeacon(id, lit); if (lit) sound.crackle(); applied.beacons[id] = lit; }
    camp.placeContainer(S.container);
    player.state.carrying = S.container.carriers?.includes(net.self.id) && S.container.where === 'carried';
    todTarget = PHASES[S.phase].tod;
    if (shownPhase !== S.phase) { shownPhase = S.phase; fire('change', S); }
  }
  net.on('state', (msg) => { if (!net.isHost) apply(msg.s); else apply(S); });
  net.on('event', (msg) => fire('event', msg));
  net.on('radio', (msg) => {
    fire('event', { text: `${msg.who} allume le poste. Ici Londres…`, kind: 'radio' });
    camp.setRadio(true);
    sound.static(true);
    const v = sound.bbc();
    setTimeout(() => fire('event', { text: 'Les Français parlent aux Français. Voici quelques messages personnels.', kind: 'radio' }), v * 1000 + 600);
    setTimeout(() => fire('event', { text: 'Les sanglots de la vielle sont à la cave. Je répète…', kind: 'radio' }), v * 1000 + 5000);
    setTimeout(() => fire('event', { text: `« ${MESSAGE} »`, kind: 'radio-key' }), v * 1000 + 9500);
    setTimeout(() => { sound.static(false); camp.setRadio(false); }, 15500);
  });
  net.on('plane', () => { planeT = 0; });
  net.on('landed', () => sound.thud());
  net.on('whistled', (msg) => {
    const d = msg.x === undefined ? 0 : Math.hypot(msg.x - player.eye.x, msg.z - player.eye.z);
    sound.whistle(Math.max(0.15, 1 - d / 120));
    fire('event', { text: `Coup de sifflet de ${msg.who}${d > 5 ? ` (à ${Math.round(d)} m)` : ''}.`, kind: 'whistle' });
  });

  /** Ce qu'on peut faire ici : { label, msg } ou null. */
  function available() {
    const pos = [player.eye.x, 0, player.eye.z];
    if (S.phase === 'radio' && near(pos, camp.spots.radio)) return radioOn || camp.spots.radio.busy ? null : { label: 'Allumer le poste et écouter Londres', msg: { t: 'act', a: 'radio' } };
    if (S.phase === 'balisage') {
      for (const id of ['f1', 'f2', 'f3', 'f4']) if (!S.beacons[id] && near(pos, camp.spots[id])) return { label: `Allumer le ${camp.beacons[id].label}`, msg: { t: 'act', a: 'light', id } };
    }
    if (S.phase === 'ramassage') {
      const c = S.container;
      const mine = c.carriers.includes(net.self.id);
      if (mine) return { label: 'Lâcher la poignée', msg: { t: 'act', a: 'release' } };
      if (Math.hypot(pos[0] - c.x, pos[2] - c.z) < 2.4 && c.carriers.length < 2) return { label: 'Prendre une poignée du conteneur', msg: { t: 'act', a: 'grab' } };
    }
    return null;
  }

  const api = {
    S, PHASES, ORDER, fmt,
    on(k, fn) { listeners[k].push(fn); },
    onTimeJump(fn) { listeners.time.push(fn); },
    start() {
      if (net.isHost) { setChef(); archive(`Arrivée au camp. Chef : ${S.chefName}.`); publish(); }
    },
    available,
    interact() { const a = available(); if (a) net.send(a.msg); },
    whistle() { net.send({ t: 'whistle' }); },
    addNote(x, z, label) { net.send({ t: 'note', x, z, label }); },
    get todTarget() { return todTarget; },
    update(dt) {
      if (net.isHost) hostUpdate(dt);
      // La nuit tombe doucement vers l'heure de la phase.
      const t = tod.t;
      if (Math.abs(todTarget - t) > 0.001) { tod.set(t + (todTarget - t) * (1 - Math.exp(-dt / 6))); fire('time'); }
      // L'avion : on l'entend avant de le voir, il passe au-dessus du L et s'éloigne.
      if (planeT >= 0) {
        planeT += dt;
        const k = planeT / 28;
        const level = Math.sin(Math.min(1, k) * Math.PI);
        sound.plane(k >= 1 ? 0 : level);
        const pl = camp.plane;
        pl.visible = k > 0.15 && k < 0.85;
        const along = (k - 0.5) * 900;
        pl.position.set(D.cx - along * 0.3, D.level + 170, D.cz + along - camp.originZ);
        pl.rotation.y = Math.atan2(-0.3, 1);
        if (k >= 1) planeT = -1;
      }
      net.tickPositionsTimer = (net.tickPositionsTimer || 0) + dt;
      if (net.tickPositionsTimer > 0.1) {
        net.tickPositionsTimer = 0;
        net.tickPositions([+player.eye.x.toFixed(2), +player.eye.y.toFixed(2), +player.eye.z.toFixed(2), +player.yaw.toFixed(3)], player.state.carrying);
      }
    },
    chefIsMe: () => S.chef === net.self.id,
    camp: C, drop: D,
    log,
  };
  return api;
}
