import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { db, deleteMedia } from '@/data';
import { attempt, formatTime } from '@/shared/lib';
import { TopBar } from '@/shared/ui';
import { isVideo } from './video';
import './media.css';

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
  const from = (useLocation().state as { from?: string } | null)?.from;
  const data = useLiveQuery(async () => {
    const [media, file] = await Promise.all([db.media.get(id), db.files.get(id)]);
    return { media, file, procedure: media?.procedureId ? await db.procedures.get(media.procedureId) : undefined };
  }, [id]);
  const url = useObjectUrl(data?.file?.blob);
  if (!data) return null;
  const { media, procedure } = data;
  if (!media) return <Navigate to={from ?? '/'} replace />;

  const video = isVideo(media);
  const remove = () => {
    if (confirm(video ? 'Удалить видео?' : 'Удалить фото?')) void attempt(() => deleteMedia([id]));
  };
  return (
    <>
      <TopBar
        title={`${video ? 'Видео' : 'Фото'} от ${formatTime(media.created)}`}
        back={from ?? `/client/${media.clientId}`}
        replace
      />
      {url && video && (
        // biome-ignore lint/a11y/useMediaCaption: видео снимает сам пользователь, субтитров к нему нет
        <video className="full" src={url} poster={media.thumb || undefined} controls playsInline />
      )}
      {url && !video && <img className="full" src={url} alt="Клиент" />}
      {procedure && (
        <p>
          <Link className="link" to={`/proc/${media.clientId}/${procedure.id}`}>
            Процедура: {procedure.title}
          </Link>
        </p>
      )}
      <button type="button" className="btn danger" onClick={remove}>
        Удалить {video ? 'видео' : 'фото'}
      </button>
    </>
  );
}
