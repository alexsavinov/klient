import { aClient, aMedia, aProcedure, tags } from '../../support/builders';
import { jsonFile, PICTURE_SIZE, photoUrl } from '../support/files';
import { expect, test } from '../support/fixtures';

// Иначе в Safari запросы к Google идут мимо тестовой подмены, в настоящий Google.
test.use({ serviceWorkers: 'block' });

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

test('подключение Google Диска: одно разрешение, копия уходит сразу, экран остаётся тот же', async ({
  app,
  page,
  google,
}) => {
  await app.openWith({ clients: [aClient()] }, '/backup');
  await page.getByLabel('Раз в неделю').check();
  await app.button('Подключить Google Диск').click();
  await expect(page.getByRole('status')).toHaveText('Копия сохранена на Google Диск');
  await app.expectTitle('Резервная копия');
  await expect(page.getByText('Подключён anna@example.com')).toBeVisible();
  await expect(page.getByLabel('Раз в неделю')).toBeChecked();
  expect(google.files.map(f => f.name)).toEqual([expect.stringMatching(/^klient-.+\.zip$/)]);
  expect(page.url()).not.toContain('token');

  // Пока доступ не истёк, вторая копия обходится без похода в Google.
  await app.button('Сделать копию сейчас').click();
  await expect.poll(() => google.files.length).toBe(2);
  expect(google.signIns.map(s => s.prompt)).toEqual(['select_account']);
});

test('если разрешения не дали или на Диске нет места, приложение говорит об этом', async ({ app, page, google }) => {
  google.refusal = 'access_denied';
  await app.openWith({ clients: [aClient()] }, '/backup');
  await app.button('Подключить Google Диск').click();
  await expect(page.getByRole('status')).toContainText('доступ не разрешён');
  await app.button('Понятно').click();

  google.refusal = '';
  google.quotaExceeded = true;
  await app.button('Подключить Google Диск').click();
  await expect(page.getByRole('status')).toContainText('на Google Диске закончилось место');
  expect(google.files).toEqual([]);
});

test.describe('копия при запуске', () => {
  test.use({ backupDue: true });

  test('после одного разрешения следующие копии уходят сами, без окон и вопросов', async ({ app, page, google }) => {
    await app.openWith({ clients: [aClient()] });
    await app.popup().getByRole('button', { name: 'Подключить Google Диск' }).click();
    await expect(page.getByRole('status')).toHaveText('Копия сохранена на Google Диск');
    await app.open();
    await expect(app.clients()).toHaveCount(1);
    expect(google.files).toHaveLength(1);

    // Прошёл месяц.
    await page.evaluate(() => localStorage.setItem('backup.last', String(Date.now() - 31 * 24 * 60 * 60 * 1000)));
    await app.open();
    await expect(page.getByRole('status')).toHaveText('Копия сохранена на Google Диск');
    await app.expectTitle('Список клиентов');
    await expect(app.popup()).toHaveCount(0);
    expect(google.files).toHaveLength(2);
    expect(google.signIns.at(-1)).toMatchObject({ prompt: 'none', login_hint: 'anna@example.com' });
    expect(app.dialogs).toEqual([]);
  });

  test('если Google отозвал доступ, приложение не зацикливается, а просит подключить снова', async ({
    app,
    page,
    google,
  }) => {
    await app.open();
    await page.evaluate(() => localStorage.setItem('google.account', 'anna@example.com'));
    google.refusal = 'interaction_required';
    await app.openWith({ clients: [aClient()] });
    await expect(page.getByRole('status')).toContainText('Google Диск отключился');
    expect(google.signIns).toHaveLength(1);
    await app.open();
    await expect(app.popup()).toContainText('Подключите свой Google Диск');
  });

  test('чужой ответ Google в адресе не принимается', async ({ app, page, google }) => {
    await app.open('access_token=evil&expires_in=3599&state=x&scope=https://www.googleapis.com/auth/drive.file');
    await app.expectTitle('Список клиентов');
    await expect(page.getByRole('status')).toHaveCount(0);
    expect(page.url()).not.toContain('evil');
    expect(google.files).toEqual([]);
  });

  test('подключение можно отложить, а пустому приложению копия не нужна', async ({ app }) => {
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
