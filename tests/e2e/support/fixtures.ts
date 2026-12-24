// Каждый сценарий получает свой сайт, свой чистый телефон и готовый словарь app.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect } from '@playwright/test';
import { App } from './app';
import { FakeGoogle } from './google';
import { Site } from './site';

export interface AppOptions {
  /** Запущено с экрана «Домой», а не во вкладке Safari. */
  installed: boolean;
  /** Копию давно не делали, и приложение напомнит о ней при запуске. */
  backupDue: boolean;
}

interface Fixtures extends AppOptions {
  site: Site;
  app: App;
  google: FakeGoogle;
}

export const test = base.extend<Fixtures>({
  installed: [true, { option: true }],
  backupDue: [false, { option: true }],

  // biome-ignore lint/correctness/noEmptyPattern: так Playwright узнаёт, что зависимостей нет
  site: async ({}, provide) => {
    const site = await Site.start();
    await provide(site);
    await site.stop();
  },

  // Постоянный профиль вместо обычного: во временном WebKit не сохраняет файлы в базу.
  context: async (
    {
      playwright,
      browserName,
      launchOptions,
      headless,
      installed,
      backupDue,
      serviceWorkers,
      userAgent,
      viewport,
      deviceScaleFactor,
      isMobile,
      hasTouch,
      locale,
      timezoneId,
    },
    provide,
  ) => {
    const profile = await mkdtemp(join(tmpdir(), 'klient-e2e-'));
    const context = await playwright[browserName].launchPersistentContext(profile, {
      ...launchOptions,
      headless,
      serviceWorkers,
      userAgent,
      viewport,
      deviceScaleFactor,
      isMobile,
      hasTouch,
      locale,
      timezoneId,
    });
    await context.addInitScript(
      ({ installed: value, backupDue: due, noWorker }) => {
        // Дата постоянная, чтобы снимок экрана не менялся каждый день.
        if (!due && location.protocol === 'http:') localStorage.setItem('backup.last', String(Date.UTC(2100, 0, 1)));
        Object.defineProperty(navigator, 'standalone', { value });
        // Отключённая тестом фоновая часть выглядит так же, как браузер, который её не умеет.
        if (noWorker) Object.defineProperty(navigator, 'serviceWorker', { value: undefined });
        // Окно «Поделиться» системное, управлять им нельзя. Без него приложение просто скачивает файл.
        Object.defineProperty(navigator, 'canShare', { value: () => false });
      },
      { installed, backupDue, noWorker: serviceWorkers === 'block' },
    );
    await provide(context);
    await context.close();
    await rm(profile, { recursive: true, force: true });
  },

  google: async ({ context }, provide) => {
    const google = new FakeGoogle();
    await google.start(context);
    await provide(google);
  },

  app: async ({ page, site }, provide) => {
    const app = new App(page, site);
    await provide(app);
    expect(app.errors, 'ошибки в коде страницы').toEqual([]);
  },
});

export { expect };
