/** Местная дата в виде 2026-12-24, как у поля даты. */
export const localDate = (ms: number) =>
  new Date(ms - new Date(ms).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const today = () => localDate(Date.now());

/** 2026-12-24 → 24.12.2026 */
export const formatDate = (date: string) => date.split('-').reverse().join('.');

/** 2026-12-24 → 24 декабря 2026 г. */
export const formatLongDate = (date: string) =>
  date && new Date(`${date}T00:00`).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });

export const formatTime = (ms: number) => new Date(ms).toLocaleDateString('ru');
