import type { FormEvent } from 'react';

export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const formatDate = (d: string) => d.split('-').reverse().join('.');
export const formatTime = (ms: number) => new Date(ms).toLocaleDateString('ru');

export async function attempt(fn: () => unknown) {
  try {
    await fn();
  } catch (e) {
    console.error(e);
    alert('Ошибка: ' + (e instanceof Error ? e.message : String(e)));
  }
}

export function readForm(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return (name: string) => String(data.get(name) ?? '').trim();
}
