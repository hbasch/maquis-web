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
const adresse = (mime, b64, t) => { const e = EXT[mime]; if (!e || b64.length < 4000) return t; const b = Buffer.from(b64, 'base64');
  if (e === 'glb' || e === 'hdr') { const k = 'lot:' + cle(b), z = zlib.gzipSync(b, { level:9 }), nom = pose(`${cle(b)}.${e}.paq`, z); if (!lots.some(l => l[0] === k)) lots.push([k, 'm/' + nom, z.length]); return k; }
  const nom = pose(`${cle(b)}.${e}`, b); if (e === 'jpg') { if (!photos.includes('m/' + nom)) photos.push('m/' + nom); } else if (!images.some(i => i[0] === 'm/' + nom)) images.push(['m/' + nom, b.length]); return 'm/' + nom; };
{ const l = [], B = c => c > 47 && c < 58 || c > 64 && c < 91 || c > 96 && c < 123 || c === 43 || c === 47 || c === 61; let i = 0; // à la main : une expression régulière déborde sur des chaînes de 8 Mo
  for (let d; (d = code.indexOf('data:', i)) >= 0;) { const v = code.indexOf(';base64,', d); if (v < 0 || v - d > 60) { l.push(code.slice(i, d + 5)); i = d + 5; continue; } let f = v + 8; while (B(code.charCodeAt(f))) f++; l.push(code.slice(i, d), adresse(code.slice(d + 5, v), code.slice(v + 8, f), code.slice(d, f))); i = f; } l.push(code.slice(i)); code = l.join(''); }
// les mailles réduites d'avance (outils/mailles.mjs) : le jeu les trouve parmi les modèles
{ const f = path.join(ici, '../assets/reel/mailles.bin'); if (fs.existsSync(f)) { const b = fs.readFileSync(f), z = zlib.gzipSync(b, { level:9 }); lots.push(['mailles', 'm/' + pose(`${cle(b)}.mailles.paq`, z), z.length]); } }
// 2. sons et voix : un seul fichier, chargé pendant que le jeu démarre
const banque = JSON.parse(fs.readFileSync(path.join(ici, '../assets/son.json'), 'utf8')), sons = []; let o = 0; (function cherche(v) { if (typeof v === 'string') { if (v.length > 1500 && code.includes(v)) { const b = Buffer.from(v, 'base64'); code = code.split(v).join(`son:${o}:${b.length}`); sons.push(b); o += b.length; } } else if (v && typeof v === 'object') Object.values(v).forEach(cherche); })(banque);
const S = Buffer.concat(sons), nomS = S.length ? pose(`${cle(S)}.son`, S) : null;
// 3. le code, à part lui aussi
const nomJ = pose(`${cle(Buffer.from(code))}.js`, code);
// ce que fait la page : le code d'abord, il ouvre le menu et sa table de photos ; puis, par la même file, les photos, les modèles, les images et les sons. Le camp se monte derrière le menu (src/jeu/menu/depart.js)
// __lot : les modèles arrivés ; __lots, __tout, __sons : ce que le jeu attend avant chaque étape ; __image : une image demandée d'avance ; __avance, __lu : la part des octets déjà là
// un gros fichier se lit au fil de l'eau, pour que la barre avance ; les petits d'un bloc, sans attendre la page, occupée à monter le camp
// __tot, __veut : un bouton cliqué avant même que le code soit là. __version : le nom du code, pour que deux amis sachent si leurs pages sont les mêmes
// sur un téléphone, on ne charge rien (le jeu veut un clavier et une souris) et on le dit
const lance = `const L=${JSON.stringify(lots)},I=${JSON.stringify(images)},P=${JSON.stringify(photos)},J='m/${nomJ}',G=globalThis,lot=G.__lot=new Map(),img=new Map(),S=${S.length},tot=[...L,...I].reduce((a,l)=>a+l[l.length-1],S);let lu=0;G.__version='${nomJ}';
const panne=t=>{const a=document.getElementById('att')||document.createElement('div');a.id='att';a.hidden=false;a.innerHTML=t;document.body.append(a)},dit=n=>{lu+=n;G.__lu=Math.min(1,lu/tot);G.__avance?.(G.__lu)};
const lire=async(u,compte)=>{for(let i=1;;i++){let ici=0;try{const r=await fetch(u);if(!r.ok)throw Error(r.status+' '+u);if(!(compte>1e6)){const b=await r.blob();if(compte)dit(b.size);return b}const f=r.body.getReader(),b=[];for(;;){const{done,value}=await f.read();if(done)return new Blob(b,{type:r.headers.get('content-type')||''});b.push(value);ici+=value.length;dit(value.length)}}catch(e){dit(-ici);if(i>2){e.reseau=1;throw e}await new Promise(r=>setTimeout(r,800*i))}}};
const file=[];let n=0,va=0;const suis=()=>{while(va&&n<24&&file.length){n++;file.shift()().finally(()=>{n--;suis()})}},tire=(u,o)=>new Promise((r,j)=>{file.push(()=>lire(u,o).then(r,j));suis()});
const ouvre=async b=>{const t=new Uint8Array(await b.slice(0,2).arrayBuffer());return t[0]===31&&t[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()};
const tel=navigator.userAgentData?.mobile??(!matchMedia('(any-pointer:fine)').matches&&navigator.maxTouchPoints>0);
if(tel)panne('<div><b style="font-size:1.5em">Maquis se joue sur un ordinateur</b><br><br>Il faut un clavier et une souris.<br>Envoie-toi ce lien et ouvre-le là-bas.</div>');else
try{addEventListener('click',G.__tot=e=>{const b=e.target.closest?.('#accueil button');if(b){if(G.__veut)G.__veut.style.color='';(G.__veut=b).style.color='var(--or)';e.stopImmediatePropagation()}},true);
for(const u of P)file.push(()=>lire(u).catch(()=>0));
G.__lots=Promise.all(L.map(async([k,u,o])=>lot.set(k,await ouvre(await tire(u,o)))));for(const[u,o]of I)img.set(u,tire(u,o));G.__image=u=>img.get(u);G.__tout=Promise.all([G.__lots,...img.values()]);
${nomS ? `G.__sons=tire('m/${nomS}',S).then(b=>b.arrayBuffer());` : ''}for(const p of[G.__lots,G.__tout,G.__sons,...img.values()])p?.catch(()=>0);
await lire(J);va=1;suis();await import('./'+J)}catch(e){console.error(e);panne(e.reseau?'Le chargement s’est arrêté. Recharge la page.':'Le navigateur n’a pas pu lancer la 3D. Essaie avec Chrome, Edge ou Firefox, à jour.')}`;
html = html.slice(0, deb) + '<script type="module">' + lance + html.slice(fin);
fs.writeFileSync(path.join(sortie, 'index.html'), html);
// 4. ce qui ne sert plus s'en va, sauf la version d'avant : une page gardée en mémoire par un navigateur (dix minutes chez GitHub Pages) doit encore trouver ses fichiers
const L0 = path.join(M, 'liste.json'), avant = fs.existsSync(L0) ? JSON.parse(fs.readFileSync(L0, 'utf8')) : { a:[] }, memes = avant.a.length === ecrits.size && avant.a.every(f => ecrits.has(f)), gardes = memes ? avant.b || [] : avant.a;
fs.writeFileSync(L0, JSON.stringify({ a:[...ecrits].sort(), b:gardes }) + '\n');
for (const f of fs.readdirSync(M)) if (f !== 'liste.json' && !ecrits.has(f) && !gardes.includes(f)) fs.rmSync(path.join(M, f));
const t = n => (n / 1e6).toFixed(2) + ' Mo', poids = l => l.reduce((a, x) => a + x[x.length - 1], 0); console.log(`page ${t(html.length)}, code ${t(code.length)}, modèles ${lots.length} (${t(poids(lots))}), images ${images.length} (${t(poids(images))}), sons ${sons.length} (${t(S.length)}), en tout ${ecrits.size} fichiers`);
