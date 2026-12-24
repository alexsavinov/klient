import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { TagIcons } from '../tags';
import { Avatar } from '../ui';
import { VERSION } from '../update';

export function ClientList() {
  const [query, setQuery] = useState('');
  const clients = useLiveQuery(async () => (await db.clients.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'ru')));
  if (!clients) return null;

  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const found = clients.filter(c => c.name.toLowerCase().includes(q) || (digits && c.phone.replace(/\D/g, '').includes(digits)));
  return (
    <>
      <header><h1>Клиенты</h1><Link className="link" to="/settings">Копия</Link></header>
      {clients.length > 0 && <input type="search" placeholder="Имя или телефон" aria-label="Поиск" value={query} onChange={e => setQuery(e.target.value)} />}
      <Link className="btn" to="/edit/new">Добавить клиента</Link>
      <div className="list">
        {found.map(c => (
          <Link key={c.id} className="card client-row" to={`/client/${c.id}`}>
            <Avatar client={c} />
            <span className="grow"><b>{c.name}</b>{c.phone && <span className="muted">{c.phone}</span>}</span>
            <TagIcons client={c} />
          </Link>
        ))}
        {found.length === 0 && <p className="empty">{clients.length ? 'Никого не нашли' : 'Пока нет ни одного клиента'}</p>}
      </div>
      <p className="version">Версия {VERSION}</p>
    </>
  );
}
