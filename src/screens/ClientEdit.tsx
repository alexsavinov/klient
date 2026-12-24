import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteClient, toClient, type Client, type Tag, type TagKey } from '../db';
import { makeAvatar } from '../media';
import { TAGS } from '../tags';
import { Area, Avatar, Field, Header, PickFiles } from '../ui';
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
  const setTag = (key: TagKey, change: Partial<Tag>) => setTags(t => ({ ...t, [key]: { ...t[key], ...change } }));

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('name')) return alert('Введите имя');
    const next: Client = {
      id: isNew ? crypto.randomUUID() : client.id, avatar, tags,
      name: value('name'), phone: value('phone'), birth: value('birth'), notes: value('notes'),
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
      <Header to={isNew ? '/' : `/client/${client.id}`} back="Отмена" />
      <h1 className="form-title">{isNew ? 'Новый клиент' : 'Изменить'}</h1>
      <form onSubmit={save}>
        <div className="profile">
          <Avatar client={{ name: client.name, avatar }} large />
          <div className="grow">
            <PickFiles label={avatar ? 'Заменить фото' : 'Фото профиля'} accept="image/*" onPick={([file]) => void attempt(async () => setAvatar(await makeAvatar(file!)))} />
            {avatar && <button type="button" className="btn danger" onClick={() => setAvatar('')}>Убрать фото</button>}
          </div>
        </div>
        <Field label="Имя и фамилия" name="name" defaultValue={client.name} required />
        <Field label="Телефон" name="phone" type="tel" defaultValue={client.phone} />
        <Field label="Дата рождения" name="birth" type="date" defaultValue={client.birth} />
        <Field label="Instagram (ник или ссылка)" name="instagram" defaultValue={client.instagram} autoCapitalize="none" autoCorrect="off" />
        <Field label="Facebook (ник или ссылка)" name="facebook" defaultValue={client.facebook} autoCapitalize="none" autoCorrect="off" />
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
        <button className="btn">Сохранить</button>
      </form>
      {!isNew && <button className="btn danger" onClick={remove}>Удалить клиента</button>}
    </>
  );
}
