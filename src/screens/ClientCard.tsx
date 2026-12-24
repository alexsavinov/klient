import { useRef } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { shrink } from '../photo';
import { Header } from '../ui';
import { attempt, formatDate, formatTime } from '../utils';

export function ClientCard() {
  const { id = '' } = useParams();
  const fileInput = useRef<HTMLInputElement>(null);
  const data = useLiveQuery(async () => {
    const [client, procedures, photos] = await Promise.all([
      db.clients.get(id),
      db.procedures.where('clientId').equals(id).toArray(),
      db.photos.where('clientId').equals(id).toArray(),
    ]);
    procedures.sort((a, b) => b.date.localeCompare(a.date));
    photos.sort((a, b) => b.created - a.created);
    return { client, procedures, photos };
  }, [id]);
  if (!data) return null;
  const { client, procedures, photos } = data;
  if (!client) return <Navigate to="/" replace />;

  const addPhotos = async (files: File[]) => {
    for (const file of files) await db.photos.add({ id: crypto.randomUUID(), clientId: id, created: Date.now(), data: await shrink(file) });
  };
  return (
    <>
      <Header to="/" back="Клиенты"><Link className="link" to={`/edit/${id}`}>Изменить</Link></Header>
      <h1>{client.name}</h1>
      {client.phone && <p className="muted"><a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}>{client.phone}</a></p>}
      {client.birth && <p className="muted">Дата рождения: {formatDate(client.birth)}</p>}
      {client.medical && <div className="card warn"><b>Аллергии и противопоказания</b><p>{client.medical}</p></div>}
      {client.notes && <div className="card"><span className="muted">Заметки</span><p>{client.notes}</p></div>}

      <h2>Процедуры</h2>
      {procedures.map(p => (
        <Link key={p.id} className="card" to={`/proc/${id}/${p.id}`}>
          <span className="muted">{formatDate(p.date)}</span><br /><b>{p.title}</b>
          {p.details && <p>{p.details}</p>}
          {p.care && <p className="muted">Уход: {p.care}</p>}
        </Link>
      ))}
      <Link className="btn alt" to={`/proc/${id}/new`}>Добавить процедуру</Link>

      <h2>Фото</h2>
      <div className="photos">
        {photos.map(p => <Link key={p.id} to={`/photo/${p.id}`}><img src={p.data} alt={`Фото от ${formatTime(p.created)}`} /></Link>)}
      </div>
      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={e => {
        const files = [...(e.target.files ?? [])];
        e.target.value = '';
        void attempt(() => addPhotos(files));
      }} />
      <button className="btn alt" onClick={() => fileInput.current?.click()}>Добавить фото</button>
    </>
  );
}
