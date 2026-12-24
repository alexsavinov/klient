// Прямой доступ к базе в браузере: подготовить данные до сценария и проверить, что лежит в ней после.
import type { Page } from '@playwright/test';
import type { Client, Media, Procedure } from '@/data';

export interface Given {
  clients?: Client[];
  procedures?: Procedure[];
  media?: Media[];
}

/** Записывает записи в базу, которую приложение уже создало. Файлом каждого фото становится его превью. */
export const fillDatabase = (page: Page, given: Given) =>
  page.evaluate(async ({ clients = [], procedures = [], media = [] }) => {
    const files = await Promise.all(
      media.map(async ({ id, type, thumb }) => {
        const bytes = Uint8Array.from(atob(thumb.split(',')[1] ?? ''), c => c.charCodeAt(0));
        return { id, blob: new Blob([bytes], { type }) };
      }),
    );
    const tables: Record<string, object[]> = { clients, procedures, media, files };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('cosmetic');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(Object.keys(tables), 'readwrite');
        for (const [name, rows] of Object.entries(tables)) {
          for (const row of rows) transaction.objectStore(name).put(row);
        }
        transaction.onerror = () => reject(transaction.error);
        transaction.oncomplete = () => {
          db.close();
          resolve();
        };
      };
    });
  }, given);

/** Сколько записей в каждой таблице. Если приложение базу ещё не создало, везде ноль. */
export const countRecords = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, number>>((resolve, reject) => {
        const request = indexedDB.open('cosmetic');
        // Базы ещё нет. Создавать её здесь нельзя: пустая база помешает самому приложению.
        request.onupgradeneeded = () => {
          request.transaction?.abort();
          resolve({ clients: 0, procedures: 0, media: 0, files: 0 });
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const names = [...db.objectStoreNames];
          const transaction = db.transaction(names);
          const requests = names.map(name => [name, transaction.objectStore(name).count()] as const);
          transaction.oncomplete = () => {
            db.close();
            resolve(Object.fromEntries(requests.map(([name, count]) => [name, count.result])));
          };
        };
      }),
  );
