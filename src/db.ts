import Dexie, { type EntityTable } from 'dexie';

export type TagKey = 'allergy' | 'debt' | 'delicate' | 'special';
export interface Tag { on: boolean; text: string }
export interface Client {
  id: string; name: string; surname: string; phone: string; birth: string; notes: string;
  avatar: string; instagram: string; facebook: string; tags: Record<TagKey, Tag>;
}
export interface Procedure { id: string; clientId: string; title: string; date: string; details: string; care: string }
// Сам файл лежит отдельно в files, чтобы списки не загружали в память все видео.
export interface Media { id: string; clientId: string; procedureId: string; type: string; created: number; thumb: string }
export interface MediaFile { id: string; blob: Blob }

export type Row = Record<string, unknown>;
const str = (v: unknown) => String(v ?? '');
export const imageData = (v: unknown) => (str(v).startsWith('data:image/') ? str(v) : '');

export const fullName = (c: Pick<Client, 'name' | 'surname'>) => [c.name, c.surname].filter(Boolean).join(' ');

/**
 * Приводит запись любой версии к текущему виду. В первой версии аллергии лежали в поле medical.
 * До третьей версии имя и фамилия были одним полем: оставляем их в name, чтобы не разделить неверно.
 */
export function toClient(r: Row): Client {
  const tags = (r.tags ?? {}) as Partial<Record<TagKey, Partial<Tag>>>;
  const tag = (key: TagKey, legacy = ''): Tag => {
    const text = str(tags[key]?.text ?? legacy);
    return { on: tags[key] ? tags[key].on === true : text !== '', text };
  };
  return {
    id: str(r.id), name: str(r.name), surname: str(r.surname), phone: str(r.phone), birth: str(r.birth), notes: str(r.notes),
    avatar: imageData(r.avatar), instagram: str(r.instagram), facebook: str(r.facebook),
    tags: { allergy: tag('allergy', str(r.medical)), debt: tag('debt'), delicate: tag('delicate'), special: tag('special') },
  };
}

export function dataUrlToBlob(url: string): Blob {
  const comma = url.indexOf(',');
  const bytes = Uint8Array.from(atob(url.slice(comma + 1)), c => c.charCodeAt(0));
  return new Blob([bytes], { type: /^data:([^;,]+)/.exec(url)?.[1] ?? 'image/jpeg' });
}

// Имя базы осталось от первой версии: если его сменить, у пользователей пропадут данные.
export const db = new Dexie('cosmetic') as Dexie & {
  clients: EntityTable<Client, 'id'>;
  procedures: EntityTable<Procedure, 'id'>;
  media: EntityTable<Media, 'id'>;
  files: EntityTable<MediaFile, 'id'>;
};
db.version(1).stores({ clients: 'id', procedures: 'id, clientId', photos: 'id, clientId' });
const upgradeClient = (c: Row, ref: { value: Row }) => { ref.value = { ...toClient(c) }; };
db.version(3).stores({}).upgrade(tx => tx.table('clients').toCollection().modify(upgradeClient));
db.version(2).stores({ media: 'id, clientId, procedureId', files: 'id', photos: null }).upgrade(async tx => {
  await tx.table('clients').toCollection().modify(upgradeClient);
  for (const id of await tx.table('photos').toCollection().primaryKeys()) {
    const p = await tx.table('photos').get(id);
    const blob = dataUrlToBlob(p.data);
    await tx.table('media').add({ id: p.id, clientId: p.clientId, procedureId: '', type: blob.type, created: p.created, thumb: p.data });
    await tx.table('files').add({ id: p.id, blob });
  }
});

export const deleteClient = (id: string) =>
  db.transaction('rw', db.clients, db.procedures, db.media, db.files, async () => {
    await db.files.bulkDelete(await db.media.where('clientId').equals(id).primaryKeys());
    await db.media.where('clientId').equals(id).delete();
    await db.procedures.where('clientId').equals(id).delete();
    await db.clients.delete(id);
  });

export const deleteMedia = (ids: string[]) =>
  db.transaction('rw', db.media, db.files, async () => {
    await db.media.bulkDelete(ids);
    await db.files.bulkDelete(ids);
  });

/** Фото и видео удалённой процедуры остаются в галерее клиента. */
export const deleteProcedure = (id: string) =>
  db.transaction('rw', db.procedures, db.media, async () => {
    await db.media.where('procedureId').equals(id).modify({ procedureId: '' });
    await db.procedures.delete(id);
  });
