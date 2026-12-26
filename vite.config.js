import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Due programmi, un file ciascuno: URBIOS (dist/index.html) e, con PROGRAMMA=lab, il Laboratorio (dist-lab/laboratorio.html).
const LAB = process.env.PROGRAMMA === 'lab';
const PAGINA = LAB ? 'laboratorio.html' : 'index.html';

export default defineConfig({
  // il Laboratorio sta in src/lab: archivio privato a parte, può non esserci
  ...(LAB && { root: 'src/lab', server: { fs: { allow: [resolve('.')] } } }),
  plugins: [
    // icone: basta il woff2; gli altri tre formati peserebbero diversi MB nel file unico
    { name: 'solo-woff2', enforce: 'pre', transform: (css, id) => (/@phosphor-icons.*\.css/.test(id) ? css.replace(/(format\("woff2"\))[^;]*;/, '$1;') : null) },
    react(),
    viteSingleFile({ removeViteModuleLoader: true }), // Crea il file unico
    // sw.js accanto al programma: lo fa aprire senza internet. La versione è l'impronta del file.
    (() => {
      let out = '';
      return {
        name: 'programma-sw', apply: 'build',
        configResolved: (c) => { out = resolve(c.root, c.build.outDir); },
        closeBundle() {
          const nome = LAB ? 'lab' : 'app';
          const files = ['./', `./${nome}.webmanifest`, ...[192, 512].map((n) => `./${LAB ? 'lab' : 'icon'}-${n}.png`)];
          const css = ['src/index.css', 'src/looks/vetro.css'].map((f) => readFileSync(resolve(f), 'utf8')).join('');
          const caratteri = [...css.matchAll(/https:\/\/fonts\.googleapis\.com[^'"]+/g)].map((m) => m[0]);
          const sw = readFileSync(resolve('src/sw-programma.js'), 'utf8')
            .replace('__NOME__', nome === 'lab' ? 'laboratorio' : 'programma').replace("'__FILES__'", JSON.stringify(files)).replace("'__CARATTERI__'", JSON.stringify(caratteri))
            .replace('__VERSION__', createHash('sha256').update(readFileSync(join(out, PAGINA))).digest('hex').slice(0, 12));
          writeFileSync(join(out, 'sw.js'), sw);
        },
      };
    })(),
  ],
  // un solo Plotly per tutti i grafici (react-plotly.js ne porterebbe un secondo)
  resolve: { alias: { 'plotly.js/dist/plotly': 'plotly.js-dist-min' } },
  build: {
    outDir: resolve(LAB ? 'dist-lab' : 'dist'),
    emptyOutDir: true,
    target: 'esnext',
    assetsInlineLimit: 100000000, // Forza l'inclusione di immagini e font direttamente nell'HTML
    cssCodeSplit: false, // Evita di separare il file CSS dal resto
    rollupOptions: {
      input: LAB ? resolve('src/lab', PAGINA) : PAGINA,
      output: {
        inlineDynamicImports: true, // IMPORTANTE: Impedisce a React di spezzettare il codice JS in più file
      },
    },
    minify: 'esbuild', // Terser esauriva la memoria; esbuild è molto più leggero
  },
  esbuild: {
    keepNames: true, // Mantiene i nomi di funzioni e variabili delle formule
  },
});
