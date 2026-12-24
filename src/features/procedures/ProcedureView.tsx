import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Trash2 } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';
import { deleteProcedure, fullName, getProcedure } from '@/data';
import { MediaGrid } from '@/features/media';
import { AllergyNote } from '@/features/tags';
import { attempt, formatLongDate } from '@/shared/lib';
import { TopBar } from '@/shared/ui';
import './procedures.css';

export function ProcedureView() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(() => getProcedure(id), [id]);
  if (data === undefined) return null;
  // Сюда же приводит удаление: процедуры больше нет, показываем карту клиента.
  if (data === null) return <Navigate to={`/client/${clientId}`} replace />;
  const { client, procedure, media } = data;

  const remove = () => {
    if (!confirm('Удалить процедуру? Её фото и видео останутся в галерее клиента.')) return;
    void attempt(() => deleteProcedure(id));
  };
  return (
    <div className="white-page">
      <TopBar title="Процедура" back={`/client/${clientId}`} />
      <div className="procedure-bar">
        <Link className="link grow" to={`/client/${clientId}`}>
          {fullName(client)}
        </Link>
        <Link className="icon-btn accent" to={`/proc/${clientId}/${id}/edit`} aria-label="Изменить">
          <Pencil size={22} />
        </Link>
        <button type="button" className="icon-btn accent" aria-label="Удалить процедуру" onClick={remove}>
          <Trash2 size={22} />
        </button>
      </div>
      <div className="procedure-text">
        <span className="muted">{formatLongDate(procedure.date)}</span>
        <h2>{procedure.title}</h2>
        <AllergyNote client={client} />
        {procedure.important && <p className="important-note">{procedure.important}</p>}
        {procedure.details && <p>{procedure.details}</p>}
        {procedure.care && (
          <p>
            <span className="muted">Рекомендации по уходу</span>
            {procedure.care}
          </p>
        )}
      </div>
      {media.length > 0 && (
        <>
          <h2>Фото и видео</h2>
          <MediaGrid items={media} />
        </>
      )}
    </div>
  );
}
