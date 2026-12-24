import type { NewMedia } from '@/data';
import { compressImage } from './image';
import { isVideo, videoThumb } from './video';

const MAX_VIDEO_MB = 100;

/** Готовит выбранный файл к сохранению: фото уменьшает, видео оставляет как есть. */
export async function prepareMedia(file: File): Promise<NewMedia> {
  const base = { id: crypto.randomUUID(), created: Date.now() };
  if (isVideo(file)) {
    if (file.size > MAX_VIDEO_MB * 1e6) throw new Error(`видео больше ${MAX_VIDEO_MB} МБ, выберите короче`);
    return { media: { ...base, type: file.type, thumb: await videoThumb(file) }, blob: file };
  }
  const { blob, thumb } = await compressImage(file);
  return { media: { ...base, type: blob.type, thumb }, blob };
}
