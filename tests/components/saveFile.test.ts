import { beforeEach, expect, it, vi } from 'vitest';
import { saveFile } from '@/features/backup/saveFile';

const device = vi.hoisted(() => ({ isIOS: true }));
vi.mock('@/shared/lib', () => device);

const file = new File(['копия'], 'klient.zip');
const share = vi.fn<(data: ShareData) => Promise<void>>();
const downloads: string[] = [];

beforeEach(() => {
  device.isIOS = true;
  share.mockReset().mockResolvedValue();
  downloads.length = 0;
  Object.assign(navigator, { canShare: () => true, share });
  Object.assign(URL, { createObjectURL: () => 'blob:copy', revokeObjectURL: () => {} });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download);
  });
});

it('на iPhone открывает «Поделиться» и ничего не скачивает сам', async () => {
  expect(await saveFile(file)).toBe(true);
  expect(share).toHaveBeenCalledWith({ files: [file] });
  expect(downloads).toEqual([]);
});

it('если пользователь закрыл «Поделиться», ничего не делает', async () => {
  share.mockRejectedValue(new DOMException('', 'AbortError'));
  expect(await saveFile(file)).toBe(false);
  expect(downloads).toEqual([]);
});

it('если «Поделиться» сломалось, всё равно отдаёт файл', async () => {
  share.mockRejectedValue(new DOMException('', 'NotAllowedError'));
  await saveFile(file);
  expect(downloads).toEqual(['klient.zip']);
});

it('на компьютере просто скачивает', async () => {
  device.isIOS = false;
  await saveFile(file);
  expect(share).not.toHaveBeenCalled();
  expect(downloads).toEqual(['klient.zip']);
});
