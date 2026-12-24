import { BlobReader, BlobWriter, TextReader, TextWriter, ZipReader, ZipWriter } from '@zip.js/zip.js';
import { describe, expect, it, vi } from 'vitest';
import { exportRecords, readFile, saveClient, saveMedia, saveProcedure } from '@/data';
import { db } from '@/data/database';
import { createBackup } from '@/features/backup/createBackup';
import { importBackup } from '@/features/backup/importBackup';
import { aClient, aMedia, aNewMedia, aProcedure, PIXEL, tags } from '../../support/builders';

// Превью рисует браузер, здесь проверяем только сам архив.
vi.mock('@/features/media', () => ({ imageThumb: async () => 'data:image/jpeg;base64,THUMB' }));

const NOT_BACKUP = 'это не файл копии';
const json = (data: unknown) => new File([JSON.stringify(data)], 'copy.json');

/** Архив с произвольным содержимым, в том числе испорченным. */
async function zip(entries: Record<string, string>) {
  const writer = new ZipWriter(new BlobWriter('application/zip'));
  for (const [name, text] of Object.entries(entries)) await writer.add(name, new TextReader(text));
  return new File([await writer.close()], 'copy.zip');
}

async function clientWithVideo() {
  const client = aClient({ avatar: PIXEL, tags: tags({ allergy: 'Мёд' }) });
  const procedure = aProcedure(client.id, { important: 'Синяк', details: 'Лоб 12 ед.', care: 'SPF' });
  const video = aNewMedia('байты видео', { type: 'video/mp4', thumb: PIXEL });
  await saveClient(client);
  await saveProcedure(procedure, [video], []);
  return { client, procedure, video };
}

async function unpack(file: File) {
  const files: Record<string, string> = {};
  for (const entry of await new ZipReader(new BlobReader(file)).getEntries()) {
    if (!entry.directory) files[entry.filename] = await entry.getData(new TextWriter());
  }
  return files;
}

describe('файлы внутри копии', () => {
  it('фото лежат отдельно, по папкам клиентов и с понятными именами, а в data.json картинок нет', async () => {
    const { video } = await clientWithVideo();
    const files = await unpack(await createBackup());
    expect(Object.keys(files).sort()).toEqual(
      [
        'data.json',
        'Что здесь лежит.txt',
        `Служебное/превью/${video.media.id}.png`,
        'Клиенты/Анна Тестова/2026-12-01 Пилинг.mp4',
        'Клиенты/Анна Тестова/Аватар.png',
      ].sort(),
    );
    expect(files['Клиенты/Анна Тестова/2026-12-01 Пилинг.mp4']).toBe('байты видео');
    expect(files['data.json']).not.toContain('base64');
  });

  it('тёзки, служебные имена и опасные знаки не мешают вернуть всё', async () => {
    const names = ['Анна', 'анна', '../../етц/Ёлка:*?', '...'];
    for (const name of names) {
      const client = aClient({ name, surname: '', avatar: PIXEL });
      await saveClient(client);
      await saveMedia([aNewMedia(`1 ${name}`), aNewMedia(`2 ${name}`)], client.id);
    }
    const before = await exportRecords();
    const backup = await createBackup();
    const paths = Object.keys(await unpack(backup));
    expect(new Set(paths.map(p => p.toLowerCase())).size).toBe(2 + names.length * 5);
    expect(paths.filter(p => p.split('/').length > 3 || /(^|\/)\./.test(p))).toEqual([]);

    await db.delete();
    await db.open();
    await importBackup(backup);
    expect(await exportRecords()).toEqual(before);
    for (const { id } of before.media) expect(await readFile(id)).not.toBeNull();
  });
});

describe('копия и восстановление', () => {
  it('на чистом устройстве возвращает всё до последнего байта', async () => {
    const { video } = await clientWithVideo();
    const before = await exportRecords();
    const backup = await createBackup();
    await db.delete();
    await db.open();

    expect(await importBackup(backup)).toBe(1);

    expect(await exportRecords()).toEqual(before);
    const file = await readFile(video.media.id);
    expect(file?.type).toBe('video/mp4');
    expect(await file?.text()).toBe('байты видео');
  });

  it('клиентов, которых нет в копии, не трогает, а совпавших возвращает к копии', async () => {
    const { client } = await clientWithVideo();
    const backup = await createBackup();
    await saveClient({ ...client, name: 'Изменена после копии' });
    const added = aClient({ name: 'Добавлена после копии' });
    await saveClient(added);

    await importBackup(backup);

    const { clients } = await exportRecords();
    expect(clients).toHaveLength(2);
    expect(clients).toContainEqual(client);
    expect(clients).toContainEqual(added);
  });

  it('пустая база тоже сохраняется и восстанавливается', async () => {
    expect(await importBackup(await createBackup())).toBe(0);
  });

  it('в имени файла есть дата и время', async () => {
    expect((await createBackup()).name).toMatch(/^klient-\d{4}-\d\d-\d\d-\d\d-\d\d\.zip$/);
  });
});

describe('копия первой версии', () => {
  it('открывается: аллергия становится меткой, фото получает превью', async () => {
    const count = await importBackup(
      json({
        app: 'cosmetic',
        version: 1,
        clients: [{ id: 'c1', name: 'Анна', phone: '', birth: '', medical: 'Мёд', notes: '' }],
        procedures: [{ id: 'r1', clientId: 'c1', title: 'Пилинг', date: '2026-01-02', details: '', care: '' }],
        photos: [
          { id: 'p1', clientId: 'c1', created: 5, data: PIXEL },
          { id: 'p2', clientId: 'c1', created: 6, data: 'https://example.com/a.png' },
        ],
      }),
    );

    expect(count).toBe(1);
    const { clients, media } = await exportRecords();
    expect(clients[0]?.tags.allergy).toEqual({ on: true, text: 'Мёд' });
    expect(media).toEqual([
      {
        id: 'p1',
        clientId: 'c1',
        procedureId: '',
        type: 'image/png',
        created: 5,
        thumb: 'data:image/jpeg;base64,THUMB',
      },
    ]);
    expect((await readFile('p1'))?.type).toBe('image/png');
  });
});

describe('непонятные файлы', () => {
  const valid = { app: 'cosmetic', version: 2, clients: [], procedures: [], media: [] };

  it.each([
    ['просто текст', async () => new File(['привет'], 'a.txt')],
    ['пустой файл', async () => new File([], 'a.zip')],
    ['чужой JSON', async () => json({ app: 'other', clients: [] })],
    ['JSON без списков', async () => json({ app: 'cosmetic', version: 1 })],
    ['повреждённый архив', async () => new File(['PK\u0003\u0004 дальше мусор'], 'a.zip')],
    ['архив без данных', () => zip({ 'readme.txt': 'привет' })],
    ['архив с чужими данными', () => zip({ 'data.json': '{"app":"other"}' })],
    ['архив, где вместо списка строка', () => zip({ 'data.json': JSON.stringify({ ...valid, procedures: 'x' }) })],
  ])('%s: понятная ошибка, база не меняется', async (_case, makeFile) => {
    await saveClient(aClient());
    const before = await exportRecords();
    await expect(importBackup(await makeFile())).rejects.toThrow(NOT_BACKUP);
    expect(await exportRecords()).toEqual(before);
  });

  it('копию из более новой версии не портит, а просит обновить приложение', async () => {
    const file = await zip({ 'data.json': JSON.stringify({ ...valid, version: 99 }) });
    await expect(importBackup(file)).rejects.toThrow('обновите приложение');
  });

  it('копия второй версии открывается: картинки внутри записей, файлы без имён', async () => {
    const client = aClient({ avatar: PIXEL });
    const photo = aMedia(client.id);
    const file = await zip({
      'data.json': JSON.stringify({ ...valid, clients: [client], media: [photo] }),
      [`media/${photo.id}`]: 'фото',
    });
    await importBackup(file);
    expect(await exportRecords()).toEqual({ clients: [client], procedures: [], media: [photo] });
    expect(await (await readFile(photo.id))?.text()).toBe('фото');
  });

  it('пропускает записи без файла и файлы, которые не фото и не видео', async () => {
    const good = aMedia('c1');
    const page = aMedia('c1', { type: 'text/html' });
    const lost = aMedia('c1');
    const file = await zip({
      'data.json': JSON.stringify({ ...valid, media: [good, page, lost] }),
      [`media/${good.id}`]: 'фото',
      [`media/${page.id}`]: '<script>alert(1)</script>',
    });

    await importBackup(file);

    expect((await exportRecords()).media).toEqual([good]);
    expect(await readFile(page.id)).toBeNull();
  });
});
