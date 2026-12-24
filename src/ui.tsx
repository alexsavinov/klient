import { useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Play, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import type { Client, Media } from './db';
import { isVideo, prepareMedia, type NewMedia } from './media';
import { attempt, formatTime } from './utils';

export const Header = ({ to, back, children }: { to: string; back: string; children?: ReactNode }) => (
  <header><Link className="link" to={to}>‹ {back}</Link>{children}</header>
);
export const Field = ({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label>{label}<input autoComplete="off" {...input} /></label>
);
export const Area = ({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) => (
  <label>{label}<textarea name={name} defaultValue={defaultValue} /></label>
);

export function Avatar({ client, large }: { client: Pick<Client, 'name' | 'avatar'>; large?: boolean }) {
  const className = large ? 'avatar large' : 'avatar';
  if (client.avatar) return <img className={className} src={client.avatar} alt="" />;
  const initials = client.name.split(/\s+/).slice(0, 2).map(w => [...w][0] ?? '').join('').toUpperCase();
  return <span className={className} aria-hidden="true">{initials}</span>;
}

export function PickFiles({ label, accept, multiple, busy, onPick }: {
  label: string; accept: string; multiple?: boolean; busy?: boolean; onPick: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={e => {
        const files = [...(e.target.files ?? [])];
        e.target.value = '';
        if (files.length) onPick(files);
      }} />
      <button type="button" className="btn alt" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Подождите…' : label}</button>
    </>
  );
}

/** Обрабатывает файлы по одному: ошибка в одном не мешает добавить остальные. */
export function AddMedia({ onAdd, onBusy }: { onAdd: (item: NewMedia) => unknown; onBusy?: (busy: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const change = (value: boolean) => { setBusy(value); onBusy?.(value); };
  return <PickFiles label="Добавить фото или видео" accept="image/*,video/*" multiple busy={busy} onPick={async files => {
    change(true);
    for (const file of files) await attempt(async () => onAdd(await prepareMedia(file)));
    change(false);
  }} />;
}

type Thumb = Pick<Media, 'id' | 'type' | 'thumb' | 'created'>;
const ThumbImage = ({ item }: { item: Thumb }) => (
  <>
    {item.thumb
      ? <img src={item.thumb} alt={`${isVideo(item) ? 'Видео' : 'Фото'} от ${formatTime(item.created)}`} />
      : <span className="no-thumb">Видео</span>}
    {isVideo(item) && <span className="play"><Play size={18} fill="currentColor" /></span>}
  </>
);
export function MediaGrid({ items, strip, onRemove }: { items: Thumb[]; strip?: boolean; onRemove?: (id: string) => void }) {
  const { pathname } = useLocation();
  return (
    <div className={strip ? 'media strip' : 'media'}>
      {items.map(item => onRemove
        ? <div key={item.id} className="thumb"><ThumbImage item={item} />
            <button type="button" className="remove" aria-label="Убрать" onClick={() => onRemove(item.id)}><X size={16} /></button></div>
        : <Link key={item.id} className="thumb" to={`/media/${item.id}`} state={{ from: pathname }}><ThumbImage item={item} /></Link>)}
    </div>
  );
}
