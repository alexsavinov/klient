import { expect, test } from '../support/fixtures';

test('меню открывается, закрывается и ведёт на свои экраны', async ({ app }) => {
  await app.open();
  await app.button('Меню').click();
  await expect(app.menu()).toBeVisible();
  await app.button('Закрыть меню').click();
  await expect(app.menu()).toBeHidden();

  await app.goTo('Резервная копия');
  await app.expectTitle('Резервная копия');
  await app.goTo('О нас');
  await app.expectTitle('О нас');
  await app.goTo('Главная страница');
  await app.expectTitle('Список клиентов');
  await expect(app.menu()).toBeHidden();
});

for (const path of [
  '/нет-такого-экрана',
  '/client/1',
  '/edit/1',
  '/gallery/1',
  '/media/1',
  '/proc/1/new',
  '/proc/1/2',
]) {
  test(`адрес без данных ${path} возвращает к списку, а не к пустому экрану`, async ({ app }) => {
    await app.open(path);
    await app.expectTitle('Список клиентов');
  });
}
