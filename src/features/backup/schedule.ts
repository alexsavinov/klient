// Когда делали копию и когда пора снова. Относится к этому телефону, поэтому в базу и в саму копию не входит.
import { localDate } from '@/shared/lib';

const LAST = 'backup.last';
const EVERY = 'backup.every';
const LATER = 'backup.later';
const DAY = 24 * 60 * 60 * 1000;

export const PERIODS = { week: 'Раз в неделю', month: 'Раз в месяц', never: 'Не напоминать' };
export type Period = keyof typeof PERIODS;
const DAYS: Record<Period, number> = { week: 7, month: 30, never: Number.POSITIVE_INFINITY };

export function getPeriod(): Period {
  const saved = localStorage.getItem(EVERY);
  return saved && Object.hasOwn(PERIODS, saved) ? (saved as Period) : 'month';
}
export const setPeriod = (period: Period) => localStorage.setItem(EVERY, period);

/** Время последней сохранённой копии или 0, если её ещё не было. */
export const lastBackup = () => Number(localStorage.getItem(LAST)) || 0;
export const markSaved = () => localStorage.setItem(LAST, String(Date.now()));

/** Отложить до завтра. */
export const postpone = () => localStorage.setItem(LATER, localDate(Date.now()));

export function isDue(): boolean {
  if (localStorage.getItem(LATER) === localDate(Date.now())) return false;
  return Date.now() - lastBackup() >= DAYS[getPeriod()] * DAY;
}
