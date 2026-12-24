import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getPeriod, isDue, markSaved, postpone, setPeriod } from '@/features/backup/schedule';

const at = (date: string) => vi.setSystemTime(new Date(`${date}T12:00:00`));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  at('2026-12-01');
});
afterEach(() => {
  vi.useRealTimers();
});

it('если копии ещё не было, пора', () => {
  expect(isDue()).toBe(true);
});

it('по умолчанию напоминает через месяц после сохранения', () => {
  markSaved();
  expect(isDue()).toBe(false);
  at('2026-12-30');
  expect(isDue()).toBe(false);
  at('2026-12-31');
  expect(isDue()).toBe(true);
});

it('можно выбрать раз в неделю или отключить', () => {
  markSaved();
  setPeriod('week');
  at('2026-12-08');
  expect(isDue()).toBe(true);
  setPeriod('never');
  at('2030-01-01');
  expect(isDue()).toBe(false);
});

it('отложенное возвращается на следующий день', () => {
  postpone();
  expect(isDue()).toBe(false);
  at('2026-12-02');
  expect(isDue()).toBe(true);
});

it('испорченная настройка не ломает напоминание', () => {
  localStorage.setItem('backup.every', 'constructor');
  expect(getPeriod()).toBe('month');
});
