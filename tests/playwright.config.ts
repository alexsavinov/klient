// Сценарии: приложение целиком в настоящих браузерах, глазами пользователя.
import { defineConfig, devices } from '@playwright/test';
import { executablePath } from './e2e/support/browsers';
import type { AppOptions } from './e2e/support/fixtures';

export default defineConfig<AppOptions>({
  testDir: './e2e/scenarios',
  outputDir: '../.out/e2e',
  snapshotPathTemplate: '{testDir}/../screens/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: true,
  timeout: 30000,
  expect: { timeout: 7000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../.out/report' }]],
  use: {
    locale: 'ru-RU',
    timezoneId: 'Europe/Kyiv',
    // При падении сохраняется запись всех шагов: ./klient test e2e --report
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'safari',
      use: { ...devices['iPhone 13'], launchOptions: { executablePath: executablePath('webkit') } },
    },
    {
      name: 'chrome',
      use: { ...devices['Pixel 7'], launchOptions: { executablePath: executablePath('chromium') } },
    },
  ],
});
