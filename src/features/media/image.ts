import { type FrameOptions, frame } from './geometry';

/** Рисует уменьшенный кадр фото или видео. */
export function draw(source: CanvasImageSource, sourceWidth: number, sourceHeight: number, options: FrameOptions) {
  const { x, y, w, h, width, height } = frame(sourceWidth, sourceHeight, options);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d');
  if (!context) throw new Error('не хватает памяти, чтобы обработать фото');
  context.drawImage(source, x, y, w, h, 0, 0, width, height);
  return canvas;
}

export const toThumb = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.75);
export const THUMB = { max: 400 };

async function withImage<T>(blob: Blob, fn: (img: HTMLImageElement) => T | Promise<T>): Promise<T> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error('не удалось открыть фото');
    });
    return await fn(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const drawImage = (img: HTMLImageElement, options: FrameOptions) =>
  draw(img, img.naturalWidth, img.naturalHeight, options);

export const imageThumb = (blob: Blob) => withImage(blob, img => toThumb(drawImage(img, THUMB)));

export const makeAvatar = (file: File) =>
  withImage(file, img => drawImage(img, { max: 320, square: true }).toDataURL('image/jpeg', 0.82));

/** Уменьшенное фото для хранения и его превью. */
export const compressImage = (file: File) =>
  withImage(file, async img => {
    const canvas = drawImage(img, { max: 1600 });
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('не удалось обработать фото');
    return { blob, thumb: toThumb(drawImage(img, THUMB)) };
  });
