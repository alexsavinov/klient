// Вид экранов на iPhone. Эталоны лежат в e2e/screens. Вид изменён намеренно: ./klient test e2e screens --update-screens
import { aClient, aMedia, aProcedure, tags } from '../../support/builders';
import { photoUrl } from '../support/files';
import { expect, test } from '../support/fixtures';

const anna = aClient({
  id: 'anna',
  avatar: photoUrl,
  instagram: 'anna',
  facebook: 'anna',
  notes: 'Любит утро',
  tags: tags({ allergy: 'Лидокаин', debt: '500 за пилинг', delicate: '', special: '' }),
});
const maria = aClient({ id: 'maria', name: 'Мария', surname: 'Длиннофамильская-Константинопольская' });
const botox = aProcedure(anna.id, {
  id: 'botox',
  title: 'Ботокс',
  important: 'Синяк слева',
  details: 'Лоб 12 ед.',
  care: 'Не греть 2 недели',
});
const media = [
  aMedia(anna.id, { id: 'photo', thumb: photoUrl, procedureId: botox.id, created: 2 }),
  aMedia(anna.id, { id: 'video', thumb: photoUrl, type: 'video/mp4', procedureId: botox.id, created: 1 }),
];
const FILLED = { clients: [anna, maria], procedures: [botox], media };

const SCREENS: [string, string, object][] = [
  ['list-empty', '/', {}],
  ['list', '/', FILLED],
  ['client', '/client/anna', FILLED],
  ['client-blank', '/client/maria', FILLED],
  ['client-new', '/edit/new', {}],
  ['client-edit', '/edit/anna', FILLED],
  ['gallery', '/gallery/anna', FILLED],
  ['procedure', '/proc/anna/botox', FILLED],
  ['procedure-edit', '/proc/anna/botox/edit', FILLED],
  ['backup', '/backup', {}],
  ['about', '/about', {}],
];

test.skip(({ browserName }) => browserName !== 'webkit', 'вид проверяется только на iPhone');

for (const [name, path, given] of SCREENS) {
  test(`вид экрана ${name}`, async ({ app, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-24T12:00:00'));
    await app.openWith(given, path);
    await expect(app.title()).toBeVisible();
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}

test('вид окна метки', async ({ app, page }) => {
  await app.openWith(FILLED, '/client/anna');
  await app.tag('Аллергия').click();
  await expect(app.tagText()).toHaveValue('Лидокаин');
  await expect(page).toHaveScreenshot('tag.png');
});

test('вид меню', async ({ app, page }) => {
  await app.open();
  await app.button('Меню').click();
  await expect(app.menu()).toBeVisible();
  await expect(page).toHaveScreenshot('menu.png');
});

test.describe('пора делать копию', () => {
  test.use({ backupDue: true });
  test('вид окна подключения Google Диска', async ({ app, page }) => {
    await app.openWith(FILLED);
    await expect(app.popup()).toContainText('Подключите');
    await expect(page).toHaveScreenshot('backup-due.png');
  });
});

test.describe('во вкладке Safari', () => {
  test.use({ installed: false });
  test('вид инструкции по установке', async ({ app, page }) => {
    await app.open();
    await app.expectTitle('Klient');
    await expect(page).toHaveScreenshot('install.png', { fullPage: true });
  });
});
