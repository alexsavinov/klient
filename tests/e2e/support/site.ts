// Локальный сайт для одного сценария. Версию можно подменить на ходу, как будто вышло обновление.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BUILDS = fileURLToPath(new URL('../../../.out/site', import.meta.url));
const BASE = '/klient/';
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

export type Build = 'current' | 'next';

export class Site {
  url = '';
  private root = '';
  private server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const send = (status: number, type: string, body: string | Buffer) =>
      response.writeHead(status, { 'content-type': type, 'cache-control': 'no-cache' }).end(body);
    // Пустая страница того же сайта: на ней сценарий готовит базу до первого запуска приложения.
    if (path === `${BASE}blank`) return send(200, 'text/html', '<!doctype html>');
    const file = normalize(join(this.root, path.slice(BASE.length) || 'index.html'));
    if (!path.startsWith(BASE) || !file.startsWith(this.root + sep)) return send(404, 'text/plain', '');
    try {
      send(200, TYPES[extname(file)] ?? 'application/octet-stream', await readFile(file));
    } catch {
      send(404, 'text/plain', '');
    }
  });

  static async start() {
    const site = new Site();
    site.publish('current');
    await new Promise<void>(resolve => site.server.listen(0, 'localhost', resolve));
    site.url = `http://localhost:${(site.server.address() as AddressInfo).port}${BASE}`;
    return site;
  }

  publish(build: Build) {
    this.root = join(BUILDS, build);
    if (!existsSync(this.root)) throw new Error('Нет тестовой сборки. Запускай через ./klient test e2e');
  }

  /** Сайт недоступен, как без интернета. */
  async stop() {
    if (!this.server.listening) return;
    const closed = new Promise(resolve => this.server.close(resolve));
    this.server.closeAllConnections();
    await closed;
  }
}
