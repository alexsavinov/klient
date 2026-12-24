import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NewMedia } from '@/data';
import { AddMedia } from '@/features/media/AddMedia';
import { prepareMedia } from '@/features/media/prepareMedia';
import { PickFiles } from '@/shared/ui';
import { aNewMedia } from '../support/builders';

vi.mock('@/features/media/prepareMedia');

const photo = (name: string) => new File(['x'], name, { type: 'image/png' });

function fileInput(container: HTMLElement) {
  const input = container.querySelector<HTMLInputElement>('input[type=file]');
  if (!input) throw new Error('Нет поля выбора файла');
  return input;
}

describe('PickFiles', () => {
  it('один и тот же файл можно выбрать два раза подряд', async () => {
    const onPick = vi.fn();
    const { container } = render(<PickFiles label="Фото" accept="image/*" onPick={onPick} />);
    const same = photo('a.png');
    await userEvent.upload(fileInput(container), same);
    await userEvent.upload(fileInput(container), same);
    expect(onPick.mock.calls).toEqual([[[same]], [[same]]]);
  });

  it('пока идёт обработка, кнопка не нажимается', () => {
    render(<PickFiles label="Фото" accept="image/*" busy onPick={() => {}} />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Подождите…' }).disabled).toBe(true);
  });
});

describe('AddMedia', () => {
  beforeEach(() => {
    vi.stubGlobal('alert', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('испорченный файл не мешает добавить остальные', async () => {
    vi.mocked(prepareMedia).mockImplementation(async file => {
      if (file.name === 'broken.png') throw new Error('не удалось открыть фото');
      return aNewMedia('', { id: file.name });
    });
    const added: string[] = [];
    const { container } = render(<AddMedia onAdd={(item: NewMedia) => added.push(item.media.id)} />);

    await userEvent.upload(fileInput(container), [photo('1.png'), photo('broken.png'), photo('2.png')]);

    await waitFor(() => expect(added).toEqual(['1.png', '2.png']));
    expect(alert).toHaveBeenCalledExactlyOnceWith('Ошибка: не удалось открыть фото');
  });

  it('сообщает, когда занят и когда закончил, даже если файл не открылся', async () => {
    vi.mocked(prepareMedia).mockRejectedValue(new Error('нет'));
    const onBusy = vi.fn();
    const { container } = render(<AddMedia onAdd={() => {}} onBusy={onBusy} />);
    await userEvent.upload(fileInput(container), photo('1.png'));
    await waitFor(() => expect(onBusy.mock.calls).toEqual([[true], [false]]));
    screen.getByRole('button', { name: 'Добавить фото или видео' });
  });
});
