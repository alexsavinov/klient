import { expect, it } from 'vitest';
import { dataUrlToBlob, imageData } from '@/data';

it('восстанавливает из строки те же байты и тип', async () => {
  const bytes = [0, 1, 127, 128, 255];
  const blob = dataUrlToBlob(`data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`);
  expect(blob.type).toBe('image/webp');
  expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual(bytes);
});

it.each([undefined, null, 42, '', 'javascript:alert(1)', 'data:text/html;base64,PGI+'])(
  'не считает картинкой %s',
  value => {
    expect(imageData(value)).toBe('');
  },
);
