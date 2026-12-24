import { aClient, aMedia, aProcedure, tags } from '../../support/builders';
import { brokenPhoto, photo, recordVideo } from '../support/files';
import { expect, test } from '../support/fixtures';

const client = aClient();
const card = `/client/${client.id}`;

test('процедура с фото и видео: испорченный файл не мешает остальным', async ({ app, page }) => {
  await app.openWith({ clients: [client] }, card);
  const video = await recordVideo(page);
  await app.addProcedure();
  await app.fillProcedure({
    title: 'Ботокс',
    date: '2026-12-20',
    important: 'Синяк слева',
    details: 'Лоб 12 ед.',
    care: 'Не греть',
  });
  await app.addMedia(photo(), brokenPhoto, video);
  await expect(app.thumbs()).toHaveCount(2);
  expect(app.dialogs).toEqual(['Ошибка: не удалось открыть фото']);
  expect((await app.records()).media, 'до сохранения в базе ничего нет').toBe(0);

  await app.save();
  await app.expectTitle('Карта клиента');
  await expect(app.procedures()).toContainText(['Ботокс220.12.2026Синяк слеваЛоб 12 ед.']);
  expect(await app.records()).toEqual({ clients: 1, procedures: 1, media: 2, files: 2 });

  await app.openProcedure('Ботокс');
  await expect(page.getByText('Не греть')).toBeVisible();
  await expect(page.getByText('Синяк слева')).toBeVisible();
  await app
    .thumbs()
    .filter({ has: page.locator('.play') })
    .click();
  await expect.poll(() => app.video().evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  await app.back();
  await expect(app.subtitle()).toHaveText('Ботокс');
});

test('убранное вложение удаляется только после сохранения', async ({ app }) => {
  const procedure = aProcedure(client.id);
  const media = [1, 2].map(created => aMedia(client.id, { procedureId: procedure.id, created }));
  await app.openWith({ clients: [client], procedures: [procedure], media }, `/proc/${client.id}/${procedure.id}`);
  await expect(app.thumbs()).toHaveCount(2);

  await app.editProcedure();
  await app.button('Убрать').first().click();
  await app.back();
  await expect(app.thumbs()).toHaveCount(2);
  expect(app.dialogs).toEqual(['Выйти без сохранения?']);

  await app.editProcedure();
  await app.button('Убрать').first().click();
  await app.save();
  await app.expectView();
  await expect(app.thumbs()).toHaveCount(1);
  expect(await app.records()).toMatchObject({ media: 1, files: 1 });
});

test('аллергия видна в форме процедуры, её правка не считается изменением формы', async ({ app, page }) => {
  const allergic = aClient({ tags: tags({ allergy: 'Мёд' }) });
  await app.openWith({ clients: [allergic] }, `/client/${allergic.id}`);
  await app.addProcedure();
  await page.getByRole('button', { name: 'Мёд' }).click();
  await app.tagText().fill('Мёд, йод');
  await app.button('Готово').click();
  await expect(page.getByRole('button', { name: 'Мёд, йод' })).toBeVisible();
  await app.back();
  await app.expectTitle('Карта клиента');
  expect(app.dialogs).toEqual([]);
});

test('в карте процедуры от новых к старым', async ({ app }) => {
  await app.openWith(
    {
      clients: [client],
      procedures: [
        aProcedure(client.id, { title: 'Старая', date: '2025-01-01' }),
        aProcedure(client.id, { title: 'Новая', date: '2026-01-01' }),
      ],
    },
    card,
  );
  await expect(app.procedures()).toContainText(['Новая', 'Старая']);
});

test('после удаления процедуры её фото остаются в галерее клиента', async ({ app, page }) => {
  const procedure = aProcedure(client.id);
  await app.openWith(
    { clients: [client], procedures: [procedure], media: [aMedia(client.id, { procedureId: procedure.id })] },
    `/proc/${client.id}/${procedure.id}`,
  );
  app.refuseNext();
  await app.button('Удалить процедуру').click();
  await expect(app.subtitle()).toHaveText(procedure.title);
  await app.button('Удалить процедуру').click();
  await app.expectTitle('Карта клиента');
  await expect(app.procedures()).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Все (1)' })).toBeVisible();
});
