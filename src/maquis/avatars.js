// Les autres maquisards : silhouettes simples (béret, canadienne, pantalon de velours), en attendant de
// vrais modèles animés (Quaternius CC0 ou Mixamo).
import * as THREE from 'three/webgpu';

const COATS = [0x4a3f30, 0x39402e, 0x2f3338, 0x5a4a36, 0x3e3328, 0x45483a];

export function createAvatars(ctx, { groundAt }) {
  const { scene, origin, camera } = ctx;
  const avatars = new Map();
  let net = null;
  const skin = new THREE.MeshStandardMaterial({ color: 0xb08a6e, roughness: 0.8 });
  const beret = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.95 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.95 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x1e1712, roughness: 0.7 });

  function build(index) {
    const coat = new THREE.MeshStandardMaterial({ color: COATS[index % COATS.length], roughness: 0.95 });
    const g = new THREE.Group();
    const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.11, 0.9, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.85, 7), trousers);
      leg.position.y = -0.43; leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.26), boots);
      boot.position.set(0, -0.86, 0.05); boot.castShadow = true;
      hip.add(leg, boot);
      g.add(hip);
      legs.push(hip);
    }
    part(new THREE.CylinderGeometry(0.2, 0.25, 0.75, 9), coat, 0, 1.25, 0);
    part(new THREE.CylinderGeometry(0.26, 0.27, 0.22, 9), coat, 0, 0.92, 0);   // basque de la canadienne
    const arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(s * 0.27, 1.55, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.68, 7), coat);
      arm.position.y = -0.34; arm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), skin);
      hand.position.y = -0.7;
      sh.add(arm, hand);
      g.add(sh);
      arms.push(sh);
    }
    part(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 7), skin, 0, 1.66, 0);
    part(new THREE.SphereGeometry(0.115, 12, 10), skin, 0, 1.79, 0.01);
    const b = part(new THREE.CylinderGeometry(0.135, 0.12, 0.05, 12), beret, 0.02, 1.9, -0.01);
    b.rotation.z = -0.18;
    g.userData = { legs, arms, phase: 0, last: null };
    scene.add(g);
    return g;
  }

  return {
    list: avatars,
    bind(n) { net = n; },
    update(dt) {
      if (!net) return;
      let i = 0;
      const seen = new Set();
      for (const p of net.players.values()) {
        i++;
        if (p.id === net.self.id || !p.pos) continue;
        seen.add(p.id);
        let a = avatars.get(p.id);
        if (!a) { a = { mesh: build(i), name: p.name, x: p.pos[0], z: p.pos[2], yaw: p.pos[3], speed: 0 }; avatars.set(p.id, a); }
        a.name = p.name;
        // Lissage entre deux paquets réseau.
        const k = 1 - Math.exp(-dt * 10);
        const nx = a.x + (p.pos[0] - a.x) * k, nz = a.z + (p.pos[2] - a.z) * k;
        a.speed = a.speed * 0.85 + (Math.hypot(nx - a.x, nz - a.z) / Math.max(dt, 1e-3)) * 0.15;
        a.x = nx; a.z = nz;
        let dy = p.pos[3] - a.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        a.yaw += dy * k;
        const m = a.mesh;
        m.position.set(a.x, groundAt(a.x, a.z), a.z - origin.z);
        m.rotation.y = a.yaw + Math.PI;
        const u = m.userData;
        u.phase += dt * a.speed * 3.2;
        const swing = Math.min(1, a.speed / 1.5) * 0.55;
        u.legs[0].rotation.x = Math.sin(u.phase) * swing;
        u.legs[1].rotation.x = -Math.sin(u.phase) * swing;
        const carry = p.carrying ? -1.2 : 0;
        u.arms[0].rotation.x = carry || -Math.sin(u.phase) * swing * 0.8;
        u.arms[1].rotation.x = carry || Math.sin(u.phase) * swing * 0.8;
      }
      for (const [id, a] of avatars) if (!seen.has(id)) { scene.remove(a.mesh); avatars.delete(id); }
    },
    /** Pour les étiquettes de nom : position écran de chaque avatar. */
    labels(width, height) {
      const out = [];
      const v = new THREE.Vector3();
      for (const a of avatars.values()) {
        v.set(a.mesh.position.x, a.mesh.position.y + 2.15, a.mesh.position.z).project(camera);
        if (v.z > 1 || v.z < -1) continue;
        const dist = camera.position.distanceTo(a.mesh.position);
        if (dist > 40) continue;
        out.push({ name: a.name, x: (v.x * 0.5 + 0.5) * width, y: (0.5 - v.y * 0.5) * height, dist });
      }
      return out;
    },
  };
}
