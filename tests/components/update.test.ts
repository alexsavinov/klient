// Ошибка здесь означает либо бесконечную перезагрузку, либо пользователей, застрявших на старой версии.
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

class FakeServiceWorkers extends EventTarget {
  controller: object | null = null;
  registration = {
    active: {} as object | null,
    installing: null as object | null,
    waiting: null as object | null,
    update: vi.fn(async () => {}),
  };
  register = vi.fn(async () => this.registration);
  getRegistration = async () => this.registration;
  /** Браузер включил новую версию для этой страницы. */
  takeControl() {
    this.controller = {};
    act(() => {
      this.dispatchEvent(new Event('controllerchange'));
    });
  }
}

let sw: FakeServiceWorkers;
const settle = () => new Promise(resolve => setTimeout(resolve));

/** Модуль хранит состояние, поэтому каждому тесту нужна его свежая копия. */
async function startApp() {
  vi.resetModules();
  const update = await import('@/shared/lib/update');
  update.startUpdates();
  await settle();
  return { ...update, ready: renderHook(() => update.useUpdateReady()).result };
}

beforeEach(() => {
  sw = new FakeServiceWorkers();
  Object.defineProperty(navigator, 'serviceWorker', { value: sw, configurable: true });
});

it('самая первая установка не считается обновлением', async () => {
  const { ready } = await startApp();
  sw.takeControl();
  expect(ready.current).toBe(false);
});

it('смена версии при работающем приложении считается обновлением', async () => {
  sw.controller = {};
  const { ready } = await startApp();
  sw.takeControl();
  expect(ready.current).toBe(true);
});

it('повторное сообщение о той же версии обновлением не считается', async () => {
  sw.controller = {};
  const { ready } = await startApp();
  act(() => {
    sw.dispatchEvent(new Event('controllerchange'));
  });
  expect(ready.current).toBe(false);
});

it('вторая смена после первой установки тоже считается', async () => {
  const { ready } = await startApp();
  sw.takeControl();
  sw.takeControl();
  expect(ready.current).toBe(true);
});

it('сразу после первой установки обновление не ищет: в Safari это ломает следующие проверки', async () => {
  sw.registration.active = null;
  await startApp();
  expect(sw.registration.update).not.toHaveBeenCalled();
});

it('если браузер не отвечает, проверка заканчивается ошибкой, а не ждёт вечно', async () => {
  const { checkForUpdate } = await startApp();
  sw.registration.update.mockReturnValue(new Promise(() => {}));
  vi.useFakeTimers();
  const check = expect(checkForUpdate()).rejects.toThrow('не удалось проверить обновление');
  await vi.advanceTimersByTimeAsync(10000);
  await check;
  vi.useRealTimers();
});

it('ищет обновление при запуске и при возврате в приложение', async () => {
  await startApp();
  expect(sw.registration.update).toHaveBeenCalledTimes(1);
  sw.registration.update.mockClear();
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  expect(sw.registration.update).toHaveBeenCalled();
});

it('без интернета не падает', async () => {
  sw.registration.update.mockRejectedValue(new TypeError('Failed to fetch'));
  const { ready } = await startApp();
  expect(ready.current).toBe(false);
});

it('checkForUpdate отвечает, началась ли загрузка новой версии', async () => {
  const { checkForUpdate } = await startApp();
  expect(await checkForUpdate()).toBe(false);
  sw.registration.installing = {};
  expect(await checkForUpdate()).toBe(true);
});
