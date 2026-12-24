import Dexie, { type EntityTable } from 'dexie';
import { toClient } from './client';
import { dataUrlToBlob } from './dataUrl';
import type { Client, Media, MediaFile, Procedure, Row } from './types';

// Имя базы осталось от первой версии: если его сменить, у пользователей пропадут данные.
export const db = new Dexie('cosmetic') as Dexie & {
  clients: EntityTable<Client, 'id'>;
  procedures: EntityTable<Procedure, 'id'>;
  media: EntityTable<Media, 'id'>;
  files: EntityTable<MediaFile, 'id'>;
};

// Уже выпущенные версии не менять: по ним обновляются базы на телефонах. Новая структура = новая версия.
const upgradeClient = (row: Row, ref: { value: Row }) => {
  ref.value = { ...toClient(row) };
};

db.version(1).stores({ clients: 'id', procedures: 'id, clientId', photos: 'id, clientId' });

// Фото и видео вместо photos, аллергия стала меткой.
db.version(2)
  .stores({ media: 'id, clientId, procedureId', files: 'id', photos: null })
  .upgrade(async tx => {
    await tx.table('clients').toCollection().modify(upgradeClient);
    for (const id of await tx.table('photos').toCollection().primaryKeys()) {
      const { clientId, created, data } = await tx.table('photos').get(id);
      const blob = dataUrlToBlob(data);
      await tx.table('media').add({ id, clientId, procedureId: '', type: blob.type, created, thumb: data });
      await tx.table('files').add({ id, blob });
    }
  });

// Отдельное поле для фамилии.
db.version(3)
  .stores({})
  .upgrade(tx => tx.table('clients').toCollection().modify(upgradeClient));
