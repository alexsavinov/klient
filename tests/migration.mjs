// У пользователя осталась база самой первой версии. Новое приложение должно открыть её без потерь, в том числе без интернета.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../tools/lib/run.mjs';

const PHOTO = `data:image/png;base64,${readFileSync(join(ROOT, 'public/icon-192.png')).toString('base64')}`;

export default async function migration({ page, site, counts, shot }) {
  await page.goto(`${site.url}blank`);
  await page.evaluate(
    photo =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('cosmetic', 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          db.createObjectStore('clients', { keyPath: 'id' });
          for (const store of ['procedures', 'photos'])
            db.createObjectStore(store, { keyPath: 'id' }).createIndex('clientId', 'clientId');
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const t = db.transaction(['clients', 'procedures', 'photos'], 'readwrite');
          t.objectStore('clients').put({
            id: 'c1',
            name: 'Старый клиент',
            phone: '123',
            birth: '',
            medical: 'Старая аллергия',
            notes: 'Заметка',
          });
          t.objectStore('procedures').put({
            id: 'r1',
            clientId: 'c1',
            title: 'Старая процедура',
            date: '2026-01-02',
            details: '',
            care: '',
          });
          t.objectStore('photos').put({ id: 'p1', clientId: 'c1', created: 1, data: photo });
          t.oncomplete = () => {
            db.close();
            resolve();
          };
          t.onerror = () => reject(t.error);
        };
      }),
    PHOTO,
  );

  await page.goto(site.url);
  await page.click('text=Старый клиент');
  await page.waitForSelector('.tag-card.allergy >> text=Старая аллергия');
  await page.waitForSelector('text=Старая процедура');
  await page.waitForSelector('text=Заметка');
  assert.deepEqual(await counts(), { clients: 1, files: 1, media: 1, procedures: 1 });
  await shot('client');
  await page.click('.thumb');
  await page.waitForFunction(() => document.querySelector('img.full')?.naturalWidth === 192);

  // Без интернета
  await page.evaluate(() => navigator.serviceWorker.ready);
  await site.stop();
  await page.goto('about:blank');
  await page.goto(site.url);
  await page.click('text=Старый клиент');
  await page.waitForSelector('text=Старая процедура');
}
