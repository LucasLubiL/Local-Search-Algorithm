// =============================================================
// SERVIDOR LOCAL — estático, sem dependências (só módulos nativos)
// Uso:  npm start   (ou:  node server.js)
// Depois abra no navegador a URL mostrada no terminal.
// =============================================================
const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname; // pasta do projeto (serve ui/ e src/)

// Tipos de conteúdo por extensão
const TIPOS = {
    '.html': 'text/html; charset=utf-8',
    '.js':   'text/javascript; charset=utf-8',
    '.css':  'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.svg':  'image/svg+xml',
    '.ico':  'image/x-icon',
    '.txt':  'text/plain; charset=utf-8'
};

const server = http.createServer(function (req, res) {
    var url = decodeURIComponent(req.url.split('?')[0]);

    // Raiz → manda para a página principal (mantém os caminhos relativos certos)
    if (url === '/' || url === '') {
        res.writeHead(302, { Location: '/ui/index.html' });
        res.end();
        return;
    }

    var filePath = path.join(ROOT, url);

    // Segurança: impede sair da pasta do projeto (path traversal)
    var rel = path.relative(ROOT, filePath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 — acesso negado');
        return;
    }

    fs.readFile(filePath, function (err, data) {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<h1>404 — arquivo não encontrado</h1>' +
                    '<p>Abra <a href="/ui/index.html">/ui/index.html</a></p>');
            return;
        }
        var ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': TIPOS[ext] || 'application/octet-stream' });
        res.end(data);
    });
});

server.on('error', function (e) {
    if (e.code === 'EADDRINUSE') {
        console.error('\n  A porta ' + PORT + ' já está em uso.');
        console.error('  Rode em outra porta:  PORT=3001 npm start');
        console.error('  (no Windows PowerShell:  $env:PORT=3001; npm start)\n');
    } else {
        console.error(e);
    }
    process.exit(1);
});

server.listen(PORT, function () {
    console.log('\n  🚛 Otimizador de Rota — servidor local no ar!');
    console.log('  ───────────────────────────────────────────');
    console.log('  Abra no navegador:  http://localhost:' + PORT + '/');
    console.log('  Parar o servidor:   Ctrl + C\n');
});
