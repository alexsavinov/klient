import { Paperclip, Pencil, Phone, Plus } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, fullName } from '../db';
import { saveMedia } from '../media';
import { TagCards } from '../tags';
import { AddMedia, Avatar, Fab, FacebookIcon, InstagramIcon, MediaGrid, TopBar } from '../ui';
import { formatDate, profileUrl } from '../utils';

export function ClientCard() {
  const { id = '' } = useParams();
  const data = useLiveQuery(async () => {
    const [client, procedures, media] = await Promise.all([
      db.clients.get(id),
      db.procedures.where('clientId').equals(id).toArray(),
      db.media.where('clientId').equals(id).toArray(),
    ]);
    procedures.sort((a, b) => b.date.localeCompare(a.date));
    media.sort((a, b) => b.created - a.created);
    return { client, procedures, media };
  }, [id]);
  if (!data) return null;
  const { client, procedures, media } = data;
  if (!client) return <Navigate to="/" replace />;

  const attached = (procedureId: string) => media.filter(m => m.procedureId === procedureId).length;
  return (
    <>
      <TopBar title="Карта клиента" back="/" />
      <div className="profile">
        <div className="avatar-box">
          <Avatar client={client} large />
          <Link className="round edit" to={`/edit/${id}`} aria-label="Изменить"><Pencil size={18} /></Link>
        </div>
        <div className="grow">
          <h2>{fullName(client)}</h2>
          {client.phone && <p className="muted">{client.phone}</p>}
          {client.birth && <p className="muted">Дата рождения: {formatDate(client.birth)}</p>}
          <div className="contacts">
            {client.phone && <a className="round on" href={`tel:${client.phone.replace(/[^\d+]/g, '')}`} aria-label="Позвонить"><Phone size={20} fill="currentColor" /></a>}
            {client.facebook && <a className="round on" href={profileUrl('facebook', client.facebook)} target="_blank" rel="noreferrer" aria-label="Facebook"><FacebookIcon /></a>}
            {client.instagram && <a className="round on" href={profileUrl('instagram', client.instagram)} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>}
          </div>
        </div>
      </div>
      <TagCards client={client} />
      {client.notes && <div className="card"><span className="muted">Заметки</span><p>{client.notes}</p></div>}

      <div className="section"><h2>Фото и видео</h2>{media.length > 0 && <Link className="link" to={`/gallery/${id}`}>Все ({media.length})</Link>}</div>
      <MediaGrid items={media.slice(0, 12)} strip />
      <AddMedia onAdd={item => saveMedia([item], id)} />

      <div className="section"><h2>Процедуры</h2></div>
      {procedures.map(p => (
        <Link key={p.id} className="card" to={`/proc/${id}/${p.id}`}>
          <span className="row muted"><span>{formatDate(p.date)}</span>
            {attached(p.id) > 0 && <span className="clip" aria-label={`Вложений: ${attached(p.id)}`}><Paperclip size={15} />{attached(p.id)}</span>}</span>
          <b>{p.title}</b>
          {p.details && <p>{p.details}</p>}
        </Link>
      ))}
      <Fab label="Добавить процедуру" Icon={Plus} to={`/proc/${id}/new`} showLabel={procedures.length === 0} />
    </>
  );
}
