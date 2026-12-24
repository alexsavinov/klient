export interface FrameOptions {
  /** Наибольшая сторона результата в пикселях. */
  max: number;
  /** Вырезать квадрат из середины. */
  square?: boolean;
}

/** Какую часть исходного кадра взять (x, y, w, h) и какого размера сделать результат. Маленькое не увеличивает. */
export function frame(sourceWidth: number, sourceHeight: number, { max, square }: FrameOptions) {
  const side = Math.min(sourceWidth, sourceHeight);
  const [w, h] = square ? [side, side] : [sourceWidth, sourceHeight];
  const scale = Math.min(1, max / Math.max(w, h));
  return {
    x: (sourceWidth - w) / 2,
    y: (sourceHeight - h) / 2,
    w,
    h,
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}
