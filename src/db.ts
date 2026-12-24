import Dexie, { type EntityTable } from 'dexie';

export interface Client { id: string; name: string; phone: string; birth: string; medical: string; notes: string }
export interface Procedure { id: string; clientId: string; title: string; date: string; details: string; care: string }
export interface Photo { id: string; clientId: string; data: string; created: number }

// Имя базы осталось от первой версии: если его сменить, у пользователей пропадут данные.
export const db = new Dexie('cosmetic') as Dexie & {
  clients: EntityTable<Client, 'id'>;
  procedures: EntityTable<Procedure, 'id'>;
  photos: EntityTable<Photo, 'id'>;
};
db.version(1).stores({ clients: 'id', procedures: 'id, clientId', photos: 'id, clientId' });

export const deleteClient = (id: string) =>
  db.transaction('rw', db.clients, db.procedures, db.photos, async () => {
    await db.procedures.where('clientId').equals(id).delete();
    await db.photos.where('clientId').equals(id).delete();
    await db.clients.delete(id);
  });
