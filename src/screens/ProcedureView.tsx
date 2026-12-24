import { Link, Navigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Header, MediaGrid } from '../ui';
import { formatDate } from '../utils';

export function ProcedureView() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(async () => ({
    proc: await db.procedures.get(id),
    media: await db.media.where('procedureId').equals(id).sortBy('created'),
  }), [id]);
  if (!data) return null;
  const { proc, media } = data;
  if (!proc) return <Navigate to={`/client/${clientId}`} replace />;
  return (
    <>
      <Header to={`/client/${clientId}`} back="Клиент"><Link className="link" to={`/proc/${clientId}/${id}/edit`}>Изменить</Link></Header>
      <h1>{proc.title}</h1>
      <p className="muted">{formatDate(proc.date)}</p>
      {proc.details && <div className="card"><span className="muted">Что сделано, препараты</span><p>{proc.details}</p></div>}
      {proc.care && <div className="card"><span className="muted">Рекомендации по уходу</span><p>{proc.care}</p></div>}
      {media.length > 0 && <><h2>Фото и видео</h2><MediaGrid items={media} /></>}
    </>
  );
}
