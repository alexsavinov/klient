import { expect, it } from 'vitest';
import { searchClients } from '@/features/clients/search';
import { aClient } from '../../support/builders';

const anna = aClient({ name: 'Анна', surname: 'Белова', phone: '+380 (50) 123-45-67' });
const maria = aClient({ name: 'Мария', surname: 'Аннина', phone: '067 555 00 11' });
const noPhone = aClient({ name: 'Кабинет 5', surname: '', phone: '' });
const all = [anna, maria, noPhone];

it.each([
  ['пустой запрос показывает всех', '', all],
  ['одни пробелы показывают всех', '   ', all],
  ['часть имени или фамилии, регистр не важен', 'анн', [anna, maria]],
  ['имя вместе с фамилией', 'мария анн', [maria]],
  ['номер без пробелов и скобок', '0501234567', [anna]],
  ['номер, набранный иначе, чем сохранён', '(067) 555-00', [maria]],
  ['цифра в имени', 'кабинет 5', [noPhone]],
  ['имя с цифрой не находит всех, у кого эта цифра в телефоне', 'Мария 5', []],
  ['один плюс не считается номером', '+', []],
  ['ничего не подошло', 'zzz', []],
])('%s', (_case, query, expected) => {
  expect(searchClients(all, query)).toEqual(expected);
});
