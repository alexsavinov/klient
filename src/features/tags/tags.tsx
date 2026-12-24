import { Feather, type LucideIcon, Plus, ShieldAlert, Star, Wallet } from 'lucide-react';
import { useState } from 'react';
import { type Client, saveTag, type Tag, type TagKey } from '@/data';
import { attempt } from '@/shared/lib';
import { Popup } from '@/shared/ui';
import './tags.css';

interface TagInfo {
  key: TagKey;
  label: string;
  hint: string;
  Icon: LucideIcon;
}
const ALLERGY: TagInfo = {
  key: 'allergy',
  label: 'Аллергия',
  hint: 'На что аллергия и что противопоказано. Текст всегда виден в карте над именем.',
  Icon: ShieldAlert,
};
const TAGS: TagInfo[] = [
  {
    key: 'debt',
    label: 'Долг по оплате',
    hint: 'Сколько клиент должен и за что. В списке появится зелёный значок.',
    Icon: Wallet,
  },
  {
    key: 'delicate',
    label: 'Деликатный подход',
    hint: 'Что учесть в общении, чтобы визит прошёл спокойно для вас обоих.',
    Icon: Feather,
  },
  ALLERGY,
  {
    key: 'special',
    label: 'Особые заметки',
    hint: 'Всё, что важно помнить об этом клиенте. В списке появится жёлтый значок.',
    Icon: Star,
  },
];

const TagIcon = ({ tag: { key, Icon }, size }: { tag: TagInfo; size: number }) => (
  <span className={`tag-icon ${key}`}>
    <Icon size={size} />
  </span>
);

/** Значки включённых меток для строки списка. */
export const TagIcons = ({ client }: { client: Client }) => (
  <span className="tag-icons">
    {TAGS.filter(tag => client.tags[tag.key].on).map(tag => (
      <span key={tag.key} role="img" aria-label={tag.label} title={tag.label}>
        <TagIcon tag={tag} size={16} />
      </span>
    ))}
  </span>
);

/** Аллергия над именем: её нельзя пропустить, поэтому текст виден целиком. */
export function AllergyNote({ client }: { client: Client }) {
  const [open, setOpen] = useState(false);
  const { on, text } = client.tags.allergy;
  return (
    <>
      {on && (
        <button type="button" className="allergy-note" onClick={() => setOpen(true)}>
          <TagIcon tag={ALLERGY} size={16} />
          <span>{text || ALLERGY.label}</span>
        </button>
      )}
      {open && <TagPopup client={client} tag={ALLERGY} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Все метки плитками: включённые цветные, остальные с плюсом. Нажатие открывает метку. */
export function TagTiles({ client }: { client: Client }) {
  const [open, setOpen] = useState<TagInfo>();
  return (
    <div className="tag-tiles">
      {TAGS.map(tag => {
        const { on } = client.tags[tag.key];
        return (
          <button key={tag.key} type="button" aria-pressed={on} onClick={() => setOpen(tag)}>
            {on ? (
              <TagIcon tag={tag} size={22} />
            ) : (
              <span className="tag-icon">
                <Plus size={24} strokeWidth={3} />
              </span>
            )}
            {tag.label}
          </button>
        );
      })}
      {open && <TagPopup client={client} tag={open} onClose={() => setOpen(undefined)} />}
    </div>
  );
}

/** Текст сохраняется сразу при вводе, поэтому не пропадёт, как бы окно ни закрыли. */
function TagPopup({ client, tag, onClose }: { client: Client; tag: TagInfo; onClose: () => void }) {
  const [initial] = useState(client.tags[tag.key]);
  const [text, setText] = useState(initial.text);
  const save = (next: Tag) => attempt(() => saveTag(client.id, tag.key, next));

  const type = (value: string) => {
    setText(value);
    void save({ on: initial.on || value.trim() !== '', text: value });
  };
  const finish = () => {
    void save({ on: true, text: text.trim() });
    onClose();
  };
  const remove = () => {
    if (text.trim() && !confirm('Удалить метку вместе с текстом?')) return;
    void save({ on: false, text: '' });
    onClose();
  };
  return (
    <Popup title={tag.label} icon={<TagIcon tag={tag} size={16} />} onClose={onClose}>
      <p className="muted">{tag.hint}</p>
      <textarea aria-label={tag.label} placeholder="Аа…" value={text} onChange={e => type(e.target.value)} />
      <button type="button" className="btn" onClick={finish}>
        Готово
      </button>
      {initial.on && (
        <button type="button" className="btn danger" onClick={remove}>
          Удалить метку
        </button>
      )}
    </Popup>
  );
}
