// Путь пользователя: клиент, метки, процедура с фото и видео, галерея, копия и восстановление.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../tools/lib/run.mjs';
import { makeVideo } from './harness.mjs';

const PHOTO = join(ROOT, 'public/icon-512.png');

export default async function flow({ page, site, dialogs, refuseNext, shot, pick, counts, tap, menu }) {
  const thumbs = n => page.waitForFunction(count => document.querySelectorAll('.media .thumb').length === count, n);
  const videoReady = () => page.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
  const title = text => page.waitForSelector(`h1 >> text="${text}"`);

  await page.goto(site.url);
  await page.waitForSelector('.steps');
  await shot('1-install');
  await page.click('text=Просто посмотреть');
  await title('Список клиентов');
  await shot('2-empty-list');
  const video = await makeVideo(page);

  // Меню открывается, закрывается и ведёт на экраны
  await tap('Меню');
  await shot('3-menu');
  await tap('Закрыть меню');
  await menu('О нас');
  await title('О нас');
  await shot('4-about');
  await menu('Главная страница');

  // Клиент со всеми полями
  await tap('Добавить клиента');
  await shot('5-new-client');
  await page.waitForSelector('.fab-btn.pale');
  await pick('Добавить фото', PHOTO);
  await page.waitForSelector('img.avatar');
  assert.equal(await page.locator('input[type=file]:visible').count(), 0, 'видно служебное поле выбора файла');
  await page.fill('[name=name]', 'Анна');
  await page.fill('[name=surname]', '<b>Тестова</b>');
  await page.waitForSelector('.fab-btn:not(.pale)');
  await page.fill('[name=phone]', '+380 50 123-45-67');
  await page.fill('[name=birth]', '1990-05-07');
  await page.fill('[name=instagram]', '@anna.test');
  await page.fill('[name=facebook]', 'https://m.facebook.com/anna?x=1');
  for (const tag of ['Аллергия', 'Долг по оплате', 'Деликатный подход', 'Особые заметки'])
    await page.click(`.switch >> text=${tag}`);
  await page.fill('[aria-label^="На что аллергия"]', 'Лидокаин');
  await shot('6-client-form');
  await tap('Сохранить');
  await page.waitForSelector('.tag-card >> text=Лидокаин');
  await page.waitForSelector('text=07.05.1990');
  await page.waitForSelector('h2 >> text="Анна <b>Тестова</b>"');
  assert.equal(await page.locator('.tag-card').count(), 4);
  assert.deepEqual(await page.$$eval('.contacts a', links => links.map(a => a.href)), [
    'tel:+380501234567',
    'https://www.facebook.com/anna?x=1',
    'https://www.instagram.com/anna.test',
  ]);

  // Фото у клиента, фото и видео в процедуре, непонятный файл не мешает остальным
  await pick('Добавить фото или видео', PHOTO);
  await thumbs(1);
  await tap('Добавить процедуру');
  await page.fill('[name=title]', 'Ботокс');
  await page.fill('[name=details]', 'Лоб 12 ед.');
  await pick('Добавить фото или видео', [
    { name: 'photo.png', mimeType: 'image/png', buffer: readFileSync(PHOTO) },
    { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('не фото') },
    video,
  ]);
  await thumbs(2);
  await page.waitForSelector('.btn:disabled', { state: 'detached' });
  assert.equal(dialogs.at(-1), 'Ошибка: не удалось открыть фото');
  assert.equal(await page.locator('.thumb:has(.play) img').count(), 1, 'нет превью у видео');
  assert.equal((await counts()).media, 1, 'вложения записались до сохранения');
  await shot('7-procedure-form');
  await tap('Сохранить');
  await page.waitForSelector('.clip >> text=2');
  assert.deepEqual(await counts(), { clients: 1, files: 3, media: 3, procedures: 1 });
  await shot('8-client-card');

  // Видео играет. Выход без сохранения спрашивает и ничего не удаляет, сохранение удаляет
  await page.click('.card >> text=Ботокс');
  await page.click('.thumb:has(.play)');
  await videoReady();
  await tap('Назад');
  await page.waitForSelector('h2 >> text=Ботокс');
  await shot('9-procedure');
  await tap('Изменить');
  await page.click('.remove >> nth=0');
  await tap('Назад');
  await page.waitForSelector('h2 >> text=Ботокс');
  assert.equal(dialogs.at(-1), 'Выйти без сохранения?');
  await thumbs(2);
  assert.equal((await counts()).media, 3);

  // Жест «назад» на iPhone тоже спрашивает: при отказе введённое остаётся
  await tap('Изменить');
  await page.fill('[name=title]', 'Черновик');
  const asked = dialogs.length;
  refuseNext();
  await page.goBack();
  await page.waitForTimeout(300);
  assert.equal(dialogs.length, asked + 1, 'жест «назад» не спросил про несохранённое');
  assert.equal(await page.inputValue('[name=title]'), 'Черновик');
  await page.goBack();
  await page.waitForSelector('h2 >> text=Ботокс');

  await tap('Изменить');
  await page.click('.remove >> nth=0');
  await tap('Сохранить');
  await page.waitForSelector('h2 >> text=Ботокс');
  await thumbs(1);
  assert.equal((await counts()).files, 2);

  // Галерея, список и поиск
  await tap('Назад');
  await page.click('text=Все (2)');
  await title('Фото и видео');
  await thumbs(2);
  await shot('10-gallery');
  await tap('Назад');
  await title('Карта клиента');
  await tap('Назад');
  await page.waitForFunction(() => document.querySelectorAll('.client-row .tag-icon').length === 4);
  await page.fill('[type=search]', '1234567');
  assert.equal(await page.locator('.client-row').count(), 1);
  await page.fill('[type=search]', 'тестова');
  assert.equal(await page.locator('.client-row').count(), 1);
  await page.fill('[type=search]', 'zzz');
  await page.waitForSelector('text=Никого не нашли');
  await page.fill('[type=search]', '');
  await shot('11-list');

  // Копия, удаление клиента, восстановление
  await page.evaluate(() => {
    navigator.canShare = () => false;
  });
  await menu('Резервная копия');
  await page.click('text=Создать копию');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('text=Сохранить файл')]);
  const backup = { name: 'backup.zip', mimeType: 'application/zip', buffer: readFileSync(await download.path()) };
  const before = await counts();
  await pick('Восстановить из копии', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.waitForFunction(() => !document.querySelector('.btn:disabled'));
  assert.equal(dialogs.at(-1), 'Ошибка: это не файл копии');
  await tap('Назад');
  await page.click('.client-row');
  await tap('Изменить');
  await page.click('text=Удалить клиента');
  await page.waitForSelector('.fab >> text=Добавить клиента');
  assert.deepEqual(await counts(), { clients: 0, files: 0, media: 0, procedures: 0 });
  await menu('Резервная копия');
  await pick('Восстановить из копии', backup);
  await page.waitForSelector('.client-row >> text="Анна <b>Тестова</b>"');
  assert.deepEqual(await counts(), before);
  await page.click('.client-row');
  await page.click('.card >> text=Ботокс');
  await page.click('.thumb:has(.play)');
  await videoReady();

  // Удалённая процедура оставляет фото в галерее
  await page.click('text=Процедура: Ботокс');
  await tap('Изменить');
  await page.click('text=Удалить процедуру');
  await page.waitForSelector('text=Все (2)');

  // Копия самой первой версии: JSON с фото внутри
  const old = {
    app: 'cosmetic',
    version: 1,
    procedures: [],
    clients: [{ id: 'c1', name: 'Из старой копии', phone: '', birth: '', medical: 'Мёд', notes: '' }],
    photos: [
      { id: 'p1', clientId: 'c1', created: 1, data: `data:image/png;base64,${readFileSync(PHOTO).toString('base64')}` },
    ],
  };
  await menu('Резервная копия');
  await pick('Восстановить из копии', {
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await page.click('text=Из старой копии');
  await page.waitForSelector('.tag-card.allergy >> text=Мёд');
  await page.click('.thumb');
  await page.waitForFunction(() => document.querySelector('img.full')?.naturalWidth === 512);
}
