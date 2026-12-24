import { Feather, ShieldAlert, Star, Wallet, type LucideIcon } from 'lucide-react';
import type { Client, TagKey } from './db';

export const TAGS: { key: TagKey; label: string; hint: string; Icon: LucideIcon }[] = [
  { key: 'allergy', label: 'Аллергия', hint: 'На что аллергия, противопоказания', Icon: ShieldAlert },
  { key: 'debt', label: 'Долг по оплате', hint: 'Сумма и за что', Icon: Wallet },
  { key: 'delicate', label: 'Деликатный подход', hint: 'Что учесть в общении', Icon: Feather },
  { key: 'special', label: 'Особые заметки', hint: 'Что важно помнить', Icon: Star },
];

export const TagIcons = ({ client }: { client: Client }) => (
  <span className="tag-icons">
    {TAGS.filter(t => client.tags[t.key].on).map(({ key, label, Icon }) => (
      <span key={key} className={`tag-icon ${key}`} role="img" aria-label={label} title={label}><Icon size={16} /></span>
    ))}
  </span>
);

export const TagCards = ({ client }: { client: Client }) => TAGS.filter(t => client.tags[t.key].on).map(({ key, label, Icon }) => (
  <div key={key} className={`card tag-card ${key}`}>
    <span className={`tag-icon ${key}`}><Icon size={16} /></span>
    <div><b>{label}</b>{client.tags[key].text && <p>{client.tags[key].text}</p>}</div>
  </div>
));
