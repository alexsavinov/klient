// Берёт самый новый из уже скачанных браузеров, чтобы не качать их заново под каждую версию Playwright.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const CACHE =
  process.env.PLAYWRIGHT_BROWSERS_PATH ??
  join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');

const BROWSERS = {
  webkit: { folder: /^webkit-(\d+)$/, file: /^pw_run\.sh$/ },
  chromium: { folder: /^chromium_headless_shell-(\d+)$/, file: /^(chrome-)?headless[_-]shell$/ },
};

function findFile(dir: string, pattern: RegExp, depth = 2): string | undefined {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isFile() && pattern.test(entry.name)) return path;
    const nested = entry.isDirectory() && depth > 0 ? findFile(path, pattern, depth - 1) : undefined;
    if (nested) return nested;
  }
}

export function executablePath(browser: keyof typeof BROWSERS): string {
  const { folder, file } = BROWSERS[browser];
  const revision = (name: string) => Number(folder.exec(name)?.[1]);
  const folders = existsSync(CACHE) ? readdirSync(CACHE).filter(name => folder.test(name)) : [];
  for (const name of folders.sort((a, b) => revision(b) - revision(a))) {
    const path = findFile(join(CACHE, name), file);
    if (path) return path;
  }
  throw new Error(`Нет браузера ${browser}. Скачать: ./klient setup --browsers`);
}
