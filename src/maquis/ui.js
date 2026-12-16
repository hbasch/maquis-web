// L'interface papier : fiche d'ordre, carnet (N), carte annotable (M), ordres (O), archives (J), aide (H),
// sifflet (T). Le texte arrive à la machine à écrire, les vignettes sont dessinées à l'encre.
import { ICONS } from './icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PHASE_ICON = { radio: 'radio', balisage: 'fire', attente: 'plane', largage: 'chute', ramassage: 'crate', fin: 'crate' };

export function createUI({ game, net, player, camp, sound, canvas, avatars, world }) {
  const sheet = $('sheet'), page = sheet.querySelector('.page');
  let open = null;
  const carnet = [];            // entrées personnelles automatiques
  const KEY_NOTES = 'maquis.carnet';
  let typing = Promise.resolve();

  // ------------------------------------------------------------------ machine à écrire
  function typeInto(el, text, speed = 18) {
    typing = typing.then(() => new Promise((resolve) => {
      let i = 0;
      const tick = () => {
        el.textContent = text.slice(0, ++i);
        if (text[i - 1] !== ' ' && i % 2) sound.key(text[i - 1] === '.');
        if (i < text.length) setTimeout(tick, speed + Math.random() * 25);
        else resolve();
      };
      tick();
    }));
    return typing;
  }

  function logLine(text, kind = 'info') {
    const box = $('log');
    const el = document.createElement('div');
    el.className = `line paper ${kind}`;
    box.appendChild(el);
    typeInto(el, text);
    while (box.children.length > 6) box.firstChild.remove();
    setTimeout(() => el.classList.add('fade'), 14000);
    setTimeout(() => el.remove(), 16000);
  }

  // ------------------------------------------------------------------ fiche d'ordre
  function refreshObjective() {
    const S = game.S;
    const ph = game.PHASES[S.phase];
    $('obj-icon').innerHTML = ICONS[PHASE_ICON[S.phase]] ?? '';
    $('obj-title').textContent = ph.title;
    $('obj-chef').textContent = S.chefName + (game.chefIsMe() ? ' (toi)' : '');
    const n = net.players.size;
    $('party').hidden = false;
    $('party').innerHTML = net.self.code
      ? `Partie <b>${esc(net.self.code)}</b> · ${n} maquisard${n > 1 ? 's' : ''} · ${esc(net.self.status)}`
      : `Seul · ${esc(net.self.status)}`;
  }

  game.on('change', (S) => {
    refreshObjective();
    const ph = game.PHASES[S.phase];
    carnet.push({ at: game.fmt(S.clock), text: `${ph.title}. ${ph.order}` });
    if (open === 'O') render('O');
  });
  game.on('event', (e) => {
    logLine(e.text, e.kind);
    if (e.kind === 'radio-key' || e.kind === 'whistle') carnet.push({ at: game.fmt(game.S.clock), text: e.text });
  });
  net.on('roster', refreshObjective);
  net.on('join', (p) => logLine(`${p.name} rejoint le camp.`));
  net.on('leave', (p) => logLine(`${p.name} a quitté le camp.`));
  net.on('lost', () => logLine("Liaison perdue avec l'hôte de la partie.", 'order'));

  // ------------------------------------------------------------------ feuilles
  const SHEETS = {
    H: () => `
      <div class="stamp">AIDE</div>
      <h2>Feuille d'aide</h2><div class="hint">Pliée dans la poche de chaque maquisard. H pour la ranger.</div>
      <div class="keys">
        <kbd>ZQSD</kbd><div>Marcher (ou WASD, ou les flèches). <b>Maj</b> pour courir. La souris pour regarder (clique pour la capturer).</div>
        <kbd>E</kbd><div>Agir : écouter le poste, allumer un feu, prendre une poignée du conteneur.</div>
        <kbd>O</kbd><div>${ICONS.order} Les ordres du chef. Le chef change à chaque étape.</div>
        <kbd>N</kbd><div>${ICONS.book} Ton carnet : ce qui s'est passé, et tes propres notes.</div>
        <kbd>M</kbd><div>${ICONS.map} La carte de la combe. Clique dessus pour y poser une croix annotée, que tout le monde voit.</div>
        <kbd>J</kbd><div>${ICONS.archive} Les archives du maquis : messages reçus et étapes.</div>
        <kbd>T</kbd><div>${ICONS.whistle} Coup de sifflet, entendu de tous, plus fort de près.</div>
      </div>
      <p class="entry" style="margin-top:18px">Le déroulé : on écoute Londres au poste. Si notre phrase passe, on balise le L dans la clairière au nord, on attend l'avion, puis on rapporte le conteneur à deux jusqu'à la cache du camp.</p>`,
    O: () => {
      const S = game.S, ph = game.PHASES[S.phase];
      return `<div class="stamp">ORDRE</div><h2>Ordres</h2><div class="hint">Chef de l'étape : ${esc(S.chefName)}${game.chefIsMe() ? ' (toi : répartis le travail, les autres te suivent)' : ''}</div>
        <p class="entry"><span class="at">${game.fmt(S.clock)}</span>${ICONS[PHASE_ICON[S.phase]]} <b>${esc(ph.title)}</b></p>
        <p class="entry" style="font-size:18px">${esc(ph.order)}</p>
        ${S.phase === 'balisage' ? `<p class="entry">Feux allumés : ${Object.values(S.beacons).filter(Boolean).length} sur 4.</p>` : ''}`;
    },
    N: () => `<div class="stamp">CARNET</div><h2>Carnet de ${esc(net.self.name)}</h2><div class="hint">Personnel. Personne d'autre ne le lit.</div>
      ${carnet.map((e) => `<p class="entry"><span class="at">${esc(e.at)}</span>${esc(e.text)}</p>`).join('') || '<p class="entry">Rien encore.</p>'}
      <textarea id="notes" placeholder="Tes notes…">${esc(localStorage.getItem(KEY_NOTES) ?? '')}</textarea>`,
    J: () => `<div class="stamp">ARCHIVES</div><h2>Archives du maquis</h2><div class="hint">Tenues par le chef de chaque étape.</div>
      ${game.S.archives.map((e) => `<p class="entry"><span class="at">${esc(e.at)}</span>${esc(e.text)}</p>`).join('')}`,
    M: () => `<div class="stamp">CARTE</div><h2>La combe</h2><div class="hint">Clique pour poser une croix et l'annoter. Elle apparaît sur la carte de tous.</div><canvas id="map" width="680" height="600"></canvas>`,
  };

  function render(key) {
    page.innerHTML = SHEETS[key]();
    if (key === 'M') drawMap();
    const notes = $('notes');
    if (notes) notes.addEventListener('input', () => localStorage.setItem(KEY_NOTES, notes.value));
  }

  function toggle(key) {
    sound.key(true);
    if (open === key) { close(); return; }
    open = key;
    render(key);
    sheet.classList.add('show');
    player.blocked = true;
    document.exitPointerLock?.();
  }
  function close() {
    open = null;
    sheet.classList.remove('show');
    player.blocked = false;
  }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

  // ------------------------------------------------------------------ carte
  // 1 px = 0,32 m ; cadrée entre le camp et la clairière du parachutage.
  const M = { scale: 1 / 0.32, cx: (game.camp.cx + game.drop.cx) / 2, cz: (game.camp.cz + game.drop.cz) / 2 };
  let mapBase = null;
  const toMap = (x, z, w, h) => [w / 2 + (x - M.cx) * M.scale, h / 2 - (z - M.cz) * M.scale];
  const fromMap = (px, py, w, h) => [M.cx + (px - w / 2) / M.scale, M.cz - (py - h / 2) / M.scale];

  function baseMap(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#e6dbbf'; x.fillRect(0, 0, w, h);
    // La forêt : de petits sapins à l'encre, sauf dans les clairières.
    x.strokeStyle = 'rgba(42,33,24,0.55)'; x.lineWidth = 1;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let py = 6; py < h; py += 13) for (let px = 6; px < w; px += 13) {
      const jx = px + (rnd() - 0.5) * 8, jy = py + (rnd() - 0.5) * 8;
      const [wx, wz] = fromMap(jx, jy, w, h);
      if (world.terrain.clearingAt(wx, wz) > 0.3) continue;
      if (Math.abs(wx - world.track.X(wz)) < 6) continue;
      x.beginPath(); x.moveTo(jx - 3.5, jy + 3); x.lineTo(jx, jy - 5); x.lineTo(jx + 3.5, jy + 3); x.stroke();
    }
    // La route forestière.
    x.strokeStyle = '#4a3a28'; x.lineWidth = 2.2;
    for (const off of [-3.2, 3.2]) {
      x.beginPath();
      for (let py = -10; py <= h + 10; py += 6) {
        const [, wz] = fromMap(0, py, w, h);
        const [mx] = toMap(world.track.X(wz) + off, wz, w, h);
        py === -10 ? x.moveTo(mx, py) : x.lineTo(mx, py);
      }
      x.stroke();
    }
    x.font = '22px Caveat, cursive'; x.fillStyle = '#3a2c1d';
    const [rx, ry] = toMap(world.track.X(M.cz - 40) - 4, M.cz - 40, w, h);
    x.save(); x.translate(rx - 10, ry); x.rotate(-Math.PI / 2); x.fillText('route forestière', 0, 0); x.restore();
    // Les lieux.
    const label = (text, wx, wz, dx = 8, dy = -8) => { const [mx, my] = toMap(wx, wz, w, h); x.fillText(text, mx + dx, my + dy); };
    const s = camp.spots;
    x.fillStyle = '#3a2c1d';
    { const [mx, my] = toMap(s.hut.x, s.hut.z, w, h); x.strokeStyle = '#2a2118'; x.lineWidth = 2; x.strokeRect(mx - 14, my - 9, 28, 18); x.fillStyle = 'rgba(42,33,24,0.25)'; x.fillRect(mx - 14, my - 9, 28, 18); x.fillStyle = '#3a2c1d'; }
    label('la baraque', s.hut.x, s.hut.z, 16, -10);
    label('le poste', s.radio.x, s.radio.z, 6, 16);
    { const [mx, my] = toMap(s.fire.x, s.fire.z, w, h); x.beginPath(); x.arc(mx, my, 4, 0, 7); x.stroke(); }
    label('feu', s.fire.x, s.fire.z);
    { const [mx, my] = toMap(s.cache.x, s.cache.z, w, h); x.lineWidth = 2.5; x.beginPath(); x.moveTo(mx - 6, my - 6); x.lineTo(mx + 6, my + 6); x.moveTo(mx + 6, my - 6); x.lineTo(mx - 6, my + 6); x.stroke(); }
    label('la cache', s.cache.x, s.cache.z);
    label('le camp', game.camp.cx - 8, game.camp.cz - 14, 0, 0);
    label('terrain « Bouquetin »', game.drop.cx - 20, game.drop.cz + 24, 0, 0);
    return c;
  }

  function drawMap() {
    const c = $('map');
    if (!c) return;
    const x = c.getContext('2d'), w = c.width, h = c.height;
    mapBase ||= baseMap(w, h);
    x.drawImage(mapBase, 0, 0);
    // Le L, au crayon de couleur.
    for (const b of Object.values(camp.beacons)) {
      const [mx, my] = toMap(b.x, b.z, w, h);
      x.beginPath(); x.arc(mx, my, 5, 0, 7);
      x.fillStyle = game.S.beacons[b.id] ? (b.id === 'f4' ? '#fff6d8' : '#c8361e') : 'transparent';
      x.fill();
      x.strokeStyle = b.id === 'f4' ? '#6b6050' : '#8c2a1c'; x.lineWidth = 1.8; x.stroke();
    }
    // Les annotations partagées.
    x.font = '21px Caveat, cursive';
    for (const n of game.S.notes) {
      const [mx, my] = toMap(n.x, n.z, w, h);
      x.strokeStyle = '#213a6b'; x.fillStyle = '#213a6b'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(mx - 5, my - 5); x.lineTo(mx + 5, my + 5); x.moveTo(mx + 5, my - 5); x.lineTo(mx - 5, my + 5); x.stroke();
      x.fillText(`${n.label} (${n.by})`, mx + 8, my + 5);
    }
    // Les maquisards : toi en plein, les autres en creux.
    const arrow = (wx, wz, yaw, filled, name) => {
      const [mx, my] = toMap(wx, wz, w, h);
      x.save(); x.translate(mx, my); x.rotate(-yaw);
      x.beginPath(); x.moveTo(0, -8); x.lineTo(5, 6); x.lineTo(0, 3); x.lineTo(-5, 6); x.closePath();
      x.fillStyle = '#2a2118'; x.strokeStyle = '#2a2118'; x.lineWidth = 1.6;
      filled ? x.fill() : x.stroke();
      x.restore();
      if (name) { x.fillStyle = '#2a2118'; x.fillText(name, mx + 9, my - 6); }
    };
    for (const p of net.players.values()) if (p.id !== net.self.id && p.pos) arrow(p.pos[0], p.pos[2], p.pos[3], false, p.name);
    arrow(player.eye.x, player.eye.z, player.yaw, true, null);
    if (game.S.container.where === 'ground' || game.S.container.where === 'carried') {
      const [mx, my] = toMap(game.S.container.x, game.S.container.z, w, h);
      x.strokeStyle = '#2a2118'; x.strokeRect(mx - 7, my - 3, 14, 6);
    }
    c.onclick = (e) => {
      const r = c.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * w, py = ((e.clientY - r.top) / r.height) * h;
      const [wx, wz] = fromMap(px, py, w, h);
      // Petit champ manuscrit à l'endroit cliqué ; Entrée pose la croix, Échap annule.
      page.querySelector('.map-input')?.remove();
      const input = document.createElement('input');
      input.className = 'map-input';
      input.placeholder = 'annotation…';
      Object.assign(input.style, { position: 'absolute', left: `${e.clientX - page.getBoundingClientRect().left + 6}px`, top: `${e.clientY - page.getBoundingClientRect().top - 14 + page.scrollTop}px`,
        font: '22px Caveat, cursive', color: '#213a6b', background: 'rgba(233,223,198,0.9)', border: '0', borderBottom: '1px dashed #213a6b', outline: 'none', width: '200px' });
      page.appendChild(input);
      input.focus();
      input.addEventListener('keydown', (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { game.addNote(wx, wz, input.value.trim() || '×'); input.remove(); setTimeout(drawMap, 300); }
        else if (ev.key === 'Escape') input.remove();
        else sound.key();
      });
    };
  }

  // ------------------------------------------------------------------ clavier
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (!started) return;
    const k = e.code;
    if (k === 'KeyH') toggle('H');
    else if (k === 'KeyN') toggle('N');
    else if (k === 'KeyM') toggle('M');
    else if (k === 'KeyO') toggle('O');
    else if (k === 'KeyJ') toggle('J');
    else if (k === 'Escape' && open) close();
    else if (k === 'KeyT' && !open) { game.whistle(); }
    else if (k === 'KeyE' && !open) { sound.key(true); game.interact(); }
  });

  // ------------------------------------------------------------------ départ
  let started = false;
  function launch() {
    started = true;
    $('start').hidden = true;
    $('objective').hidden = false;
    game.start();
    refreshObjective();
    logLine(`Bienvenue au camp, ${net.self.name}. H pour l'aide.`);
  }

  return {
    get capturing() { return !!open || !started; },
    start() {
      const st = $('start');
      st.hidden = false;
      const name = $('name');
      name.value = localStorage.getItem('maquis.nom') || '';
      const params = new URLSearchParams(location.search);
      if (params.get('partie')) $('code').value = params.get('partie');
      name.focus();
      const err = $('start-err');
      const remember = () => { const v = name.value.trim() || 'Maquisard'; localStorage.setItem('maquis.nom', v); sound.unlock(); return v; };
      $('host').onclick = async () => {
        err.textContent = 'On ouvre la liaison…';
        const code = await net.host(remember());
        err.textContent = code ? '' : 'Réseau indisponible : tu joues seul.';
        launch();
        if (code) logLine(`Partie ${code} : donne ce code à tes camarades.`, 'order');
      };
      $('join').onclick = async () => {
        const code = $('code').value.trim();
        if (code.length !== 4) { err.textContent = 'Le code fait 4 lettres.'; return; }
        err.textContent = `On cherche la partie ${code.toUpperCase()}…`;
        try { await net.join(remember(), code); launch(); }
        catch (e) { err.textContent = e.message; }
      };
      for (const id of ['name', 'code']) $(id).addEventListener('input', () => sound.key());
    },
    update() {
      if (!started) return;
      $('obj-clock').textContent = game.fmt(game.S.clock);
      const a = open ? null : game.available();
      const pr = $('prompt');
      pr.classList.toggle('show', !!a);
      if (a) pr.querySelector('span').textContent = a.label;
      // Étiquettes de nom au-dessus des camarades proches.
      const tags = $('tags');
      const list = avatars.labels(innerWidth, innerHeight);
      while (tags.children.length < list.length) { const t = document.createElement('div'); t.className = 'tag'; tags.appendChild(t); }
      [...tags.children].forEach((t, i) => {
        const l = list[i];
        t.style.display = l ? 'block' : 'none';
        if (l) { t.textContent = l.name; t.style.left = `${l.x}px`; t.style.top = `${l.y}px`; t.style.opacity = String(Math.max(0.2, 1 - l.dist / 40)); }
      });
      if (open === 'M') { mapTimer = (mapTimer || 0) + 1; if (mapTimer % 15 === 0) drawMap(); }
    },
  };
}
let mapTimer = 0;
