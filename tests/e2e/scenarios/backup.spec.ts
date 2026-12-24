import { aClient, aMedia, aProcedure, tags } from '../../support/builders';
import { jsonFile, PICTURE_SIZE, photoUrl } from '../support/files';
import { expect, test } from '../support/fixtures';

test('копия возвращает удалённого клиента вместе с процедурой и фото', async ({ app }) => {
  const client = aClient({ tags: tags({ allergy: 'Мёд' }) });
  const procedure = aProcedure(client.id, { title: 'Чистка' });
  const media = aMedia(client.id, { procedureId: procedure.id, thumb: photoUrl });
  await app.openWith({ clients: [client], procedures: [procedure], media: [media] });

  await app.goTo('Резервная копия');
  const backup = await app.downloadBackup();
  expect(backup.name).toMatch(/^klient-.+\.zip$/);

  await app.open(`/edit/${client.id}`);
  await app.button('Удалить клиента').click();
  await expect(app.clients()).toHaveCount(0);

  await app.goTo('Резервная копия');
  await app.pick('Восстановить из копии', backup);
  await app.expectTitle('Список клиентов');
  expect(app.dialogs.at(-1)).toBe('Готово. Клиентов в копии: 1');
  expect(await app.records()).toEqual({ clients: 1, procedures: 1, media: 1, files: 1 });

  await app.openClient('Анна');
  await app.openProcedure('Чистка');
  await app.thumbs().click();
  await expect.poll(() => app.photo().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(PICTURE_SIZE);
});

test('чужой файл: понятная ошибка, и можно выбрать другой', async ({ app }) => {
  await app.openWith({ clients: [aClient()] }, '/backup');
  await app.pick('Восстановить из копии', jsonFile({ hello: 'world' }));
  await expect.poll(() => app.dialogs).toEqual(['Ошибка: это не файл копии']);
  await expect(app.button('Восстановить из копии')).toBeEnabled();
  expect((await app.records()).clients).toBe(1);
});

test('копия самой первой версии открывается, фото получает превью', async ({ app, page }) => {
  await app.open('/backup');
  await app.pick(
    'Восстановить из копии',
    jsonFile({
      app: 'cosmetic',
      version: 1,
      clients: [{ id: 'c1', name: 'Из старой копии', phone: '', birth: '', medical: 'Мёд', notes: '' }],
      procedures: [],
      photos: [{ id: 'p1', clientId: 'c1', created: 1, data: photoUrl }],
    }),
  );
  await app.openClient('Из старой копии');
  await expect(page.getByText('Мёд')).toBeVisible();
  await expect(app.thumbs().locator('img')).toHaveAttribute('src', /^data:image\/jpeg/);
});

test('копию можно сделать сразу кнопкой в секции расписания, выбранный срок запоминается', async ({ app, page }) => {
  await app.openWith({ clients: [aClient()] }, '/backup');
  await page.getByLabel('Раз в неделю').check();
  await app.button('Сделать копию сейчас').click();
  await expect(app.popup()).toContainText('Копия готова');
  await Promise.all([
    page.waitForEvent('download'),
    app
      .popup()
      .getByRole('button', { name: /^Сохранить/ })
      .click(),
  ]);
  await expect(app.popup()).toHaveCount(0);
  await app.open('/backup');
  await expect(page.getByLabel('Раз в неделю')).toBeChecked();
});

test.describe('копия при запуске', () => {
  test.use({ backupDue: true });

  test('приложение само собирает копию, а после сохранения больше не напоминает', async ({ app, page }) => {
    await app.openWith({ clients: [aClient()] });
    await expect(app.popup()).toContainText('Копия готова');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      app
        .popup()
        .getByRole('button', { name: /^Сохранить/ })
        .click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^klient-.+\.zip$/);
    await expect(app.popup()).toHaveCount(0);

    await app.open();
    await expect(app.clients()).toHaveCount(1);
    await app.returnToApp();
    await app.goTo('Резервная копия');
    await expect(page.getByText('Последняя копия')).toBeVisible();
    await expect(app.popup()).toHaveCount(0);
  });

  test('можно отложить, а пустому приложению копия не нужна', async ({ app }) => {
    await app.open();
    await app.expectTitle('Список клиентов');
    await expect(app.popup()).toHaveCount(0);

    await app.openWith({ clients: [aClient()] });
    await app.button('Напомнить завтра').click();
    await expect(app.popup()).toHaveCount(0);
    await app.open();
    await expect(app.clients()).toHaveCount(1);
    await expect(app.popup()).toHaveCount(0);
  });
});
