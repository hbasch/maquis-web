// Le joueur à pied, à la première personne : ZQSD ou WASD, Maj pour courir, souris pour regarder.
import * as THREE from 'three/webgpu';

const EYE = 1.62;
const WALK = 1.7, RUN = 4.2, CARRY = 1.1;

export function createPlayer(ctx, { groundAt, element, colliders, spawn }) {
  const { camera, origin } = ctx;
  const eye = new THREE.Vector3(spawn.x, groundAt(spawn.x, spawn.z) + EYE, spawn.z);
  const look = { yaw: spawn.yaw, pitch: -0.05 };
  const held = new Set();
  const vel = new THREE.Vector2();
  let bob = 0;
  const state = { carrying: false, moving: false, speed: 0 };

  addEventListener('keydown', (e) => { held.add(e.code); });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  element.addEventListener('click', () => { if (!document.pointerLockElement && !api.blocked) element.requestPointerLock?.(); });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== element) return;
    look.yaw -= e.movementX * 0.0022;
    look.pitch = THREE.MathUtils.clamp(look.pitch - e.movementY * 0.0022, -1.45, 1.4);
  });

  function collide(x, z) {
    for (const c of colliders) {
      const dx = x - c.x, dz = z - c.z;
      const d = Math.hypot(dx, dz), r = c.r + 0.3;
      if (d < r && d > 1e-4) { x = c.x + (dx / d) * r; z = c.z + (dz / d) * r; }
    }
    return [x, z];
  }

  const api = {
    eye, look, state, blocked: false,
    /** Cap horizontal pour le réseau et la carte. */
    get yaw() { return look.yaw; },
    teleport(x, z, yaw) { eye.set(x, groundAt(x, z) + EYE, z); if (yaw !== undefined) look.yaw = yaw; },
    update(dt, capturing) {
      const k = (code) => !capturing && held.has(code);
      const fwd = (k('KeyW') || k('KeyZ') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
      const side = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('KeyQ') || k('ArrowLeft') ? 1 : 0);
      const run = k('ShiftLeft') || k('ShiftRight');
      const top = state.carrying ? CARRY : run ? RUN : WALK;
      const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw);
      // Avant = -Z de la caméra tournée de yaw.
      const tx = (-sy * fwd + cy * side), tz = (-cy * fwd - sy * side);
      const n = Math.hypot(tx, tz) || 1;
      const ax = (tx / n) * top * (fwd || side ? 1 : 0), az = (tz / n) * top * (fwd || side ? 1 : 0);
      const blend = 1 - Math.exp(-dt * 9);
      vel.x += (ax - vel.x) * blend;
      vel.y += (az - vel.y) * blend;
      let x = eye.x + vel.x * dt, z = eye.z + vel.y * dt;
      // Pas de pente trop raide : on glisse le long.
      const g0 = groundAt(eye.x, eye.z), g1 = groundAt(x, z);
      const step = Math.hypot(x - eye.x, z - eye.z);
      if (step > 1e-4 && (g1 - g0) / step > 0.9) { x = eye.x; z = eye.z; }
      [x, z] = collide(x, z);
      state.speed = Math.hypot(vel.x, vel.y);
      state.moving = state.speed > 0.3;
      bob += dt * state.speed * 2.2;
      const ground = groundAt(x, z);
      eye.set(x, ground + EYE + Math.sin(bob * 2) * 0.025 * Math.min(1, state.speed / 2), z);
      camera.position.set(eye.x, eye.y, eye.z - origin.z);
      camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
      camera.updateMatrixWorld();
    },
  };
  return api;
}
