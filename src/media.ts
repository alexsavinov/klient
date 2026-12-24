import { db, type Media } from './db';

const MAX_VIDEO_MB = 100;
export const isVideo = (m: { type: string }) => m.type.startsWith('video/');
export type NewMedia = { media: Omit<Media, 'clientId' | 'procedureId'>; blob: Blob };

function draw(source: CanvasImageSource, width: number, height: number, max: number, square = false) {
  const canvas = document.createElement('canvas');
  const side = Math.min(width, height);
  const [w, h] = square ? [side, side] : [width, height];
  const k = Math.min(1, max / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  canvas.getContext('2d')!.drawImage(source, (width - w) / 2, (height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function withImage<T>(blob: Blob, fn: (img: HTMLImageElement) => T | Promise<T>): Promise<T> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('не удалось открыть фото'); });
    return await fn(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const thumbOf = (img: HTMLImageElement) => draw(img, img.naturalWidth, img.naturalHeight, 400).toDataURL('image/jpeg', 0.75);
export const imageThumb = (blob: Blob) => withImage(blob, thumbOf);
export const makeAvatar = (file: File) =>
  withImage(file, img => draw(img, img.naturalWidth, img.naturalHeight, 320, true).toDataURL('image/jpeg', 0.82));

/** Кадр для превью. Если браузер его не отдал, вернёт пустую строку: видео всё равно сохранится. */
async function videoThumb(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  const once = (event: string) => new Promise<void>((resolve, reject) => {
    video.addEventListener(event, () => resolve(), { once: true });
    video.addEventListener('error', () => reject(new Error('video')), { once: true });
    setTimeout(() => reject(new Error('timeout')), 5000);
  });
  try {
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: url });
    const ready = once('loadeddata');
    // Safari на iPhone не загружает кадры, пока видео не запущено.
    video.play().catch(() => {});
    await ready;
    video.pause();
    const seeked = once('seeked');
    video.currentTime = Math.min(0.1, (video.duration || 0) / 2);
    await seeked;
    return draw(video, video.videoWidth, video.videoHeight, 400).toDataURL('image/jpeg', 0.75);
  } catch {
    return '';
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function prepareMedia(file: File): Promise<NewMedia> {
  const base = { id: crypto.randomUUID(), created: Date.now() };
  if (isVideo(file)) {
    if (file.size > MAX_VIDEO_MB * 1e6) throw new Error(`видео больше ${MAX_VIDEO_MB} МБ, выберите короче`);
    return { media: { ...base, type: file.type, thumb: await videoThumb(file) }, blob: file };
  }
  return withImage(file, async img => {
    const canvas = draw(img, img.naturalWidth, img.naturalHeight, 1600);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('не удалось обработать фото');
    return { media: { ...base, type: blob.type, thumb: thumbOf(img) }, blob };
  });
}

export const saveMedia = (items: NewMedia[], clientId: string, procedureId = '') =>
  db.transaction('rw', db.media, db.files, async () => {
    await db.media.bulkAdd(items.map(i => ({ ...i.media, clientId, procedureId })));
    await db.files.bulkAdd(items.map(i => ({ id: i.media.id, blob: i.blob })));
  });
