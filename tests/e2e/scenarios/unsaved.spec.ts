// Введённое нельзя потерять случайно, каким бы способом пользователь ни уходил с формы.
import { aClient } from '../../support/builders';
import type { App } from '../support/app';
import { photo } from '../support/files';
import { expect, test } from '../support/fixtures';

const WAYS: [string, (app: App) => Promise<unknown>][] = [
  ['кнопкой «Назад»', app => app.back()],
  ['через меню', app => app.goTo('Главная страница')],
  ['жестом «назад»', app => app.page.goBack()],
];

for (const [way, leave] of WAYS) {
  test(`уход ${way}: при отказе форма остаётся, при согласии закрывается`, async ({ app }) => {
    await app.open();
    await app.addClient();
    await app.fillClient({ name: 'Черновик' });

    app.refuseNext();
    await leave(app);
    await expect.poll(() => app.dialogs).toEqual(['Выйти без сохранения?']);
    await expect(app.field('Имя')).toHaveValue('Черновик');

    await leave(app);
    await app.expectTitle('Список клиентов');
    expect((await app.records()).clients).toBe(0);
  });
}

test('выбранное фото тоже считается изменением', async ({ app }) => {
  const client = aClient();
  await app.openWith({ clients: [client] }, `/edit/${client.id}`);
  await app.pick('Добавить фото', photo());
  await expect(app.button('Заменить фото')).toBeVisible();
  await app.back();
  await app.expectView();
  expect(app.dialogs).toEqual(['Выйти без сохранения?']);
});

test('без изменений и после сохранения вопросов нет', async ({ app }) => {
  const client = aClient();
  await app.openWith({ clients: [client] }, `/client/${client.id}`);
  await app.editClient();
  await app.back();
  await app.expectView();
  await app.editClient();
  await app.fillClient({ name: 'Мария' });
  await app.save();
  await expect(app.subtitle()).toHaveText('Мария Тестова');
  expect(app.dialogs).toEqual([]);
});
