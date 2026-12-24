import { Feather, type LucideIcon, ShieldAlert, Star, Wallet } from 'lucide-react';
import type { Client, Tag, TagKey } from '@/data';

const TAGS: { key: TagKey; label: string; hint: string; Icon: LucideIcon }[] = [
  { key: 'allergy', label: 'Аллергия', hint: 'На что аллергия, противопоказания', Icon: ShieldAlert },
  { key: 'debt', label: 'Долг по оплате', hint: 'Сумма и за что', Icon: Wallet },
  { key: 'delicate', label: 'Деликатный подход', hint: 'Что учесть в общении', Icon: Feather },
  { key: 'special', label: 'Особые заметки', hint: 'Что важно помнить', Icon: Star },
];
const active = (client: Client) => TAGS.filter(tag => client.tags[tag.key].on);

/** Значки включённых меток для строки списка. */
export const TagIcons = ({ client }: { client: Client }) => (
  <span className="tag-icons">
    {active(client).map(({ key, label, Icon }) => (
      <span key={key} className={`tag-icon ${key}`} role="img" aria-label={label} title={label}>
        <Icon size={16} />
      </span>
    ))}
  </span>
);

/** Включённые метки с текстом для карты клиента. */
export const TagCards = ({ client }: { client: Client }) =>
  active(client).map(({ key, label, Icon }) => (
    <div key={key} className={`card tag-card ${key}`}>
      <span className={`tag-icon ${key}`}>
        <Icon size={16} />
      </span>
      <div>
        <b>{label}</b>
        {client.tags[key].text && <p>{client.tags[key].text}</p>}
      </div>
    </div>
  ));

type TagsEditorProps = { tags: Client['tags']; onChange: (key: TagKey, change: Partial<Tag>) => void };

export const TagsEditor = ({ tags, onChange }: TagsEditorProps) =>
  TAGS.map(({ key, label, hint, Icon }) => (
    <div key={key} className="card">
      <label className="switch">
        <span className={`tag-icon ${key}`}>
          <Icon size={16} />
        </span>
        <span className="grow">{label}</span>
        <input
          type="checkbox"
          role="switch"
          aria-checked={tags[key].on}
          checked={tags[key].on}
          onChange={e => onChange(key, { on: e.target.checked })}
        />
      </label>
      {tags[key].on && (
        <textarea
          aria-label={hint}
          placeholder={hint}
          value={tags[key].text}
          onChange={e => onChange(key, { text: e.target.value })}
        />
      )}
    </div>
  ));
