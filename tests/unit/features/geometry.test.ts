import { expect, it } from 'vitest';
import { frame } from '@/features/media/geometry';

it('уменьшает по длинной стороне и сохраняет пропорции', () => {
  expect(frame(4000, 3000, { max: 1600 })).toEqual({ x: 0, y: 0, w: 4000, h: 3000, width: 1600, height: 1200 });
  expect(frame(3000, 4000, { max: 1600 })).toMatchObject({ width: 1200, height: 1600 });
});

it('маленькое не увеличивает', () => {
  expect(frame(300, 200, { max: 1600 })).toMatchObject({ width: 300, height: 200 });
});

it('квадрат вырезает из середины', () => {
  expect(frame(4000, 3000, { max: 320, square: true })).toEqual({
    x: 500,
    y: 0,
    w: 3000,
    h: 3000,
    width: 320,
    height: 320,
  });
});

it('очень узкая картинка не схлопывается в ноль', () => {
  expect(frame(10000, 1, { max: 400 })).toMatchObject({ width: 400, height: 1 });
});
