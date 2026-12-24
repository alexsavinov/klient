/** Пропускает только встроенные картинки, всё остальное превращает в пустую строку. */
export function imageData(value: unknown): string {
  const text = String(value ?? '');
  return text.startsWith('data:image/') ? text : '';
}

export function dataUrlToBlob(url: string): Blob {
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0));
  return new Blob([bytes], { type: /^data:([^;,]+)/.exec(url)?.[1] ?? 'image/jpeg' });
}
