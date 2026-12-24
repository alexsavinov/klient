import { useLiveQuery } from 'dexie-react-hooks';
import { MessageCircle, Pencil, Phone, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { type Client, fullName, getClientCard, saveMedia } from '@/data';
import { AddMedia, MediaGrid } from '@/features/media';
import { ProcedureList } from '@/features/procedures';
import { AllergyNote, TagTiles } from '@/features/tags';
import { formatDate, phoneUrl, profileUrl, smsUrl } from '@/shared/lib';
import { Fab, FacebookIcon, InstagramIcon, TopBar } from '@/shared/ui';
import { Avatar } from './Avatar';
import './clients.css';

const STRIP_SIZE = 12;

interface ContactProps {
  label: string;
  kind: 'phone' | 'sms' | 'facebook' | 'instagram';
  /** Пусто, если контакт не заполнен: тогда кнопка серая и не нажимается. */
  href: string;
  children: ReactNode;
}

function Contact({ label, kind, href, children }: ContactProps) {
  if (!href)
    return (
      <span className="round" aria-hidden="true">
        {children}
      </span>
    );
  // Сайты открываются отдельно, а звонок и SMS передаются телефону.
  const site = href.startsWith('https:') && { target: '_blank', rel: 'noreferrer' };
  return (
    <a className={`round ${kind}`} href={href} aria-label={label} {...site}>
      {children}
    </a>
  );
}

const Contacts = ({ client: { phone, facebook, instagram } }: { client: Client }) => (
  <div className="contacts">
    <Contact label="Позвонить" kind="phone" href={phone && phoneUrl(phone)}>
      <Phone size={20} fill="currentColor" />
    </Contact>
    <Contact label="Написать SMS" kind="sms" href={phone && smsUrl(phone)}>
      <MessageCircle size={20} fill="currentColor" />
    </Contact>
    <Contact label="Facebook" kind="facebook" href={facebook && profileUrl('facebook', facebook)}>
      <FacebookIcon />
    </Contact>
    <Contact label="Instagram" kind="instagram" href={instagram && profileUrl('instagram', instagram)}>
      <InstagramIcon />
    </Contact>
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
      <AllergyNote client={client} />
      <h2>{fullName(client)}</h2>
      {client.phone && <p className="muted">{client.phone}</p>}
      {client.birth && <p className="muted">Дата рождения: {formatDate(client.birth)}</p>}
      <Contacts client={client} />
    </div>
  </div>
);

export function ClientCard() {
  const { id = '' } = useParams();
  const card = useLiveQuery(() => getClientCard(id), [id]);
  if (card === undefined) return null;
  if (card === null) return <Navigate to="/" replace />;
  const { client, procedures, media } = card;
  return (
    <div className="client-card">
      <TopBar title="Карта клиента" back="/" />
      <Profile client={client} />
      <TagTiles client={client} />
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
    </div>
  );
}
