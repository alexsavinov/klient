/** Ник, @ник или ссылка → адрес профиля. Чужие адреса не пропускаем: всё остальное считаем ником. */
export function profileUrl(site: 'instagram' | 'facebook', value: string): string {
  const path = /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:instagram|facebook|fb)\.com\/(.+)$/i.exec(value.trim())?.[1];
  return `https://www.${site}.com/${path ?? encodeURIComponent(value.trim().replace(/^@/, ''))}`;
}

const dialable = (phone: string) => phone.replace(/[^\d+]/g, '');
export const phoneUrl = (phone: string) => `tel:${dialable(phone)}`;
/** Открывает «Сообщения» с подставленным номером. */
export const smsUrl = (phone: string) => `sms:${dialable(phone)}`;
