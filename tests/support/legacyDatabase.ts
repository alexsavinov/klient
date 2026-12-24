// Базы старых версий в том виде, в каком они остались на телефонах. Описания выпущенных версий не менять.

export interface LegacySchema {
  /** Номер версии в самом браузере. Dexie умножает свои номера на 10. */
  version: number;
  /** Таблица → её индексы. */
  stores: Record<string, string[]>;
}

/** 0.1.0: первая версия, без Dexie. Фото лежат строкой внутри записи. */
export const FIRST_VERSION: LegacySchema = {
  version: 1,
  stores: { clients: [], procedures: ['clientId'], photos: ['clientId'] },
};

/** 0.3.0 и 0.4.0: метки, фото и видео отдельно, фамилии ещё нет. */
export const SECOND_VERSION: LegacySchema = {
  version: 20,
  stores: { clients: [], procedures: ['clientId'], media: ['clientId', 'procedureId'], files: [] },
};

export interface LegacyDatabase {
  schema: LegacySchema;
  records: Record<string, object[]>;
}

/** Работает и в юнит-тестах, и внутри страницы, поэтому не использует ничего снаружи. */
export function createLegacyDatabase({ schema, records }: LegacyDatabase) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('cosmetic', schema.version);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => {
      for (const [name, indexes] of Object.entries(schema.stores)) {
        const store = request.result.createObjectStore(name, { keyPath: 'id' });
        for (const index of indexes) store.createIndex(index, index);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(Object.keys(schema.stores), 'readwrite');
      for (const [name, rows] of Object.entries(records)) {
        for (const row of rows) transaction.objectStore(name).put(row);
      }
      transaction.onerror = () => reject(transaction.error);
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
    };
  });
}
