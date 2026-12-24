// Самое дорогое место: ошибка здесь стирает базу клиентов на чужом телефоне.
import { expect, it } from 'vitest';
import { dataUrlToBlob, exportRecords, readFile } from '@/data';
import { db } from '@/data/database';
import { PIXEL } from '../../support/builders';
import { createLegacyDatabase, FIRST_VERSION, type LegacyDatabase, SECOND_VERSION } from '../../support/legacyDatabase';

/** Кладёт на место базы старую и открывает её нынешним приложением. */
async function upgradeFrom(legacy: LegacyDatabase) {
  await db.delete();
  await createLegacyDatabase(legacy);
  await db.open();
  return exportRecords();
}

it('первая версия: клиенты, процедуры и фото на месте', async () => {
  const { clients, procedures, media } = await upgradeFrom({
    schema: FIRST_VERSION,
    records: {
      clients: [
        { id: 'c1', name: 'Анна Тестова', phone: '123', birth: '1990-05-07', medical: 'Мёд', notes: 'Заметка' },
      ],
      procedures: [{ id: 'r1', clientId: 'c1', title: 'Пилинг', date: '2026-01-02', details: 'Гель', care: 'SPF' }],
      photos: [{ id: 'p1', clientId: 'c1', created: 5, data: PIXEL }],
    },
  });

  expect(clients).toHaveLength(1);
  expect(clients[0]).toMatchObject({
    id: 'c1',
    name: 'Анна Тестова',
    surname: '',
    phone: '123',
    birth: '1990-05-07',
    notes: 'Заметка',
    tags: { allergy: { on: true, text: 'Мёд' }, debt: { on: false } },
  });
  expect(clients[0]).not.toHaveProperty('medical');
  expect(procedures).toEqual([
    { id: 'r1', clientId: 'c1', title: 'Пилинг', date: '2026-01-02', details: 'Гель', care: 'SPF' },
  ]);
  expect(media).toEqual([{ id: 'p1', clientId: 'c1', procedureId: '', type: 'image/png', created: 5, thumb: PIXEL }]);
  const file = await readFile('p1');
  expect(await file?.arrayBuffer()).toStrictEqual(await dataUrlToBlob(PIXEL).arrayBuffer());
});

it('вторая версия: метки и файлы не тронуты, появилась пустая фамилия', async () => {
  const old = {
    id: 'c1',
    name: 'Анна Тестова',
    phone: '123',
    birth: '',
    notes: '',
    avatar: PIXEL,
    instagram: 'anna',
    facebook: '',
    tags: {
      allergy: { on: false, text: 'Мёд' },
      debt: { on: true, text: '500' },
      delicate: { on: false, text: '' },
      special: { on: false, text: '' },
    },
  };
  const video = { id: 'm1', clientId: 'c1', procedureId: 'r1', type: 'video/mp4', created: 5, thumb: '' };
  const { clients, media } = await upgradeFrom({
    schema: SECOND_VERSION,
    records: { clients: [old], media: [video], files: [{ id: 'm1', blob: new Blob(['видео']) }] },
  });

  expect(clients).toEqual([{ ...old, surname: '' }]);
  expect(media).toEqual([video]);
  expect(await (await readFile('m1'))?.text()).toBe('видео');
});

it('пустая старая база открывается', async () => {
  const records = await upgradeFrom({ schema: FIRST_VERSION, records: {} });
  expect(records).toEqual({ clients: [], procedures: [], media: [] });
});

it('после повторного открытия данные те же', async () => {
  const first = await upgradeFrom({
    schema: FIRST_VERSION,
    records: { clients: [{ id: 'c1', name: 'Анна', medical: 'Мёд' }] },
  });
  db.close();
  await db.open();
  expect(await exportRecords()).toEqual(first);
});
