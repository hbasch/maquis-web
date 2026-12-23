// node ue.mjs <dossier des objets d'Unreal> <sortie> : un seul glb, textures partagées, webp 1024
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { mergeDocuments, dedup, prune, textureCompress, unpartition } from '@gltf-transform/functions'; import sharp from 'sharp'; import path from 'node:path'; import fs from 'node:fs';
const [,, src, out] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const noms = ['SM_Hemlock_B','SM_Hemlock_D','SM_BF_TreeBeechLarge_C','SM_Bush_A','SM_DeadTree','SM_Rock_C','SM_Rock_Set_04g','SM_Chevalet','SM_Bille','Firewood','Log_Pile_S_01','Old_Wooden_Log_3','Old_Metal_Pot','Old_Wooden_Crate','Wooden_Barrel'];
let D; for (const n of noms) { const d = await io.read(path.join(src, n, n + '.glb')); d.getRoot().listNodes().forEach((o, i) => o.setName(n)); if (!D) D = d; else mergeDocuments(D, d); }
const R = D.getRoot(), sc = R.listScenes()[0]; for (const s of R.listScenes().slice(1)) { s.listChildren().forEach(c => sc.addChild(c)); s.dispose(); }
for (const m of R.listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('TANGENT', null);
await D.transform(dedup({ propertyTypes:['Texture'] }), textureCompress({ encoder:sharp, targetFormat:'webp', resize:[1024, 1024], quality:84 }), prune(), unpartition()); await io.write(out + '/ue.glb', D);
for (const [k, s] of [['BaseColor','diff'],['Normal_GL','nor_gl']]) await sharp(path.join(src, 'T_Snow/T_Snow_' + k + '.jpg')).resize(1024).webp({ quality:84 }).toFile(out + '/ue_snow_' + s + '.webp');
console.log(await sharp(path.join(src, 'T_Snow/T_Snow_BaseColor.jpg')).stats().then(s => s.channels.map(c => c.mean)));
