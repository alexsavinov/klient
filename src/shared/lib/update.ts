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

/** Просит браузер сравнить версию с сервером. Возвращает true, если началась загрузка новой. */
export async function checkForUpdate(): Promise<boolean> {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return false;
  await registration.update();
  return Boolean(registration.installing ?? registration.waiting);
}

// Без интернета проверка не удаётся, это нормально: попробуем в следующий раз.
const quietCheck = () => {
  checkForUpdate().catch(() => {});
};

export function startUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  // При самой первой установке контроллера ещё нет, и это не обновление.
  let hadController = Boolean(sw.controller);
  sw.addEventListener('controllerchange', () => {
    if (hadController) markReady();
    hadController = true;
  });
  sw.register('./sw.js', { scope: './' }).then(quietCheck, console.error);
  // iPhone не перезапускает свёрнутое приложение, поэтому проверяем и при возврате в него.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') quietCheck();
  });
}
