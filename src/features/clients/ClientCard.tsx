import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Phone, Plus } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import { type Client, db, fullName, saveMedia } from '@/data';
import { AddMedia, MediaGrid } from '@/features/media';
import { ProcedureList } from '@/features/procedures';
import { formatDate, phoneUrl, profileUrl } from '@/shared/lib';
import { Fab, FacebookIcon, InstagramIcon, TopBar } from '@/shared/ui';
import { Avatar } from './Avatar';
import { TagCards } from './tags';
import './clients.css';

const STRIP_SIZE = 12;

const Contacts = ({ client }: { client: Client }) => (
  <div className="contacts">
    {client.phone && (
      <a className="round on" href={phoneUrl(client.phone)} aria-label="Позвонить">
        <Phone size={20} fill="currentColor" />
      </a>
    )}
    {client.facebook && (
      <a
        className="round on"
        href={profileUrl('facebook', client.facebook)}
        target="_blank"
        rel="noreferrer"
        aria-label="Facebook"
      >
        <FacebookIcon />
      </a>
    )}
    {client.instagram && (
      <a
        className="round on"
        href={profileUrl('instagram', client.instagram)}
        target="_blank"
        rel="noreferrer"
        aria-label="Instagram"
      >
        <InstagramIcon />
      </a>
    )}
  </div>
);

const Profile = ({ client }: { client: Client }) => (
  <div className="profile">
    <div className="avatar-box">
      <Avatar client={client} large />
      <Link className="round edit" to={`/edit/${client.id}`} aria-label="Изменить">
        <Pencil size={18} />
      </Link>
    </div>
    <div className="grow">
      <h2>{fullName(client)}</h2>
      {client.phone && <p className="muted">{client.phone}</p>}
      {client.birth && <p className="muted">Дата рождения: {formatDate(client.birth)}</p>}
      <Contacts client={client} />
    </div>
  </div>
);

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
  return (
    <>
      <TopBar title="Карта клиента" back="/" />
      <Profile client={client} />
      <TagCards client={client} />
      {client.notes && (
        <div className="card">
          <span className="muted">Заметки</span>
          <p>{client.notes}</p>
        </div>
      )}

      <div className="section">
        <h2>Фото и видео</h2>
        {media.length > 0 && (
          <Link className="link" to={`/gallery/${id}`}>
            Все ({media.length})
          </Link>
        )}
      </div>
      <MediaGrid items={media.slice(0, STRIP_SIZE)} strip />
      <AddMedia onAdd={item => saveMedia([item], id)} />

      <div className="section">
        <h2>Процедуры</h2>
      </div>
      <ProcedureList procedures={procedures} media={media} />
      <Fab label="Добавить процедуру" Icon={Plus} to={`/proc/${id}/new`} showLabel={procedures.length === 0} />
    </>
  );
}
