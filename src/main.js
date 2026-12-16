// Maquis : la combe du Vercors, 1943. Le rendu (terrain, forêt, ciel, lumière) vient de golden-line
// (MIT, (c) 2026 Prasenjit / StarKnightt). Ici : un camp fixe, des joueurs à pied, le multi et la boucle.
import * as THREE from 'three/webgpu';
import { create as createVegetation } from './vegetation/index.js';
import { createRenderer, createPipeline, pixelRatioFor } from './render/pipeline.js';
import { createNoiseTextures } from './render/noise-textures.js';
import { createAtmosphere } from './render/atmosphere.js';
import { createLighting } from './render/lighting.js';
import { createTimeOfDay } from './render/timeofday.js';
import { createOrigin } from './render/origin.js';
import { createTerrainMaterial, horizonVisibility } from './render/terrain-material.js';
import { createTerrainChunks } from './render/terrain-chunks.js';
import { LAYER, g } from './render/globals.js';
import { createWorld } from './world/world.js';
import { createStreamer } from './world/streamer.js';
import { SEED } from './world/config.js';
import { CAMP, ORIGIN_Z } from './maquis/sites.js';
import { createCamp } from './maquis/camp.js';
import { createPlayer } from './maquis/player.js';
import { createAvatars } from './maquis/avatars.js';
import { createGame } from './maquis/game.js';
import { createNet } from './maquis/net.js';
import { createUI } from './maquis/ui.js';
import { createSound } from './maquis/sound.js';

const params = new URLSearchParams(location.search);
const log = (...args) => console.log('[maquis]', ...args);
const loading = document.getElementById('loading-step');
const stage = (text) => { if (loading) loading.textContent = text; return new Promise((r) => setTimeout(r, 0)); };
let readyResolve, readyReject;
const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
window.__game = { ready };

function showFailure(error) {
  console.error(error);
  document.getElementById('loading')?.remove();
  const box = document.getElementById('failure');
  box.hidden = false;
  const insecure = !window.isSecureContext;
  box.querySelector('p').textContent = insecure
    ? "La page n'est pas en https : le navigateur coupe WebGPU. Ouvre l'adresse en https://."
    : `Ce navigateur n'a pas WebGPU (${error.message}). Il faut Chrome ou Edge récent sur PC, accélération matérielle activée.`;
}

async function boot() {
  await stage('On allume la lampe tempête…');
  const renderer = await createRenderer({});
  const canvas = renderer.domElement;
  document.body.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.12, 9000);
  camera.layers.enable(LAYER.NO_REFLECT);

  function resize() {
    renderer.setPixelRatio(pixelRatioFor(innerWidth, innerHeight));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();

  await stage('On lit la carte…');
  const textures = createNoiseTextures();
  const atmosphere = createAtmosphere({ renderer, scene, textures });
  const lighting = createLighting({ scene, camera, renderer, atmosphere });
  const post = createPipeline({ renderer, scene, camera });
  addEventListener('resize', () => { resize(); lighting.cameraChanged(); });

  // L'heure est tenue par la partie : fin d'après-midi au camp, nuit pour le parachutage.
  const tod = createTimeOfDay({ start: params.has('time') ? Number(params.get('time')) : 0.18, speed: 0 });
  atmosphere.apply(tod.params);
  lighting.apply(tod.params);

  const world = createWorld(SEED);
  const { track } = world;
  const origin = createOrigin();
  origin.update(ORIGIN_Z);
  const streamer = createStreamer(world);
  const terrainMaterial = createTerrainMaterial({ textures, atmosphere });
  const terrain = createTerrainChunks({ scene, origin, material: terrainMaterial, trackY: track.Y });
  streamer.onChunk(terrain);

  const ctx = { THREE, renderer, scene, camera, post, world, origin, streamer, atmosphere, lighting, textures, tod, LAYER, g, horizonVisibility, params };

  await stage('On plante la forêt…');
  const vegetation = await createVegetation(ctx);
  streamer.onChunk({ add: (d) => vegetation.addChunk(d), remove: (i) => vegetation.removeChunk(i) });

  await stage('On monte le camp…');
  const groundAt = (x, z) => world.terrain.height(x, z, true);
  const camp = createCamp(ctx, { groundAt });
  const sound = createSound();
  const avatars = createAvatars(ctx, { groundAt });
  const player = createPlayer(ctx, { groundAt, element: canvas, colliders: camp.colliders, spawn: camp.spawn });
  const net = createNet({ params });
  const game = createGame({ net, camp, player, tod, sound, log });
  const ui = createUI({ game, net, player, camp, sound, canvas, avatars, world });
  avatars.bind(net, game);

  const frame = {
    dt: 0, time: 0, originZ: origin.z, camera, cameraTrue: player.eye, shotId: 'walk', interior: false,
    tunnelFactor: 0, trainInTunnel: false, params: tod.params, director: false, jumped: true, cut: 0, clearPoles: null,
  };

  const state = { envDirty: true, exposure: 1 };

  function step(dt) {
    frame.time += dt;
    player.update(dt, ui.capturing);
    game.update(dt);
    camp.update(dt, frame.time, tod.params);
    avatars.update(dt, frame.time);
    tod.update(dt);
    atmosphere.apply(tod.params);
    atmosphere.uniforms.valleyBase.value = track.Y(CAMP.z) - 33;
    atmosphere.uniforms.hazeScale.value = 1;
    lighting.apply(tod.params);
    // Sous les arbres l'œil s'ouvre un peu ; la nuit, il s'habitue au noir.
    const target = 1.25 + 2.4 * tod.params.lamps;
    state.exposure += (target - state.exposure) * (1 - Math.exp(-dt / 1.2));
    renderer.toneMappingExposure = tod.params.exposure * state.exposure;
    post.setGlare(0, 0);
    terrain.follow(player.eye.z, origin.z);
    streamer.apply(1);
    frame.dt = dt;
    frame.originZ = origin.z;
    vegetation.update(frame);
    if (frame.jumped) { vegetation.onJump?.(frame); frame.jumped = false; state.envDirty = true; }
    lighting.cameraChanged();
    atmosphere.follow(player.eye, camera, canvas.height);
    atmosphere.update(dt, tod.params, state.envDirty);
    state.envDirty = false;
    ui.update(dt);
  }
  game.onTimeJump(() => { state.envDirty = true; });

  function render() { lighting.beforeRender(); post.render(); }

  await stage('On attend la nuit…');
  streamer.setFocus(CAMP.z);
  const until = performance.now() + 60000;
  while (!streamer.isReady(CAMP.z, 300, 300)) {
    streamer.apply(6);
    if (performance.now() > until) { console.warn('[maquis] chargement du monde trop long'); break; }
    await new Promise((r) => setTimeout(r, 16));
  }
  step(0);
  await post.scenePass.compileAsync(renderer);
  step(1 / 60);
  log('prêt');

  let last = performance.now();
  // ?still=1 : pas de boucle, les outils de capture font avancer le jeu image par image (__game.shoot).
  if (!params.has('still')) renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    step(dt);
    render();
  });
  canvas.classList.add('shown');
  document.getElementById('loading')?.remove();
  ui.start();

  async function shoot(seconds = 0, frames = 1) {
    // La logique avance par petits pas sans rendu, puis on ne dessine que les dernières images.
    for (let t = 0; t < seconds; t += 0.1) { player.update(0.1, ui.capturing); game.update(0.1); camp.update(0.1, frame.time += 0.1, tod.params); avatars.update(0.1); }
    for (let i = 0; i < frames; i++) { step(1 / 30); render(); }
    await renderer.backend.device.queue.onSubmittedWorkDone();
  }
  window.__camp = camp;
  Object.assign(window.__game, { shoot, game, net, player, tod, renderer, step, render, setTime: (t) => { tod.set(t); state.envDirty = true; } });
  readyResolve();
}

boot().catch((error) => { showFailure(error); readyReject(error); });
