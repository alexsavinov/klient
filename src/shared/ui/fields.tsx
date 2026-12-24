import { Search } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import './fields.css';

type InputProps = { label: string } & InputHTMLAttributes<HTMLInputElement>;

/** Подпись внутри пустого поля вместо подписи над ним. */
const inside = (label: string) => ({ placeholder: label, 'aria-label': label });

export const TitleField = ({ label, ...input }: InputProps) => (
  <input className="inside" autoComplete="off" {...inside(label)} {...input} />
);

type NoteProps = { label: string; name: string; defaultValue?: string; kind?: 'important' | 'tall' };

export const Note = ({ label, name, defaultValue, kind = 'tall' }: NoteProps) => (
  <textarea className={`inside ${kind}`} name={name} defaultValue={defaultValue} {...inside(label)} />
);

export const Field = ({ label, ...input }: InputProps) => (
  <label className="field">
    {label}
    <input autoComplete="off" {...input} />
  </label>
);

/** Поле со значком слева. Подпись видна внутри поля, а у даты, где это невозможно, над ним. */
export const IconField = ({ label, icon, type = 'text', ...input }: InputProps & { icon: ReactNode }) => (
  <label className="icon-field">
    <span className="round">{icon}</span>
    <span className="grow">
      {type === 'date' && <small>{label}</small>}
      <input type={type} placeholder={label} aria-label={label} autoComplete="off" {...input} />
    </span>
  </label>
);

export const Area = ({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) => (
  <label className="field">
    {label}
    <textarea name={name} defaultValue={defaultValue} />
  </label>
);

export const SearchBox = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <div className="search">
    <label>
      <input
        type="search"
        placeholder="Аа…"
        aria-label="Поиск по имени или номеру телефона"
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      <Search size={26} />
    </label>
    <p>поиск по имени или номеру телефона</p>
  </div>
);
