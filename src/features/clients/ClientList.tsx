import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { fullName, listClients } from '@/data';
import { TagIcons } from '@/features/tags';
import { VERSION } from '@/shared/lib';
import { Fab, SearchBox, TopBar } from '@/shared/ui';
import { Avatar } from './Avatar';
import { searchClients } from './search';
import './clients.css';

export function ClientList() {
  const [query, setQuery] = useState('');
  const clients = useLiveQuery(listClients);
  if (!clients) return null;

  const found = searchClients(clients, query);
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
