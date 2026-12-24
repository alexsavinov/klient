// Копия на Google Диск целиком: вход, сборка архива, загрузка. Окон не открывает, о ходе сообщает через состояние.
import { useSyncExternalStore } from 'react';
import { createBackup } from './createBackup';
import { accountEmail, isReachable, upload } from './google/drive';
import { currentToken, forgetAccount, getAccount, setAccount, signIn, takeSignInResult } from './google/signIn';
import { markSaved } from './schedule';

export type DriveState = { kind: 'idle' | 'working' | 'done' } | { kind: 'error'; text: string };

const IDLE: DriveState = { kind: 'idle' };
let state: DriveState = IDLE;
const listeners = new Set<() => void>();

function set(next: DriveState) {
  state = next;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const useDriveState = () => useSyncExternalStore(subscribe, () => state);
export const dismissDriveState = () => set(IDLE);
const fail = (text: string) => set({ kind: 'error', text });

// Человек вернулся со страницы Google кнопкой «назад»: Safari показывает приложение таким, каким оно было до ухода.
addEventListener('pageshow', e => {
  if (e.persisted) set(IDLE);
});

async function send() {
  set({ kind: 'working' });
  try {
    setAccount(await accountEmail());
    await upload(await createBackup());
    markSaved();
    set({ kind: 'done' });
  } catch (e) {
    console.error(e);
    fail(`Копия не сохранена: ${e instanceof Error ? e.message : e}`);
  }
}

/**
 * Делает копию. Если доступ истёк или его ещё не было, сначала уходит на страницу Google и продолжает после неё.
 * quiet: запуск без участия человека, об отсутствии интернета не сообщать.
 */
export async function backupToDrive({ quiet = false } = {}) {
  if (state.kind === 'working') return;
  if (currentToken()) return send();
  set({ kind: 'working' });
  if (await isReachable()) signIn();
  else if (quiet) set(IDLE);
  else fail('Копия не сохранена: нет интернета');
}

/** Продолжает копию после возвращения со страницы Google. Возвращает false, если продолжать нечего. */
export function continueBackup(): boolean {
  const result = takeSignInResult();
  if (!result) return false;
  if (result === 'ok') void send();
  else if (result === 'refused') fail('Google Диск не подключён: доступ не разрешён');
  else {
    forgetAccount();
    fail('Google Диск отключился. Подключите его ещё раз на экране «Резервная копия»');
  }
  return true;
}

export const isConnected = () => getAccount() !== null;
export function disconnect() {
  forgetAccount();
  set(IDLE);
}
