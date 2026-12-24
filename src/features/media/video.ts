import { draw, THUMB, toThumb } from './image';

export const isVideo = (item: { type: string }) => item.type.startsWith('video/');

const waitFor = (video: HTMLVideoElement, event: string) =>
  new Promise<void>((resolve, reject) => {
    video.addEventListener(event, () => resolve(), { once: true });
    video.addEventListener('error', () => reject(new Error('video')), { once: true });
    setTimeout(() => reject(new Error('timeout')), 5000);
  });

/** Кадр для превью. Если браузер его не отдал, вернёт пустую строку: видео всё равно сохранится. */
export async function videoThumb(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  try {
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: url });
    const ready = waitFor(video, 'loadeddata');
    // Safari на iPhone не загружает кадры, пока видео не запущено.
    video.play().catch(() => {});
    await ready;
    video.pause();
    const seeked = waitFor(video, 'seeked');
    video.currentTime = Math.min(0.1, (video.duration || 0) / 2);
    await seeked;
    return toThumb(draw(video, video.videoWidth, video.videoHeight, THUMB));
  } catch {
    return '';
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
