// Общее для всех наборов: браузер, локальный сайт, сбор ошибок и помощники.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, devices, webkit } from 'playwright-core';
import { OUT } from '../tools/lib/run.mjs';
import { startServer } from './server.mjs';

const ENGINES = { chromium, webkit };
const CACHE =
  process.env.PLAYWRIGHT_BROWSERS_PATH ??
  join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
const EXECUTABLE = { webkit: /^pw_run\.sh$/, chromium: /^(chrome-)?headless[_-]shell$/ };
const FOLDER = { webkit: /^webkit-(\d+)$/, chromium: /^chromium_headless_shell-(\d+)$/ };

function findFile(dir, pattern, depth = 2) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isFile() && pattern.test(entry.name)) return path;
    const nested = entry.isDirectory() && depth > 0 && findFile(path, pattern, depth - 1);
    if (nested) return nested;
  }
  return null;
}

/** Берёт самый новый из уже скачанных браузеров, чтобы не качать их заново под каждую версию Playwright. */
function executable(browser) {
  const folders = existsSync(CACHE) ? readdirSync(CACHE).filter(n => FOLDER[browser].test(n)) : [];
  folders.sort((a, b) => FOLDER[browser].exec(b)[1] - FOLDER[browser].exec(a)[1]);
  for (const folder of folders) {
    const path = findFile(join(CACHE, folder), EXECUTABLE[browser]);
    if (path) return path;
  }
  throw new Error(`Нет браузера ${browser}. Скачать: ./cosmo setup --browsers`);
}

export async function openApp({ suite, browser }) {
  const builds = { current: join(OUT, 'site/current'), next: join(OUT, 'site/next') };
  if (!existsSync(join(builds.current, 'index.html'))) throw new Error('Нет тестовой сборки. Запустите без --no-build');
  const site = await startServer(builds.current);
  const profile = mkdtempSync(join(tmpdir(), 'cosmo-test-'));
  // Постоянный профиль нужен WebKit: во временном он не сохраняет файлы в базу.
  const context = await ENGINES[browser].launchPersistentContext(profile, {
    ...(suite.startsWith('flow') ? devices['iPhone 13'] : {}),
    executablePath: executable(browser),
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);

  const errors = [];
  const dialogs = [];
  page.on('pageerror', e => errors.push(e.message));
  let refuse = false;
  page.on('dialog', d => {
    dialogs.push(d.message());
    void (refuse ? d.dismiss() : d.accept());
    refuse = false;
  });

  const shots = join(OUT, 'shots', suite);
  return {
    page,
    site,
    builds,
    errors,
    dialogs,
    /** На следующий вопрос приложения ответить «Отмена». На остальные ответ всегда «ОК». */
    refuseNext: () => {
      refuse = true;
    },
    shot: async name => {
      mkdirSync(shots, { recursive: true });
      // Ждём окончания коротких анимаций, иначе переключатели снимаются на полпути.
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });
    },
    /** Нажимает кнопку или ссылку по её названию для экранного диктора. */
    tap: label => page.click(`[aria-label="${label}"]:is(a, button)`),
    menu: async item => {
      await page.click('button[aria-label="Меню"]');
      await page.click(`dialog a >> text=${item}`);
    },
    /** Нажимает кнопку выбора файла и отдаёт ей файлы. */
    pick: async (label, files) => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click(`text=${label}`)]);
      await chooser.setFiles(files);
    },
    counts: () =>
      page.evaluate(
        () =>
          new Promise((resolve, reject) => {
            const request = indexedDB.open('cosmetic');
            request.onerror = () => reject(request.error);
            request.onsuccess = async () => {
              const db = request.result;
              const result = {};
              for (const store of db.objectStoreNames) {
                result[store] = await new Promise(done => {
                  const count = db.transaction(store).objectStore(store).count();
                  count.onsuccess = () => done(count.result);
                });
              }
              db.close();
              resolve(result);
            };
          }),
      ),
    close: async () => {
      await context.close().catch(() => {});
      await site.stop();
      rmSync(profile, { recursive: true, force: true });
    },
  };
}

/** Записывает секундное видео прямо в браузере, чтобы не хранить его в репозитории. */
export async function makeVideo(page) {
  const { type, data } = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 240 });
    const ctx = canvas.getContext('2d');
    const type = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: type });
    const parts = [];
    recorder.ondataavailable = e => parts.push(e.data);
    const stopped = new Promise(resolve => {
      recorder.onstop = resolve;
    });
    recorder.start();
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = `hsl(${i * 12} 60% 50%)`;
      ctx.fillRect(0, 0, 320, 240);
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    return { type, data: btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')) };
  });
  return { name: `video.${type.split('/')[1]}`, mimeType: type, buffer: Buffer.from(data, 'base64') };
}
