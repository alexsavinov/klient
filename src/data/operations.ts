// Всё, что меняет базу. Если затронуто несколько таблиц, изменение выполняется целиком или не выполняется совсем.
import { db } from './database';
import type { Client, NewMedia, Procedure, Tag, TagKey } from './types';

export const saveClient = (client: Client) => db.clients.put(client);

/** Меняет одну метку, остальную карту клиента не трогает. */
export const saveTag = (clientId: string, key: TagKey, tag: Tag) =>
  db.clients.update(clientId, client => {
    client.tags[key] = tag;
  });

export const deleteClient = (id: string) =>
  db.transaction('rw', db.clients, db.procedures, db.media, db.files, async () => {
    await db.files.bulkDelete(await db.media.where('clientId').equals(id).primaryKeys());
    await db.media.where('clientId').equals(id).delete();
    await db.procedures.where('clientId').equals(id).delete();
    await db.clients.delete(id);
  });

export const saveMedia = (items: NewMedia[], clientId: string, procedureId = '') =>
  db.transaction('rw', db.media, db.files, async () => {
    await db.media.bulkAdd(items.map(i => ({ ...i.media, clientId, procedureId })));
    await db.files.bulkAdd(items.map(i => ({ id: i.media.id, blob: i.blob })));
  });

export const deleteMedia = (ids: string[]) =>
  db.transaction('rw', db.media, db.files, async () => {
    await db.media.bulkDelete(ids);
    await db.files.bulkDelete(ids);
  });

/** Сохраняет процедуру вместе с добавленными и убранными вложениями. */
export const saveProcedure = (procedure: Procedure, added: NewMedia[], removed: string[]) =>
  db.transaction('rw', db.procedures, db.media, db.files, async () => {
    await db.procedures.put(procedure);
    await deleteMedia(removed);
    await saveMedia(added, procedure.clientId, procedure.id);
  });

/** Фото и видео удалённой процедуры остаются в галерее клиента. */
export const deleteProcedure = (id: string) =>
  db.transaction('rw', db.procedures, db.media, async () => {
    await db.media.where('procedureId').equals(id).modify({ procedureId: '' });
    await db.procedures.delete(id);
  });
