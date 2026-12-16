// Le camp, calqué sur les photos du C3 : la baraque de pierre de Gève (porte large, bûches devant), la
// table et les bancs sous les épicéas de la Baraque des Feuilles, des blocs calcaires (lapiaz), un feu,
// une tente et la cache. Plus loin, la clairière du parachutage avec les 4 tas de bois du L.
import * as THREE from 'three/webgpu';
import { CAMP, DROP } from './sites.js';
import { stoneTexture, plankTexture, canvasTexture, barkTexture, paintedMetal } from './textures.js';
import { mulberry32 } from '../core/rng.js';

export function createCamp(ctx, { groundAt }) {
  const { scene, world, origin } = ctx;
  const sites = world.terrain.sites();
  const C = sites[0], D = sites[1];
  const root = new THREE.Group();
  root.name = 'camp';
  scene.add(root);
  const colliders = [];       // { x, z, r } ou { x, z, hw, hd } en coordonnées vraies
  const spots = {};           // points d'interaction nommés : { x, z, r, y }

  const mat = {
    stone: new THREE.MeshStandardMaterial({ map: stoneTexture(), color: 0xb8b0a2, roughness: 0.92 }),
    roof: new THREE.MeshStandardMaterial({ map: plankTexture(21, [92, 84, 74]), roughness: 0.95 }),
    plank: new THREE.MeshStandardMaterial({ map: plankTexture(5), roughness: 0.9 }),
    darkWood: new THREE.MeshStandardMaterial({ map: plankTexture(8, [80, 62, 45]), roughness: 0.9 }),
    canvas: new THREE.MeshStandardMaterial({ map: canvasTexture(), roughness: 1, side: THREE.DoubleSide }),
    bark: new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 }),
    cut: new THREE.MeshStandardMaterial({ color: 0xb59a72, roughness: 0.9 }),
    rock: new THREE.MeshStandardMaterial({ color: 0x77726a, roughness: 0.95 }),
    soot: new THREE.MeshStandardMaterial({ color: 0x1c1915, roughness: 1 }),
    metal: new THREE.MeshStandardMaterial({ map: paintedMetal(), roughness: 0.6, metalness: 0.3 }),
    radio: new THREE.MeshStandardMaterial({ map: paintedMetal(13, '#3b3a30'), roughness: 0.5, metalness: 0.2 }),
    dial: new THREE.MeshStandardMaterial({ color: 0x221a0c, emissive: 0xffb050, emissiveIntensity: 0.0, roughness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0b0a08, roughness: 1 }),
  };

  const local = (x, z) => [C.cx + x, C.cz + z];
  /** Pose un objet sur le sol, en coordonnées vraies. */
  function put(obj, x, z, { y = 0, ry = 0, shadow = true } = {}) {
    obj.position.set(x, groundAt(x, z) + y, z - origin.z);
    obj.rotation.y = ry;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = shadow; o.receiveShadow = true; } });
    root.add(obj);
    return obj;
  }
  /** UV à l'échelle du monde (texture de 2 m), pour que pierres et planches gardent leur taille. */
  function worldUV(geo, size = 2) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const u = ax > 0.5 ? p.getZ(i) : p.getX(i);
      const v = ay > 0.5 ? p.getZ(i) : p.getY(i);
      uv.setXY(i, u / size, v / size);
    }
    return geo;
  }
  const mesh = (geo, m, x = 0, y = 0, z = 0) => {
    if (m === mat.stone || m === mat.roof) worldUV(geo, m === mat.stone ? 2.4 : 3); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };

  // ---------------------------------------------------------------- la baraque de pierre (Gève)
  {
    const g = new THREE.Group();
    const L = 9, W = 6, H = 2.7, T = 0.5;
    const wall = (w, h, d, x, y, z) => g.add(mesh(new THREE.BoxGeometry(w, h, d), mat.stone, x, y, z));
    wall(L, H, T, 0, H / 2, -W / 2 + T / 2);                 // fond
    wall(T, H, W, -L / 2 + T / 2, H / 2, 0);                 // pignon
    wall(T, H, W, L / 2 - T / 2, H / 2, 0);                  // pignon
    // Façade avec la porte large, et une fenêtre à volet.
    wall(2.4, H, T, -L / 2 + 1.2, H / 2, W / 2 - T / 2);
    wall(3.4, H, T, L / 2 - 1.7, H / 2, W / 2 - T / 2);
    wall(3.2, 0.6, T, -0.7, H - 0.3, W / 2 - T / 2);         // linteau au-dessus de la porte
    g.add(mesh(new THREE.BoxGeometry(3.2, 0.05, W), mat.dark, -0.7, 0.03, 0)); // sol sombre à l'intérieur
    g.add(mesh(new THREE.BoxGeometry(L - 1, 0.04, W - 1), mat.dark, 0, 0.02, 0));
    // Pignons triangulaires et toit de planches grises.
    const gable = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, 1.9)]);
    const gg = new THREE.ExtrudeGeometry(gable, { depth: T, bevelEnabled: false });
    for (const sx of [-1, 1]) { const m = mesh(gg, mat.stone, sx * (L / 2 - T / 2) - T / 2, H, 0); m.rotation.y = Math.PI / 2; g.add(m); }
    const slope = Math.hypot(W / 2 + 0.6, 1.9);
    for (const s of [-1, 1]) {
      const r = mesh(new THREE.BoxGeometry(L + 0.9, 0.12, slope), mat.roof, 0, H + 0.95, s * (W / 4 + 0.15));
      r.rotation.x = s * Math.atan2(1.9, W / 2 + 0.6);
      g.add(r);
    }
    // Volet de bois.
    g.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 0.06), mat.darkWood, 2.7, 1.5, W / 2 + 0.03));
    // Tas de bûches contre la façade (photo de Gève).
    const rnd = mulberry32(4);
    const log = new THREE.CylinderGeometry(0.13, 0.15, 1.1, 8);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9 - row; i++) {
      const m = mesh(log, mat.bark, -4.2 + 0.3 * row / 2 + i * 0.29 - 4.5 + 4.5, 0.14 + row * 0.25, W / 2 + 0.75);
      m.position.x = 1.0 + i * 0.29 + row * 0.15;
      m.rotation.x = Math.PI / 2;
      m.rotation.z = (rnd() - 0.5) * 0.1;
      g.add(m);
    }
    const [x, z] = local(9, -9);
    put(g, x, z, { ry: -Math.PI / 4 });   // la porte regarde le feu
    colliders.push({ x, z, r: 5.2 });
    spots.hut = { x, z, r: 6 };
  }

  // ---------------------------------------------------------------- table et bancs (Baraque des Feuilles)
  {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(2.6, 0.07, 0.85), mat.plank, 0, 0.78, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.09, 0.78, 0.09), mat.darkWood, sx * 1.1, 0.39, sz * 0.32));
    for (const sz of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(2.6, 0.06, 0.28), mat.plank, 0, 0.45, sz * 0.75));
      for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.45, 0.24), mat.darkWood, sx * 1.05, 0.22, sz * 0.75));
    }
    // Le poste récepteur sur la table : on y écoute Londres.
    const radio = new THREE.Group();
    radio.add(mesh(new THREE.BoxGeometry(0.46, 0.3, 0.3), mat.radio, 0, 0.15, 0));
    const dial = mesh(new THREE.BoxGeometry(0.22, 0.08, 0.01), mat.dial, -0.05, 0.2, 0.152);
    radio.add(dial);
    for (const sx of [0.13, 0.19]) { const k = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), mat.dark, sx, 0.1, 0.16); k.rotation.x = Math.PI / 2; radio.add(k); }
    const aerial = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4), mat.dark, -0.2, 0.7, -0.1);
    aerial.rotation.z = 0.35;
    radio.add(aerial);
    radio.position.set(0.7, 0.815, 0);
    radio.rotation.y = -0.2;
    g.add(radio);
    // Une gamelle et une lampe tempête.
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.07, 12), mat.metal, -0.6, 0.85, 0.1));
    const lamp = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 8), mat.radio, -0.2, 0.93, -0.15);
    g.add(lamp);
    const [x, z] = local(-6, -6);
    put(g, x, z, { ry: 0.4 });
    colliders.push({ x, z, r: 1.6 });
    spots.radio = { x, z, r: 2.6 };
    mat.dial.userData.radio = true;
  }

  // ---------------------------------------------------------------- le feu
  const fire = { light: null, flames: [], embers: null };
  {
    const g = new THREE.Group();
    const rnd = mulberry32(17);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 + rnd() * 0.07, 1), mat.rock);
      s.position.set(Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75);
      s.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      s.scale.y = 0.7;
      g.add(s);
    }
    g.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 16), mat.soot, 0, 0.015, 0));
    for (let i = 0; i < 5; i++) {
      const l = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 7), mat.bark, 0, 0.25, 0);
      l.rotation.z = 1.0;
      l.rotation.y = (i / 5) * Math.PI * 2;
      l.position.set(Math.cos(i * 1.256) * 0.18, 0.22, Math.sin(i * 1.256) * 0.18);
      g.add(l);
    }
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 7; i++) {
      const f = mesh(new THREE.ConeGeometry(0.14 + rnd() * 0.08, 0.6 + rnd() * 0.4, 7, 1, true), i < 2 ? coreMat : flameMat,
        (rnd() - 0.5) * 0.3, 0.45, (rnd() - 0.5) * 0.3);
      f.userData.phase = rnd() * 10;
      f.userData.h = f.geometry.parameters.height;
      f.castShadow = false;
      fire.flames.push(f);
      g.add(f);
    }
    const light = new THREE.PointLight(0xff9a40, 30, 22, 2);
    light.position.set(0, 0.9, 0);
    g.add(light);
    fire.light = light;
    const [x, z] = local(-1, 1);
    put(g, x, z, { shadow: false });
    g.children.forEach((c) => { if (c.material === mat.rock || c.material === mat.bark) c.castShadow = true; });
    colliders.push({ x, z, r: 0.9 });
    spots.fire = { x, z, r: 2.5 };
    // Billots autour du feu pour s'asseoir.
    for (let i = 0; i < 4; i++) {
      const a = 0.4 + i * 1.6;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.45, 9), mat.bark);
      const bx = x + Math.cos(a) * 2.1, bz = z + Math.sin(a) * 2.1;
      put(b, bx, bz, { y: 0.22 });
      const top = mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.01, 9), mat.cut, 0, 0.226, 0);
      b.add(top);
    }
  }

  // ---------------------------------------------------------------- la tente (toile kaki tendue)
  {
    const g = new THREE.Group();
    const geo = new THREE.BufferGeometry();
    const w = 1.1, h = 1.35, l = 2.4;
    const v = [-w, 0, -l / 2, 0, h, -l / 2, w, 0, -l / 2, -w, 0, l / 2, 0, h, l / 2, w, 0, l / 2];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1, 1, 0].map((n, i) => (i % 2 ? n : n * 2)), 2));
    geo.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 0, 2, 1]);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat.canvas));
    const pole = new THREE.CylinderGeometry(0.025, 0.025, h, 5);
    g.add(mesh(pole, mat.darkWood, 0, h / 2, -l / 2 - 0.02), mesh(pole, mat.darkWood, 0, h / 2, l / 2 + 0.02));
    const [x, z] = local(-9, 7);
    put(g, x, z, { ry: 1.2 });
    colliders.push({ x, z, r: 1.6 });
  }

  // ---------------------------------------------------------------- la cache (fosse couverte de planches)
  {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.3, 1.4), mat.soot, 0, 0.0, 0));
    for (let i = 0; i < 3; i++) { const p = mesh(new THREE.BoxGeometry(0.3, 0.05, 1.6), mat.plank, 0.6 + i * 0.33, 0.17, 0); p.rotation.y = 0.05 * i; g.add(p); }
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 5), mat.darkWood, -1.4, 0.6, 0.6));
    const [x, z] = local(7, 9);
    put(g, x, z, { ry: -0.3 });
    spots.cache = { x, z, r: 3 };
  }

  // ---------------------------------------------------------------- blocs calcaires (lapiaz) et bois mort
  const rnd = mulberry32(29);
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  {
    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = 0.8 + rnd() * 0.35;
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.7, pos.getZ(i) * k);
    }
    rockGeo.computeVertexNormals();
  }
  function scatterRocks(site, count, minR, maxR, seed) {
    const r = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, d = minR + r() * (maxR - minR);
      const x = site.cx + Math.cos(a) * d, z = site.cz + Math.sin(a) * d;
      const s = 0.4 + r() * r() * 1.4;
      const m = new THREE.Mesh(rockGeo, mat.rock);
      m.scale.set(s * (0.8 + r() * 0.6), s, s * (0.8 + r() * 0.6));
      m.rotation.x = (r() - 0.5) * 0.4;
      put(m, x, z, { y: -s * 0.25, ry: r() * 6 });
      if (s > 0.8) colliders.push({ x, z, r: s * 0.9 });
    }
  }
  scatterRocks(C, 16, C.r * 0.75, C.r + 4, 31);
  scatterRocks(D, 10, 8, D.r + 3, 37);
  // Bois mort couché.
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, d = C.r * 0.8 + rnd() * 8;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1 + rnd() * 0.1, 0.14 + rnd() * 0.1, 2 + rnd() * 4, 7), mat.bark);
    m.rotation.z = Math.PI / 2;
    const gx = C.cx + Math.cos(a) * d, gz = C.cz + Math.sin(a) * d;
    const holder = new THREE.Group();
    holder.add(m);
    put(holder, gx, gz, { y: 0.12, ry: rnd() * 6 });
  }

  // ---------------------------------------------------------------- le terrain de parachutage : le L
  // Trois feux rouges alignés dans le sens du vent, le blanc en équerre au bout (consignes du BCRA).
  const L = [
    { id: 'f1', dx: -14, dz: -6, color: 0xff3a1a, label: 'feu rouge' },
    { id: 'f2', dx: 0, dz: -6, color: 0xff3a1a, label: 'feu rouge' },
    { id: 'f3', dx: 14, dz: -6, color: 0xff3a1a, label: 'feu rouge' },
    { id: 'f4', dx: 14, dz: 10, color: 0xfff2d0, label: 'feu blanc' },
  ];
  const beacons = {};
  for (const b of L) {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const s = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 6), mat.bark, 0, 0.4, 0);
      s.rotation.z = 0.45;
      s.rotation.y = (i / 6) * Math.PI * 2;
      s.position.set(Math.cos(i) * 0.15, 0.4, Math.sin(i) * 0.15);
      g.add(s);
    }
    const stake = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), mat.cut, 0.7, 0.7, 0);
    g.add(stake);
    const flameMat = new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const f = mesh(new THREE.ConeGeometry(0.22, 0.9 + i * 0.15, 7, 1, true), flameMat, (i - 1.5) * 0.08, 0.75, 0);
      f.visible = false;
      f.userData.phase = i * 2.3;
      f.userData.h = f.geometry.parameters.height;
      flames.push(f);
      g.add(f);
    }
    const light = new THREE.PointLight(b.color, 0, 26, 2);
    light.position.y = 1.2;
    g.add(light);
    const x = D.cx + b.dx, z = D.cz + b.dz;
    put(g, x, z);
    beacons[b.id] = { ...b, x, z, lit: false, flames, light };
    spots[b.id] = { x, z, r: 2.2 };
  }

  // ---------------------------------------------------------------- le conteneur et son parachute
  const container = new THREE.Group();
  {
    const body = mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.7, 14), mat.metal, 0, 0, 0);
    body.rotation.z = Math.PI / 2;
    container.add(body);
    for (const sx of [-0.6, 0, 0.6]) { const ring = mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 14), mat.radio, sx, 0, 0); ring.rotation.z = Math.PI / 2; container.add(ring); }
    const chute = new THREE.Mesh(new THREE.SphereGeometry(3.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
      new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.9, side: THREE.DoubleSide }));
    chute.position.y = 5.5;
    chute.scale.y = 0.55;
    chute.name = 'chute';
    container.add(chute);
    const cordMat = new THREE.LineBasicMaterial({ color: 0x77736a });
    const pts = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; pts.push(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(Math.cos(a) * 3, 5.0, Math.sin(a) * 3)); }
    const cords = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), cordMat);
    cords.name = 'cords';
    container.add(cords);
    container.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    container.visible = false;
    root.add(container);
  }

  /** Place le conteneur : en vol (alt > 0), posé, ou porté. Coordonnées vraies. */
  function placeContainer(c) {
    if (!c || c.where === 'hidden') { container.visible = false; return; }
    container.visible = true;
    const g = groundAt(c.x, c.z);
    const y = c.where === 'air' ? g + c.alt : c.where === 'carried' ? g + 0.85 : g + 0.24;
    container.position.set(c.x, y, c.z - origin.z);
    container.rotation.y = c.yaw ?? 0.3;
    const flying = c.where === 'air';
    container.getObjectByName('chute').visible = flying || c.where === 'ground';
    container.getObjectByName('cords').visible = flying || c.where === 'ground';
    const chute = container.getObjectByName('chute');
    // Posé, le parachute s'affaisse à côté.
    if (c.where === 'ground') { chute.position.set(2.2, 0.1, 0.5); chute.scale.set(0.8, 0.06, 0.6); container.getObjectByName('cords').visible = false; }
    else { chute.position.set(0, 5.5, 0); chute.scale.set(1, 0.55, 1); }
  }

  // ---------------------------------------------------------------- l'avion (silhouette sombre, très haut)
  const plane = new THREE.Group();
  {
    const dark = new THREE.MeshBasicMaterial({ color: 0x0c0d10 });
    plane.add(mesh(new THREE.BoxGeometry(1.6, 1.6, 16), dark));
    plane.add(mesh(new THREE.BoxGeometry(26, 0.4, 3.2), dark, 0, 0.3, 1));
    plane.add(mesh(new THREE.BoxGeometry(8, 0.3, 2), dark, 0, 0.6, -7));
    plane.add(mesh(new THREE.BoxGeometry(0.3, 3, 2.2), dark, 0, 2, -7));
    plane.visible = false;
    root.add(plane);
  }

  const spawn = { x: C.cx - 3, z: C.cz + 5, yaw: Math.PI * 0.75 };

  return {
    colliders, spots, beacons, spawn, originZ: origin.z, sites: { camp: C, drop: D }, plane, placeContainer,
    setBeacon(id, lit) {
      const b = beacons[id];
      b.lit = lit;
      for (const f of b.flames) f.visible = lit;
      b.light.intensity = lit ? 60 : 0;
    },
    setRadio(on) { mat.dial.emissiveIntensity = on ? 2.5 : 0; },
    update(dt, time, tod) {
      // Le feu vacille ; il compte surtout quand la nuit tombe.
      const flick = 0.75 + 0.25 * Math.sin(time * 11) * Math.sin(time * 7.3 + 1) + 0.1 * Math.sin(time * 23);
      fire.light.intensity = (18 + 40 * tod.lamps) * flick;
      for (const f of fire.flames) {
        const p = f.userData.phase;
        const s = 0.75 + 0.3 * Math.sin(time * 9 + p) + 0.15 * Math.sin(time * 17 + p * 2);
        f.scale.set(1 - 0.15 * s, s, 1 - 0.15 * s);
        f.position.y = 0.2 + (f.userData.h * s) / 2;
        f.rotation.y = time * 2 + p;
      }
      for (const b of Object.values(beacons)) {
        if (!b.lit) continue;
        for (const f of b.flames) {
          const s = 0.8 + 0.3 * Math.sin(time * 8 + f.userData.phase);
          f.scale.set(1, s, 1);
          f.position.y = 0.35 + (f.userData.h * s) / 2;
        }
        b.light.intensity = 50 * flick;
      }
    },
  };
}
