import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

/**
 * Общее поведение форм: заполнено ли обязательное и можно ли уйти без потери введённого.
 * Вопрос задаётся при любом уходе: кнопкой «Назад», через меню и жестом «назад» на iPhone.
 */
export function useForm({ valid: initiallyValid, changed = false }: { valid: boolean; changed?: boolean }) {
  const [valid, setValid] = useState(initiallyValid);
  const [typed, setTyped] = useState(false);
  const leaving = useRef(false);
  const blocker = useBlocker(() => (typed || changed) && !leaving.current);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (confirm('Выйти без сохранения?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  return {
    valid,
    onInput: (e: FormEvent<HTMLFormElement>) => {
      setTyped(true);
      setValid(e.currentTarget.checkValidity());
    },
    /** Вызвать перед уходом с формы, когда данные уже записаны или удалены. */
    allowLeave: () => {
      leaving.current = true;
    },
  };
}

/** Останавливает отправку формы и возвращает функцию, которая читает поля по имени. */
export function readForm(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return (name: string) => String(data.get(name) ?? '').trim();
}
