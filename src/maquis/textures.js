// Textures peintes au canvas, sans aucun fichier : pierre sèche, planches, toile, métal peint.
import * as THREE from 'three/webgpu';
import { mulberry32 } from '../core/rng.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function finish(c, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

function grain(ctx, w, h, rnd, amount, alpha) {
  for (let i = 0; i < amount; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rnd()})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/** Moellons calcaires du Vercors, joints de chaux grise (Gève). */
export function stoneTexture(seed = 3) {
  const rnd = mulberry32(seed);
  const [c, x] = canvas(512, 512);
  x.fillStyle = '#8d877c';
  x.fillRect(0, 0, 512, 512);
  let y = 0;
  while (y < 512) {
    const rowH = 26 + rnd() * 30;
    let px = -rnd() * 40;
    while (px < 512) {
      const w = 34 + rnd() * 60;
      const g = 150 + rnd() * 50;
      const warm = rnd() * 18;
      x.fillStyle = `rgb(${g + warm},${g + warm * 0.6},${g - 8})`;
      x.beginPath();
      const r = 6 + rnd() * 8;
      x.roundRect(px + 2, y + 2, w - 4, rowH - 4, r);
      x.fill();
      x.fillStyle = `rgba(60,55,45,${0.1 + rnd() * 0.25})`;
      x.fillRect(px + 2, y + rowH - 8, w - 4, 6);
      px += w;
    }
    y += rowH;
  }
  grain(x, 512, 512, rnd, 14000, 0.12);
  return finish(c);
}

/** Planches de sapin grisées par les hivers. */
export function plankTexture(seed = 5, tone = [118, 98, 76]) {
  const rnd = mulberry32(seed);
  const [c, x] = canvas(256, 512);
  let px = 0;
  while (px < 256) {
    const w = 28 + rnd() * 22;
    const k = 0.8 + rnd() * 0.35;
    x.fillStyle = `rgb(${tone[0] * k},${tone[1] * k},${tone[2] * k})`;
    x.fillRect(px, 0, w, 512);
    for (let i = 0; i < 14; i++) {
      x.strokeStyle = `rgba(40,30,20,${0.08 + rnd() * 0.12})`;
      x.beginPath();
      const sx = px + rnd() * w;
      x.moveTo(sx, 0);
      x.bezierCurveTo(sx + rnd() * 6 - 3, 170, sx + rnd() * 6 - 3, 340, sx + rnd() * 4 - 2, 512);
      x.stroke();
    }
    x.fillStyle = 'rgba(25,18,12,0.7)';
    x.fillRect(px + w - 2, 0, 2, 512);
    px += w;
  }
  grain(x, 256, 512, rnd, 6000, 0.1);
  return finish(c);
}

/** Toile de tente kaki, délavée. */
export function canvasTexture(seed = 7) {
  const rnd = mulberry32(seed);
  const [c, x] = canvas(256, 256);
  x.fillStyle = '#6e6a4c';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    x.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.04})`;
    x.fillRect(0, i, 256, 1);
    x.fillRect(i, 0, 1, 256);
  }
  for (let i = 0; i < 18; i++) {
    x.fillStyle = `rgba(${rnd() < 0.5 ? '40,35,20' : '150,140,110'},${0.06 + rnd() * 0.08})`;
    x.beginPath();
    x.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 40, 6 + rnd() * 20, rnd() * 3, 0, 7);
    x.fill();
  }
  return finish(c);
}

/** Écorce de bûche, coupe claire aux extrémités. */
export function barkTexture(seed = 9) {
  const rnd = mulberry32(seed);
  const [c, x] = canvas(128, 256);
  x.fillStyle = '#4d3e2f';
  x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 160; i++) {
    x.fillStyle = `rgba(${rnd() < 0.5 ? '25,18,12' : '110,95,75'},${0.2 + rnd() * 0.3})`;
    x.fillRect(rnd() * 128, rnd() * 256, 1 + rnd() * 3, 10 + rnd() * 40);
  }
  return finish(c);
}

/** Métal peint vert olive, rayé, pour les conteneurs et le poste. */
export function paintedMetal(seed = 11, base = '#4b5233') {
  const rnd = mulberry32(seed);
  const [c, x] = canvas(256, 256);
  x.fillStyle = base;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    x.strokeStyle = `rgba(${rnd() < 0.7 ? '30,30,20' : '160,150,120'},${0.15 + rnd() * 0.3})`;
    x.beginPath();
    const sx = rnd() * 256, sy = rnd() * 256;
    x.moveTo(sx, sy);
    x.lineTo(sx + rnd() * 30 - 15, sy + rnd() * 8 - 4);
    x.stroke();
  }
  grain(x, 256, 256, rnd, 3000, 0.08);
  return finish(c);
}
