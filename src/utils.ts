import type { FormEvent } from 'react';

export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const formatDate = (d: string) => d.split('-').reverse().join('.');
export const formatTime = (ms: number) => new Date(ms).toLocaleDateString('ru');

function errorText(e: unknown): string {
  const { name, inner, message } = e as { name?: string; inner?: { name?: string }; message?: string };
  if (name === 'QuotaExceededError' || inner?.name === 'QuotaExceededError') return 'на телефоне не хватает места';
  return message || String(e);
}

/** Ник, @ник или ссылка → адрес профиля. Чужие адреса не пропускаем: всё остальное считаем ником. */
export function profileUrl(site: 'instagram' | 'facebook', value: string): string {
  const path = /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:instagram|facebook|fb)\.com\/(.+)$/i.exec(value.trim())?.[1];
  return `https://www.${site}.com/${path ?? encodeURIComponent(value.trim().replace(/^@/, ''))}`;
}

export async function attempt(fn: () => unknown) {
  try {
    await fn();
  } catch (e) {
    console.error(e);
    alert('Ошибка: ' + errorText(e));
  }
}

export function readForm(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return (name: string) => String(data.get(name) ?? '').trim();
}
