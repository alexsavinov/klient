import { aClient, aMedia, aProcedure, tags } from '../../support/builders';
import { photo } from '../support/files';
import { expect, test } from '../support/fixtures';

test('новый клиент со всеми полями виден в карте и в списке', async ({ app, page }) => {
  await app.open();
  await app.addClient();
  await app.expectTitle('Новый клиент');
  await app.pick('Добавить фото', photo());
  await app.fillClient({
    name: 'Анна',
    surname: 'Тестова',
    phone: '+380 50 123-45-67',
    birth: '1990-05-07',
    instagram: '@anna.test',
    facebook: 'https://m.facebook.com/anna?x=1',
    notes: 'Любит утро',
  });
  await app.save();

  await app.expectTitle('Карта клиента');
  await app.setTag('Аллергия', 'Лидокаин');
  await app.setTag('Долг по оплате');
  await expect(app.subtitle()).toHaveText('Анна Тестова');
  for (const text of ['07.05.1990', 'Лидокаин', 'Любит утро']) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Позвонить' })).toHaveAttribute('href', 'tel:+380501234567');
  await expect(page.getByRole('link', { name: 'Написать SMS' })).toHaveAttribute('href', 'sms:+380501234567');
  await expect(page.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/anna.test',
  );
  await expect(page.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    'https://www.facebook.com/anna?x=1',
  );

  await app.back();
  await expect(app.clients()).toHaveCount(1);
  await expect(app.clients()).toContainText('+380 50 123-45-67');
  await expect(app.clients().getByRole('img', { name: 'Аллергия' })).toBeVisible();
  await expect(app.clients().getByRole('img', { name: 'Особые заметки' })).toHaveCount(0);
  await expect(app.clients().locator('img.avatar')).toBeVisible();
});

test('без имени клиент не сохраняется', async ({ app }) => {
  await app.open('/edit/new');
  await app.fillClient({ surname: 'Тестова' });
  await app.save();
  await app.expectTitle('Новый клиент');

  await app.fillClient({ name: '   ' });
  await app.save();
  await expect.poll(() => app.dialogs).toEqual(['Введите имя']);
  await expect(app.field('Фамилия')).toHaveValue('Тестова');
  expect((await app.records()).clients).toBe(0);
});

test('метку можно открыть, дописать и удалить прямо в карте', async ({ app, page }) => {
  const client = aClient({ tags: tags({ allergy: 'Мёд' }) });
  await app.openWith({ clients: [client] }, `/client/${client.id}`);

  await page.getByRole('button', { name: 'Мёд' }).click();
  await expect(app.tagText()).toHaveValue('Мёд');
  await app.tagText().fill('Мёд, лидокаин');
  await app.dismissPopup();
  await expect(app.popup()).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Мёд, лидокаин' })).toBeVisible();

  await app.tag('Аллергия').click();
  app.refuseNext();
  await app.button('Удалить метку').click();
  await expect(app.tagText()).toHaveValue('Мёд, лидокаин');
  await app.button('Удалить метку').click();
  await expect(app.tag('Аллергия')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('Мёд, лидокаин')).toHaveCount(0);
});

test('открытая и закрытая без текста метка не включается, а введённое не теряется при уходе', async ({ app }) => {
  const client = aClient();
  await app.openWith({ clients: [client] });
  await app.openClient('Анна');
  await app.tag('Особые заметки').click();
  await app.dismissPopup();
  await expect(app.popup()).toHaveCount(0);
  await expect(app.tag('Особые заметки')).toHaveAttribute('aria-pressed', 'false');

  await app.tag('Особые заметки').click();
  await app.tagText().fill('Любит тишину');
  await app.page.goBack();
  await app.openClient('Анна');
  await expect(app.tag('Особые заметки')).toHaveAttribute('aria-pressed', 'true');
});

test('изменение клиента сохраняет то, что не трогали', async ({ app, page }) => {
  const client = aClient({ notes: 'Заметка', tags: tags({ allergy: 'Мёд' }) });
  await app.openWith({ clients: [client] }, `/client/${client.id}`);
  await app.editClient();
  await expect(app.field('Имя')).toHaveValue('Анна');
  await app.fillClient({ name: 'Мария', phone: '' });
  await app.save();

  await expect(app.subtitle()).toHaveText('Мария Тестова');
  await expect(page.getByText('Мёд')).toBeVisible();
  await expect(page.getByText('Заметка', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Позвонить' })).toHaveCount(0);
  expect((await app.records()).clients).toBe(1);
});

test('удаление клиента стирает его историю и файлы, остальные на месте', async ({ app }) => {
  const anna = aClient();
  const maria = aClient({ name: 'Мария' });
  const history = (id: string) => ({ procedure: aProcedure(id), media: aMedia(id) });
  const [a, m] = [history(anna.id), history(maria.id)];
  await app.openWith(
    { clients: [anna, maria], procedures: [a.procedure, m.procedure], media: [a.media, m.media] },
    `/edit/${anna.id}`,
  );

  app.refuseNext();
  await app.button('Удалить клиента').click();
  await app.expectTitle('Карта клиента');
  expect((await app.records()).clients).toBe(2);

  await app.button('Удалить клиента').click();
  await app.expectTitle('Список клиентов');
  await expect(app.clients()).toHaveCount(1);
  await expect(app.clients()).toContainText('Мария');
  expect(await app.records()).toEqual({ clients: 1, procedures: 1, media: 1, files: 1 });
});

test('поиск по имени и телефону', async ({ app, page }) => {
  await app.openWith({
    clients: [aClient({ name: 'Анна' }), aClient({ name: 'Мария', phone: '067 555-00-11' })],
  });
  await expect(app.clients()).toHaveCount(2);
  await app.search('мар');
  await expect(app.clients()).toHaveCount(1);
  await app.search('0675550011');
  await expect(app.clients()).toContainText('Мария');
  await app.search('zzz');
  await expect(page.getByText('Никого не нашли')).toBeVisible();
  await app.search('');
  await expect(app.clients()).toHaveCount(2);
});

test('код в имени показывается как обычный текст', async ({ app }) => {
  const name = '<img src=x onerror=alert(1)>';
  const client = aClient({ name, surname: '', notes: name });
  await app.openWith({ clients: [client] });
  await expect(app.clients()).toContainText(name);
  await app.openClient(name);
  await expect(app.subtitle()).toHaveText(name);
  expect(app.dialogs).toEqual([]);
});
