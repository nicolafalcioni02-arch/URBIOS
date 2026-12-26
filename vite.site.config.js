import { defineConfig } from 'vite';

// Sito in locale. Online "professionista/" e "paziente/" stanno accanto al sito; qui si rimanda ai due server di sviluppo.
export default defineConfig({
  root: 'site',
  cacheDir: '../node_modules/.vite-site',
  plugins: [{
    name: 'porte-locali',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const vai = req.url.startsWith('/professionista') ? 'http://localhost:5199/' : req.url.startsWith('/laboratorio-app') ? 'http://localhost:5199/laboratorio.html' : req.url.startsWith('/paziente/') ? 'http://localhost:5301/' + req.url.slice('/paziente/'.length) : null;
        if (!vai) return next();
        res.writeHead(302, { Location: vai });
        res.end();
      });
    },
  }],
});
