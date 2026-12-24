import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import type { Client } from '@/data';
import { Avatar } from '@/features/clients/Avatar';
import { TagCards, TagIcons, TagsEditor } from '@/features/clients/tags';
import { aClient, PIXEL, tags } from '../support/builders';

describe('Avatar', () => {
  it.each([
    ['анна', 'тестова', 'АТ'],
    ['Анна', '', 'А'],
    // У старых клиентов имя и фамилия в одном поле.
    ['Анна Мария Тестова', '', 'АМ'],
    ['🌸 Анна', '', '🌸А'],
  ])('без фото показывает инициалы: %s %s → %s', (name, surname, initials) => {
    const { container } = render(<Avatar client={aClient({ name, surname })} />);
    expect(container.textContent).toBe(initials);
  });

  it('у нового клиента без имени рисует силуэт', () => {
    const { container } = render(<Avatar client={aClient({ name: '', surname: '' })} />);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('если фото есть, показывает его', () => {
    const { container } = render(<Avatar client={aClient({ avatar: PIXEL })} />);
    expect(container.querySelector('img')?.src).toBe(PIXEL);
  });
});

function Editor({ initial }: { initial: Client['tags'] }) {
  const [value, setValue] = useState(initial);
  return (
    <TagsEditor tags={value} onChange={(key, change) => setValue(v => ({ ...v, [key]: { ...v[key], ...change } }))} />
  );
}

describe('метки', () => {
  const client = aClient({ tags: tags({ allergy: 'Мёд', debt: '' }) });

  it('в списке видны значки только включённых меток', () => {
    render(<TagIcons client={client} />);
    expect(screen.getAllByRole('img').map(icon => icon.getAttribute('aria-label'))).toEqual([
      'Аллергия',
      'Долг по оплате',
    ]);
  });

  it('в карте аллергия стоит первой и с текстом', () => {
    const { container } = render(<TagCards client={client} />);
    expect([...container.children].map(card => card.textContent)).toEqual(['АллергияМёд', 'Долг по оплате']);
  });

  it('текст метки виден, только пока она включена, и не теряется при выключении', async () => {
    const user = userEvent.setup();
    render(<Editor initial={tags({})} />);
    const allergy = screen.getByRole('switch', { name: 'Аллергия' });
    expect(screen.queryByRole('textbox')).toBeNull();

    await user.click(allergy);
    await user.type(screen.getByRole('textbox', { name: /На что аллергия/ }), 'Лидокаин');
    await user.click(allergy);
    expect(screen.queryByRole('textbox')).toBeNull();

    await user.click(allergy);
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('Лидокаин');
  });
});
