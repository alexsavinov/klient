import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Header } from '../ui';
import { attempt, formatTime } from '../utils';

export function PhotoView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const photo = useLiveQuery(async () => (await db.photos.get(id)) ?? null, [id]);
  if (photo === undefined) return null;
  if (photo === null) return <Navigate to="/" replace />;

  const home = `/client/${photo.clientId}`;
  const remove = () => {
    if (!confirm('Удалить фото?')) return;
    // Сначала уходим с экрана, иначе он увидит удалённое фото и перебросит в общий список.
    void attempt(async () => { await navigate(home, { replace: true }); await db.photos.delete(id); });
  };
  return (
    <>
      <Header to={home} back="Назад"><span className="muted">{formatTime(photo.created)}</span></Header>
      <img className="full" src={photo.data} alt="Фото клиента" />
      <button className="btn danger" onClick={remove}>Удалить фото</button>
    </>
  );
}
