// Вышла новая версия, пока приложение открыто.
import assert from 'node:assert/strict';

export default async function update({ page, site, builds, dialogs, shot, tap, menu }) {
  const returnToApp = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const listVersion = version => page.waitForSelector(`main > .version >> text=Версия ${version}`);

  await page.goto(site.url);
  await listVersion('0.0.1-test');
  await page.waitForFunction(() => navigator.serviceWorker.controller);

  // Обновления нет: страница не перезагружается, кнопка так и говорит
  await page.evaluate(() => {
    window.mark = true;
  });
  await returnToApp();
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.mark), true, 'лишняя перезагрузка');
  await menu('О нас');
  await page.click('text=Проверить обновление');
  await page.waitForTimeout(500);
  assert.equal(dialogs.at(-1), 'У вас последняя версия.');
  await tap('Назад');

  // Обновление вышло, когда заполняли форму: введённое остаётся, версия включается в списке
  await tap('Добавить клиента');
  await page.fill('[name=name]', 'Черновик');
  site.root = builds.next;
  await returnToApp();
  await page.waitForSelector('text=Новая версия готова');
  await shot('banner');
  assert.equal(await page.inputValue('[name=name]'), 'Черновик');
  await tap('Сохранить');
  await page.waitForSelector('h2 >> text=Черновик');
  await tap('Назад');
  await listVersion('0.0.2-test');
  await page.waitForSelector('.client-row >> text=Черновик');

  // Обновление вышло, когда открыт список: включается сразу
  site.root = builds.current;
  await returnToApp();
  await listVersion('0.0.1-test');
}
