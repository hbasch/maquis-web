// La page en ligne sans ses 55 Mo d'un bloc : les gros fichiers partent à côté, compressés, nommés d'après leur contenu.
// Le navigateur les garde d'une version à l'autre, et une mise à jour du jeu ne pèse plus que le code qui a changé.
// usage : node alleger.mjs <jour.html> <dossier de sortie>   (écrit index.html et m/)
// La page d'un seul tenant reste la référence pour les essais hors ligne (file://) ; celle-ci a besoin d'un serveur.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const [, , entree, sortie] = process.argv, ici = path.dirname(fileURLToPath(import.meta.url)), M = path.join(sortie, 'm'); fs.mkdirSync(M, { recursive:true });
const EXT = { 'image/webp':'webp', 'image/jpeg':'jpg', 'image/png':'png', 'model/gltf-binary':'glb', 'application/octet-stream':'hdr' }, ecrits = new Set(), cle = b => createHash('sha256').update(b).digest('hex').slice(0, 12);
const pose = (nom, b) => { ecrits.add(nom); const f = path.join(M, nom); if (!fs.existsSync(f)) fs.writeFileSync(f, b); return nom; };
let html = fs.readFileSync(entree, 'utf8'); const deb = html.indexOf('<script type="module"'), d1 = html.indexOf('>', deb) + 1, fin = html.indexOf('</script>', d1); if (deb < 0 || fin < 0) throw Error('script principal introuvable');
let code = html.slice(d1, fin); const lots = [], images = [];
// 1. modèles et ciel : lus d'avance, gzippés sous une extension neutre (.paq : aucun serveur ne les ouvre à notre place), rouverts par DecompressionStream ; images : une simple adresse
const adresse = (mime, b64, t) => { const e = EXT[mime]; if (!e || b64.length < 4000) return t; const b = Buffer.from(b64, 'base64');
  if (e === 'glb' || e === 'hdr') { const k = 'lot:' + cle(b), z = zlib.gzipSync(b, { level:9 }), nom = pose(`${cle(b)}.${e}.paq`, z); if (!lots.some(l => l[0] === k)) lots.push([k, 'm/' + nom, z.length]); return k; }
  const nom = pose(`${cle(b)}.${e}`, b); if (e !== 'jpg' && !images.some(i => i[0] === 'm/' + nom)) images.push(['m/' + nom, b.length]); return 'm/' + nom; };
{ const l = [], B = c => c > 47 && c < 58 || c > 64 && c < 91 || c > 96 && c < 123 || c === 43 || c === 47 || c === 61; let i = 0; // à la main : une expression régulière déborde sur des chaînes de 8 Mo
  for (let d; (d = code.indexOf('data:', i)) >= 0;) { const v = code.indexOf(';base64,', d); if (v < 0 || v - d > 60) { l.push(code.slice(i, d + 5)); i = d + 5; continue; } let f = v + 8; while (B(code.charCodeAt(f))) f++; l.push(code.slice(i, d), adresse(code.slice(d + 5, v), code.slice(v + 8, f), code.slice(d, f))); i = f; } l.push(code.slice(i)); code = l.join(''); }
// 2. sons et voix : un seul fichier, chargé pendant que le jeu démarre
const banque = JSON.parse(fs.readFileSync(path.join(ici, '../assets/son.json'), 'utf8')), sons = []; let o = 0; (function cherche(v) { if (typeof v === 'string') { if (v.length > 1500 && code.includes(v)) { const b = Buffer.from(v, 'base64'); code = code.split(v).join(`son:${o}:${b.length}`); sons.push(b); o += b.length; } } else if (v && typeof v === 'object') Object.values(v).forEach(cherche); })(banque);
const S = Buffer.concat(sons), nomS = S.length ? pose(`${cle(S)}.son`, S) : null;
// 3. le code, à part lui aussi
const nomJ = pose(`${cle(Buffer.from(code))}.js`, code);
// ce que fait la page : tout demander d'un coup, compter les octets, et ne lancer le jeu qu'une fois les modèles là
// __version : le nom du code, pour que deux amis sachent si leurs pages sont les mêmes ; sur un téléphone, on ne charge rien (le jeu veut un clavier et une souris) et on le dit
const lance = `globalThis.__version='${nomJ}';const L=${JSON.stringify(lots)},I=${JSON.stringify(images)},J='m/${nomJ}',att=document.getElementById('att'),mot=att?att.textContent:'',lot=globalThis.__lot=new Map(),tot=[...L,...I].reduce((a,l)=>a+l[l.length-1],0);let lu=0,vu=-1;
const dit=n=>{lu+=n;const p=Math.min(99,Math.floor(lu/tot*100));if(att&&p!==vu){vu=p;att.textContent=mot+' '+p+' %'}};
const lire=async(u,compte)=>{for(let i=1;;i++){let ici=0;try{const r=await fetch(u);if(!r.ok)throw Error(r.status+' '+u);const f=r.body.getReader(),b=[];for(;;){const{done,value}=await f.read();if(done)return new Blob(b);b.push(value);if(compte){ici+=value.length;dit(value.length)}}}catch(e){dit(-ici);if(i>2)throw e;await new Promise(r=>setTimeout(r,800*i))}}};
const ouvre=async b=>{const t=new Uint8Array(await b.slice(0,2).arrayBuffer());return t[0]===31&&t[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()};
const tel=navigator.userAgentData?.mobile??(!matchMedia('(any-pointer:fine)').matches&&navigator.maxTouchPoints>0);
if(tel&&att){att.innerHTML='<div><b style="font-size:1.5em">Maquis se joue sur un ordinateur</b><br><br>Il faut un clavier et une souris.<br>Envoie-toi ce lien et ouvre-le là-bas.</div>'}else
try{const attendre=[...L.map(async([k,u])=>lot.set(k,await ouvre(await lire(u,1)))),...I.map(([u])=>lire(u,1)),fetch(J).then(r=>r.blob())];
${nomS ? `globalThis.__sons=lire('m/${nomS}').then(b=>b.arrayBuffer());globalThis.__sons.catch(()=>0);` : ''}
await Promise.all(attendre);if(att)att.textContent=mot+' encore quelques secondes';await import('./'+J)}catch(e){console.error(e);if(att)att.textContent='Le chargement s’est arrêté. Recharge la page.'}`;
html = html.slice(0, deb) + '<script type="module">' + lance + html.slice(fin);
fs.writeFileSync(path.join(sortie, 'index.html'), html);
// 4. ce qui ne sert plus s'en va, sauf la version d'avant : une page gardée en mémoire par un navigateur (dix minutes chez GitHub Pages) doit encore trouver ses fichiers
const L0 = path.join(M, 'liste.json'), avant = fs.existsSync(L0) ? JSON.parse(fs.readFileSync(L0, 'utf8')) : { a:[] }, memes = avant.a.length === ecrits.size && avant.a.every(f => ecrits.has(f)), gardes = memes ? avant.b || [] : avant.a;
fs.writeFileSync(L0, JSON.stringify({ a:[...ecrits].sort(), b:gardes }) + '\n');
for (const f of fs.readdirSync(M)) if (f !== 'liste.json' && !ecrits.has(f) && !gardes.includes(f)) fs.rmSync(path.join(M, f));
const t = n => (n / 1e6).toFixed(2) + ' Mo', poids = l => l.reduce((a, x) => a + x[x.length - 1], 0); console.log(`page ${t(html.length)}, code ${t(code.length)}, modèles ${lots.length} (${t(poids(lots))}), images ${images.length} (${t(poids(images))}), sons ${sons.length} (${t(S.length)}), en tout ${ecrits.size} fichiers`);
