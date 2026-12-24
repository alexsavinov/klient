import { describe, expect, it } from 'vitest';
import { fullName, toClient } from '@/data';
import { aClient, PIXEL, tags } from '../../support/builders';

describe('fullName', () => {
  it('соединяет имя и фамилию', () => {
    expect(fullName({ name: 'Анна', surname: 'Тестова' })).toBe('Анна Тестова');
  });
  it('без фамилии не оставляет лишний пробел', () => {
    expect(fullName({ name: 'Анна', surname: '' })).toBe('Анна');
  });
});

describe('toClient', () => {
  it('не меняет запись текущей версии', () => {
    const client = aClient({ avatar: PIXEL, instagram: 'anna', tags: tags({ allergy: 'Мёд', debt: '' }) });
    expect(toClient({ ...client })).toEqual(client);
  });

  it('из пустой записи делает клиента со всеми полями и выключенными метками', () => {
    const client = toClient({});
    expect(Object.keys(client).sort()).toEqual(Object.keys(aClient()).sort());
    expect(client.name).toBe('');
    expect(Object.values(client.tags).some(tag => tag.on)).toBe(false);
  });

  it('аллергию из первой версии превращает во включённую метку', () => {
    expect(toClient({ medical: 'Лидокаин' }).tags.allergy).toEqual({ on: true, text: 'Лидокаин' });
  });

  it('пустое поле аллергии из первой версии метку не включает', () => {
    expect(toClient({ medical: '' }).tags.allergy).toEqual({ on: false, text: '' });
  });

  it('выключенную метку не включает, даже если в ней есть текст', () => {
    const row = { medical: 'Старое', tags: { allergy: { on: false, text: 'Мёд' } } };
    expect(toClient(row).tags.allergy).toEqual({ on: false, text: 'Мёд' });
  });

  it('имя и фамилию из одного поля не пытается разделить', () => {
    expect(toClient({ name: 'Анна Мария Тестова' })).toMatchObject({ name: 'Анна Мария Тестова', surname: '' });
  });

  it('числа и пропуски приводит к строкам', () => {
    expect(toClient({ phone: 380501234567, notes: null })).toMatchObject({ phone: '380501234567', notes: '' });
  });

  it('вместо фото принимает только встроенную картинку', () => {
    expect(toClient({ avatar: 'https://example.com/track.png' }).avatar).toBe('');
    expect(toClient({ avatar: PIXEL }).avatar).toBe(PIXEL);
  });
});
