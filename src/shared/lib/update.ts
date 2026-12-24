import { useSyncExternalStore } from 'react';

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;
export const VERSION = `${__APP_VERSION__} от ${__BUILD_DATE__}`;

let ready = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function markReady() {
  ready = true;
  for (const listener of listeners) listener();
}

/** true, когда новая версия скачана и включится после перезагрузки страницы. */
export const useUpdateReady = () => useSyncExternalStore(subscribe, () => ready);

const CHECK_TIMEOUT = 10000;

/** Просит браузер сравнить версию с сервером. Возвращает true, если началась загрузка новой. */
export async function checkForUpdate(): Promise<boolean> {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return false;
  // Safari иногда не отвечает совсем, поэтому ждём не дольше предела.
  await Promise.race([
    registration.update(),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('не удалось проверить обновление, попробуйте позже')), CHECK_TIMEOUT);
    }),
  ]);
  return Boolean(registration.installing ?? registration.waiting);
}

// Без интернета проверка не удаётся, это нормально: попробуем в следующий раз.
const quietCheck = () => {
  checkForUpdate().catch(() => {});
};

export function startUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  // При самой первой установке прежнего контроллера нет, и это не обновление. А если приложение открыли заново
  // прямо во время неё, Safari сообщает о смене на тот же самый контроллер.
  let current = sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (current && current !== sw.controller) markReady();
    current = sw.controller;
  });
  sw.register('./sw.js', { scope: './' }).then(registration => {
    // Только что установленное и так самое свежее. Лишняя проверка вредна: если во время неё закрыть
    // приложение, Safari перестаёт отвечать и на следующие.
    if (registration.active) quietCheck();
  }, console.error);
  // iPhone не перезапускает свёрнутое приложение, поэтому проверяем и при возврате в него.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') quietCheck();
  });
}
