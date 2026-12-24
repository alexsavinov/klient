import { aClient, aMedia, aProcedure } from '../../support/builders';
import { PICTURE_SIZE, photo } from '../support/files';
import { expect, test } from '../support/fixtures';

const client = aClient();

test('фото добавляется в карте, открывается в полном размере и удаляется', async ({ app, page }) => {
  await app.openWith({ clients: [client] }, `/client/${client.id}`);
  await app.addMedia(photo('1.png'), photo('2.png'));
  await page.getByRole('link', { name: 'Все (2)' }).click();
  await app.expectTitle('Фото и видео');
  await expect(app.thumbs()).toHaveCount(2);

  await app.thumbs().first().click();
  await expect(app.title()).toContainText('Фото от');
  await expect.poll(() => app.photo().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(PICTURE_SIZE);

  await app.button('Удалить фото').click();
  await app.expectTitle('Фото и видео');
  await expect(app.thumbs()).toHaveCount(1);
  expect(await app.records()).toMatchObject({ media: 1, files: 1 });
});

test('«Назад» возвращает туда, откуда открыли фото', async ({ app }) => {
  const procedure = aProcedure(client.id);
  await app.openWith(
    { clients: [client], procedures: [procedure], media: [aMedia(client.id, { procedureId: procedure.id })] },
    `/client/${client.id}`,
  );
  await app.thumbs().click();
  await app.back();
  await app.expectTitle('Карта клиента');

  await app.openProcedure(procedure.title);
  await app.thumbs().click();
  await app.back();
  await app.expectTitle('Процедура');
});

test('из фото можно перейти к его процедуре', async ({ app, page }) => {
  const procedure = aProcedure(client.id, { title: 'Чистка' });
  const media = aMedia(client.id, { procedureId: procedure.id });
  await app.openWith({ clients: [client], procedures: [procedure], media: [media] }, `/media/${media.id}`);
  await page.getByRole('link', { name: 'Процедура: Чистка' }).click();
  await expect(app.subtitle()).toHaveText('Чистка');
});
