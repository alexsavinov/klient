import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteMedia } from '../db';
import { isVideo } from '../media';
import { attempt, formatTime } from '../utils';

function useObjectUrl(blob?: Blob) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function MediaView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const data = useLiveQuery(async () => {
    const [media, file] = await Promise.all([db.media.get(id), db.files.get(id)]);
    return { media, file, proc: media?.procedureId ? await db.procedures.get(media.procedureId) : undefined };
  }, [id]);
  const url = useObjectUrl(data?.file?.blob);
  if (!data) return null;
  const { media, proc } = data;
  if (!media) return <Navigate to={from ?? '/'} replace />;

  const home = from ?? `/client/${media.clientId}`;
  const remove = () => {
    if (!confirm(isVideo(media) ? 'Удалить видео?' : 'Удалить фото?')) return;
    void attempt(() => deleteMedia([id]));
  };
  return (
    <>
      <header><button className="link" onClick={() => navigate(home, { replace: true })}>‹ Назад</button><span className="muted">{formatTime(media.created)}</span></header>
      {url && (isVideo(media)
        ? <video className="full" src={url} poster={media.thumb || undefined} controls playsInline />
        : <img className="full" src={url} alt="Фото клиента" />)}
      {proc && <p><Link className="link" to={`/proc/${media.clientId}/${proc.id}`}>Процедура: {proc.title}</Link></p>}
      <button className="btn danger" onClick={remove}>Удалить {isVideo(media) ? 'видео' : 'фото'}</button>
    </>
  );
}
