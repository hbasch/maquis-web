// Les moments de la journée jouable, en hiver. Matin et fin d'après-midi gardent le même soleil : la carte d'ombre de la forêt reste valable.
const JOUR = { mode:0, sat:1.04, con:1.09, tb:[.98, 1.0, 1.04], th:[1.01, 1, .98], froid:0 }, FEU = { mode:2, froid:.55, bandes:0, flou:.45, net:5.5, sat:.98, con:1.08, tb:[.90, 1.02, 1.06], th:[1.10, 1.0, .86] };
// ombre : où se centre la carte d'ombre du soleil ; à l'aube, sur le sentier par où montent les Allemands.
// reb : la part du sol que le soleil ou la lune touche entre les arbres, donc ce que la neige renvoie sous les habits (reel.js, .26 si rien n'est dit) ; un peu poussée la nuit, comme au cinéma.
// int : la teinte de la lumière ambiante. Le ciel d'hiver est bleu : dans une cuisine éclairée par une ampoule, le dos des gens virait au bleu marine.
export const HEURES = {
  cuisine:{ el:15, az:.10, sun:'#ffc7a0', sunI:0, env:.30, int:[1.24, .98, .70], hemi:0, cz:'#6a5c50', ho:'#c9ad97', fog:'#a9adc4', fsun:'#000000', d:.0001, exp:1.54, feu:0, lampe:0, ray:0, loin:.85, nuage:.5, tir:{ mode:0, sat:1.04, con:1.06, tb:[.99, 1.0, 1.02], th:[1.03, 1.0, .95], froid:0 } },
  matin:{ el:27, az:.10, sun:'#ffe9cf', sunI:11.5, env:.80, hemi:0, cz:'#4f7aae', ho:'#d3dee6', fog:'#b3c1cd', fsun:'#6d6352', d:.0105, exp:1.12, feu:2.2, lampe:0, ray:.012, loin:.85, nuage:.35, tir:JOUR },
  dore:{ el:27, az:.10, sun:'#ffd3a5', sunI:9.8, env:.68, hemi:0, cz:'#5a7fae', ho:'#ecd5b9', fog:'#c1b8b7', fsun:'#93714f', d:.0100, exp:1.16, feu:3.2, lampe:0, ray:.022, loin:.9, nuage:.5, tir:{ ...JOUR, tb:[.99, .99, 1.04], th:[1.03, 1.0, .965], froid:.12 } },
  // le soleil vient de passer derrière la crête : plus un rayon au sol, la neige bleuit, le bas du ciel reste rose et le feu commence à éclairer
  tombee:{ el:27, az:.10, sun:'#ffc3a0', sunI:.9, reb:.6, env:.55, int:[.92, .98, 1.12], hemi:0, cz:'#3c5589', ho:'#c6adb6', fog:'#878fb0', fsun:'#6f5353', d:.0125, exp:1.33, feu:15, lampe:0, ray:.010, loin:.85, nuage:.5, tir:{ ...JOUR, tb:[.95, .985, 1.08], th:[1.05, .99, .97], froid:.22 } },
  pluie:{ el:27, az:.10, sun:'#c9d6e2', sunI:1.4, env:.62, hemi:0, cz:'#6f7f90', ho:'#a9b6c0', fog:'#8c9aa6', fsun:'#2c3136', d:.024, exp:1.20, feu:7, lampe:2, ray:.004, loin:.8, nuage:1, tir:{ ...JOUR, sat:.92 } },
  soir:{ el:32, az:.55, sun:'#b9b4e0', sunI:1.8, reb:.5, env:.21, hemi:.24, cz:'#1b2a4c', ho:'#8a6a72', fog:'#4a4d6b', fsun:'#5a3f4c', d:.020, exp:1.9, feu:26, lampe:7, ray:.020, nuit:.4, neige:1, loin:.75, nuage:.7, tir:FEU },
  nuit:{ el:32, az:.55, sun:'#a9c4ee', sunI:1.6, reb:.6, env:.115, hemi:.36, cz:'#060b14', ho:'#1b2a3c', fog:'#18273a', fsun:'#22344e', d:.026, exp:2.5, feu:30, lampe:8.5, ray:.030, nuit:1, neige:1, loin:.7, nuage:.6, tir:FEU },
  aube:{ el:15, az:.10, ombre:[-2, 10], sun:'#ffc7a0', sunI:6.2, env:.58, hemi:0, cz:'#4f6ea0', ho:'#eac4b8', fog:'#a3a7b8', fsun:'#8a5f50', d:.0135, exp:1.20, feu:3.6, lampe:0, ray:.030, loin:.85, nuage:.5, tir:{ ...JOUR, tb:[.97, .985, 1.07], th:[1.05, .99, .98], froid:.18 } } };
for (const h of Object.values(HEURES)) h.int ??= [1, 1, 1];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const melange = (a, b, k) => { if (typeof a === 'number') return a + ((b ?? a) - a) * k; if (typeof a === 'string') { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); } if (Array.isArray(a)) return a.map((v, i) => melange(v, b[i], k)); const o = { ...a }; for (const n in b) o[n] = n in a ? (n === 'mode' ? a[n] : melange(a[n], b[n], k)) : b[n]; return o; };
