// Файлы, которые «выбирает» пользователь.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export interface PickedFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

const picture = readFileSync(new URL('../../../public/icon-512.png', import.meta.url));

export const PICTURE_SIZE = 512;
export const photo = (name = 'photo.png'): PickedFile => ({ name, mimeType: 'image/png', buffer: picture });
export const photoUrl = `data:image/png;base64,${picture.toString('base64')}`;
export const brokenPhoto: PickedFile = { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('не фото') };
export const jsonFile = (data: unknown): PickedFile => ({
  name: 'copy.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(data)),
});

/** Записывает секундное видео прямо в браузере, поэтому формат всегда понятен ему самому. */
export async function recordVideo(page: Page): Promise<PickedFile> {
  const { type, data } = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 240 });
    const context = canvas.getContext('2d');
    const type = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) ?? '';
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: type });
    const parts: Blob[] = [];
    recorder.ondataavailable = e => parts.push(e.data);
    const stopped = new Promise(resolve => {
      recorder.onstop = resolve;
    });
    recorder.start();
    for (let i = 0; i < 30 && context; i++) {
      context.fillStyle = `hsl(${i * 12} 60% 50%)`;
      context.fillRect(0, 0, 320, 240);
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    return { type, data: btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')) };
  });
  return { name: `video.${type.split('/')[1]}`, mimeType: type, buffer: Buffer.from(data, 'base64') };
}
