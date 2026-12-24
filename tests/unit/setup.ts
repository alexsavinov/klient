// База в памяти вместо настоящей: те же правила и транзакции, что в браузере.
import 'fake-indexeddb/auto';
import { afterAll, beforeEach } from 'vitest';
import { db } from '@/data/database';

// В Node нет экрана, а приложение при загрузке спрашивает, установлено ли оно на него.
globalThis.matchMedia = () => ({ matches: false }) as MediaQueryList;

// Каждый тест начинает с пустой базы.
beforeEach(async () => {
  await db.delete();
  await db.open();
});
afterAll(() => db.close());
