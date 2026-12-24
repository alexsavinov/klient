import { describe, expect, it } from 'vitest';
import {
  getClient,
  getClientCard,
  getGallery,
  getMedia,
  getProcedure,
  importRecords,
  listClients,
  saveProcedure,
} from '@/data';
import { aClient, aMedia, aNewMedia, aProcedure } from '../../support/builders';

const given = (records: Partial<Parameters<typeof importRecords>[0]>) =>
  importRecords({ clients: [], procedures: [], media: [], ...records }, []);

it('список клиентов по алфавиту: имя, потом фамилия', async () => {
  await given({
    clients: [
      aClient({ name: 'Яна', surname: '' }),
      aClient({ name: 'анна', surname: 'Яковлева' }),
      aClient({ name: 'Анна', surname: 'Белова' }),
      aClient({ name: 'Ёлка', surname: '' }),
      aClient({ name: 'Женя', surname: '' }),
    ],
  });
  expect((await listClients()).map(c => `${c.name} ${c.surname}`.trim())).toEqual([
    'Анна Белова',
    'анна Яковлева',
    'Ёлка',
    'Женя',
    'Яна',
  ]);
});

it('карта клиента: только его записи, новые сверху', async () => {
  const anna = aClient();
  const other = aClient();
  await given({
    clients: [anna, other],
    procedures: [
      aProcedure(anna.id, { title: 'старая', date: '2025-12-31' }),
      aProcedure(anna.id, { title: 'новая', date: '2026-01-01' }),
      aProcedure(other.id, { title: 'чужая' }),
    ],
    media: [
      aMedia(anna.id, { id: 'раньше', created: 1 }),
      aMedia(anna.id, { id: 'позже', created: 2 }),
      aMedia(other.id),
    ],
  });
  const card = await getClientCard(anna.id);
  expect(card?.client).toEqual(anna);
  expect(card?.procedures.map(p => p.title)).toEqual(['новая', 'старая']);
  expect(card?.media.map(m => m.id)).toEqual(['позже', 'раньше']);
  expect((await getGallery(anna.id))?.media.map(m => m.id)).toEqual(['позже', 'раньше']);
});

it('вложения процедуры идут в том порядке, в котором их добавляли', async () => {
  const procedure = aProcedure('c1');
  await given({
    clients: [aClient({ id: 'c1' })],
    procedures: [procedure],
    media: [
      aMedia('c1', { id: 'второе', procedureId: procedure.id, created: 2 }),
      aMedia('c1', { id: 'первое', procedureId: procedure.id, created: 1 }),
      aMedia('c1', { id: 'отдельно', created: 3 }),
    ],
  });
  expect((await getProcedure(procedure.id))?.media.map(m => m.id)).toEqual(['первое', 'второе']);
});

it('фото отдаётся вместе с файлом и своей процедурой', async () => {
  const procedure = aProcedure('c1');
  const photo = aNewMedia('содержимое');
  await saveProcedure(procedure, [photo], []);
  const found = await getMedia(photo.media.id);
  expect(found?.procedure).toEqual(procedure);
  expect(await found?.blob?.text()).toBe('содержимое');
});

describe('если записи нет, ответ null, а не ошибка', () => {
  it.each([
    ['getClient', getClient],
    ['getClientCard', getClientCard],
    ['getGallery', getGallery],
    ['getProcedure', getProcedure],
    ['getMedia', getMedia],
  ])('%s', async (_name, query) => {
    expect(await query('нет такого')).toBeNull();
  });
});
