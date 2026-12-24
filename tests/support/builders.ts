// Заготовки записей. Тест указывает только то, что для него важно, остальное заполняется правдоподобно.
import type { Client, Media, NewMedia, Procedure, Tag, TagKey } from '@/data';

let counter = 0;
const nextId = (kind: string) => `${kind}-${++counter}`;

export const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const NO_TAGS: Record<TagKey, Tag> = {
  allergy: { on: false, text: '' },
  debt: { on: false, text: '' },
  delicate: { on: false, text: '' },
  special: { on: false, text: '' },
};

/** Включённые метки: tags({ allergy: 'Лидокаин' }). */
export const tags = (texts: Partial<Record<TagKey, string>>): Client['tags'] => ({
  ...NO_TAGS,
  ...Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, { on: true, text }])),
});

export const aClient = (fields: Partial<Client> = {}): Client => ({
  id: nextId('client'),
  name: 'Анна',
  surname: 'Тестова',
  phone: '+380 50 123-45-67',
  birth: '1990-05-07',
  notes: '',
  avatar: '',
  instagram: '',
  facebook: '',
  tags: NO_TAGS,
  ...fields,
});

export const aProcedure = (clientId: string, fields: Partial<Procedure> = {}): Procedure => ({
  id: nextId('procedure'),
  clientId,
  title: 'Пилинг',
  date: '2026-12-01',
  important: '',
  details: '',
  care: '',
  ...fields,
});

export const aMedia = (clientId: string, fields: Partial<Media> = {}): Media => ({
  id: nextId('media'),
  clientId,
  procedureId: '',
  type: 'image/png',
  created: Date.UTC(2026, 11, 1),
  thumb: PIXEL,
  ...fields,
});

/** Обработанный файл, ещё не записанный в базу. */
export function aNewMedia(content = 'файл', fields: Partial<NewMedia['media']> = {}): NewMedia {
  const { id, type, created, thumb } = aMedia('', fields);
  return { media: { id, type, created, thumb }, blob: new Blob([content], { type }) };
}
