// La page en ligne sans ses 55 Mo d'un bloc : les gros fichiers partent à côté, compressés, nommés d'après leur contenu.
// Le navigateur les garde d'une version à l'autre, et une mise à jour du jeu ne pèse plus que le code qui a changé.
// usage : node alleger.mjs <jour.html> <dossier de sortie>   (écrit index.html et m/)
// La page d'un seul tenant reste la référence pour les essais hors ligne (file://) ; celle-ci a besoin d'un serveur.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const [, , entree, sortie] = process.argv, ici = path.dirname(fileURLToPath(import.meta.url)), M = path.join(sortie, 'm'); fs.mkdirSync(M, { recursive:true });
const EXT = { 'image/webp':'webp', 'image/jpeg':'jpg', 'image/png':'png', 'model/gltf-binary':'glb', 'application/octet-stream':'hdr' }, ecrits = new Set(), cle = b => createHash('sha256').update(b).digest('hex').slice(0, 12);
const pose = (nom, b) => { ecrits.add(nom); const f = path.join(M, nom); if (!fs.existsSync(f)) fs.writeFileSync(f, b); return nom; };
let html = fs.readFileSync(entree, 'utf8'); const deb = html.indexOf('<script type="module"'), d1 = html.indexOf('>', deb) + 1, fin = html.indexOf('</script>', d1); if (deb < 0 || fin < 0) throw Error('script principal introuvable');
let code = html.slice(d1, fin); const lots = [], images = [], photos = [];
// 1. modèles et ciel : lus d'avance, gzippés sous une extension neutre (.paq : aucun serveur ne les ouvre à notre place), rouverts par DecompressionStream ; images : une simple adresse
const image = (e, b) => { const nom = pose(`${cle(b)}.${e}`, b); if (e === 'jpg') { if (!photos.includes('m/' + nom)) photos.push('m/' + nom); } else if (!images.some(i => i[0] === 'm/' + nom)) images.push(['m/' + nom, b.length]); return 'm/' + nom; };
// un modèle se range avant d'être compressé : tous les premiers octets de ses sommets, puis tous les deuxièmes…, chacun moins le précédent. Rien n'est perdu, il pèse un tiers de moins, et la page remet tout en place (remets, plus bas).
// devant, le plan : où, combien, de combien en combien. Les images qu'il contenait partent à part, avec les autres (reel.js, enRetard).
const OCTETS = { 5120:1, 5121:1, 5122:2, 5123:2, 5125:4, 5126:4 }, NOMBRES = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4, MAT4:16 };
function range(b) {
  const n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n).toString()), vues = (J.bufferViews || []).map(v => b.subarray(28 + n + (v.byteOffset || 0), 28 + n + (v.byteOffset || 0) + v.byteLength)), plan = [];
  for (const i of J.images || []) if (i.bufferView !== undefined) { i.uri = image(EXT[i.mimeType], vues[i.bufferView]); vues[i.bufferView] = Buffer.alloc(0); delete i.bufferView; }
  let o = 0; const bouts = vues.map((c, i) => { const v = J.bufferViews[i], l = Buffer.alloc(c.length + 3 & ~3); c.copy(l); v.byteOffset = o; v.byteLength = c.length; o += l.length; return l; });
  J.buffers[0].byteLength = o; let t = Buffer.from(JSON.stringify(J)); t = Buffer.concat([t, Buffer.alloc(-t.length & 3, 32)]); const debut = 28 + t.length, vus = new Set();
  for (const a of J.accessors || []) { const i = a.bufferView; if (i === undefined || vus.has(i)) continue; vus.add(i); const c = vues[i], s = J.bufferViews[i].byteStride || OCTETS[a.componentType] * NOMBRES[a.type], m = Math.floor(c.length / s); if (s < 2 || m < 2) continue;
    plan.push(debut + J.bufferViews[i].byteOffset, m, s); let q = 0; for (let k = 0; k < s; k++) for (let j = 0, av = 0; j < m; j++) { const x = c[j * s + k]; bouts[i][q++] = x - av & 255; av = x; } }
  const u32 = l => Buffer.from(Uint32Array.from(l).buffer); return Buffer.concat([u32([PLAN, plan.length, ...plan]), u32([0x46546c67, 2, debut + o, t.length, 0x4e4f534a]), t, u32([o, 0x004e4942]), ...bouts]);
}
const PLAN = 0x4e414c50, adresse = (mime, b64, t) => { const e = EXT[mime]; if (!e || b64.length < 4000) return t; const b = Buffer.from(b64, 'base64'); if (e !== 'glb' && e !== 'hdr') return image(e, b);
  const k = 'lot:' + cle(b); if (!lots.some(l => l[0] === k)) { const r = e === 'glb' ? range(b) : b, z = zlib.gzipSync(r, { level:9 }); lots.push([k, 'm/' + pose(`${cle(r)}.${e}.paq`, z), z.length]); } return k; };
{ const l = [], B = c => c > 47 && c < 58 || c > 64 && c < 91 || c > 96 && c < 123 || c === 43 || c === 47 || c === 61; let i = 0; // à la main : une expression régulière déborde sur des chaînes de 8 Mo
  for (let d; (d = code.indexOf('data:', i)) >= 0;) { const v = code.indexOf(';base64,', d); if (v < 0 || v - d > 60) { l.push(code.slice(i, d + 5)); i = d + 5; continue; } let f = v + 8; while (B(code.charCodeAt(f))) f++; l.push(code.slice(i, d), adresse(code.slice(d + 5, v), code.slice(v + 8, f), code.slice(d, f))); i = f; } l.push(code.slice(i)); code = l.join(''); }
// les mailles réduites d'avance (outils/mailles.mjs) : le jeu les trouve parmi les modèles
{ const f = path.join(ici, '../assets/reel/mailles.bin'); if (fs.existsSync(f)) { const b = fs.readFileSync(f), z = zlib.gzipSync(b, { level:9 }); lots.push(['mailles', 'm/' + pose(`${cle(b)}.mailles.paq`, z), z.length]); } }
// 2. sons et voix, en deux fichiers : d'abord les bruits et ce qui se dit dans la cuisine (src/jeu/foyer.js), par où l'on commence ; puis toutes les autres voix. Dans le code, chacun devient « son:fichier:place:longueur » (src/jeu/son.js, prise)
const banque = JSON.parse(fs.readFileSync(path.join(ici, '../assets/son.json'), 'utf8')), foyer = fs.readFileSync(path.join(ici, '../src/jeu/foyer.js'), 'utf8'), sons = [[], []], long = [0, 0];
const sonne = (v, f) => { if (typeof v === 'string') { if (v.length > 1500 && code.includes(v)) { const b = Buffer.from(v, 'base64'); code = code.split(v).join(`son:${f}:${long[f]}:${b.length}`); sons[f].push(b); long[f] += b.length; } } else if (v && typeof v === 'object') Object.values(v).forEach(x => sonne(x, f)); };
for (const [k, l] of Object.entries(banque)) for (const [t, v] of Object.entries(l)) sonne(v, k !== 'voix' || foyer.includes(t) ? 0 : 1);
const S = sons.map(l => { const b = Buffer.concat(l); return ['m/' + pose(`${cle(b)}.son`, b), b.length]; });
// 3. les images que montrent les deux cuisines passent avant celles du camp (liste faite par outils/cuisine.mjs ; une image qui n'y est pas arrive plus tard, la cuisine l'attend de toute façon)
{ const f = path.join(ici, '../assets/reel/cuisine.json'), tot = new Set(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).filter(n => fs.existsSync(path.join(ici, '../assets', n))).map(n => `m/${cle(fs.readFileSync(path.join(ici, '../assets', n)))}.webp`) : []); images.sort((a, b) => tot.has(b[0]) - tot.has(a[0])); images.tot = images.filter(i => tot.has(i[0])).length; }
// 4. le code, à part lui aussi
const nomJ = pose(`${cle(Buffer.from(code))}.js`, code);
// ce que fait la page : le code d'abord, il ouvre le menu et sa table de photos ; puis, par la même file, les photos, les modèles, les images et les sons de la cuisine : on peut jouer. Les images du camp et les autres voix arrivent pendant ce temps (src/jeu/menu/depart.js)
// __lot : les modèles arrivés ; __lots : ils y sont tous ; __sons : les deux fichiers de sons ; __image : une image demandée d'avance ; __avance, __lu : la part des octets déjà là, pour la cuisine et pour le camp
// ?neuf=1 : comme à la première visite, sans rien prendre à la mémoire du navigateur (pour mesurer)
// une lecture ratée recommence, huit fois en vingt secondes : une coupure de quelques instants ne doit pas arrêter la partie
// un gros fichier se lit au fil de l'eau, pour que la barre avance ; les petits d'un bloc, sans attendre la page, occupée à monter le camp
// __tot, __veut : un bouton cliqué avant même que le code soit là. __version : le nom du code, pour que deux amis sachent si leurs pages sont les mêmes
// sur un téléphone, on ne charge rien (le jeu veut un clavier et une souris) et on le dit
const lance = `const L=${JSON.stringify(lots)},I=${JSON.stringify(images)},C=${images.tot},P=${JSON.stringify(photos)},S=${JSON.stringify(S)},J='m/${nomJ}',G=globalThis,lot=G.__lot=new Map(),img=new Map(),poids=l=>l.reduce((a,x)=>a+x[x.length-1],0),tot=[poids(L)+poids(I.slice(0,C))+S[0][1],poids(I.slice(C))],lu=[0,0];G.__version='${nomJ}';
const panne=t=>{const a=document.getElementById('att')||document.createElement('div');a.id='att';a.hidden=false;a.innerHTML=t;document.body.append(a)},dit=(n,q)=>{lu[q]+=n;G.__lu=lu.map((v,i)=>Math.min(1,v/(tot[i]||1)));G.__avance?.(...G.__lu)};
const neuf=/[?&]neuf\b/.test(location.search)?{cache:'reload'}:{},lire=async(u,compte,q)=>{for(let i=1;;i++){let ici=0;try{const r=await fetch(u,neuf);if(!r.ok)throw Error(r.status+' '+u);if(!(compte>1e6)){const b=await r.blob();if(compte)dit(b.size,q);return b}const f=r.body.getReader(),b=[];for(;;){const{done,value}=await f.read();if(done)return new Blob(b,{type:r.headers.get('content-type')||''});b.push(value);ici+=value.length;dit(value.length,q)}}catch(e){if(compte)dit(-ici,q);if(i>7){e.reseau=1;throw e}await new Promise(r=>setTimeout(r,Math.min(5e3,800*i)))}}};
const file=[];let n=0,va=0;const suis=()=>{while(va&&n<24&&file.length){n++;file.shift()().finally(()=>{n--;suis()})}},tire=(u,o,q)=>new Promise((r,j)=>{file.push(()=>lire(u,o,q).then(r,j));suis()});
const remets=b=>{const e=new Uint32Array(b,0,2);if(e[0]!==${PLAN})return b;const p=new Uint32Array(b,8,e[1]),g=b.slice(8+4*e[1]),o=new Uint8Array(g);for(let i=0;i<p.length;i+=3){const m=p[i+1],s=p[i+2],c=o.slice(p[i],p[i]+m*s);for(let k=0,q=0;k<s;k++)for(let a=0,j=p[i]+k,f=j+m*s;j<f;j+=s)o[j]=a=a+c[q++]&255}return g};
const ouvre=async b=>{const t=new Uint8Array(await b.slice(0,2).arrayBuffer());return remets(await(t[0]===31&&t[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()))};
const tel=navigator.userAgentData?.mobile??(!matchMedia('(any-pointer:fine)').matches&&navigator.maxTouchPoints>0);
if(tel)panne('<div><b style="font-size:1.5em">Maquis se joue sur un ordinateur</b><br><br>Il faut un clavier et une souris.<br>Envoie-toi ce lien et ouvre-le là-bas.</div>');else
try{addEventListener('click',G.__tot=e=>{const b=e.target.closest?.('#accueil button');if(b){if(G.__veut)G.__veut.style.color='';(G.__veut=b).style.color='var(--or)';e.stopImmediatePropagation()}},true);
for(const u of P)file.push(()=>lire(u).catch(()=>0));
const son=f=>tire(S[f][0],f?0:S[0][1],0).then(b=>b.arrayBuffer());G.__lots=Promise.all(L.map(async([k,u,o])=>lot.set(k,await ouvre(await tire(u,o,0)))));for(const[u,o]of I.slice(0,C))img.set(u,tire(u,o,0));G.__sons=[son(0)];for(const[u,o]of I.slice(C))img.set(u,tire(u,o,1));G.__sons.push(son(1));G.__image=u=>img.get(u);
for(const p of[G.__lots,...G.__sons,...img.values()])p.catch(()=>0);
await lire(J);va=1;suis();await import('./'+J)}catch(e){console.error(e);panne(e.reseau?'Le chargement s’est arrêté. Recharge la page.':'Le navigateur n’a pas pu lancer la 3D. Essaie avec Chrome, Edge ou Firefox, à jour.')}`;
html = html.slice(0, deb) + '<script type="module">' + lance + html.slice(fin);
fs.writeFileSync(path.join(sortie, 'index.html'), html);
// 5. ce qui ne sert plus s'en va, sauf la version d'avant : une page gardée en mémoire par un navigateur (dix minutes chez GitHub Pages) doit encore trouver ses fichiers
const L0 = path.join(M, 'liste.json'), avant = fs.existsSync(L0) ? JSON.parse(fs.readFileSync(L0, 'utf8')) : { a:[] }, memes = avant.a.length === ecrits.size && avant.a.every(f => ecrits.has(f)), gardes = memes ? avant.b || [] : avant.a;
fs.writeFileSync(L0, JSON.stringify({ a:[...ecrits].sort(), b:gardes }) + '\n');
for (const f of fs.readdirSync(M)) if (f !== 'liste.json' && !ecrits.has(f) && !gardes.includes(f)) fs.rmSync(path.join(M, f));
const t = n => (n / 1e6).toFixed(2) + ' Mo', poids = l => l.reduce((a, x) => a + x[x.length - 1], 0); console.log(`page ${t(html.length)}, code ${t(code.length)}, modèles ${lots.length} (${t(poids(lots))}), images ${images.length} (${t(poids(images))}), sons ${sons.flat().length} (${t(poids(S))}), en tout ${ecrits.size} fichiers ; pour jouer dans la cuisine : ${t(poids(lots) + poids(images.slice(0, images.tot)) + S[0][1])}, dont ${images.tot} images`);
