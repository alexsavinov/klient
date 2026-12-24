import { imageData } from './dataUrl';
import type { Client, Row, Tag, TagKey } from './types';

const str = (value: unknown) => String(value ?? '');

export const fullName = (c: Pick<Client, 'name' | 'surname'>) => [c.name, c.surname].filter(Boolean).join(' ');

/**
 * Приводит запись любой версии к текущему виду. В первой версии аллергии лежали в поле medical.
 * До третьей версии имя и фамилия были одним полем: оставляем их в name, чтобы не разделить неверно.
 */
export function toClient(row: Row): Client {
  const tags = (row.tags ?? {}) as Partial<Record<TagKey, Partial<Tag>>>;
  const tag = (key: TagKey, legacy = ''): Tag => {
    const text = str(tags[key]?.text ?? legacy);
    return { on: tags[key] ? tags[key].on === true : text !== '', text };
  };
  return {
    id: str(row.id),
    name: str(row.name),
    surname: str(row.surname),
    phone: str(row.phone),
    birth: str(row.birth),
    notes: str(row.notes),
    avatar: imageData(row.avatar),
    instagram: str(row.instagram),
    facebook: str(row.facebook),
    tags: {
      allergy: tag('allergy', str(row.medical)),
      debt: tag('debt'),
      delicate: tag('delicate'),
      special: tag('special'),
    },
  };
}
