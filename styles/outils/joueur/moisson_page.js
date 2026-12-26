// Les mailles réduites par la page (src/mailles.js), rangées comme dans assets/reel/mailles.bin : la clé, le nombre d'indices, et l'écart de chacun avec le précédent, en quelques bits, en base 64.
// MOISSON=1 avec joueur.mjs les garde à la fin d'une partie, dans <PRE>_mailles.json : celles des autres lieux (route, clairière, cuisine) ne se calculent qu'une fois qu'on y est.
globalThis.__moisson = new Map();
globalThis.__engrange = () => [...globalThis.__moisson].map(([k, r]) => { const o = []; let q = 0; for (const v of r) { let d = v - q; q = v; d = d << 1 ^ d >> 31; d >>>= 0; while (d > 127) { o.push(d & 127 | 128); d >>>= 7; } o.push(d); } let t = ''; for (let i = 0; i < o.length; i += 8000) t += String.fromCharCode(...o.slice(i, i + 8000)); return [k, r.length, btoa(t)]; });
