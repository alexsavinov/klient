import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { type Client, db, fullName } from '@/data';
import { VERSION } from '@/shared/lib';
import { Fab, SearchBox, TopBar } from '@/shared/ui';
import { Avatar } from './Avatar';
import { TagIcons } from './tags';
import './clients.css';

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/** Ищет по имени, фамилии и цифрам телефона, как бы ни были расставлены пробелы и скобки. */
function search(clients: Client[], query: string) {
  const text = query.trim().toLowerCase();
  const digits = onlyDigits(text);
  return clients.filter(
    c => fullName(c).toLowerCase().includes(text) || (digits !== '' && onlyDigits(c.phone).includes(digits)),
  );
}

export function ClientList() {
  const [query, setQuery] = useState('');
  const clients = useLiveQuery(async () =>
    (await db.clients.toArray()).sort((a, b) => fullName(a).localeCompare(fullName(b), 'ru')),
  );
  if (!clients) return null;

  const found = search(clients, query);
  return (
    <>
      <TopBar title="Список клиентов" />
      <SearchBox value={query} onChange={setQuery} />
      {found.map(c => (
        <Link key={c.id} className="client-row" to={`/client/${c.id}`}>
          <Avatar client={c} />
          <span className="grow">
            <b>{fullName(c)}</b>
            {c.phone && <span className="muted">{c.phone}</span>}
          </span>
          <TagIcons client={c} />
        </Link>
      ))}
      {clients.length > 0 && found.length === 0 && <p className="empty">Никого не нашли</p>}
      <p className="version">Версия {VERSION}</p>
      <Fab label="Добавить клиента" Icon={Plus} to="/edit/new" showLabel={clients.length === 0} />
    </>
  );
}
