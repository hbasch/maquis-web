// Page de comparaison autonome : un seul fichier html, sans WebAssembly ni requête réseau.
import { defineConfig } from 'vite'; import { viteSingleFile } from 'vite-plugin-singlefile'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const r = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({ root:path.join(r, 'src'), base:'./', assetsInclude:['**/*.glb'], plugins:[viteSingleFile()], logLevel:'warn', build:{ target:'esnext', outDir:process.env.OUT_DIR || path.join(r, '../dist-styles'), emptyOutDir:true, assetsInlineLimit:1e8, chunkSizeWarningLimit:3e4 } });
