// Page de comparaison autonome : un seul fichier html, sans WebAssembly ni requête réseau.
import { defineConfig } from 'vite'; import { viteSingleFile } from 'vite-plugin-singlefile'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const r = path.dirname(fileURLToPath(import.meta.url)), V = process.env.PAGE === 'vivant';
// PAGE=vivant : le camp animé, Firewatch seul
export default defineConfig({ resolve:{ alias:{ '#re':path.join(r, V ? 'src/re-vide.js' : 'src/re-assets.js'), '#hommes':path.join(r, V ? 'src/hommes.js' : 'src/hommes-vide.js') } }, root:path.join(r, 'src'), base:'./', assetsInclude:['**/*.glb'], plugins:[viteSingleFile()], logLevel:'warn', build:{ rollupOptions:{ input:path.join(r, V ? 'src/vivant.html' : 'src/index.html') }, target:'esnext', outDir:process.env.OUT_DIR || path.join(r, '../dist-styles'), emptyOutDir:true, assetsInlineLimit:1e8, chunkSizeWarningLimit:3e4 } });
