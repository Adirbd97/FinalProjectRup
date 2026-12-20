import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const virtualFacts = 'virtual:ruppin-facts';

export default defineConfig({
  root: path('./'),
  base: './',
  publicDir: false,
  resolve: { alias: [{ find: /^\.\.\/api$/, replacement: path('./review.js') }] },
  plugins: [
    react(),
    {
      name: 'academic-knowledge',
      resolveId(id) { if (id === virtualFacts) return '\0' + id; },
      load(id) {
        if (id !== '\0' + virtualFacts) return;
        const file = path('../../Server/BL/KnowledgeSeeder.cs');
        this.addWatchFile(file);
        const source = readFileSync(file, 'utf8');
        const facts = [...source.matchAll(/Category = "([^"]+)", FactText = ("(?:\\.|[^"\\])*")/g)]
          .map(([, category, value]) => ({ category, he: JSON.parse(value) }));
        if (!facts.length) this.error('Missing academic knowledge in KnowledgeSeeder.cs');
        return 'export default ' + JSON.stringify(facts);
      },
    },
    {
      name: 'portable-demo',
      enforce: 'post',
      generateBundle(_, bundle) {
        const html = bundle['index.html'];
        const js = Object.values(bundle).find((asset) => asset.isEntry);
        const css = Object.values(bundle).find((asset) => asset.fileName.endsWith('.css'));
        if (!html || !js || !css) this.error('Expected HTML, script and stylesheet.');
        html.source = html.source.replace(/<script\b[^>]*src=[^>]+><\/script>/, () =>
          '<script type="module">' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>')
          .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>');
        delete bundle[js.fileName];
        delete bundle[css.fileName];
      },
    },
  ],
  build: { outDir: path('../dist-demo'), emptyOutDir: true, assetsInlineLimit: 100000, modulePreload: false },
});
