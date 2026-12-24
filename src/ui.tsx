import { useEffect, useRef, useState, type InputHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { ChevronLeft, Menu, Play, Search, X, type LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { fullName, type Client, type Media } from './db';
import { isVideo, prepareMedia, type NewMedia } from './media';
import { useUpdateReady, VERSION } from './update';
import { attempt, formatTime } from './utils';

// Пока в форме есть несохранённое, «Назад» и пункты меню сначала спрашивают.
let unsaved = false;
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    unsaved = dirty;
    return () => { unsaved = false; };
  }, [dirty]);
}
const askBeforeLeaving = (e: MouseEvent) => {
  if (unsaved && !confirm('Выйти без сохранения?')) e.preventDefault();
};

const MENU = [
  { to: '/', label: 'Главная страница' },
  { to: '/backup', label: 'Резервная копия' },
  { to: '/about', label: 'О нас' },
];

/** Шапка экрана: назад, заголовок по центру, меню. */
export function TopBar({ title, back, replace }: { title: string; back?: string; replace?: boolean }) {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  // Фокус на самом меню, иначе Safari сразу обводит рамкой крестик.
  const open = () => { menu.current?.showModal(); menu.current?.focus(); };
  const updateReady = useUpdateReady();
  const { pathname } = useLocation();
  return (
    <>
      <header className="topbar">
        {back ? <Link className="icon-btn" to={back} replace={replace} aria-label="Назад" onClick={askBeforeLeaving}><ChevronLeft size={28} /></Link> : <span className="icon-btn" />}
        <h1>{title}</h1>
        <button type="button" className="icon-btn accent" aria-label="Меню" onClick={open}><Menu size={30} strokeWidth={2.6} /></button>
      </header>
      <dialog ref={menu} tabIndex={-1} className="menu" aria-label="Меню" onClick={e => { if (e.target === menu.current) close(); }}>
        <div className="topbar">
          <span className="icon-btn" /><h2>Меню</h2>
          <button type="button" className="icon-btn accent" aria-label="Закрыть меню" onClick={close}><X size={30} strokeWidth={2.6} /></button>
        </div>
        <nav>
          {MENU.map(item => (
            <Link key={item.to} to={item.to} onClick={e => { askBeforeLeaving(e); if (!e.isDefaultPrevented()) close(); }}>{item.label}</Link>
          ))}
        </nav>
        <p className="version">Версия {VERSION}</p>
      </dialog>
      {updateReady && pathname !== '/' && <div className="card warn" role="status">Новая версия готова. Включится, когда вернётесь к списку клиентов.</div>}
    </>
  );
}

/** Главное действие экрана: круглая кнопка внизу по центру. Без to это кнопка отправки формы. */
export function Fab({ label, Icon, to, showLabel, pale, disabled }: {
  label: string; Icon: LucideIcon; to?: string; showLabel?: boolean; pale?: boolean; disabled?: boolean;
}) {
  const icon = <Icon size={34} strokeWidth={3} />;
  const className = pale ? 'fab-btn pale' : 'fab-btn';
  return (
    <div className="fab">
      {showLabel && <span aria-hidden="true">{label}</span>}
      {to
        ? <Link className={className} to={to} aria-label={label}>{icon}</Link>
        : <button className={className} aria-label={label} disabled={disabled}>{icon}</button>}
    </div>
  );
}

export const SearchBox = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <div className="search">
    <label><input type="search" placeholder="Аа…" aria-label="Поиск по имени или номеру телефона" value={value} onChange={e => onChange(e.target.value)} /><Search size={26} /></label>
    <p>поиск по имени или номеру телефона</p>
  </div>
);

export const Field = ({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="field">{label}<input autoComplete="off" {...input} /></label>
);
/** Поле со значком слева. Подпись видна внутри поля, а у даты, где это невозможно, над ним. */
export const IconField = ({ label, icon, type = 'text', ...input }: { label: string; icon: ReactNode } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="icon-field"><span className="round">{icon}</span>
    <span className="grow">{type === 'date' && <small>{label}</small>}<input type={type} placeholder={label} aria-label={label} autoComplete="off" {...input} /></span></label>
);
export const Area = ({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) => (
  <label className="field">{label}<textarea name={name} defaultValue={defaultValue} /></label>
);

export const FacebookIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 9V7.2c0-.9.4-1.4 1.5-1.4H17V2.6c-.5-.1-1.3-.1-2.2-.1-2.7 0-4.3 1.5-4.3 4.2V9H7.8v3.4h2.7v9.1H14v-9.1h2.6l.5-3.4z" /></svg>
);
export const InstagramIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>
);

export function Avatar({ client, large }: { client: Pick<Client, 'name' | 'surname' | 'avatar'>; large?: boolean }) {
  const className = large ? 'avatar large' : 'avatar';
  if (client.avatar) return <img className={className} src={client.avatar} alt="" />;
  const initials = fullName(client).split(/\s+/).slice(0, 2).map(w => [...w][0] ?? '').join('').toUpperCase();
  return <span className={className} aria-hidden="true">{initials || <svg width="60%" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.5" r="4.7" /><path d="M2.5 21.5a9.5 8 0 0 1 19 0z" /></svg>}</span>;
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
