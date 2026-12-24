// Локальный сайт для тестов. Папку можно подменить на ходу, как будто вышла новая версия.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const BASE = '/cosmo/';

export async function startServer(root) {
  const site = { root };
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const send = (status, type, body) =>
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-cache' }).end(body);
    // Пустая страница того же сайта: на ней тесты готовят базу до запуска приложения.
    if (path === `${BASE}blank`) return send(200, TYPES['.html'], '<!doctype html>');
    const file = normalize(join(site.root, path.slice(BASE.length) || 'index.html'));
    if (!path.startsWith(BASE) || !file.startsWith(site.root)) return send(404, 'text/plain', '');
    try {
      send(200, TYPES[extname(file)] ?? 'application/octet-stream', await readFile(file));
    } catch {
      send(404, 'text/plain', '');
    }
  });
  await new Promise(resolve => server.listen(0, 'localhost', resolve));
  site.url = `http://localhost:${server.address().port}${BASE}`;
  site.stop = () =>
    new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    });
  return site;
}
