import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider, useNavigate } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { readForm, useForm } from '@/shared/ui/useForm';

const confirm = vi.fn<() => boolean>();
const saved = vi.fn();

function Form({ changed }: { changed?: boolean }) {
  const form = useForm({ valid: false, changed });
  const navigate = useNavigate();
  return (
    <form
      onInput={form.onInput}
      onSubmit={e => {
        saved(readForm(e)('name'));
        form.allowLeave();
        void navigate('/');
      }}
    >
      <input name="name" aria-label="Имя" required />
      <button type="submit">{form.valid ? 'Сохранить' : 'Заполните имя'}</button>
      <Link to="/">Назад</Link>
    </form>
  );
}

/** Открывает форму поверх списка, как это происходит в приложении. */
function openForm(props: { changed?: boolean } = {}) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>Список</h1> },
      { path: '/form', element: <Form {...props} /> },
    ],
    { initialEntries: ['/', '/form'] },
  );
  render(<RouterProvider router={router} />);
  return { user: userEvent.setup(), router };
}

beforeEach(() => {
  confirm.mockReset().mockReturnValue(true);
  saved.mockReset();
  vi.stubGlobal('confirm', confirm);
});

it('нетронутая форма закрывается без вопросов', async () => {
  const { user } = openForm();
  await user.click(screen.getByText('Назад'));
  await screen.findByText('Список');
  expect(confirm).not.toHaveBeenCalled();
});

it('при отказе уйти форма остаётся вместе с введённым', async () => {
  confirm.mockReturnValue(false);
  const { user } = openForm();
  await user.type(screen.getByLabelText('Имя'), 'Анна');
  await user.click(screen.getByText('Назад'));
  expect(confirm).toHaveBeenCalledExactlyOnceWith('Выйти без сохранения?');
  expect(screen.getByLabelText<HTMLInputElement>('Имя').value).toBe('Анна');
});

it('после отказа можно попробовать уйти ещё раз', async () => {
  confirm.mockReturnValueOnce(false);
  const { user } = openForm();
  await user.type(screen.getByLabelText('Имя'), 'Анна');
  await user.click(screen.getByText('Назад'));
  await user.click(screen.getByText('Назад'));
  await screen.findByText('Список');
  expect(confirm).toHaveBeenCalledTimes(2);
});

it('возврат кнопкой или жестом «назад» тоже спрашивает', async () => {
  const { user, router } = openForm();
  await user.type(screen.getByLabelText('Имя'), 'Анна');
  await router.navigate(-1);
  await screen.findByText('Список');
  expect(confirm).toHaveBeenCalledOnce();
});

it('изменения вне полей, например добавленное фото, тоже считаются несохранёнными', async () => {
  const { user } = openForm({ changed: true });
  await user.click(screen.getByText('Назад'));
  await screen.findByText('Список');
  expect(confirm).toHaveBeenCalledOnce();
});

it('после сохранения вопросов нет, а значение приходит без лишних пробелов', async () => {
  const { user } = openForm();
  await user.type(screen.getByLabelText('Имя'), '  Анна ');
  await user.click(screen.getByText('Сохранить'));
  await screen.findByText('Список');
  expect(saved).toHaveBeenCalledWith('Анна');
  expect(confirm).not.toHaveBeenCalled();
});

it('следит, заполнено ли обязательное поле', async () => {
  const { user } = openForm();
  screen.getByText('Заполните имя');
  await user.type(screen.getByLabelText('Имя'), 'А');
  screen.getByText('Сохранить');
  await user.clear(screen.getByLabelText('Имя'));
  screen.getByText('Заполните имя');
});
