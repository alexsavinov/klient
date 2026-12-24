import { beforeEach, expect, it, vi } from 'vitest';
import { attempt } from '@/shared/lib/attempt';

const alert = vi.fn();
beforeEach(() => {
  alert.mockReset();
  vi.stubGlobal('alert', alert);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const failWith = (error: unknown) =>
  attempt(async () => {
    throw error;
  });

it('при успехе молчит', async () => {
  await attempt(async () => 'готово');
  expect(alert).not.toHaveBeenCalled();
});

it('показывает пользователю текст ошибки и не пробрасывает её дальше', async () => {
  await expect(failWith(new Error('не удалось открыть фото'))).resolves.toBeUndefined();
  expect(alert).toHaveBeenCalledWith('Ошибка: не удалось открыть фото');
});

it('ловит и ошибку, брошенную сразу, без ожидания', async () => {
  await attempt(() => {
    throw new Error('сразу');
  });
  expect(alert).toHaveBeenCalledWith('Ошибка: сразу');
});

it('нехватку места объясняет по-человечески, даже если Dexie завернул её в свою ошибку', async () => {
  await failWith(new DOMException('raw', 'QuotaExceededError'));
  await failWith({ name: 'AbortError', inner: { name: 'QuotaExceededError' }, message: 'raw' });
  expect(alert.mock.calls).toEqual([
    ['Ошибка: на телефоне не хватает места'],
    ['Ошибка: на телефоне не хватает места'],
  ]);
});
