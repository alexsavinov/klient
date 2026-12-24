// Запускает один набор в отдельном процессе: node tests/run.mjs <набор>. Обычно его зовёт ./cosmo test.
import { suites } from './suites.mjs';

const name = process.argv[2];
const suite = suites[name];
const { openApp } = await import('./harness.mjs');
const { default: test } = await import(suite.file);
const app = await openApp({ suite: name, browser: suite.browser });
try {
  await test(app);
  if (app.errors.length) throw new Error(`Ошибки на странице:\n${app.errors.join('\n')}`);
} catch (e) {
  console.error(e.message);
  console.error(
    `Адрес: ${app.page.url()}\nДиалоги: ${JSON.stringify(app.dialogs)}\nОшибки: ${JSON.stringify(app.errors)}`,
  );
  await app.shot('fail').catch(() => {});
  process.exitCode = 1;
} finally {
  await app.close();
}
