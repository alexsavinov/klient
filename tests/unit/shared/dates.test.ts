import { afterEach, expect, it, vi } from 'vitest';
import { formatDate, formatLongDate, formatTime, today } from '@/shared/lib/dates';

afterEach(() => {
  vi.useRealTimers();
});

it.each([
  ['сразу после полуночи', '2026-12-24T00:30:00', '2026-12-24'],
  ['перед полуночью', '2026-12-24T23:30:00', '2026-12-24'],
  ['летом, когда часы переведены', '2026-07-01T00:30:00', '2026-07-01'],
  ['в новогоднюю ночь', '2027-01-01T00:05:00', '2027-01-01'],
])('today берёт местную дату %s', (_case, now, expected) => {
  vi.useFakeTimers({ now: new Date(now) });
  expect(today()).toBe(expected);
});

it('показывает даты в привычном виде', () => {
  expect(formatDate('2026-02-09')).toBe('09.02.2026');
  expect(formatDate('')).toBe('');
  expect(formatLongDate('2026-02-09')).toBe('9 февраля 2026 г.');
  expect(formatTime(new Date('2026-02-09T00:30:00').getTime())).toBe('09.02.2026');
});
