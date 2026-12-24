// Всё, что экраны читают из базы. null означает «такой записи нет».
import { fullName } from './client';
import { db } from './database';
import type { Client, Media, Procedure } from './types';

const newestFirst = (a: Media, b: Media) => b.created - a.created;

export async function listClients(): Promise<Client[]> {
  const clients = await db.clients.toArray();
  return clients.sort((a, b) => fullName(a).localeCompare(fullName(b), 'ru'));
}

export const getClient = async (id: string): Promise<Client | null> => (await db.clients.get(id)) ?? null;

/** Клиент со всей историей: процедуры и файлы от новых к старым. */
export async function getClientCard(id: string) {
  const [client, procedures, media] = await Promise.all([
    db.clients.get(id),
    db.procedures.where('clientId').equals(id).toArray(),
    db.media.where('clientId').equals(id).toArray(),
  ]);
  if (!client) return null;
  return {
    client,
    procedures: procedures.sort((a, b) => b.date.localeCompare(a.date)),
    media: media.sort(newestFirst),
  };
}

export async function getGallery(clientId: string) {
  const client = await db.clients.get(clientId);
  if (!client) return null;
  return { client, media: (await db.media.where('clientId').equals(clientId).toArray()).sort(newestFirst) };
}

/** Процедура, её клиент и вложения в том порядке, в котором их добавляли. */
export async function getProcedure(
  id: string,
): Promise<{ client: Client; procedure: Procedure; media: Media[] } | null> {
  const procedure = await db.procedures.get(id);
  const client = procedure && (await db.clients.get(procedure.clientId));
  if (!client) return null;
  return { client, procedure, media: await db.media.where('procedureId').equals(id).sortBy('created') };
}

/** Фото или видео вместе с самим файлом и процедурой, к которой оно приложено. */
export async function getMedia(id: string) {
  const media = await db.media.get(id);
  if (!media) return null;
  const [file, procedure] = await Promise.all([
    db.files.get(id),
    media.procedureId ? db.procedures.get(media.procedureId) : undefined,
  ]);
  return { media, blob: file?.blob, procedure };
}
