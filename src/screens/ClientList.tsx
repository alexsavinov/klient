import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, fullName } from '../db';
import { TagIcons } from '../tags';
import { Avatar, Fab, SearchBox, TopBar } from '../ui';
import { VERSION } from '../update';

export function ClientList() {
  const [query, setQuery] = useState('');
  const clients = useLiveQuery(async () => (await db.clients.toArray()).sort((a, b) => fullName(a).localeCompare(fullName(b), 'ru')));
  if (!clients) return null;

  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const found = clients.filter(c => fullName(c).toLowerCase().includes(q) || (digits && c.phone.replace(/\D/g, '').includes(digits)));
  return (
    <>
      <TopBar title="Список клиентов" />
      <SearchBox value={query} onChange={setQuery} />
      {found.map(c => (
        <Link key={c.id} className="client-row" to={`/client/${c.id}`}>
          <Avatar client={c} />
          <span className="grow"><b>{fullName(c)}</b>{c.phone && <span className="muted">{c.phone}</span>}</span>
          <TagIcons client={c} />
        </Link>
      ))}
      {clients.length > 0 && found.length === 0 && <p className="empty">Никого не нашли</p>}
      <p className="version">Версия {VERSION}</p>
      <Fab label="Добавить клиента" Icon={Plus} to="/edit/new" showLabel={clients.length === 0} />
    </>
  );
}
