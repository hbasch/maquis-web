// node janko.mjs <Janko.glb> <sortie.glb> : textures webp 1024 (512 pour les mains et les yeux)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, resample, textureCompress } from '@gltf-transform/functions'; import sharp from 'sharp';
const [,, a, b] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(a);
await d.transform(resample(), textureCompress({ encoder:sharp, targetFormat:'webp', resize:[1024, 1024], quality:86 }), prune()); await io.write(b, d);
