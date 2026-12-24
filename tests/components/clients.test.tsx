import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from '@/features/clients/Avatar';
import { TagIcons } from '@/features/tags';
import { aClient, PIXEL, tags } from '../support/builders';

describe('Avatar', () => {
  it('без фото рисует силуэт', () => {
    const { container } = render(<Avatar client={aClient()} />);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('если фото есть, показывает его', () => {
    const { container } = render(<Avatar client={aClient({ avatar: PIXEL })} />);
    expect(container.querySelector('img')?.src).toBe(PIXEL);
  });
});

it('в списке видны значки только включённых меток', () => {
  render(<TagIcons client={aClient({ tags: tags({ allergy: 'Мёд', debt: '' }) })} />);
  expect(screen.getAllByRole('img').map(icon => icon.getAttribute('aria-label'))).toEqual([
    'Долг по оплате',
    'Аллергия',
  ]);
});
