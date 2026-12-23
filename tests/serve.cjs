const http = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const base = path.resolve(__dirname, '../dist/browser');
const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const name = url.pathname.replace(/^\/kyoto-velo\//, '') || 'index.html';
      const file = path.resolve(base, name);
      if (!file.startsWith(base + path.sep)) throw Error();
      const content = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(4827, '127.0.0.1');
