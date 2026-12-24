// Перенос всей базы целиком: для резервной копии, а позже и для синхронизации.
import { db } from './database';
import type { Client, Media, MediaFile, Procedure } from './types';

export interface Snapshot {
  clients: Client[];
  procedures: Procedure[];
  media: Media[];
}

/** Все записи без самих файлов: файлы читаются по одному через readFile, иначе видео не поместятся в память. */
export async function exportRecords(): Promise<Snapshot> {
  const [clients, procedures, media] = await Promise.all([
    db.clients.toArray(),
    db.procedures.toArray(),
    db.media.toArray(),
  ]);
  return { clients, procedures, media };
}

export const readFile = async (mediaId: string): Promise<Blob | null> => (await db.files.get(mediaId))?.blob ?? null;

/** Записи с теми же id заменяются, остальные остаются. Либо записывается всё, либо ничего. */
export const importRecords = ({ clients, procedures, media }: Snapshot, files: MediaFile[]) =>
  db.transaction('rw', db.clients, db.procedures, db.media, db.files, async () => {
    await db.clients.bulkPut(clients);
    await db.procedures.bulkPut(procedures);
    await db.media.bulkPut(media);
    await db.files.bulkPut(files);
  });
