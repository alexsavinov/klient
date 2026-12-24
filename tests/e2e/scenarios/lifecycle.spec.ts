// Жизнь приложения на телефоне: установка, обновление, работа без интернета, старые данные.
import { aClient } from '../../support/builders';
import { createLegacyDatabase, FIRST_VERSION } from '../../support/legacyDatabase';
import { PICTURE_SIZE, photoUrl } from '../support/files';
import { expect, test } from '../support/fixtures';

test.describe('установка', () => {
  test.use({ installed: false });

  test('в Safari сначала инструкция, но посмотреть можно и без установки', async ({ app, browserName }) => {
    test.skip(browserName !== 'webkit', 'инструкция только для iPhone');
    await app.open();
    await app.expectTitle('Klient');
    await app.button('Просто посмотреть в браузере').click();
    await app.expectTitle('Список клиентов');
    await app.page.reload();
    await app.expectTitle('Список клиентов');
  });

  test('не на iPhone инструкции нет', async ({ app, browserName }) => {
    test.skip(browserName === 'webkit', 'на iPhone инструкция есть');
    await app.open();
    await app.expectTitle('Список клиентов');
  });
});

test('база самой первой версии открывается без потерь', async ({ app, page, site }) => {
  await page.goto(`${site.url}blank`);
  await page.evaluate(createLegacyDatabase, {
    schema: FIRST_VERSION,
    records: {
      clients: [{ id: 'c1', name: 'Старый клиент', phone: '1', birth: '', medical: 'Старая аллергия', notes: '' }],
      procedures: [{ id: 'r1', clientId: 'c1', title: 'Старая процедура', date: '2026-01-02', details: '', care: '' }],
      photos: [{ id: 'p1', clientId: 'c1', created: 1, data: photoUrl }],
    },
  });

  await app.open();
  await app.openClient('Старый клиент');
  await expect(page.getByText('Старая аллергия')).toBeVisible();
  await expect(app.procedures()).toContainText('Старая процедура');
  await app.thumbs().click();
  await expect.poll(() => app.photo().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(PICTURE_SIZE);
});

test.describe('с фоновым обновлением', () => {
  test.beforeEach(async ({ app, page }) => {
    await app.open();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await app.openWith({ clients: [aClient()] });
  });

  test('без интернета приложение открывается вместе с данными', async ({ app, site }) => {
    await site.stop();
    await app.open();
    await app.openClient('Анна');
    await app.expectTitle('Карта клиента');
  });

  test('новая версия включается сама, если открыт список', async ({ app, page, site }) => {
    await expect(page.getByRole('main').getByText('Версия 1.0.0 от 24.12.2026').last()).toBeVisible();
    site.publish('next');
    await app.returnToApp();
    await expect(page.locator('main > .version')).toContainText('Версия 2.0.0');
    await expect(app.clients()).toHaveCount(1);
  });

  test('новая версия ждёт, пока форма не сохранена', async ({ app, page, site }) => {
    await app.addClient();
    await app.fillClient({ name: 'Черновик' });
    site.publish('next');
    await app.returnToApp();
    await expect(page.getByRole('status')).toContainText('Новая версия готова');
    await expect(app.field('Имя')).toHaveValue('Черновик');

    await app.save();
    await app.expectTitle('Карта клиента');
    await app.back();
    await expect(page.locator('main > .version')).toContainText('Версия 2.0.0');
    await expect(app.clients().filter({ hasText: 'Черновик' })).toBeVisible();
  });

  test('если обновления нет, приложение так и говорит и не перезагружается', async ({ app, page }) => {
    await page.evaluate(() => Object.assign(window, { sameWindow: true }));
    await app.returnToApp();
    await app.goTo('О нас');
    await app.button('Проверить обновление').click();
    await expect.poll(() => app.dialogs).toEqual(['У вас последняя версия.']);
    expect(await page.evaluate(() => 'sameWindow' in window)).toBe(true);
  });
});
