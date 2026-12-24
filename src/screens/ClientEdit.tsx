import { useState, type FormEvent } from 'react';
import { Cake, Check, Phone } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteClient, toClient, type Client, type Tag, type TagKey } from '../db';
import { makeAvatar } from '../media';
import { TAGS } from '../tags';
import { Area, Avatar, Fab, FacebookIcon, Field, IconField, InstagramIcon, PickFiles, TopBar, useUnsaved } from '../ui';
import { attempt, readForm } from '../utils';

export function ClientEdit() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const client = useLiveQuery(async () => (isNew ? toClient({}) : (await db.clients.get(id)) ?? null), [id]);
  if (client === undefined) return null;
  if (client === null) return <Navigate to="/" replace />;
  return <ClientForm key={id} client={client} isNew={isNew} />;
}

function ClientForm({ client, isNew }: { client: Client; isNew: boolean }) {
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(client.avatar);
  const [tags, setTags] = useState(client.tags);
  const [valid, setValid] = useState(client.name !== '');
  const [typed, setTyped] = useState(false);
  useUnsaved(typed || avatar !== client.avatar || tags !== client.tags);
  const setTag = (key: TagKey, change: Partial<Tag>) => setTags(t => ({ ...t, [key]: { ...t[key], ...change } }));

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('name')) return alert('Введите имя');
    const next: Client = {
      id: isNew ? crypto.randomUUID() : client.id, avatar, tags,
      name: value('name'), surname: value('surname'), phone: value('phone'), birth: value('birth'), notes: value('notes'),
      instagram: value('instagram'), facebook: value('facebook'),
    };
    void attempt(async () => { await db.clients.put(next); navigate(`/client/${next.id}`, { replace: true }); });
  };
  const remove = () => {
    if (!confirm('Удалить клиента со всеми процедурами, фото и видео?')) return;
    void attempt(async () => { await deleteClient(client.id); navigate('/', { replace: true }); });
  };
  return (
    <>
      <TopBar title={isNew ? 'Новый клиент' : 'Карта клиента'} back={isNew ? '/' : `/client/${client.id}`} />
      <form onSubmit={save} onInput={e => { setTyped(true); setValid(e.currentTarget.checkValidity()); }}>
        <div className="profile">
          <Avatar client={{ name: client.name, surname: client.surname, avatar }} large />
          <div className="grow">
            <PickFiles label={avatar ? 'Заменить фото' : 'Добавить фото'} accept="image/*" onPick={([file]) => void attempt(async () => setAvatar(await makeAvatar(file!)))} />
            {avatar && <button type="button" className="btn danger" onClick={() => setAvatar('')}>Убрать фото</button>}
          </div>
        </div>
        <Field label="Имя" name="name" defaultValue={client.name} required />
        <Field label="Фамилия" name="surname" defaultValue={client.surname} />
        <hr />
        <IconField label="Номер телефона" icon={<Phone size={20} fill="currentColor" />} name="phone" type="tel" defaultValue={client.phone} />
        <IconField label="Facebook: ник или ссылка" icon={<FacebookIcon />} name="facebook" defaultValue={client.facebook} autoCapitalize="none" autoCorrect="off" />
        <IconField label="Instagram: ник или ссылка" icon={<InstagramIcon />} name="instagram" defaultValue={client.instagram} autoCapitalize="none" autoCorrect="off" />
        <IconField label="Дата рождения" icon={<Cake size={20} />} name="birth" type="date" defaultValue={client.birth} />
        <h2>Метки</h2>
        {TAGS.map(({ key, label, hint, Icon }) => (
          <div key={key} className="card">
            <label className="switch"><span className={`tag-icon ${key}`}><Icon size={16} /></span><span className="grow">{label}</span>
              <input type="checkbox" role="switch" checked={tags[key].on} onChange={e => setTag(key, { on: e.target.checked })} /></label>
            {tags[key].on && <textarea aria-label={hint} placeholder={hint} value={tags[key].text} onChange={e => setTag(key, { text: e.target.value })} />}
          </div>
        ))}
        <h2>Другое</h2>
        <Area label="Заметки" name="notes" defaultValue={client.notes} />
        <Fab label="Сохранить" Icon={Check} pale={!valid} />
      </form>
      {!isNew && <button className="btn danger" onClick={remove}>Удалить клиента</button>}
    </>
  );
}
