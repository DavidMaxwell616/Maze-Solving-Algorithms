const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = new Set(['index.html', 'style.css', 'app.js', 'solvers.js', 'maxmazemaker.js']);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!files.has(name)) { res.writeHead(404); res.end('Not found'); return; }
    fs.readFile(path.join(__dirname, name), (error, data) => {
        if (error) { res.writeHead(500); res.end('Unable to read application file'); return; }
        res.writeHead(200, { 'Content-Type': types[path.extname(name)] + '; charset=utf-8' }); res.end(data);
    });
});
server.listen(8080, '127.0.0.1', () => console.log('Maze Lab: http://localhost:8080'));
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
