import { Paperclip } from 'lucide-react';
import { Link } from 'react-router';
import type { Media, Procedure } from '@/data';
import { formatDate } from '@/shared/lib';
import './procedures.css';

/** Процедуры в карте клиента. Скрепка показывает, сколько к процедуре приложено фото и видео. */
export const ProcedureList = ({ procedures, media }: { procedures: Procedure[]; media: Media[] }) =>
  procedures.map(p => {
    const attached = media.filter(m => m.procedureId === p.id).length;
    return (
      <Link key={p.id} className="card" to={`/proc/${p.clientId}/${p.id}`}>
        <span className="row muted">
          <span>{formatDate(p.date)}</span>
          {attached > 0 && (
            <span className="clip" title={`Вложений: ${attached}`}>
              <Paperclip size={15} />
              {attached}
            </span>
          )}
        </span>
        <b>{p.title}</b>
        {p.details && <p>{p.details}</p>}
      </Link>
    );
  });
